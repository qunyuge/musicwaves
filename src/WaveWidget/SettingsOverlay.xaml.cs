using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;

namespace WaveWidget
{
    /// <summary>
    /// 覆盖在可视化区域上的设置层：整块可拖动、右下角可缩放，顶部只有透明度调节。
    /// 之所以单独开一个窗口，是因为 WebView2 是原生子 HWND，WPF 元素无法叠在它上面交互。
    /// </summary>
    public partial class SettingsOverlay : Window
    {
        private readonly MainWindow _main;
        private bool _loading = true;

        private bool _resizing;
        private Point _resizeStart;
        private double _resizeW, _resizeH;

        public SettingsOverlay(MainWindow main)
        {
            _main = main;
            InitializeComponent();
            Loaded += (_, __) => { _loading = false; };
        }

        public void LoadFrom(MainWindow.WidgetSettings s)
        {
            _loading = true;
            OpacitySlider.Value = Math.Max(OpacitySlider.Minimum, Math.Min(OpacitySlider.Maximum, s.Opacity));
            OpacityLabel.Text = (int)Math.Round(OpacitySlider.Value) + "%";
            _loading = false;
        }

        public void ApplyBounds(double x, double y, double w, double h)
        {
            Left = x;
            Top = y;
            Width = Math.Max(320, w);
            Height = Math.Max(200, h);
        }

        // ---------------- 伴随主窗口移动 / 缩放 ----------------

        protected override void OnLocationChanged(EventArgs e)
        {
            base.OnLocationChanged(e);
            _main.FollowOverlay(Left, Top, Width, Height);
        }

        protected override void OnRenderSizeChanged(SizeChangedInfo info)
        {
            base.OnRenderSizeChanged(info);
            _main.FollowOverlay(Left, Top, Width, Height);
            // 胶囊条必须塞得进窗口：按钮 + 百分比 + 间距大约占 200px，剩下的都给人滑杆
            if (OpacitySlider != null)
                OpacitySlider.Width = Math.Max(50, Math.Min(150, info.NewSize.Width - 215));
        }

        // ---------------- 拖动 ----------------

        private void DragSurface_MouseLeftButtonDown(object sender, MouseButtonEventArgs e)
        {
            if (e.ButtonState != MouseButtonState.Pressed) return;
            try { DragMove(); } catch { }
            e.Handled = true;
        }

        // ---------------- 缩放 ----------------

        private void Grip_MouseLeftButtonDown(object sender, MouseButtonEventArgs e)
        {
            _resizing = true;
            _resizeStart = e.GetPosition(this);
            _resizeW = ActualWidth;
            _resizeH = ActualHeight;
            Grip.CaptureMouse();
            e.Handled = true;
        }

        private void Grip_MouseMove(object sender, MouseEventArgs e)
        {
            if (!_resizing) return;
            var p = e.GetPosition(this);
            Width = Math.Max(320, _resizeW + (p.X - _resizeStart.X));
            Height = Math.Max(200, _resizeH + (p.Y - _resizeStart.Y));
        }

        private void Grip_MouseLeftButtonUp(object sender, MouseButtonEventArgs e)
        {
            if (!_resizing) return;
            _resizing = false;
            Grip.ReleaseMouseCapture();
            e.Handled = true;
        }

        // ---------------- 控件 ----------------

        private void OpacitySlider_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
        {
            if (OpacityLabel != null) OpacityLabel.Text = (int)Math.Round(e.NewValue) + "%";
            if (_loading) return;   // 初始化时 Slider 会先落到 Minimum，别当成用户调低
            _main.SetOpacity((int)Math.Round(e.NewValue));
        }

        private void MinusBtn_Click(object sender, RoutedEventArgs e) =>
            OpacitySlider.Value = Math.Max(OpacitySlider.Minimum, OpacitySlider.Value - 10);

        private void PlusBtn_Click(object sender, RoutedEventArgs e) =>
            OpacitySlider.Value = Math.Min(OpacitySlider.Maximum, OpacitySlider.Value + 10);

        private void CloseBtn_Click(object sender, RoutedEventArgs e) => _main.CloseSettings();

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            if (e.Key == Key.Escape) _main.CloseSettings();
        }
    }
}
