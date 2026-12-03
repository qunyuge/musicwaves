using System;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Shell;
using Microsoft.Web.WebView2.Core;

namespace WaveWidget
{
    public partial class ParamsWindow : Window
    {
        // 只在控制面板这份 WebView2 里跑：把网页底图透明化，交给 WPF 窗口渐变统一画，
        // 这样 WebView2 四周 8px 命中带和内容区是同一片背景，不会有"边框"感。
        // #stage 的 background 透明不影响子元素 .glow 光晕，也不改 canvas 波形。
        // 网页 applyTheme()/切主题会重设背景，用 MutationObserver 盯住 style 变化立刻清回去。
        private const string TransparentBgScript = @"
(function(){
  function clearBg(){
    document.documentElement.style.background='transparent';
    if(document.body) document.body.style.background='transparent';
    var s=document.getElementById('stage');if(s) s.style.background='transparent';
  }
  var armed=false;
  function watch(){
    if(armed) return; armed=true;
    function attach(el){
      if(!el || el.__wzBgWatched) return; el.__wzBgWatched=true;
      new MutationObserver(clearBg).observe(el,{attributes:true,attributeFilter:['style']});
    }
    attach(document.body); attach(document.getElementById('stage'));
    clearBg();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',watch);
  else watch();
})()";

        private readonly CoreWebView2Environment _env;
        private string _pendingUrl;

        // 打不开页面时的兜底层：自动重试几次，同时可以喊宿主确认/拉起音频服务。
        private System.Windows.Threading.DispatcherTimer _retryTimer;
        private int _retryCount;
        private const int MaxAutoRetry = 6;
        public Func<System.Threading.Tasks.Task<bool>> EnsureBackend;

        /// <summary>系统参数里的「置顶」开关变化：true=控制窗口与悬浮窗都置顶。</summary>
        public Action<bool> TopmostChanged;
        public void ApplyTopmost(bool on) => Topmost = on;

        // 网页里点「全屏」只让元素铺满 WebView 视口，窗口本身不动 —— 宿主必须自己把窗口铺满屏幕。
        private bool _inFullScreen;
        private WindowState _prevState;
        private WindowStyle _prevStyle;
        private ResizeMode _prevResize;
        private double _prevLeft, _prevTop, _prevWidth, _prevHeight;
        private GridLength _prevTitleHeight;
        private Thickness _prevResizeBorder;

        public ParamsWindow(CoreWebView2Environment env)
        {
            _env = env;
            InitializeComponent();
            Loaded += OnLoaded;
        }

        protected override void OnSourceInitialized(EventArgs e)
        {
            base.OnSourceInitialized(e);
            _prevTitleHeight = TitleRow.Height;
            var chrome = WindowChrome.GetWindowChrome(this);
            if (chrome != null) _prevResizeBorder = chrome.ResizeBorderThickness;
            // Win11 让 DWM 给无边框窗口也画圆角（含 WebView2 子 HWND 的合成裁剪）。
            try
            {
                IntPtr hwnd = new WindowInteropHelper(this).Handle;
                int round = NativeMethods.DWMWCP_ROUND;
                NativeMethods.DwmSetWindowAttribute(hwnd,
                    NativeMethods.DWMWA_WINDOW_CORNER_PREFERENCE, ref round, sizeof(int));
            }
            catch { }
            ApplyTitleBarDark(true);   // 默认深色；页面加载后会立刻推来实际明暗
        }

        private void MinBtn_Click(object sender, RoutedEventArgs e) => WindowState = WindowState.Minimized;

        private void MaxBtn_Click(object sender, RoutedEventArgs e)
        {
            WindowState = WindowState == WindowState.Maximized ? WindowState.Normal : WindowState.Maximized;
        }

        private void CloseBtn_Click(object sender, RoutedEventArgs e) => Close();

        // ---------------- 标题栏跟随面板明暗 ----------------

        /// <summary>自绘标题栏与窗口底色跟随页面明暗。</summary>
        private void ApplyTitleBarDark(bool dark)
        {
            // 深色对齐 .stage 渐变起点 #11152a；浅色对齐 body #eef3fb。
            Color bar = dark ? Color.FromRgb(0x11, 0x15, 0x2a) : Color.FromRgb(0xee, 0xf3, 0xfb);
            Color ink = dark ? Color.FromRgb(0xc8, 0xcd, 0xdd) : Color.FromRgb(0x1b, 0x23, 0x38);
            TitleBar.Background = new SolidColorBrush(bar);
            // WebView2 四周留的 8px 命中带底色：深色用和 .stage 同款渐变，看起来是网页延伸而非边框。
            Background = (Brush)Resources[dark ? "DarkWindowBg" : "LightWindowBg"];
            TitleText.Foreground = new SolidColorBrush(ink);
            foreach (var btn in new[] { MinBtn, MaxBtn, CloseBtn }) btn.Foreground = new SolidColorBrush(ink);
            // 兜底层跟着同一个明暗走（它出现时页面还没加载，收不到网页推来的 tone）
            FallbackTitle.Foreground = new SolidColorBrush(dark ? Color.FromRgb(0xe6, 0xea, 0xf6) : Color.FromRgb(0x1b, 0x23, 0x38));
            FallbackDetail.Foreground = new SolidColorBrush(dark ? Color.FromRgb(0xa8, 0xb0, 0xc8) : Color.FromRgb(0x5a, 0x66, 0x84));
            FallbackHint.Foreground = new SolidColorBrush(dark ? Color.FromRgb(0x89, 0x92, 0xad) : Color.FromRgb(0x6b, 0x76, 0x95));
            FallbackIcon.Foreground = new SolidColorBrush(dark ? Color.FromRgb(0x8f, 0xa0, 0xc8) : Color.FromRgb(0x6b, 0x76, 0x95));

            try
            {
                IntPtr hwnd = new WindowInteropHelper(this).Handle;
                if (hwnd != IntPtr.Zero)
                {
                    int value = dark ? 1 : 0;
                    NativeMethods.DwmSetWindowAttribute(hwnd,
                        NativeMethods.DWMWA_USE_IMMERSIVE_DARK_MODE, ref value, sizeof(int));
                }
            }
            catch { }
        }

        /// <summary>
        /// 页面推来的字符串消息："wave-tone:light|dark" 调标题栏明暗；
        /// "wave-topmost:on|off" 同时切控制窗口与悬浮窗的置顶（同一进程，直接回调 MainWindow）。
        /// </summary>
        private void OnWebMessageReceived(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string msg;
            try { msg = e.TryGetWebMessageAsString(); }
            catch (InvalidOperationException) { return; }   // 非字符串消息
            if (string.IsNullOrEmpty(msg)) return;
            if (msg.StartsWith("wave-tone:", StringComparison.Ordinal))
            {
                bool light = string.Equals(msg.Substring("wave-tone:".Length), "light", StringComparison.OrdinalIgnoreCase);
                ApplyTitleBarDark(!light);
                return;
            }
            if (msg.StartsWith("wave-topmost:", StringComparison.Ordinal))
            {
                bool on = !string.Equals(msg.Substring("wave-topmost:".Length), "off", StringComparison.OrdinalIgnoreCase);
                TopmostChanged?.Invoke(on);
            }
        }

        /// <summary>导航到指定参数页。mode 由调用方拼进 URL，页面据此直接进对应面板。</summary>
        public void NavigateTo(string url)
        {
            _pendingUrl = url;
            if (Browser.CoreWebView2 != null)
            {
                Browser.CoreWebView2.Navigate(url);
            }
        }

        // ---------------- 打不开页面时的兜底 ----------------

        private void OnNavigationCompleted(object sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            // 注意：HTTP 404 时 WebView2 的 IsSuccess 也是 false，HttpStatusCode 才有用；
            // 反过来 about:blank 这类没有 HTTP 状态的导航是 IsSuccess=true + 0。
            bool httpError = e.HttpStatusCode >= 400;
            if (e.IsSuccess && !httpError)
            {
                HideFallback();
                return;
            }
            // 具体原因只对开发者有意义，界面上统一给一句「重启软件」，不暴露状态码与端口。
            ShowFallback();
        }

        private void ShowFallback()
        {
            Browser.Visibility = Visibility.Hidden;      // 别让浏览器自带的错误页露出来
            Fallback.Visibility = Visibility.Visible;
            if (_retryTimer == null)
            {
                _retryTimer = new System.Windows.Threading.DispatcherTimer
                {
                    Interval = TimeSpan.FromMilliseconds(2500)
                };
                _retryTimer.Tick += (_, __) => _ = RetryOnceAsync();
            }
            // 首次失败才开始重试；重试中的再次失败不要重置计数，否则永远退不出去
            if (_retryCount == 0)
            {
                FallbackHint.Text = "正在重新连接…";
                _retryTimer.Start();
            }
            else if (_retryCount >= MaxAutoRetry)
            {
                _retryTimer.Stop();
                FallbackHint.Text = "仍未恢复，请关闭本软件后重新打开。";
            }
        }

        private void HideFallback()
        {
            if (_retryTimer != null) _retryTimer.Stop();
            _retryCount = 0;
            Fallback.Visibility = Visibility.Collapsed;
            Browser.Visibility = Visibility.Visible;
        }

        private async System.Threading.Tasks.Task RetryOnceAsync()
        {
            if (_retryTimer != null && _retryTimer.IsEnabled && _retryCount >= MaxAutoRetry)
            {
                _retryTimer.Stop();
                FallbackHint.Text = "仍未恢复，请关闭本软件后重新打开。";
                return;
            }
            _retryCount++;
            FallbackHint.Text = "正在重新连接…";
            if (EnsureBackend != null)
            {
                try { await EnsureBackend(); } catch { }
            }
            if (Browser.CoreWebView2 == null) return;
            Browser.CoreWebView2.Navigate(_pendingUrl ?? "http://127.0.0.1:8080/webapp/?embed=1");
        }

        private void RetryBtn_Click(object sender, RoutedEventArgs e)
        {
            _retryCount = 0;
            if (_retryTimer != null && !_retryTimer.IsEnabled) _retryTimer.Start();
            _ = RetryOnceAsync();
        }

        /// <summary>托盘切主题时用：参数窗是另一份 WebView2，得单独注入一次同样的脚本。</summary>
        public void ExecuteScript(string script)
        {
            try
            {
                if (Browser.CoreWebView2 != null) _ = Browser.CoreWebView2.ExecuteScriptAsync(script);
            }
            catch { }
        }

        /// <summary>按存档恢复位置尺寸；没有存档就保留 XAML 的 CenterScreen。</summary>
        public void RestoreGeometry(double x, double y, double width, double height, int state)
        {
            if (width <= 0 || height <= 0) return;   // 0 = 还没存过

            double vsLeft = SystemParameters.VirtualScreenLeft;
            double vsTop = SystemParameters.VirtualScreenTop;
            double vw = Math.Max(320, SystemParameters.VirtualScreenWidth);
            double vh = Math.Max(240, SystemParameters.VirtualScreenHeight);
            width = Math.Min(width, vw);
            height = Math.Min(height, vh);
            // 至少留 100 DIP 在虚拟屏内，避免显示器拔掉后窗口跑到看不见的地方。
            x = Math.Max(vsLeft - width + 100, Math.Min(x, vsLeft + vw - 100));
            y = Math.Max(vsTop, Math.Min(y, vsTop + vh - 60));

            WindowStartupLocation = WindowStartupLocation.Manual;
            Left = x;
            Top = y;
            Width = width;
            Height = height;
            // 最小化不恢复：下次打开必须是个能直接用的窗口。
            if (state == 2) WindowState = WindowState.Maximized;
        }

        /// <summary>关闭前写回几何；网页还处于全屏时，保存进入全屏前的普通窗口尺寸。</summary>
        public void StoreGeometry(MainWindow.WidgetSettings settings)
        {
            if (settings == null) return;
            double x, y, w, h;
            WindowState state;
            if (_inFullScreen)
            {
                x = _prevLeft; y = _prevTop; w = _prevWidth; h = _prevHeight; state = _prevState;
            }
            else if (WindowState == WindowState.Normal)
            {
                x = Left; y = Top; w = Width; h = Height; state = WindowState.Normal;
            }
            else
            {
                var r = RestoreBounds;
                x = r.Left; y = r.Top; w = r.Width; h = r.Height; state = WindowState;
            }
            if (w <= 0 || h <= 0) return;
            if (state == WindowState.Minimized) state = WindowState.Normal;
            settings.ParamsX = x;
            settings.ParamsY = y;
            settings.ParamsWidth = w;
            settings.ParamsHeight = h;
            settings.ParamsWindowState = (int)state;
        }

        private async void OnLoaded(object sender, RoutedEventArgs e)
        {
            try
            {
                await Browser.EnsureCoreWebView2Async(_env);
                // 控制面板是应用界面，不是浏览器：禁掉 WebView2 自带的右键菜单
                // （「将图像另存为 / 复制图像 / 检查」等），避免误触和系统菜单露出来。
                Browser.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
                Browser.CoreWebView2.ContainsFullScreenElementChanged += OnFullScreenChanged;
                Browser.CoreWebView2.WebMessageReceived += OnWebMessageReceived;
                // HTTP 4xx/5xx 与连接失败都走兜底层，别把「404」这种页面直接摆给用户
                Browser.NavigationCompleted += OnNavigationCompleted;
                // WebView2 底色透明：让 WPF 窗口渐变成为唯一底图，边缘命中带与网页内容连成一片。
                // 反射取 controller（WPF 封装未公开该属性），与浮窗 MainWindow 的处理一致。
                var controllerField = typeof(Microsoft.Web.WebView2.Wpf.WebView2)
                    .GetField("_controller", BindingFlags.NonPublic | BindingFlags.Instance);
                if (controllerField?.GetValue(Browser) is CoreWebView2Controller controller)
                    controller.DefaultBackgroundColor = System.Drawing.Color.FromArgb(0, 0, 0, 0);
                // 文档创建时注入：早于页面脚本，MutationObserver 能拦住 applyTheme 重设的底图。
                await Browser.CoreWebView2.AddScriptToExecuteOnDocumentCreatedAsync(TransparentBgScript);
                // embed=1：嵌入场景下媒体条/控制条一律自动淡出（不再因为鼠标压住就常驻）
                Browser.CoreWebView2.Navigate(_pendingUrl ?? "http://127.0.0.1:8080/webapp/?embed=1");
            }
            catch (Exception ex)
            {
                MessageBox.Show("参数界面打开失败：" + ex.Message, "律动",
                    MessageBoxButton.OK, MessageBoxImage.Warning);
            }
        }

        private void OnFullScreenChanged(object sender, object e)
        {
            bool want = Browser.CoreWebView2 != null && Browser.CoreWebView2.ContainsFullScreenElement;
            if (want == _inFullScreen) return;
            _inFullScreen = want;
            if (want) EnterFullScreen();
            else ExitFullScreen();
        }

        /// <summary>把窗口铺满所在显示器（连同任务栏一起盖住），Esc 由网页自己退出全屏。</summary>
        private void EnterFullScreen()
        {
            _prevState = WindowState;
            _prevStyle = WindowStyle;
            _prevResize = ResizeMode;
            _prevTitleHeight = TitleRow.Height;
            var chrome = WindowChrome.GetWindowChrome(this);
            if (chrome != null) _prevResizeBorder = chrome.ResizeBorderThickness;
            // 最大化时 Left/Top/Width/Height 不是用户设定的普通尺寸，取 RestoreBounds。
            var normal = WindowState == WindowState.Normal
                ? new Rect(Left, Top, Width, Height)
                : RestoreBounds;
            _prevLeft = normal.Left;
            _prevTop = normal.Top;
            _prevWidth = normal.Width;
            _prevHeight = normal.Height;

            // 最大化状态下改尺寸会被忽略，先回到 Normal
            if (WindowState != WindowState.Normal) WindowState = WindowState.Normal;
            WindowStyle = WindowStyle.None;
            ResizeMode = ResizeMode.NoResize;
            TitleRow.Height = new GridLength(0);   // 全屏不留自绘标题栏
            Browser.Margin = new Thickness(0);     // 全屏铺满，不留命中带
            if (chrome != null) chrome.ResizeBorderThickness = new Thickness(0);

            IntPtr hwnd = new WindowInteropHelper(this).Handle;
            var mi = new NativeMethods.MONITORINFO
            {
                cbSize = Marshal.SizeOf(typeof(NativeMethods.MONITORINFO))
            };
            IntPtr mon = NativeMethods.MonitorFromWindow(hwnd, NativeMethods.MONITOR_DEFAULTTONEAREST);
            if (!NativeMethods.GetMonitorInfo(mon, ref mi)) return;

            int w = mi.rcMonitor.Right - mi.rcMonitor.Left;
            int h = mi.rcMonitor.Bottom - mi.rcMonitor.Top;

            // WPF 的 Left/Top/Width/Height 是 DIP，高 DPI 下要按缩放折算，否则盖不满
            var src = PresentationSource.FromVisual(this);
            double sx = src?.CompositionTarget?.TransformToDevice.M11 ?? 1.0;
            double sy = src?.CompositionTarget?.TransformToDevice.M22 ?? 1.0;
            if (sx <= 0) sx = 1.0;
            if (sy <= 0) sy = 1.0;
            Left = mi.rcMonitor.Left / sx;
            Top = mi.rcMonitor.Top / sy;
            Width = w / sx;
            Height = h / sy;

            // 兜底：DIP 折算有误差时直接按物理像素压一遍
            NativeMethods.SetWindowPos(hwnd, IntPtr.Zero, mi.rcMonitor.Left, mi.rcMonitor.Top, w, h,
                NativeMethods.SWP_NOZORDER | NativeMethods.SWP_NOACTIVATE | NativeMethods.SWP_FRAMECHANGED);
        }

        private void ExitFullScreen()
        {
            WindowStyle = _prevStyle;
            ResizeMode = _prevResize;
            TitleRow.Height = _prevTitleHeight;   // 恢复自绘标题栏
            Browser.Margin = new Thickness(8, 0, 8, 8);   // 恢复命中带
            var chrome = WindowChrome.GetWindowChrome(this);
            if (chrome != null) chrome.ResizeBorderThickness = _prevResizeBorder;
            Left = _prevLeft;
            Top = _prevTop;
            Width = _prevWidth;
            Height = _prevHeight;
            WindowState = _prevState;
        }
    }
}
