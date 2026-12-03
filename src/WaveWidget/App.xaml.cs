using System;
using System.Threading;
using System.Windows;

namespace WaveWidget
{
    public partial class App : Application
    {
        // 单实例：服务也会主动拉起挂件，没有这把锁就会出现两个挂件抢同一个 WebView2 配置目录。
        private Mutex _instanceMutex;

        protected override void OnStartup(StartupEventArgs e)
        {
            // WebView2 只在进程首次初始化时读这个环境变量，透明底色必须在创建控制器之前设好。
            Environment.SetEnvironmentVariable("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "0x00000000");
            base.OnStartup(e);

            _instanceMutex = new Mutex(true, @"Local\MusicWaves.WaveWidget", out bool created);
            if (!created)
            {
                // 已有实例在跑：把挂件叫出来就够了，本进程直接退出
                IntPtr hwnd = NativeMethods.FindWindow(null, "Music Waves 挂件");
                if (hwnd != IntPtr.Zero) NativeMethods.PostMessage(hwnd, NativeMethods.WM_APP_SHOW, IntPtr.Zero, IntPtr.Zero);
                _instanceMutex.Dispose();
                _instanceMutex = null;
                Shutdown();
                return;
            }

            // App.xaml 不设 StartupUri：这里显式创建并显示挂件主窗口。
            var window = new MainWindow();
            MainWindow = window;
            window.Show();
        }

        protected override void OnExit(ExitEventArgs e)
        {
            try { _instanceMutex?.ReleaseMutex(); } catch { }
            _instanceMutex?.Dispose();
            _instanceMutex = null;
            base.OnExit(e);
        }
    }
}
