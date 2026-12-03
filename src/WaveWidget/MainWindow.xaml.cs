using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Reflection;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Core;

namespace WaveWidget
{
    public partial class MainWindow : Window
    {
        public class WidgetSettings
        {
            public double X { get; set; } = 80;
            public double Y { get; set; } = 80;
            public double Width { get; set; } = 960;
            public double Height { get; set; } = 540;
            public int Opacity { get; set; } = 100;
            public bool Visible { get; set; } = true;
            // 兼容旧存档；挂件现在强制置顶 + 穿透，这两项不再开放给用户修改。
            public bool Topmost { get; set; } = true;
            public bool PassThrough { get; set; } = true;
            // 首次启动引导：第一次先打开可交互的参数窗看「使用声明」，之后才直接显示挂件。
            // 浮窗是鼠标穿透的纯渲染层，声明弹在里面点不到，必须走参数窗。
            public bool FirstRunGuideDone { get; set; } = false;

            // 控制面板（ParamsWindow）关闭前的几何；0 宽/高表示还没存过，沿用居中默认值。
            public double ParamsX { get; set; } = 0;
            public double ParamsY { get; set; } = 0;
            public double ParamsWidth { get; set; } = 0;
            public double ParamsHeight { get; set; } = 0;
            public int ParamsWindowState { get; set; } = 0;   // 0=Normal, 1=Minimized, 2=Maximized
        }

        /// <summary>
        /// 注入到网页里的挂件外壳：隐藏页面自带的控制条/媒体条，只保留波形；
        /// 透明度与“关闭可视化”都通过 CSS 变量和 class 控制 —— 窗口级 Opacity 对 HwndHost 子窗口无效。
        /// </summary>
        private const string WidgetScript = """
(() => {
  try {
    if (document.documentElement) document.documentElement.style.background = 'transparent';

    const CSS = `
      html, body { background: transparent !important; }
      .stage { background: transparent !important; }
      .stage::after, .glow, .empty, .round-tools, .reveal-btn, #fullscreen,
      .sysbar, #sysbar, #player, .notice, .panel { display: none !important; }
      html.widget-hideui .stage-top { display: none !important; }
      #stage { opacity: var(--wz-alpha, 1) !important; transition: opacity .12s linear; }
      html.wz-off #stage { display: none !important; }
    `;

    function setAlpha(v) {
      const n = Math.max(10, Math.min(100, Math.round(Number(v) || 100)));
      document.documentElement.style.setProperty('--wz-alpha', (n / 100).toFixed(3));
    }

    function setVisible(on) {
      document.documentElement.classList.toggle('wz-off', !on);
    }

    window.__wzState = function (s) {
      if (!s) return;
      if (s.alpha != null) setAlpha(s.alpha);
      if (s.visible != null) setVisible(!!s.visible);
    };

    function ensure() {
      if (!document.body || !document.head || !document.documentElement) return false;
      if (!document.getElementById('__wzCss')) {
        const s = document.createElement('style');
        s.id = '__wzCss';
        s.textContent = CSS;
        document.head.appendChild(s);
      }
      document.documentElement.classList.add('widget-hideui');
      return true;
    }

    if (!ensure()) {
      const timer = setInterval(function () { if (ensure()) clearInterval(timer); }, 40);
      document.addEventListener('DOMContentLoaded', ensure);
    }
    // 页面重载后样式可能被清掉，低频兜底重建（已存在时几乎没有开销）。
    setInterval(function () { if (!document.getElementById('__wzCss')) ensure(); }, 1500);
  } catch (e) {}
})();
""";

        private static readonly string SettingsDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "WaveWidget");
        private static readonly string SettingsFile = Path.Combine(SettingsDir, "settings.json");
        // 联动开启配置由服务端与网页共用；托盘只同步读 enabled 一项来显示开关状态
        private static readonly string AutoLaunchFile = Path.Combine(SettingsDir, "autolaunch.json");
        private const string ServiceBase = "http://127.0.0.1:8080";
        private const string WebUiUrl = ServiceBase + "/webapp/";

        // 托盘轮询每 2 秒一次，复用同一个连接池，别每次新建（会攒 TIME_WAIT）
        private static readonly System.Net.Http.HttpClient Http =
            new System.Net.Http.HttpClient { Timeout = TimeSpan.FromSeconds(2) };

        private readonly WidgetSettings _settings;
        private readonly DispatcherTimer _saveTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(400) };
        private readonly DispatcherTimer _throughTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
        // 任务栏 / 开始菜单 / 任务视图等 Shell UI 会把普通 topmost 窗口压到下一层；
        // 2 秒守护太慢，用户点回桌面时才会看到画面回来，这里单独用高频轻量重提置顶。
        private readonly DispatcherTimer _topmostTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) };
        // 点「开始」/任务视图时任务栏会临时升到超高层，普通 topmost 会被它盖住一整条；
        // 把挂件的所有者设为 Shell_TrayWnd 才能真正压在任务栏上方（拥有者恒在所有者之前）。
        private IntPtr _originalOwner = IntPtr.Zero;
        private IntPtr _taskbarOwner = IntPtr.Zero;
        private readonly DispatcherTimer _modeTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
        private System.Windows.Forms.NotifyIcon _tray;
        private System.Windows.Forms.ContextMenuStrip _trayMenu;
        private HwndSource _source;
        private Process _ownedServer;
        private bool _backendVerified;          // 8080 上确认是本程序的音频服务
        private bool _portOccupiedByOther;      // 8080 被别的程序占着（不是本程序）
        private Task<bool> _backendTask;        // 同一时刻只探一次，参数窗重试也走它
        private SettingsOverlay _overlay;
        private ParamsWindow _paramsWindow;
        private CoreWebView2Environment _env;
        private bool _syncing;
        private bool _quitting;
        // 首次引导：参数窗因「看声明」而打开，关掉它时要把为此收起的浮窗恢复回来。
        private bool _firstRunGuidePending = false;

        // 托盘「主题选择」用的缓存：Key 与页面下拉的 value 完全一致（b:<文件> / c:<文件>）
        private readonly System.Collections.Generic.List<(string Key, string Name)> _themes =
            new System.Collections.Generic.List<(string Key, string Name)>();
        private DateTime _themesAt = DateTime.MinValue;      // 上次拉 /api/themes 的时间（5s 节流）
        private DateTime _themeSyncAt = DateTime.MinValue;   // 上次读页面当前主题的时间
        private string _currentThemeKey = "";

        /// <summary>服务端模式：local（默认）/ server（服务）/ receiver（接收）/ off（关闭）。</summary>
        private string _mode = "local";

        /// <summary>用户是否想让波形显示（持久化）；实际显示还要叠加“当前必须是默认模式”。</summary>
        private bool _userVisible = true;

        /// <summary>系统参数「置顶」开关：控制窗口 + 悬浮窗同时置顶，默认开。</summary>
        private bool _topmostEnabled = true;

        public MainWindow()
        {
            _settings = LoadSettings();
            _settings.Opacity = Math.Max(10, Math.Min(100, _settings.Opacity));
            // 启动即显示：可视化是主功能，不该因为上次关过就默默不出来
            _settings.Visible = true;
            _userVisible = true;
            InitializeComponent();

            Width = _settings.Width;
            Height = _settings.Height;
            Left = _settings.X;
            Top = _settings.Y;
            _topmostEnabled = _settings.Topmost;
            Topmost = _topmostEnabled;
            _settings.PassThrough = true;

            _saveTimer.Tick += (_, __) => SaveSettings();
            _throughTimer.Tick += (_, __) => ForcePassThrough();
            _topmostTimer.Tick += (_, __) => { KeepTopmost(); EnsureTaskbarOwner(); };
            _modeTimer.Tick += async (_, __) =>
            {
                await SyncModeAsync();
                await RefreshThemesAsync();       // 托盘「主题选择」跟着 Themes 目录走
                await SyncCurrentThemeAsync();    // 页面里换了主题，勾选也要跟上
            };
            Backdrop.Fill = BackdropBrush;
            Loaded += MainWindow_Loaded;
            LocationChanged += (_, __) => ScheduleSave();
            SizeChanged += (_, __) => ScheduleSave();
            Closing += MainWindow_Closing;
        }

        private static WidgetSettings LoadSettings()
        {
            try
            {
                if (File.Exists(SettingsFile))
                    return JsonSerializer.Deserialize<WidgetSettings>(File.ReadAllText(SettingsFile)) ?? new WidgetSettings();
            }
            catch { }
            return new WidgetSettings();
        }

        private void ScheduleSave() { _saveTimer.Stop(); _saveTimer.Start(); }

        private void SaveSettings()
        {
            _saveTimer.Stop();
            if (_syncing) return;
            _settings.X = Left;
            _settings.Y = Top;
            _settings.Width = Width;
            _settings.Height = Height;
            _settings.Topmost = _topmostEnabled;
            _settings.PassThrough = true;
            try
            {
                Directory.CreateDirectory(SettingsDir);
                File.WriteAllText(SettingsFile, JsonSerializer.Serialize(_settings, new JsonSerializerOptions { WriteIndented = true }));
            }
            catch { }
        }

        private void MainWindow_Loaded(object sender, RoutedEventArgs e)
        {
            _source = (HwndSource)PresentationSource.FromVisual(this);
            _source?.AddHook(WndProc);
            RegisterHotkeys();
            SetupTray();
            ForcePassThrough();
            AttachToTaskbar();

            // 首次启动：浮窗是鼠标穿透的渲染层，声明弹在里面点不到。窗口此刻已 Show，
            // 越早收起越不会闪现空白窗；浏览器就绪后再由 InitBrowserAsync 打开参数窗呈现声明。
            // 只改内存态 _userVisible，不动存档里的 Visible——关参数窗后据此恢复浮窗。
            if (!_settings.FirstRunGuideDone)
            {
                _firstRunGuidePending = true;
                _userVisible = false;
                ApplyVisibility();          // show = _userVisible && mode=local → 隐藏浮窗
            }

            _throughTimer.Start();
            _topmostTimer.Start();
            _modeTimer.Start();
            _ = RefreshThemesAsync(true);   // 先把主题清单拉一次，托盘第一次展开就有内容
            _ = InitBrowserAsync();
            RunSelfTestIfRequested();
            OpenParamsIfRequested();
        }

        /// <summary>
        /// 调试用：设 WZ_OPEN_PARAMS=1 会在启动后自动打开参数窗，
        /// 用来验证宿主侧行为（如网页点全屏后窗口是否真的铺满屏幕）。正常启动完全不走这里。
        /// </summary>
        private async void OpenParamsIfRequested()
        {
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("WZ_OPEN_PARAMS"))) return;
            await Task.Delay(6000);
            try { OpenWebUi("local"); } catch { }
        }

        /// <summary>
        /// 调试用：设 WZ_SELFTEST=1 会在启动后自动跑一遍托盘动作（模式切换 → 隐藏 → 显示 → 退出），
        /// 结果写到 %TEMP%\wz_selftest.txt。正常启动完全不走这里。
        /// </summary>
        private async void RunSelfTestIfRequested()
        {
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("WZ_SELFTEST"))) return;
            string outPath = Path.Combine(Path.GetTempPath(), "wz_selftest.txt");
            var lines = new System.Collections.Generic.List<string>();
            void Note(string s)
            {
                lines.Add(s);
                try { File.WriteAllLines(outPath, lines); } catch { }
            }

            await Task.Delay(7000);
            Note("start mode=" + _mode + " visible=" + IsVisible);
            await SwitchModeAsync("server");
            await Task.Delay(2500);
            Note("server mode=" + _mode + " visible=" + IsVisible);
            await SwitchModeAsync("local");
            await Task.Delay(2500);
            Note("local mode=" + _mode + " visible=" + IsVisible + " userWant=" + _userVisible);
            SetVisualization(false);
            await Task.Delay(1500);
            Note("hide visible=" + IsVisible + " userWant=" + _userVisible);
            SetVisualization(true);
            await Task.Delay(1500);
            Note("show visible=" + IsVisible + " userWant=" + _userVisible);
            Note("quit");
            QuitApp();
        }

        /// <summary>
        /// 兜底底片的颜色：分层窗口必须有非零 alpha 才会合成 WebView2，但底片越淡越好。
        /// 默认 0x02（0.8% 黑）只铺在最顶 1px 高的细线上，肉眼不可见；WZ_BACK 可覆盖做实验。
        /// </summary>
        private static readonly Brush BackdropBrush = MakeBackdrop();

        private static Brush MakeBackdrop()
        {
            byte a = 2;
            string raw = Environment.GetEnvironmentVariable("WZ_BACK");
            if (!string.IsNullOrWhiteSpace(raw) && byte.TryParse(raw.Trim(), out byte v)) a = v;
            var b = new SolidColorBrush(Color.FromArgb(a, 0, 0, 0));
            b.Freeze();
            return b;
        }

        private void MainWindow_Closing(object sender, CancelEventArgs e)
        {
            SaveSettings();
            UnregisterHotkeys();
            _throughTimer.Stop();
            _topmostTimer.Stop();
            _modeTimer.Stop();
            DetachTaskbarOwner();
            _source?.RemoveHook(WndProc);
            _overlay?.Close();
            _paramsWindow?.Close();
            if (_tray != null) { _tray.Visible = false; _tray.Dispose(); _tray = null; }
            _trayMenu?.Dispose();
            _trayMenu = null;
            KillOwnedServer();
        }

        private void KillOwnedServer()
        {
            if (_ownedServer == null) return;
            try { if (!_ownedServer.HasExited) _ownedServer.Kill(true); } catch { }
            _ownedServer = null;
        }

        // ---------------- 设置层（覆盖在可视化区域上的独立窗口） ----------------

        public void ToggleSettings()
        {
            if (_overlay != null) CloseSettings();
            else OpenSettings();
        }

        private void OpenSettings()
        {
            if (_mode != "local") return;      // 非默认模式挂件始终隐藏，设置条也没意义
            if (!_userVisible) SetVisualization(true);   // 隐藏态下打开设置条，先把画面带出来
            if (_overlay == null)
            {
                _overlay = new SettingsOverlay(this);
                _overlay.Closed += (_, __) =>
                {
                    _overlay = null;
                    SaveSettings();
                };
            }
            _overlay.LoadFrom(_settings);
            _overlay.ApplyBounds(Left, Top, Width, Height);
            if (!_overlay.IsVisible) _overlay.Show();
            _overlay.Activate();
            _overlay.Focus();
        }

        public void CloseSettings()
        {
            if (_overlay == null) return;
            _overlay.Close();   // Closed 回调里会把引用置空并落盘
        }

        /// <summary>设置层拖动/缩放后，主窗口跟随（保持完全重合）。</summary>
        public void FollowOverlay(double x, double y, double w, double h)
        {
            if (_syncing) return;
            _syncing = true;
            try
            {
                Left = x;
                Top = y;
                Width = Math.Max(320, w);
                Height = Math.Max(200, h);
            }
            finally { _syncing = false; }
            ScheduleSave();
        }

        // ---------------- 透明度 / 可视化开关（走页面 CSS） ----------------

        public void SetOpacity(int value)
        {
            _settings.Opacity = Math.Max(10, Math.Min(100, value));
            _ = ExecuteScriptAsync("window.__wzState && window.__wzState({alpha:" + _settings.Opacity + "})");
            ScheduleSave();
        }

        /// <summary>用户意图：显示/隐藏波形。非默认模式下窗口一律隐藏，所以实际效果还要叠加模式判断。</summary>
        public void SetVisualization(bool on)
        {
            _userVisible = on;
            _settings.Visible = on;
            ApplyVisibility();
            ScheduleSave();
        }

        /// <summary>
        /// 实际可见性 = 用户想显示 && 当前是默认模式。
        /// 隐藏时连窗口一起收起来（不只是 CSS），这样不占桌面、也不接任何事件。
        /// </summary>
        private void ApplyVisibility()
        {
            bool show = _userVisible && _mode == "local";
            _ = ExecuteScriptAsync("window.__wzState && window.__wzState({visible:" + (show ? "true" : "false") + "})");
            if (show)
            {
                if (!IsVisible) Show();
                ForcePassThrough();
                KeepTopmost();
            }
            else
            {
                if (_overlay != null) CloseSettings();
                if (IsVisible) Hide();
            }
            BuildTrayMenu();   // 模式/显隐变了，托盘菜单条目跟着变（顺便刷新调试导出）
        }

        /// <summary>打开参数页（内嵌 WebView2，与挂件共用配置目录）。mode 决定页面进哪个面板。</summary>
        public void OpenWebUi(string mode)
        {
            OpenWebUi(mode, false, null);
        }

        /// <summary>firstRun=true 给页面带 ?firstRun=1，强制弹首次声明（忽略 localStorage 里的确认标记），
        /// 供首次引导用——用户只需把 FirstRunGuideDone 改 false 即可重现首次体验。</summary>
        public void OpenWebUi(string mode, bool firstRun)
        {
            OpenWebUi(mode, firstRun, null);
        }

        /// <summary>panel=sys 让页面打开后直接显示系统参数，并定位到「联动开启」区块。</summary>
        public void OpenWebUi(string mode, bool firstRun, string panel)
        {
            string url = WebUiUrl + "?embed=1&mode=" + Uri.EscapeDataString(string.IsNullOrEmpty(mode) ? _mode : mode)
                    + (firstRun ? "&firstRun=1" : "")
                    + (string.IsNullOrEmpty(panel) ? "" : "&panel=" + Uri.EscapeDataString(panel));
            if (_env == null)
            {
                Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                return;
            }
            if (_paramsWindow == null)
            {
                var win = new ParamsWindow(_env);
                // 参数窗打不开时自己会重试，重试前先让宿主确认/拉起服务
                win.EnsureBackend = () => ForceEnsureBackendAsync();
                // 页面里的「置顶」开关直接回调这里，两个窗口一起切
                win.TopmostChanged = SetTopmostEnabled;
                win.ApplyTopmost(_topmostEnabled);
                // 每次关闭都会销毁窗口，所以关闭前把几何存进 settings.json，下次打开先恢复。
                win.RestoreGeometry(_settings.ParamsX, _settings.ParamsY, _settings.ParamsWidth,
                    _settings.ParamsHeight, _settings.ParamsWindowState);
                win.Closing += (_, __) => win.StoreGeometry(_settings);
                win.Closed += (_, __) =>
                {
                    SaveSettings();
                    _paramsWindow = null;
                    // 参数页与挂件共用同一 WebView2 配置目录，关闭后刷新挂件让新设置立即生效。
                    try { Browser.CoreWebView2?.Reload(); } catch { }
                    // 首次引导看完声明：恢复之前为让位参数窗而收起的浮窗。
                    if (_firstRunGuidePending)
                    {
                        _firstRunGuidePending = false;
                        _userVisible = _settings.Visible;   // 尊重存档里用户原本的显隐意图
                        ApplyVisibility();
                    }
                };
                _paramsWindow = win;
            }
            // 服务还没确认就点了面板：先把探活/拉起挂上，页面那头有兜底层和自动重试
            if (!_backendVerified) _ = EnsureBackendAsync();
            _paramsWindow.NavigateTo(url);
            _paramsWindow.Show();
            _paramsWindow.Activate();
        }

        // ---------------- 模式（默认 / 服务 / 接收 / 关闭） ----------------

        private static readonly string[] ModeKeys = { "local", "server", "receiver", "off" };

        private static string ModeLabel(string mode)
        {
            switch (mode)
            {
                case "server": return "服务";
                case "receiver": return "接收";
                case "off": return "关闭";
                default: return "默认";
            }
        }

        /// <summary>托盘里切换模式：先本地生效（立刻显隐），再同步给服务端。</summary>
        private async Task SwitchModeAsync(string mode)
        {
            if (Array.IndexOf(ModeKeys, mode) < 0) return;
            bool changed = _mode != mode;
            _mode = mode;
            ApplyVisibility();
            if (changed) await PostJsonAsync("/api/mode", "{\"mode\":\"" + mode + "\"}");
        }

        /// <summary>轮询 /api/status 同步模式：网页里改了模式，托盘菜单也要跟上。</summary>
        private async Task SyncModeAsync()
        {
            string json = await GetStringAsync("/api/status");
            if (string.IsNullOrEmpty(json)) return;
            try
            {
                using var doc = JsonDocument.Parse(json);
                if (!doc.RootElement.TryGetProperty("mode", out var el)) return;
                string mode = el.GetString();
                if (string.IsNullOrEmpty(mode) || mode == _mode) return;
                _mode = mode;
                ApplyVisibility();
            }
            catch { }
        }

        private async Task PostJsonAsync(string path, string body)
        {
            try
            {
                using var content = new System.Net.Http.StringContent(body, System.Text.Encoding.UTF8, "application/json");
                using var res = await Http.PostAsync(ServiceBase + path, content);
            }
            catch { }
        }

        private async Task<string> GetStringAsync(string path)
        {
            try
            {
                return await Http.GetStringAsync(ServiceBase + path);
            }
            catch { return null; }
        }

        /// <summary>托盘菜单每次弹出都同步读一次配置文件，状态总是最新的（守护会定期回写心跳）。</summary>
        private static bool AutoLaunchEnabled()
        {
            try
            {
                if (!File.Exists(AutoLaunchFile)) return false;
                using var doc = JsonDocument.Parse(File.ReadAllText(AutoLaunchFile));
                return doc.RootElement.TryGetProperty("enabled", out var v) && v.GetBoolean();
            }
            catch { return false; }
        }

        /// <summary>托盘只切总开关；名单与冷却等细节交给系统参数面板，由服务端统一落盘并同步开机自启项。</summary>
        private async Task ToggleAutoLaunchAsync(bool enabled)
        {
            await PostJsonAsync("/api/autolaunch", "{\"enabled\":" + (enabled ? "true" : "false") + "}");
        }

        // ---------------- WebView2 / 后端 ----------------

        private async Task InitBrowserAsync()
        {
            try
            {
                string extraArgs = "--disable-features=CalculateNativeWinOcclusion";
                // 调试用：设了 WZ_DEBUG_PORT 才开 DevTools 端口，正常启动不留后门
                string dbgPort = Environment.GetEnvironmentVariable("WZ_DEBUG_PORT");
                if (!string.IsNullOrWhiteSpace(dbgPort)) extraArgs += " --remote-debugging-port=" + dbgPort.Trim();
                var opts = new CoreWebView2EnvironmentOptions
                {
                    AdditionalBrowserArguments = extraArgs
                };
                Directory.CreateDirectory(SettingsDir);
                var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(SettingsDir, "WebView2"), opts);
                _env = env;
                await Browser.EnsureCoreWebView2Async(env);
                // 浮窗同样是应用界面，禁掉 WebView2 默认右键菜单（参数窗里也做了同样设置）
                Browser.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;

                // WPF 封装没有公开 CoreWebView2Controller，反射取到控制器后把底色设为全透明。
                var controllerField = typeof(Microsoft.Web.WebView2.Wpf.WebView2)
                    .GetField("_controller", BindingFlags.NonPublic | BindingFlags.Instance);
                if (controllerField?.GetValue(Browser) is CoreWebView2Controller controller)
                    controller.DefaultBackgroundColor = System.Drawing.Color.FromArgb(0, 0, 0, 0);

                await Browser.CoreWebView2.AddScriptToExecuteOnDocumentCreatedAsync(WidgetScript);

                Browser.NavigationCompleted += (_, e) =>
                {
                    bool ok = e.IsSuccess && (e.HttpStatusCode == 0 || e.HttpStatusCode < 400);
                    if (!ok)
                    {
                        // 服务没起来 / 页面 404：挂件是透明窗，把浏览器藏掉就不会露出白底 404 页，
                        // 后台重连，恢复后自己回来。
                        Browser.Visibility = Visibility.Hidden;
                        StartWidgetRetry();
                        return;
                    }
                    StopWidgetRetry();
                    Browser.Visibility = Visibility.Visible;
                    ForcePassThrough();
                    _ = ExecuteScriptAsync("document.documentElement.classList.add('widget-hideui')");
                    _ = PushStateAsync();
                    // 页面（含 WebView2 合成）就绪后再按需收起窗口，避免隐藏窗口里初始化视频引擎
                    ApplyVisibility();
                };

                bool ready = await EnsureBackendAsync();
                if (!ready)
                {
                    // 不再区分端口占用这类技术原因，统一引导重启；细节在 service.log 里。
                    string msg = _portOccupiedByOther
                        ? "音频服务没能启动：其他程序正占用它需要的资源。\n请关闭该程序后重新打开本软件。"
                        : "音频服务没能启动。\n请关闭本软件后重新打开。";
                    System.Windows.MessageBox.Show(msg, "Music Waves 挂件",
                        MessageBoxButton.OK, MessageBoxImage.Warning);
                }
                // passive=1：只渲染不改服务端模式；mode=local：不管 localStorage 里存的是什么，
                // 挂件页永远按“本机采集”渲染（服务端模式由托盘控制，页面不去覆盖）
                Browser.CoreWebView2.Navigate(WebUiUrl + "?widget=1&embed=1&passive=1&mode=local");
                ForcePassThrough();

                // 首次启动：浮窗已在 Loaded 里收起，这里打开可交互的参数窗呈现「使用声明」。
                // 标记持久化，下次启动直接显示浮窗。
                if (!_settings.FirstRunGuideDone)
                {
                    _settings.FirstRunGuideDone = true;
                    SaveSettings();
                    OpenWebUi("local", true);   // 强制弹声明，与 localStorage 里的确认标记无关
                }
            }
            catch (Exception ex)
            {
                System.Windows.MessageBox.Show("WebView2 初始化失败：" + ex.Message, "Music Waves 挂件",
                    MessageBoxButton.OK, MessageBoxImage.Error);
            }
        }

        // ---------------- 页面打不开时的自愈 ----------------

        private DispatcherTimer _widgetRetry;

        private void StartWidgetRetry()
        {
            if (_widgetRetry == null)
            {
                _widgetRetry = new DispatcherTimer { Interval = TimeSpan.FromSeconds(4) };
                _widgetRetry.Tick += async (_, __) =>
                {
                    // 端口通不代表是我们的服务：先按身份重探一次，不行再尝试拉起
                    _backendVerified = await IsOurServiceAsync();
                    if (!_backendVerified) await EnsureBackendAsync();
                    try { Browser.CoreWebView2?.Navigate(WebUiUrl + "?widget=1&embed=1&passive=1&mode=local"); }
                    catch { }
                };
            }
            _widgetRetry.Start();
        }

        private void StopWidgetRetry()
        {
            _widgetRetry?.Stop();
        }

        private Task PushStateAsync()
        {
            if (Browser.CoreWebView2 == null) return Task.CompletedTask;
            bool shown = _userVisible && _mode == "local";
            string payload = JsonSerializer.Serialize(new { alpha = _settings.Opacity, visible = shown });
            return ExecuteScriptAsync("window.__wzState && window.__wzState(" + payload + ")");
        }

        private async Task ExecuteScriptAsync(string script)
        {
            try
            {
                if (Browser.CoreWebView2 != null) await Browser.CoreWebView2.ExecuteScriptAsync(script);
            }
            catch { }
        }

        private static async Task<bool> PortOpenAsync(int port, int timeoutMs)
        {
            try
            {
                using var client = new TcpClient();
                var task = client.ConnectAsync("127.0.0.1", port);
                if (await Task.WhenAny(task, Task.Delay(timeoutMs)) != task) return false;
                await task;
                return true;
            }
            catch { return false; }
        }

        /// 找到发布包里的启动器：新结构是 WaveLauncher.exe 与 WaveData\ 同层，
        /// 本 exe 住在 WaveData\WaveWidget\ 里（dll 平铺），所以先往上两级找。
        /// 兼容旧布局：exe 住在 MusicWaves\ 里时往上一级、或与服务平铺时就在本级。
        /// 名字先试 WaveLauncher.exe，再兜底旧名 Launcher.exe（老发布包）。
        private static string FindLauncher()
        {
            string self = AppContext.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            string parent = Path.GetDirectoryName(self) ?? "";
            string grandparent = Path.GetDirectoryName(parent) ?? "";
            foreach (string dir in new[] { grandparent, parent, self })
            {
                if (string.IsNullOrEmpty(dir)) continue;
                foreach (string name in new[] { "WaveLauncher.exe", "Launcher.exe" })
                {
                    string path = Path.Combine(dir, name);
                    if (File.Exists(path)) return path;
                }
            }
            return null;
        }

        private Task<bool> EnsureBackendAsync()
        {
            if (_backendVerified) return Task.FromResult(true);
            if (_backendTask == null || _backendTask.IsCompleted) _backendTask = EnsureBackendCoreAsync();
            return _backendTask;
        }

        /// <summary>参数窗每次重试都重新确认一次身份，别拿「刚才还通」的旧结论糊弄。</summary>
        private Task<bool> ForceEnsureBackendAsync()
        {
            _backendVerified = false;
            return EnsureBackendAsync();
        }

        /// <summary>
        /// 8080 通了不等于「本程序的音频服务在跑」：别的软件、旧的残留进程一样能接 TCP。
        /// 从前只探端口，撞上别人占着 8080 时会一路静默，参数窗打开就是一片 404。
        /// </summary>
        private async Task<bool> IsOurServiceAsync()
        {
            string json = await GetStringAsync("/api/status");
            if (string.IsNullOrEmpty(json)) return false;
            try
            {
                using var doc = JsonDocument.Parse(json);
                var root = doc.RootElement;
                if (root.TryGetProperty("app", out var app) &&
                    string.Equals(app.GetString(), "musicwaves", StringComparison.OrdinalIgnoreCase))
                    return true;
                // 兼容没有 app 字段的旧版本：status 里同时有 page / mode 就是本程序的
                return root.TryGetProperty("page", out _) && root.TryGetProperty("mode", out _);
            }
            catch { return false; }
        }

        private async Task<bool> EnsureBackendCoreAsync()
        {
            if (await PortOpenAsync(8080, 400))
            {
                if (await IsOurServiceAsync())
                {
                    _backendVerified = true;
                    return true;
                }
                // 端口被别的程序占着：不能再起一个实例去抢（Windows 上重复 bind 会成功，
                // 请求随机落到两个监听者之一，表现就是时好时坏、偶尔 404）。
                _portOccupiedByOther = true;
                return false;
            }
            string exe = FindLauncher();
            // --no-widget：服务不要再反过来拉悬浮窗，否则「悬浮窗拉服务、服务拉悬浮窗」会互相起实例。
            // 监听范围跟双击 WaveLauncher 一致（默认允许局域网）——否则托盘切到「服务」模式时别人连不上。
            var psi = exe != null
                ? new ProcessStartInfo(exe, "--no-open --no-widget")
                : new ProcessStartInfo("python.exe", "server.py --no-open --no-widget");
            // 源码调试时 server.py 在项目根目录；发布包里工作目录就是 WaveLauncher.exe 所在的那一层
            psi.WorkingDirectory = exe != null ? Path.GetDirectoryName(exe) : AppContext.BaseDirectory;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            psi.WindowStyle = ProcessWindowStyle.Hidden;
            try { _ownedServer = Process.Start(psi); }
            catch { return false; }

            for (int i = 0; i < 50; i++)
            {
                if (await PortOpenAsync(8080, 300))
                {
                    // 端口通了还要问一句「你是哪个程序」——刚起来的这一秒也可能是别人抢到的
                    _backendVerified = await IsOurServiceAsync();
                    return _backendVerified;
                }
                await Task.Delay(300);
            }
            return false;
        }

        // ---------------- 置顶开关 ----------------

        /// <summary>
        /// 系统参数里的「置顶」开关：控制窗口与悬浮窗同时置顶 / 同时取消。
        /// 关掉时要把任务栏所有者一并摘掉，否则 owner 链会把浮窗继续压在任务栏之上。
        /// </summary>
        public void SetTopmostEnabled(bool on)
        {
            if (_topmostEnabled == on && Topmost == on) return;
            _topmostEnabled = on;
            Topmost = on;
            if (_paramsWindow != null) _paramsWindow.ApplyTopmost(on);
            if (on)
            {
                AttachToTaskbar();
                KeepTopmost();
            }
            else
            {
                DetachTaskbarOwner();
            }
            ScheduleSave();
        }

        // ---------------- 任务栏层级 ----------------

        /// <summary>
        /// 点「开始」/任务视图时任务栏会把自己抬到超高层，普通 WS_EX_TOPMOST 和
        /// SetWindowPos(HWND_TOPMOST) 都救不回来（实测 250ms 重提完全无效）。
        /// Windows 规定拥有者窗口恒排在所有者之前：把挂件所有者设为 Shell_TrayWnd，
        /// 任务栏激活时就不会盖住浮窗底部那条柱状图。只在启动时挂一次，不等任务栏激活。
        /// </summary>
        private void AttachToTaskbar()
        {
            if (!_topmostEnabled) return;
            IntPtr hwnd = new WindowInteropHelper(this).Handle;
            if (hwnd == IntPtr.Zero) return;
            IntPtr tray = NativeMethods.FindWindow("Shell_TrayWnd", null);
            if (tray == IntPtr.Zero || tray == _taskbarOwner) return;
            if (_originalOwner == IntPtr.Zero)
                _originalOwner = NativeMethods.GetLongPtr(hwnd, NativeMethods.GWLP_HWNDPARENT);
            _taskbarOwner = tray;
            try { NativeMethods.SetLongPtr(hwnd, NativeMethods.GWLP_HWNDPARENT, tray); }
            catch { _taskbarOwner = IntPtr.Zero; }
        }

        /// <summary>资源管理器重启后任务栏句柄会变；先摘掉旧所有者再挂新的，避免挂在失效句柄上。</summary>
        private void EnsureTaskbarOwner()
        {
            if (_quitting || !_topmostEnabled) return;
            if (_taskbarOwner != IntPtr.Zero && NativeMethods.IsWindow(_taskbarOwner) &&
                NativeMethods.FindWindow("Shell_TrayWnd", null) == _taskbarOwner) return;
            IntPtr hwnd = new WindowInteropHelper(this).Handle;
            if (hwnd == IntPtr.Zero) return;
            try
            {
                if (_originalOwner != IntPtr.Zero && _taskbarOwner != IntPtr.Zero)
                    NativeMethods.SetLongPtr(hwnd, NativeMethods.GWLP_HWNDPARENT, _originalOwner);
            }
            catch { }
            _taskbarOwner = IntPtr.Zero;
            AttachToTaskbar();
        }

        private void DetachTaskbarOwner()
        {
            if (_taskbarOwner == IntPtr.Zero) return;
            IntPtr hwnd = new WindowInteropHelper(this).Handle;
            if (hwnd != IntPtr.Zero)
            {
                try { NativeMethods.SetLongPtr(hwnd, NativeMethods.GWLP_HWNDPARENT, _originalOwner); }
                catch { }
            }
            _taskbarOwner = IntPtr.Zero;
        }

        // ---------------- 鼠标穿透（恒开，不随设置切换） ----------------

        /// <summary>
        /// 置顶守护：全屏 / 最大化的游戏等会把普通 topmost 窗口压到下面；
        /// 这里由 _topmostTimer 每 250ms 轻量重提一次 topmost，及时把挂件抬回来。
        /// 任务栏那条另由 AttachToTaskbar() 处理，重提置顶对它无效。
        /// NOMOVE / NOSIZE / NOACTIVATE / NOOWNERZORDER：不挪位置、不改尺寸、不抢焦点、不动 owner 链，
        /// 对已经置顶的窗口基本是空操作，不会引起重绘闪烁。
        /// 注意：真正的「独占全屏（exclusive fullscreen）」绕过 DWM 合成，任何普通置顶窗口都盖不上去，
        /// 这里也救不了——那类游戏只能改成「无边框窗口 / 窗口化全屏」，或者把挂件挪到副屏。
        /// </summary>
        private void KeepTopmost()
        {
            if (!_topmostEnabled) return;
            if (!_userVisible || _mode != "local") return;
            if (!IsVisible || WindowState == WindowState.Minimized) return;
            if (_paramsWindow != null && _paramsWindow.IsVisible) return;   // 参数窗开着，别盖到它头上
            if (_overlay != null && _overlay.IsVisible) return;             // 设置层开着，别盖到它头上
            IntPtr hwnd = new WindowInteropHelper(this).Handle;
            if (hwnd == IntPtr.Zero) return;
            try
            {
                NativeMethods.SetWindowPos(hwnd, NativeMethods.HWND_TOPMOST, 0, 0, 0, 0,
                    NativeMethods.SWP_NOMOVE | NativeMethods.SWP_NOSIZE |
                    NativeMethods.SWP_NOACTIVATE | NativeMethods.SWP_NOOWNERZORDER);
            }
            catch { }
        }

        private void ForcePassThrough()
        {
            IntPtr hwnd = new WindowInteropHelper(this).Handle;
            if (hwnd == IntPtr.Zero) return;
            ApplyStyle(hwnd);
            NativeMethods.EnumWindowProc cb = (child, _) => { ApplyStyle(child); return true; };
            NativeMethods.EnumChildWindows(hwnd, cb, IntPtr.Zero);
            GC.KeepAlive(cb);
        }

        private static void ApplyStyle(IntPtr hwnd)
        {
            try
            {
                IntPtr ex = NativeMethods.GetLongPtr(hwnd, NativeMethods.GWL_EXSTYLE);
                long value = ex.ToInt64();
                if ((value & NativeMethods.WS_EX_TRANSPARENT) != 0) return;   // 已经是穿透态就别惊动 DWM
                NativeMethods.SetLongPtr(hwnd, NativeMethods.GWL_EXSTYLE,
                    new IntPtr(value | NativeMethods.WS_EX_TRANSPARENT));
            }
            catch { }
        }

        // ---------------- 托盘与热键 ----------------

        private void SetupTray()
        {
            _trayMenu = new System.Windows.Forms.ContextMenuStrip();
            // 每次弹出前重建：模式可能被网页改掉，菜单项要跟着变
            _trayMenu.Opening += (_, __) => BuildTrayMenu();
            _tray = new System.Windows.Forms.NotifyIcon
            {
                Icon = LoadAppIcon(),
                Text = "Music Waves",
                Visible = true,
                ContextMenuStrip = _trayMenu
            };
            BuildTrayMenu();
            _tray.MouseDoubleClick += (_, __) =>
            {
                if (_mode == "local") ToggleSettings();
            };
        }

        /// <summary>托盘图标用程序自身的图标（exe 已嵌入 assets/app.ico，取 16x16 那份最清晰）。</summary>
        private static System.Drawing.Icon LoadAppIcon()
        {
            try
            {
                string exe = Environment.ProcessPath;
                if (!string.IsNullOrEmpty(exe))
                {
                    if (NativeMethods.ExtractIconEx(exe, 0, out IntPtr large, out IntPtr small, 1) > 0)
                    {
                        IntPtr use = small != IntPtr.Zero ? small : large;
                        if (use != IntPtr.Zero)
                        {
                            var icon = (System.Drawing.Icon)System.Drawing.Icon.FromHandle(use).Clone();
                            NativeMethods.DestroyIcon(use);
                            if (large != IntPtr.Zero) NativeMethods.DestroyIcon(large);
                            return icon;
                        }
                        if (large != IntPtr.Zero) NativeMethods.DestroyIcon(large);
                    }
                    var assoc = System.Drawing.Icon.ExtractAssociatedIcon(exe);
                    if (assoc != null) return assoc;
                }
            }
            catch { }
            return System.Drawing.SystemIcons.Application;
        }

        /// <summary>
        /// 托盘菜单：模式（二级）→ 显示/隐藏浮窗 → 浮窗调节 → 主题选择（二级）→ 控制面板 → 联动开启 → 退出。
        /// 浮窗显隐/浮窗调节/主题选择/控制面板只在默认模式出现；服务模式只有「查看服务」，接收模式只有「接收设置」。
        /// 联动开关在所有模式都可见，名单入口直接跳系统参数对应区块。
        /// </summary>
        private void BuildTrayMenu()
        {
            if (_trayMenu == null) return;
            _trayMenu.Items.Clear();

            var modeItem = new System.Windows.Forms.ToolStripMenuItem("模式");
            foreach (string key in ModeKeys)
            {
                var item = new System.Windows.Forms.ToolStripMenuItem(ModeLabel(key))
                {
                    Checked = _mode == key,
                    CheckOnClick = false
                };
                string captured = key;
                item.Click += (_, __) => _ = SwitchModeAsync(captured);
                modeItem.DropDownItems.Add(item);
            }
            _trayMenu.Items.Add(modeItem);
            _trayMenu.Items.Add(new System.Windows.Forms.ToolStripSeparator());

            if (_mode == "local")
            {
                _trayMenu.Items.Add(new System.Windows.Forms.ToolStripMenuItem(
                    _userVisible ? "隐藏浮窗" : "显示浮窗", null, (_, __) => SetVisualization(!_userVisible)));
                _trayMenu.Items.Add(new System.Windows.Forms.ToolStripMenuItem(
                    "浮窗调节", null, (_, __) => OpenSettings()));
                _trayMenu.Items.Add(BuildThemeMenu());
                _trayMenu.Items.Add(new System.Windows.Forms.ToolStripMenuItem(
                    "控制面板", null, (_, __) => OpenWebUi("local")));
            }
            else if (_mode == "server")
            {
                _trayMenu.Items.Add(new System.Windows.Forms.ToolStripMenuItem(
                    "查看服务", null, (_, __) => OpenWebUi("server")));
            }
            else if (_mode == "receiver")
            {
                _trayMenu.Items.Add(new System.Windows.Forms.ToolStripMenuItem(
                    "接收设置", null, (_, __) => OpenWebUi("receiver")));
            }

            _trayMenu.Items.Add(new System.Windows.Forms.ToolStripSeparator());
            bool autoOn = AutoLaunchEnabled();
            _trayMenu.Items.Add(new System.Windows.Forms.ToolStripMenuItem(
                "联动开启：" + (autoOn ? "已启用" : "已停用"),
                null, (_, __) => _ = ToggleAutoLaunchAsync(!autoOn)));
            _trayMenu.Items.Add(new System.Windows.Forms.ToolStripMenuItem(
                "联动名单…", null, (_, __) => OpenWebUi("local", false, "sys")));
            _trayMenu.Items.Add(new System.Windows.Forms.ToolStripMenuItem("退出", null, (_, __) => QuitApp()));
            DumpTrayMenu();
        }

        /// <summary>「主题选择」二级菜单：列出 /api/themes 里的全部主题，点一下就切过去。</summary>
        private System.Windows.Forms.ToolStripMenuItem BuildThemeMenu()
        {
            var root = new System.Windows.Forms.ToolStripMenuItem("主题选择");
            if (_themes.Count == 0)
            {
                root.DropDownItems.Add(new System.Windows.Forms.ToolStripMenuItem("（暂无主题）") { Enabled = false });
                return root;
            }
            foreach (var t in _themes)
            {
                var item = new System.Windows.Forms.ToolStripMenuItem(t.Name)
                {
                    Checked = t.Key == _currentThemeKey,
                    CheckOnClick = false
                };
                string key = t.Key, name = t.Name;
                item.Click += (_, __) => _ = ApplyThemeAsync(key, name);
                root.DropDownItems.Add(item);
            }
            return root;
        }

        /// <summary>托盘切主题：驱动页面里那个自绘下拉（写 value + 派发 change），挂件与控制面板一起同步。</summary>
        private async Task ApplyThemeAsync(string key, string name)
        {
            _currentThemeKey = key;
            string script = ThemeScript(key);
            await ExecuteScriptAsync(script);
            _paramsWindow?.ExecuteScript(script);
            BuildTrayMenu();
        }

        private static string ThemeScript(string key)
        {
            // 走页面自己的 change 处理：applyThemePreset → 装插件、灌参数、落 localStorage
            return "(function(){var s=document.getElementById('themePreset');if(!s)return 'no';"
                 + "s.value=" + JsonSerializer.Serialize(key) + ";"
                 + "s.dispatchEvent(new Event('change'));return s.value})()";
        }

        /// <summary>拉主题清单（5s 节流）。托盘菜单只读缓存，避免每次 Opening 都等网络。</summary>
        private async Task RefreshThemesAsync(bool force = false)
        {
            if (!force && DateTime.Now - _themesAt < TimeSpan.FromSeconds(5)) return;
            string json = await GetStringAsync("/api/themes");
            if (string.IsNullOrEmpty(json)) { _themesAt = DateTime.Now.AddSeconds(-3); return; }   // 服务还没起来，3s 后重试
            var list = new System.Collections.Generic.List<(string Key, string Name)>();
            try
            {
                using var doc = JsonDocument.Parse(json);
                if (!doc.RootElement.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array) return;
                foreach (var it in items.EnumerateArray())
                {
                    string file = it.TryGetProperty("file", out var f) ? f.GetString() : null;
                    if (string.IsNullOrEmpty(file)) continue;
                    bool custom = it.TryGetProperty("scope", out var sc) && sc.GetString() == "custom";
                    list.Add(((custom ? "c:" : "b:") + file, ThemeNameOf(it, file)));
                }
            }
            catch { return; }
            if (list.Count == 0) return;
            bool changed = list.Count != _themes.Count;
            if (!changed)
                for (int i = 0; i < list.Count; i++)
                    if (!list[i].Equals(_themes[i])) { changed = true; break; }
            _themes.Clear();
            _themes.AddRange(list);
            _themesAt = DateTime.Now;
            if (changed && _trayMenu != null && !_trayMenu.Visible) BuildTrayMenu();   // 菜单正开着就别重建，会把它关掉
        }

        /// <summary>显示名取主题文件里的 name，坏了退回文件名去后缀。</summary>
        private static string ThemeNameOf(JsonElement it, string file)
        {
            try
            {
                if (it.TryGetProperty("theme", out var t) && t.ValueKind == JsonValueKind.String)
                {
                    using var inner = JsonDocument.Parse(t.GetString());
                    if (inner.RootElement.TryGetProperty("name", out var n))
                    {
                        string s = n.GetString();
                        if (!string.IsNullOrWhiteSpace(s)) return s.Trim();
                    }
                }
            }
            catch { }
            foreach (string ext in new[] { ".mwtheme", ".json" })
                if (file.EndsWith(ext, StringComparison.OrdinalIgnoreCase))
                    return file.Substring(0, file.Length - ext.Length);
            return file;
        }

        /// <summary>页面里从下拉换了主题时，托盘勾选要跟上（5s 节流）。</summary>
        private async Task SyncCurrentThemeAsync()
        {
            if (_mode != "local" || DateTime.Now - _themeSyncAt < TimeSpan.FromSeconds(5)) return;
            _themeSyncAt = DateTime.Now;
            string key = await EvalScriptAsync("(function(){var s=document.getElementById('themePreset');return s?s.value:''})()");
            if (string.IsNullOrEmpty(key) || key == _currentThemeKey) return;
            _currentThemeKey = key;
            if (_trayMenu != null && !_trayMenu.Visible) BuildTrayMenu();
        }

        /// <summary>要返回值的 ExecuteScript（ExecuteScriptAsync 给的是 JSON 字面量）。</summary>
        private async Task<string> EvalScriptAsync(string script)
        {
            try
            {
                if (Browser.CoreWebView2 == null) return "";
                string raw = await Browser.CoreWebView2.ExecuteScriptAsync(script);
                if (string.IsNullOrEmpty(raw) || raw == "null") return "";
                return JsonSerializer.Deserialize<string>(raw) ?? "";
            }
            catch { return ""; }
        }

        /// <summary>调试用：设 WZ_DUMP_MENU=路径 可以把当前托盘菜单结构导出成文本，正常启动无副作用。</summary>
        private void DumpTrayMenu()
        {
            string path = Environment.GetEnvironmentVariable("WZ_DUMP_MENU");
            if (string.IsNullOrEmpty(path) || _trayMenu == null) return;
            var sb = new System.Text.StringBuilder();
            sb.AppendLine("mode=" + _mode + " visible=" + _userVisible + " userWant=" + _userVisible);
            foreach (System.Windows.Forms.ToolStripItem item in _trayMenu.Items)
            {
                if (item is System.Windows.Forms.ToolStripMenuItem mi)
                {
                    sb.AppendLine((mi.Checked ? "[x] " : "[ ] ") + mi.Text);
                    foreach (System.Windows.Forms.ToolStripItem sub in mi.DropDownItems)
                    {
                        if (sub is System.Windows.Forms.ToolStripMenuItem sm)
                            sb.AppendLine("    " + (sm.Checked ? "[x] " : "[ ] ") + sm.Text);
                    }
                }
                else sb.AppendLine("----");
            }
            try { File.WriteAllText(path, sb.ToString()); } catch { }
        }

        /// <summary>彻底退出：先请服务自己收尾（会清采集、关端口），再关挂件窗口。</summary>
        private async void QuitApp()
        {
            if (_quitting) return;
            _quitting = true;
            await PostJsonAsync("/api/quit", "{}");
            for (int i = 0; i < 12; i++)          // 最多等 1.2s，让服务把临时目录也清干净
            {
                if (!await PortOpenAsync(8080, 150)) break;
                await Task.Delay(100);
            }
            KillOwnedServer();
            Close();
        }

        private void RegisterHotkeys()
        {
            if (_source == null) return;
            IntPtr h = _source.Handle;
            uint mod = NativeMethods.MOD_CONTROL | NativeMethods.MOD_ALT | NativeMethods.MOD_SHIFT;
            NativeMethods.RegisterHotKey(h, 1, mod, 'W');   // 设置层开关
            NativeMethods.RegisterHotKey(h, 2, mod, 'O');   // 透明度 -10%
            NativeMethods.RegisterHotKey(h, 3, mod, 'P');   // 透明度 +10%
        }

        private void UnregisterHotkeys()
        {
            if (_source == null) return;
            for (int i = 1; i <= 3; i++) NativeMethods.UnregisterHotKey(_source.Handle, i);
        }

        private IntPtr WndProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
        {
            if (msg == NativeMethods.WM_APP_SHOW)
            {
                // 第二个实例被启动（用户又双击了一次）：把挂件叫出来
                SetVisualization(true);
                handled = true;
                return IntPtr.Zero;
            }
            if (msg == NativeMethods.WM_ACTIVATEAPP)
            {
                // 失焦瞬间（点开始菜单 / 任务视图 / Alt+Tab）立即重提一次，
                // 250ms 定时守护兜底；不设置 handled，WPF 仍照常处理该消息。
                if (wParam == IntPtr.Zero) KeepTopmost();
                return IntPtr.Zero;
            }
            if (msg == NativeMethods.WM_HOTKEY)
            {
                switch (wParam.ToInt32())
                {
                    case 1: ToggleSettings(); break;
                    case 2: SetOpacity(_settings.Opacity - 10); break;
                    case 3: SetOpacity(_settings.Opacity + 10); break;
                }
                handled = true;
            }
            return IntPtr.Zero;
        }
    }
}
