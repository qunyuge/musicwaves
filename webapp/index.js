(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  // 统一风格弹窗：替代 window.alert / confirm / prompt，避免各端原生弹窗样式不一致
  function showDialog(opts){
    return new Promise(resolve => {
      const mask = $('waveModal'), title = $('waveModalTitle'), msg = $('waveModalMsg');
      const input = $('waveModalInput'), ok = $('waveModalOk'), cancel = $('waveModalCancel');
      const hasInput = !!opts.input;
      const cancelValue = hasInput ? null : (opts.cancel ? false : true);
      title.textContent = opts.title || '提示';
      msg.textContent = opts.message || '';
      input.hidden = !hasInput;
      input.value = hasInput ? (opts.value || '') : '';
      ok.textContent = opts.okText || '确定';
      cancel.textContent = opts.cancelText || '取消';
      cancel.hidden = !opts.cancel;
      mask.classList.add('show');
      setTimeout(() => { if (hasInput){ input.focus(); input.select(); } else ok.focus(); }, 0);
      function cleanup(){
        mask.classList.remove('show');
        ok.onclick = cancel.onclick = mask.onclick = null;
        document.removeEventListener('keydown', onKey, true);
      }
      function done(v){ cleanup(); resolve(v); }
      ok.onclick = () => done(hasInput ? input.value : true);
      cancel.onclick = () => done(cancelValue);
      mask.onclick = e => { if (e.target === mask) done(cancelValue); };
      function onKey(e){
        if (e.key === 'Escape'){ e.preventDefault(); done(cancelValue); }
        else if (e.key === 'Enter'){ e.preventDefault(); done(hasInput ? input.value : true); }
      }
      document.addEventListener('keydown', onKey, true);
    });
  }
  const ui = {
    alert: (message, title) => showDialog({ title: title || '提示', message, cancel:false, okText:'知道了' }),
    confirm: (message, title) => showDialog({ title: title || '确认', message, cancel:true, okText:'确定', cancelText:'取消' }),
    prompt: (message, value, title) => showDialog({ title: title || '输入', message, input:true, value:value || '', cancel:true, okText:'确定', cancelText:'取消' })
  };
  const THEMES = {
    neon: {
      colors:['#ff5ac8','#8b6bff','#25d7f5'], hue:[188,150], sat:92, lit:58, glow:'90,120,255',
      bg:'radial-gradient(1100px 520px at 50% 115%,rgba(64,86,220,.28),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(0,184,217,.14),transparent 70%),linear-gradient(160deg,#11152a 0%,#0b0e1c 60%,#080a14 100%)',
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(255,120,210,.16),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(70,200,255,.16),transparent 70%),linear-gradient(160deg,#fdf7ff 0%,#f4f1ff 60%,#ecf7ff 100%)'
    },
    mint: {
      colors:['#8ef0c8','#4fd1c5','#b2f5ea'], hue:[145,55], sat:68, lit:66, glow:'70,200,170',
      bg:'radial-gradient(1100px 520px at 50% 115%,rgba(56,190,160,.24),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(120,230,200,.12),transparent 70%),linear-gradient(160deg,#0f2020 0%,#0a1718 60%,#070f11 100%)',
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(70,205,170,.20),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(150,240,215,.20),transparent 70%),linear-gradient(160deg,#f5fffc 0%,#ecfaf4 60%,#e2f6ef 100%)'
    },
    peach: {
      colors:['#ffb3a7','#ff8fab','#ffd6a5'], hue:[345,50], sat:85, lit:72, glow:'255,150,140',
      bg:'radial-gradient(1100px 520px at 50% 115%,rgba(235,140,145,.22),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(255,190,160,.10),transparent 70%),linear-gradient(160deg,#24151c 0%,#170e14 60%,#0d090d 100%)',
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(255,150,150,.18),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(255,205,170,.18),transparent 70%),linear-gradient(160deg,#fff8f5 0%,#fff2ef 60%,#ffeae4 100%)'
    },
    lemon: {
      colors:['#f9f871','#d9f99d','#a3e635'], hue:[65,55], sat:82, lit:68, glow:'210,230,110',
      bg:'radial-gradient(1100px 520px at 50% 115%,rgba(200,220,100,.20),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(240,245,160,.10),transparent 70%),linear-gradient(160deg,#1c2114 0%,#12170e 60%,#0a0d08 100%)',
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(215,230,110,.20),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(250,250,180,.22),transparent 70%),linear-gradient(160deg,#fffef5 0%,#fdfbe7 60%,#f7f5d6 100%)'
    },
    sky: {
      colors:['#a1c4fd','#7bdff2','#c2e9fb'], hue:[190,55], sat:78, lit:70, glow:'120,180,255',
      bg:'radial-gradient(1100px 520px at 50% 115%,rgba(80,150,240,.24),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(150,220,255,.12),transparent 70%),linear-gradient(160deg,#101c2c 0%,#0a1420 60%,#070d16 100%)',
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(90,160,255,.22),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(160,215,255,.26),transparent 70%),linear-gradient(160deg,#f6fbff 0%,#eaf4ff 60%,#dbeaff 100%)'
    },
    lavender: {
      colors:['#c3aed6','#a7a1e6','#e0c3fc'], hue:[250,60], sat:70, lit:74, glow:'170,140,240',
      bg:'radial-gradient(1100px 520px at 50% 115%,rgba(150,120,230,.24),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(200,170,255,.10),transparent 70%),linear-gradient(160deg,#1b1630 0%,#120e20 60%,#0a0813 100%)',
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(165,140,240,.18),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(210,185,255,.18),transparent 70%),linear-gradient(160deg,#faf8ff 0%,#f3efff 60%,#ebe5ff 100%)'
    },
    matcha: {
      colors:['#d9f99d','#a3e635','#6ee7b7'], hue:[90,55], sat:76, lit:66, glow:'160,210,110',
      bg:'radial-gradient(1100px 520px at 50% 115%,rgba(150,190,90,.22),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(200,230,150,.10),transparent 70%),linear-gradient(160deg,#182017 0%,#0f160e 60%,#080c07 100%)',
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(160,200,90,.20),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(215,240,160,.20),transparent 70%),linear-gradient(160deg,#fbfdf5 0%,#f2f9e6 60%,#e8f4d8 100%)'
    },
    // 流光：动态主题，颜色在下面 7 个静态主题间循环插值。bg 固定深空底，不做每帧全屏渐变重绘。
    flow: {
      colors:['#ff5ac8','#8b6bff','#25d7f5'], hue:[188,150], sat:88, lit:62, glow:'120,130,255',
      bg:'radial-gradient(1100px 520px at 50% 115%,rgba(120,110,220,.24),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(90,200,210,.12),transparent 70%),linear-gradient(160deg,#10142a 0%,#0a0d1c 60%,#070912 100%)',
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(130,130,240,.16),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(90,205,225,.16),transparent 70%),linear-gradient(160deg,#f9faff 0%,#f1f4ff 60%,#e9f5ff 100%)'
    }
  };
  // ---------- 流光 / 节奏变换：在 7 套静态配色间插值 ----------
  // 流光按时间匀速转圈；节奏变换只在检测到鼓点时换到下一套。两者共用同一套写色逻辑。
  const FLOW_ORDER = ['neon','mint','peach','lemon','sky','lavender','matcha'];
  const FLOW_MS_BASE = 3000;   // speed=40 时每个主题停留约 3 秒（一圈约 21 秒）
  let flowOn = false, rhythmOn = false;
  let flowPhase = 0, lastFlowNow = 0, flowGlowAt = 0;
  let rhythmIdx = 0, rhythmLastHit = -1e9, rhythmReady = false;
  const lerp = (a,b,t) => a + (b-a)*t;
  function hexRgb(s){ const n = parseInt(s.slice(1), 16); return [(n>>16)&255,(n>>8)&255,n&255]; }
  function rgbHex(r,g,b){ return '#' + ((1<<24) | (Math.round(r)<<16) | (Math.round(g)<<8) | Math.round(b)).toString(16).slice(1); }
  function mixHex(a,b,t){ const A=hexRgb(a), B=hexRgb(b); return rgbHex(lerp(A[0],B[0],t), lerp(A[1],B[1],t), lerp(A[2],B[2],t)); }
  function glowRgb(s){ return s.split(',').map(Number); }
  /** 取一份可独立修改的配色快照（theme 每帧会被写脏） */
  function colorSnap(t){
    return { colors:t.colors.slice(), hue:t.hue.slice(), sat:t.sat, lit:t.lit, glow:String(t.glow) };
  }
  /** 把 A→B 的插值写进运行时 theme；返回更新后的光晕节流时间戳 */
  function paintLerp(A, B, t, now, glowAt){
    for (let c=0;c<3;c++) theme.colors[c] = mixHex(A.colors[c], B.colors[c], t);
    theme.hue[0] = lerp(A.hue[0], B.hue[0], t);
    theme.hue[1] = lerp(A.hue[1], B.hue[1], t);
    theme.sat = lerp(A.sat, B.sat, t);
    theme.lit = lerp(A.lit, B.lit, t);
    const ga = glowRgb(A.glow), gb = glowRgb(B.glow);
    const glow = [lerp(ga[0],gb[0],t), lerp(ga[1],gb[1],t), lerp(ga[2],gb[2],t)].map(Math.round).join(',');
    // 光晕背景是 CSS 渐变，低频更新以免每帧解析渐变字符串（柱子/网格/粒子每帧跟随即可）
    if (now - glowAt > 120){
      $('glow').style.background = 'radial-gradient(ellipse 45% 55% at 50% 80%,rgba(' + glow + ',.5),transparent 70%)';
      glowAt = now;
    }
    theme.glow = glow;
    repaintColors();                      // 只重建渐变/网格配色，不清空粒子
    return glowAt;
  }
  /** 流光：用绝对时间推进相位，节奏不受渲染节流影响 */
  function applyFlow(now){
    const dt = lastFlowNow ? Math.min(200, Math.max(0, now - lastFlowNow)) : 0;
    lastFlowNow = now;
    const speed = parseFloat($('flowSpeed').value) || 40;
    const n = FLOW_ORDER.length;
    flowPhase = (flowPhase + dt * speed / (FLOW_MS_BASE * 40)) % n;
    const i = Math.floor(flowPhase) % n, j = (i+1) % n;
    let t = flowPhase - Math.floor(flowPhase);
    t = t*t*(3-2*t);                      // smoothstep：首尾导数为 0，过渡更柔，闭环无跳变
    flowGlowAt = paintLerp(THEMES[FLOW_ORDER[i]], THEMES[FLOW_ORDER[j]], t, now, flowGlowAt);
  }
  /** 节奏变换：节奏击打即时换到下一套配色，无过渡；没有击打就静止。与效果类型无关 */
  function applyRhythm(now){
    if (!rhythmReady){
      rhythmReady = true;
      rhythmIdx = 0;
      rhythmLastHit = hitLast;
      const first = colorSnap(THEMES[FLOW_ORDER[0]]);
      paintLerp(first, first, 1, now, -1e9);
      return;
    }
    if (hitLast === rhythmLastHit) return;
    rhythmLastHit = hitLast;
    rhythmIdx = (rhythmIdx + 1) % FLOW_ORDER.length;
    const next = colorSnap(THEMES[FLOW_ORDER[rhythmIdx]]);
    paintLerp(next, next, 1, now, -1e9);   // 绕过光晕 120ms 节流，保证即时换色
  }
  // ---------- 自定义配色 ----------
  // 3 个主色 + 1 个光晕色。自定义主题不走流光插值，直接把这几个色写进运行时 theme。
  const PALETTE_KEY = 'wave-palette';
  const PALETTE_DEFAULT = { c0:'#ff5ac8', c1:'#8b6bff', c2:'#25d7f5', glow:'#7f82ff' };
  const HEX6 = /^#[0-9a-fA-F]{6}$/;
  const PALETTE_FIELDS = ['c0','c1','c2','glow'];
  let customPalette = Object.assign({}, PALETTE_DEFAULT);
  function loadPalette(){
    let d = null;
    try { d = JSON.parse(localStorage.getItem(PALETTE_KEY) || 'null'); } catch(e){}
    if (d && typeof d === 'object') PALETTE_FIELDS.forEach(k => { if (HEX6.test(d[k])) customPalette[k] = d[k]; });
  }
  function savePalette(){ try { localStorage.setItem(PALETTE_KEY, JSON.stringify(customPalette)); } catch(e){} }
  function hexRgbStr(s){ const n = parseInt(s.slice(1), 16); return ((n>>16)&255)+','+((n>>8)&255)+','+(n&255); }
  /** 把自定义配色写进运行时 theme（深空底固定，不改那一长串 bg 渐变） */
  function themeFromPalette(){
    const bg = THEMES.flow.bg;
    const gl = hexRgbStr(customPalette.glow);
    return {
      colors:[customPalette.c0, customPalette.c1, customPalette.c2], hue:[188,150], sat:88, lit:62,
      glow:gl, bg:bg,
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(' + gl + ',.12),transparent 70%),'
            + 'linear-gradient(160deg,#fbfcff 0%,#f4f6ff 60%,#eaf0ff 100%)'
    };
  }
  // ---------- 参数持久化：调节后写入 localStorage，打开时自动恢复 ----------
  const LS_KEY = 'wave-settings';
  const PERSIST_KEYS = ['mode','theme','layout','perf','fps','style','fall','bars','sensitivity','contrast','delay','vol','beatBoost','flowSpeed','rhythmMode'];
  // 已存过的键：只给「没存过」的键补默认值（全新安装时全部为空）
  let savedKeys = new Set();
  // 按控件自身的 min/max/step 校验并对齐，避免脏数据让控件失效
  function sanitizeValue(k, raw){
    const el = $(k);
    if (!el) return raw;
    if (k === 'theme' || k === 'layout' || k === 'effect' || k === 'mode' || k === 'perf' || k === 'rhythmMode'){
      // 下拉框：只接受实际存在的 option 值
      return [...el.options].some(o => o.value === raw) ? raw : el.value;
    }
    let v = parseFloat(raw);
    if (!isFinite(v)) return el.value;
    const mn = parseFloat(el.min), mx = parseFloat(el.max), st = parseFloat(el.step) || 1;
    if (isFinite(mn)) v = Math.max(mn, v);
    if (isFinite(mx)) v = Math.min(mx, v);
    if (isFinite(mn)) v = mn + Math.round((v - mn) / st) * st;
    if (isFinite(mx)) v = Math.min(mx, v);
    const dec = (String(st).split('.')[1] || '').length;
    return dec ? +v.toFixed(dec) : Math.round(v);
  }
  function loadSettings(){
    let data = null;
    try { data = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch(e){}
    if (!data || typeof data !== 'object') data = {};
    else savedKeys = new Set(Object.keys(data));
    if (data.theme === undefined){ try { data.theme = localStorage.getItem('wave-theme'); } catch(e){} }  // 兼容旧版仅存配色
    if (typeof data.theme === 'string' && data.theme) savedKeys.add('theme');   // 旧版单独存的配色也算「存过」
    PERSIST_KEYS.forEach(k => {
      if (data[k] === undefined || data[k] === null) return;
      const el = $(k);
      if (el) el.value = sanitizeValue(k, data[k]);
    });
  }
  function saveSettings(){
    const data = {};
    PERSIST_KEYS.forEach(k => { const el = $(k); if (el) data[k] = el.value; });
    try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch(e){}
  }
  let saveTimer = null;
  const scheduleSave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveSettings, 120); };
  // ---------- 主题来源：Themes/ 目录（不再有写死的内置效果与绘制代码）----------
  // 主题 = 一份插件文件（musicwave-theme-plugin/v1），由本地服务列出：
  //   Themes/*.mwtheme|*.json            内置：只读，主题管理里不给「卸载」
  //   Themes/customizes/*.mwtheme|*.json 导入：导入即写这里，卸载即删这个文件
  // 每次打开主题下拉 / 主题管理都会重扫，随时把文件拖进目录即可出现。
  // 「自定义」只是下拉里的一个状态：参数被改过、不再等于某个主题文件；画面仍由该文件渲染。
  let themePresetReady = true;   // 主题下拉的程序化切换不算「用户改过」
  let customReady = false;       // 初始化阶段的程序化赋值不算「用户改过」
  loadSettings();   // 必须在 audio.volume / N 等读取控件值之前
  // ---------- 默认值：两端共用一套，逐键补 ----------
  // 规则：只有「该键从未存过」才套用默认值（savedKeys 逐键判定）；用户只要存过一次，就永久尊重。
  // 因此升级默认值只影响「还没碰过这个控件」的人，不会把人已经调好的参数冲掉。
  // 这里的值应与 index.html 的初始 value 一致 —— HTML 只负责 JS 尚未执行时的第一帧，JS 才是权威。
  // 2026-11-24 起网页端也用安卓那套观感（加权/镜面地板/极致/律动 21/柱数 44/对比度 50/开发开），
  // 只有 fps 保留桌面在用的 165。要分平台时在这里按平台覆盖单个键即可。
  const NATIVE = (typeof window !== 'undefined') ? window.WaveNative : null;
  const IS_ANDROID = !!NATIVE || /Android/i.test(navigator.userAgent || '');
  // 桌面端控制面板是应用界面，不是网页：屏蔽浏览器原生右键菜单（图片另存为/复制图像/检查等）。
  // 输入框和文本域保留系统菜单以便粘贴；安卓端不拦，长按选择照常。
  if (!IS_ANDROID) {
    document.addEventListener('contextmenu', function (e) {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      e.preventDefault();
    });
  }
  // ---------- 采集源 与「正在播放」条 的联动 ----------
  // 麦克风采集时没有媒体会话可读，媒体条会是一块「读不到东西」的空白控制区，
  // 直接换成同尺寸的麦克风电平条（复用 mediaBar 的 .mb-* 排布），能一眼看出有没有在采。
  let mediaBarReady = false;      // initMediaBar 成功接管后置 true
  let micMeterOn = false;         // 麦克风条当前是否可见（渲染循环据此决定要不要算电平）
  let micLevelSmooth = 0, micMeterLast = 0;
  function syncCaptureBars(){
    if (!IS_ANDROID) return;
    // 不用 mode 变量：setCaptureSource 在 mode 的声明（let，971 行）之前就可能被调用，会踩 TDZ
    const m = document.body.dataset.mode || 'local';
    const isMic = captureSource === 'mic' && m !== 'receiver' && m !== 'server' && m !== 'off';
    micMeterOn = isMic;
    const mic = $('micBar'), bar = $('mediaBar');
    if (mic) mic.hidden = !isMic;
    if (bar) bar.hidden = !mediaBarReady || isMic || m === 'receiver';
  }
  // 电平取柱高数组的峰值（和画面上看到的一致），带一点回落平滑，避免跳成频闪
  function updateMicMeter(arr){
    const now = performance.now();
    if (now - micMeterLast < 80) return;
    micMeterLast = now;
    let peak = 0;
    for (let i = 1; i < arr.length; i++) if (arr[i] > peak) peak = arr[i];
    micLevelSmooth = peak > micLevelSmooth ? peak : micLevelSmooth * 0.82 + peak * 0.18;
    const el = $('micLevel');
    if (!el) return;
    const pct = Math.max(0, Math.min(100, Math.round(micLevelSmooth * 100)));
    el.style.width = pct + '%';
    const sub = $('micSub');
    if (sub){
      const txt = pct < 3 ? '静音 · 没检测到声音' : '输入电平 ' + pct + '%';
      if (sub.textContent !== txt) sub.textContent = txt;
    }
  }
  // 安卓端采集来源：系统音频 / 麦克风。原生侧也会通过 __waveCaptureSource 回推状态，
  // 这样长按提示条切麦克风时，系统参数面板里的下拉也会跟着变。
  let captureSource = (NATIVE && typeof NATIVE.captureSource === 'function')
          ? NATIVE.captureSource() : 'system';
  if (captureSource !== 'mic') captureSource = 'system';
  function setCaptureSource(src, callNative){
    captureSource = src === 'mic' ? 'mic' : 'system';
    const s = $('sourceSelect');
    if (s) s.value = captureSource;
    syncCaptureBars();
    if (callNative && IS_ANDROID && NATIVE && typeof NATIVE.switchCapture === 'function'){
      try { NATIVE.switchCapture(captureSource); } catch(e){}
    }
  }
  window.__waveCaptureSource = function(src){ setCaptureSource(src, false); };
  const DEFAULTS = {
    mode:'local', theme:'flow', layout:'bell', perf:'ultra',
    fps:165, style:10, fall:10, bars:100, sensitivity:0.8, contrast:65, delay:0,
    beatBoost:100, flowSpeed:40, rhythmMode:'kick_snare'
  };
  function applyDefaults(){
    Object.keys(DEFAULTS).forEach(k => {
      if (savedKeys.has(k)) return;          // 存过的键一律不动
      const el = $(k);
      if (!el) return;
      const v = DEFAULTS[k];
      if (el.type === 'checkbox') el.checked = !!v;
      else el.value = sanitizeValue(k, v);
    });
  }
  applyDefaults();
  // 鼓点强化已从界面移除：内部固定 100，旧存档 / 主题 / URL 里的值都不再生效
  (function(){
    const b = $('beatBoost'); if (b) b.value = 100;
    const v = $('beatValue'); if (v) v.textContent = '100';
  })();
  const BT_DELAY = 200;                  // 连着蓝牙又没调过延迟时的默认补偿（A2DP 典型值）
  const DELAY_CUSTOM_KEY = 'wave-delay-custom';
  let delayCustom = false;               // 用户手动调过延迟（才允许沿用存下来的值）
  let btLocal = null;                    // 本机默认输出是否蓝牙；null = 还没问到
  try { delayCustom = localStorage.getItem(DELAY_CUSTOM_KEY) === '1'; } catch(e){}
  /** 本机默认输出是不是蓝牙：安卓走原生桥，桌面由后端 /api/status 的 btAudio 填 */
  function btAudioConnected(){
    if (NATIVE && typeof NATIVE.btAudioConnected === 'function'){
      try { return !!NATIVE.btAudioConnected(); } catch(e){ return false; }
    }
    return btLocal === true;
  }
  /**
   * 时移延迟的自动规则（两端同一套）：
   *   连着蓝牙   → 手动调过就用手动值，没调过用 200ms
   *   没连蓝牙   → 安卓一律 0（不补偿）；桌面没手动调过则 0，手动调过就尊重手动值
   *               （桌面存在 USB 声卡/无线投屏这类非蓝牙链路延迟，不能一刀切清零）
   * 桌面要等第一次 /api/status 拿到 btAudio 才动手，免得把用户存的值先抹掉。
   */
  function applyAutoDelay(){
    if (!IS_ANDROID && btLocal === null) return;
    const cur = parseFloat($('delay').value);
    const manual = delayCustom && isFinite(cur);
    let v;
    if (btAudioConnected()) v = manual ? cur : BT_DELAY;
    else if (IS_ANDROID) v = 0;
    else if (!manual) v = 0;
    else return;                                  // 桌面 + 手动调过：保持原值
    $('delay').value = sanitizeValue('delay', v);
    delayMs = parseFloat($('delay').value) || 0;
    $('delayValue').textContent = String(Math.round(delayMs));
  }
  // 回到前台时（比如中途连上/断开蓝牙）重新判一次
  window.__waveRefreshDelay = function(){ try { applyAutoDelay(); } catch(e){} };
  let theme = THEMES.neon;
  // 当前主题文件自带的 effect 值（只作为参数传给插件；界面上不再有「效果」下拉）
  let themeEffect = '';
  // ---------- 可插拔主题插件（v1） ----------
  // 一份插件主题 = 参数默认值 + 配色 + 样式 token + 一段纯渲染源码，单文件 JSON。
  // 运行时只给源码暴露受控 api（画布 / 状态 / 工具），不给 window/document/网络/定时器。
  // 插件不接管采集与参数链路，只接管 frame() 的绘制；失败即卸载回退内置效果。
  const PLUGIN_FORMAT = 'musicwave-theme-plugin';
  const PLUGIN_API = 1;
  const PLUGIN_MAX_SOURCE = 20000;
  // 插件可声明/覆盖的参数 = 主题参数的 8 组、9 个存储键；系统参数由宿主锁定，插件不能碰。
  const PLUGIN_SETTING_KEYS = ['effect','layout','theme','style','fall','sensitivity','contrast','bars','flowSpeed'];
  const PLUGIN_SETTING_SCHEMA = {
    effect:{type:'enum',label:'效果'}, layout:{type:'enum',label:'分布'}, theme:{type:'enum',label:'配色'},
    style:{type:'number',label:'律动'}, fall:{type:'number',label:'回落'}, sensitivity:{type:'number',label:'灵敏度'},
    contrast:{type:'number',label:'对比度'}, bars:{type:'number',label:'柱数'}, flowSpeed:{type:'number',label:'流光速度'}
  };
  const PLUGIN_SYSTEM_KEYS = ['perf','fps','delay','beatBoost'];
  const PLUGIN_AI_MAX = 12000;   // aiPrompt / aiGuide 只做展示与往返，不参与渲染
  // 注意区分大小写：小写 function 是插件必须用的，只有大写 Function 构造器才禁止。
  const PLUGIN_BANNED = /\b(?:window|document|localStorage|sessionStorage|fetch|XMLHttpRequest|WebSocket|Worker|SharedWorker|EventSource|globalThis|self|parent|top|frames|opener|eval|Function|setTimeout|setInterval|requestAnimationFrame|importScripts|require|constructor|__proto__|prototype|import)\b/;
  let activePlugin = null;   // { id, name, hooks, state, api, style, params, raw }
  let pluginDpr = 1;
  function pluginToken(s){
    return typeof s === 'string' && s.length <= 600 && !/[<>;{}]|\burl\s*\(|javascript:/i.test(s) ? s : '';
  }
  function pluginGlow(s){
    const m = /^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/.exec(String(s || ''));
    if (!m) return '';
    const v = m.slice(1).map(Number);
    return v.every(n => n >= 0 && n <= 255) ? v.join(',') : '';
  }
  // AI 声明段：原样保留给用户/AI 看，但去掉原型键并限深限长，避免 JSON 往返时夹带意外结构。
  function sanitizeAiNode(v, depth){
    if (depth > 8) return '';
    if (typeof v === 'string') return v.slice(0, 8000);
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v;
    if (Array.isArray(v)) return v.slice(0, 64).map(x => sanitizeAiNode(x, depth + 1));
    if (v && typeof v === 'object'){
      const out = {};
      Object.keys(v).slice(0, 64).forEach(k => {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
        out[k] = sanitizeAiNode(v[k], depth + 1);
      });
      return out;
    }
    return '';
  }
  function sanitizePluginAi(raw){
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
    const out = sanitizeAiNode(raw, 0);
    const json = JSON.stringify(out);
    return json && json.length <= PLUGIN_AI_MAX ? out : undefined;
  }
  function sanitizePluginPrompt(raw){
    return typeof raw === 'string' && raw.length <= PLUGIN_AI_MAX ? raw : undefined;
  }
  function sanitizePluginSettings(raw){
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    PLUGIN_SETTING_KEYS.forEach(k => {
      if (raw[k] === undefined || raw[k] === null) return;
      out[k] = String(sanitizeValue(k, raw[k]));
    });
    return out;
  }
  function sanitizePluginParams(raw){
    if (!raw) return {};
    if (typeof raw !== 'object' || Array.isArray(raw)) return null;
    const out = {};
    for (const k of Object.keys(raw)){
      if (PLUGIN_SETTING_KEYS.indexOf(k) < 0) return null;
      const d = raw[k];
      if (!d || typeof d !== 'object') return null;
      const decl = { type:PLUGIN_SETTING_SCHEMA[k].type, label:PLUGIN_SETTING_SCHEMA[k].label };
      if (typeof d.label === 'string' && d.label.length <= 40) decl.label = d.label;
      if (typeof d.description === 'string') decl.description = d.description.slice(0, 160);
      if (d.default !== undefined && d.default !== null) decl.default = String(sanitizeValue(k, d.default));
      ['min','max','step'].forEach(f => { const v = parseFloat(d[f]); if (isFinite(v)) decl[f] = v; });
      if (Array.isArray(d.values)) decl.values = d.values.slice(0, 32).map(v => String(v));
      out[k] = decl;
    }
    return out;
  }
  function pluginSchema(){
    const out = {};
    PLUGIN_SETTING_KEYS.forEach(k => {
      const el = $(k); if (!el) return;
      const meta = { type:PLUGIN_SETTING_SCHEMA[k].type, label:PLUGIN_SETTING_SCHEMA[k].label, default:String(DEFAULTS[k]) };
      if (el.tagName === 'SELECT') meta.values = [...el.options].map(o => o.value);
      else ['min','max','step'].forEach(f => { const v = parseFloat(el[f]); if (isFinite(v)) meta[f] = v; });
      out[k] = meta;
    });
    return out;
  }
  window.__wavePluginSchema = () => JSON.parse(JSON.stringify(pluginSchema()));
  function sanitizePlugin(raw){
    if (!raw || typeof raw !== 'object') return null;
    if (raw.settings && PLUGIN_SYSTEM_KEYS.some(k => raw.settings[k] !== undefined && raw.settings[k] !== null)) return null;
    const rt = raw.runtime;
    if (!rt || rt.apiVersion !== PLUGIN_API || typeof rt.source !== 'string') return null;
    if (rt.source.length > PLUGIN_MAX_SOURCE || PLUGIN_BANNED.test(rt.source)) return null;
    const params = sanitizePluginParams(raw.params);
    if (params === null) return null;
    const id = String(raw.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    if (!id) return null;
    const st = raw.style && typeof raw.style === 'object' ? raw.style : {};
    return {
      id, name:String(raw.name || id).slice(0, 40), description:String(raw.description || '').slice(0, 160),
      aiPrompt:sanitizePluginPrompt(raw.aiPrompt), aiGuide:sanitizePluginAi(raw.aiGuide),
      settings:sanitizePluginSettings(raw.settings), params,
      // 主题文件可声明自带明暗（light / dark），由宿主在应用主题时统一切换
      tone:(raw.tone === 'light' || raw.tone === 'dark') ? raw.tone : '',
      palette:raw.palette && typeof raw.palette === 'object' ? raw.palette : null,
      style:{ bgDark:pluginToken(st.bgDark), bgLight:pluginToken(st.bgLight), glow:pluginGlow(st.glow) },
      runtime:{ apiVersion:PLUGIN_API, source:rt.source }
    };
  }
  // 校验失败时给一句人话：只报「不合法」时用户/AI 不知道错在哪
  // （最常见的坑是 runtime.source 里拿 top / self / parent 当变量名，静态黑名单会直接拒）
  function pluginRejectReason(raw){
    if (!raw || typeof raw !== 'object') return '不是 JSON 对象';
    if (raw.format !== PLUGIN_FORMAT) return 'format 必须是 ' + PLUGIN_FORMAT;
    if (raw.settings && PLUGIN_SYSTEM_KEYS.some(k => raw.settings[k] !== undefined && raw.settings[k] !== null))
      return 'settings 里出现了系统参数（' + PLUGIN_SYSTEM_KEYS.join('/') + '）';
    const rt = raw.runtime;
    if (!rt || typeof rt !== 'object') return '缺 runtime';
    if (rt.apiVersion !== PLUGIN_API) return 'runtime.apiVersion 必须是 ' + PLUGIN_API;
    if (typeof rt.source !== 'string') return 'runtime.source 必须是字符串';
    if (rt.source.length > PLUGIN_MAX_SOURCE) return 'runtime.source 超过 ' + PLUGIN_MAX_SOURCE + ' 字符';
    const bad = rt.source.match(PLUGIN_BANNED);
    if (bad) return 'runtime.source 里出现了禁用标识「' + bad[0] + '」（当变量名也不行，换个名字即可）';
    if (sanitizePluginParams(raw.params) === null) return 'params 里有未知参数或类型不合法（只允许 9 个主题参数）';
    if (!String(raw.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)) return 'id 为空或全是非法字符';
    return '';
  }
  function pluginApi(state){
    return {
      state, ctx:g,
      clamp:(v,a,b) => Math.max(a, Math.min(b, v)),
      lerp:(a,b,t) => a + (b-a)*t,
      roundRect
    };
  }
  function compilePlugin(plugin){
    // 显式把危险全局当参数传 undefined；静态检查已挡住 constructor / globalThis 等逃逸写法。
    const factory = new Function(
      'window','document','localStorage','sessionStorage','fetch','XMLHttpRequest','WebSocket',
      'Worker','SharedWorker','EventSource','Function','setTimeout','setInterval',
      'requestAnimationFrame','navigator','location','parent','top','globalThis','self',
      'importScripts','"use strict";\n' + plugin.runtime.source
    );
    const hooks = factory.apply(null, Array(21).fill(undefined));
    if (!hooks || typeof hooks.frame !== 'function') throw new Error('插件缺少 frame()');
    ['init','resize','dispose'].forEach(k => {
      if (hooks[k] !== undefined && typeof hooks[k] !== 'function') throw new Error('插件 ' + k + '() 必须是函数');
    });
    return hooks;
  }
  function pluginInitContext(api){
    return Object.assign({}, api, {
      w:cw, h:ch, dpr:pluginDpr, tone:tone,
      colors:COL.slice(0, 4), params:pluginParams()
    });
  }
  function loadPlugin(raw){
    const plugin = sanitizePlugin(raw);
    if (!plugin) throw new Error('插件格式或源码不合法');
    if (activePlugin && activePlugin.id === plugin.id) return;
    unloadPlugin();
    const state = {};
    const api = pluginApi(state);
    let hooks;
    try {
      hooks = compilePlugin(plugin);
      if (typeof hooks.init === 'function') hooks.init(pluginInitContext(api));
    } catch(e){ unloadPlugin(); throw new Error('插件初始化失败：' + e.message); }
    activePlugin = { id:plugin.id, name:plugin.name, hooks, state, api, style:plugin.style, params:plugin.params, raw:plugin };
    applyTheme();
  }
  function unloadPlugin(){
    if (!activePlugin) return;
    const p = activePlugin; activePlugin = null;
    try { if (typeof p.hooks.dispose === 'function') p.hooks.dispose(); } catch(e){}
    applyTheme();
  }
  function callPluginResize(){
    if (!activePlugin || typeof activePlugin.hooks.resize !== 'function') return;
    try { activePlugin.hooks.resize(cw, ch, pluginDpr, activePlugin.api); }
    catch(e){
      const n = activePlugin.name;
      unloadPlugin();
      profileMessage('主题「' + n + '」resize 失败，已换用备用主题：' + e.message, true);
      fallbackTheme();
    }
  }
  function pluginParams(){
    const num = id => { const v = parseFloat($(id) && $(id).value); return isNaN(v) ? 0 : v; };
    return {
      effect:themeEffect, layout:$('layout') ? $('layout').value : '',
      theme:$('theme') ? $('theme').value : '', style:num('style'), fall:num('fall'),
      sensitivity:num('sensitivity'), contrast:num('contrast'), bars:num('bars'), flowSpeed:num('flowSpeed')
    };
  }
  let pluginStrikes = 0, pluginFrames = 0;
  window.__wavePluginProbe = () => activePlugin ? {
    id:activePlugin.id, frames:pluginFrames,
    params:Object.keys(activePlugin.params || {}), tone:tone, dpr:pluginDpr,
    state:(() => { try { return JSON.parse(JSON.stringify(activePlugin.state || {})); } catch(e){ return {}; } })()
  } : null;
  function runPluginFrame(f){
    if (!activePlugin) return false;
    const t0 = performance.now();
    try { activePlugin.hooks.frame(f, activePlugin.api); }
    catch(e){
      const n = activePlugin.name;
      unloadPlugin(); pluginStrikes = 0;
      profileMessage('主题「' + n + '」运行失败，已换用备用主题：' + e.message, true);
      fallbackTheme();
      return false;
    }
    if (performance.now() - t0 > 40){
      if (++pluginStrikes >= 3){
        const n = activePlugin.name;
        unloadPlugin(); pluginStrikes = 0;
        profileMessage('主题「' + n + '」渲染超时，已自动换用备用主题', true);
        fallbackTheme();
        return false;
      }
    } else pluginStrikes = 0;
    pluginFrames++;
    return true;
  }
  // ---------- 明暗（日间）模式 ----------
  // 深色是默认；浅色给「白云碧水 / 蓝天白波」这类日间画面用。只换配色，几何不动。
  // 挂件（widget=1）是贴在桌面上的叠加层，不铺底色：浅色时 #stage 保持透明，
  // 只让线条/水色变浅，桌面照样透出来（WPF 注入的 .stage{background:transparent!important} 也是同一目的）。
  const TONE_KEY = 'wave-tone';
  // 用户手动切过明暗：刷新时主题自带的 tone 不再覆盖；主动换主题时清除，交还给新主题
  const TONE_MANUAL_KEY = 'wave-tone-manual';
  const TONE_URL = new URLSearchParams(location.search).get('tone');
  const TONE_URL_LOCKED = (TONE_URL === 'light' || TONE_URL === 'dark');  // ?tone= 是最高优先级
  const WIDGET_MODE = /[?&]widget=1/.test(location.search);
  let tone = 'dark';
  let toneManual = false;
  try { toneManual = localStorage.getItem(TONE_MANUAL_KEY) === '1'; } catch(e){}
  const lightMode = () => tone === 'light';
  // 电脑端控制面板：把明暗推给宿主切系统标题栏（DWMWA_USE_IMMERSIVE_DARK_MODE）。
  // 安卓与桌面浮窗没有宿主订阅，postMessage 落空也无害。
  function notifyHostTone(){
    try {
      const wv = window.chrome && window.chrome.webview;
      if (wv && typeof wv.postMessage === 'function') wv.postMessage('wave-tone:' + tone);
    } catch(e){}
  }
  function setTone(t, persist, manual){
    tone = t === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.tone = tone;
    const sw = $('toneSwitch');
    if (sw) sw.checked = tone === 'light';   // 「界面」行的深浅开关与主题状态保持同一份
    if (manual){ toneManual = true; try { localStorage.setItem(TONE_MANUAL_KEY, '1'); } catch(e){} }
    if (persist !== false){ try { localStorage.setItem(TONE_KEY, tone); } catch(e){} }
    applyTheme();
    notifyHostTone();
  }
  // 浅色下绘制用的三个主色：主题色多半接近白（如 sky 的 #a1c4fd），
  // 直接画在白背景上等于没画，所以保留色相、压亮度到 L≈50 再用。
  function hslHex(h, s, l){
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const to = v => Math.round(255 * v).toString(16).padStart(2, '0');
    return '#' + to(f(0)) + to(f(8)) + to(f(4));
  }
  let COL = ['#ffffff', '#ffffff', '#ffffff'];   // 当前实际参与绘制的三色
  function applyTheme(){
    const light = lightMode();
    // 挂件不画底片：底色一律透明，桌面才是背景；浅色只作用于绘制色（COL / 水色）
    if (WIDGET_MODE){
      $('stage').style.background = 'transparent';
      document.documentElement.style.background = 'transparent';
      if (document.body) document.body.style.background = 'transparent';
    } else if (activePlugin && activePlugin.style){
      const st = activePlugin.style;
      $('stage').style.background = light ? (st.bgLight || theme.bgLight) : (st.bgDark || theme.bg);
    } else {
      $('stage').style.background = (light && theme.bgLight) ? theme.bgLight : theme.bg;
    }
    const glowRgb = (activePlugin && activePlugin.style.glow) || theme.glow;
    $('glow').style.background = 'radial-gradient(ellipse 45% 55% at 50% 80%,rgba(' + glowRgb + ',.5),transparent 70%)';
    $('glow').style.opacity = light ? '.09' : '';   // 浅底上光晕再弱一点，否则发灰
    flowGlowAt = 0;
    rebuildPaint();
  }
  function syncThemeRow(){
    // 速度滑块只属于流光（节奏变换即时换色，不需要它）；自定义配色时显示 4 个取色器。
    // 配色与效果/预设完全解耦：这里不碰那四项参数，也不碰效果下拉。
    const v = $('theme').value;
    flowOn = (v === 'flow');
    rhythmOn = (v === 'rhythm');
    const custom = (v === 'custom');
    $('flowSpeedRow').hidden = !flowOn;
    $('rhythmModeRow').hidden = !rhythmOn;
    $('paletteRow').hidden = !custom;
    if (flowOn || rhythmOn){
      // 动态配色每帧都写 theme，用副本避免把 THEMES.flow 的常量改脏
      theme = Object.assign({}, THEMES.flow, {colors:THEMES.flow.colors.slice(), hue:THEMES.flow.hue.slice()});
      flowPhase = 0; lastFlowNow = 0; flowGlowAt = 0;
      rhythmReady = false; rhythmIdx = 0; rhythmLastHit = -1e9;
    }
    else if (custom) theme = themeFromPalette();
    else theme = THEMES[v] || THEMES.neon;
    $('flowSpeedValue').textContent = $('flowSpeed').value;
  }
  function syncPaletteInputs(){
    PALETTE_FIELDS.forEach(k => { const el = $(k === 'glow' ? 'palGlow' : 'pal' + k.slice(1)); if (el) el.value = customPalette[k]; });
  }
  function applyCustomPalette(){
    // 取色器改色 → 重写 palette → 重建运行时 theme 与渐变（不涉及粒子状态）
    PALETTE_FIELDS.forEach(k => { const el = $(k === 'glow' ? 'palGlow' : 'pal' + k.slice(1)); if (el && HEX6.test(el.value)) customPalette[k] = el.value; });
    savePalette();
    theme = themeFromPalette();
    applyTheme();
  }
  PALETTE_FIELDS.forEach(k => {
    const el = $(k === 'glow' ? 'palGlow' : 'pal' + k.slice(1));
    if (el) el.addEventListener('input', applyCustomPalette);
  });
  loadPalette();
  syncPaletteInputs();
  $('theme').addEventListener('change', () => { syncThemeRow(); applyTheme(); saveSettings(); });
  $('rhythmMode').addEventListener('change', () => {
    // 切换时点：清掉旧触发源留下的时间戳，避免切换瞬间立刻换色；保留当前配色
    hitLast = -1e9; rhythmLastHit = -1e9;
    rhythmEnv.fill(0); rhythmRiseMean = 0; rhythmRiseVar = 0;
    scheduleSave();
  });
  // 明暗：URL ?tone= > localStorage > 默认深色；主题文件可自带 tone。
  // 电脑端与安卓端统一：都用「系统参数」里的深浅色下拉，顶部不再留明暗按钮。
  (function initTone(){
    let saved = null;
    try { saved = localStorage.getItem(TONE_KEY); } catch(e){}
    const q = TONE_URL;
    tone = (q === 'light' || (!q && saved === 'light')) ? 'light' : 'dark';
    document.documentElement.dataset.tone = tone;
    notifyHostTone();   // 首帧就把标题栏对齐到实际明暗（主题自带的 tone 随后会再推一次）
    const row = $('toneRow'), sw = $('toneSwitch');
    if (row && sw){
      row.hidden = false;
      sw.checked = tone === 'light';
      sw.addEventListener('change', () => setTone(sw.checked ? 'light' : 'dark', true, true));
    }
  })();
  // ---------- 电脑端「置顶」开关 ----------
  // 控制窗口 + 悬浮窗一起置顶；默认开，状态存 localStorage['wave-topmost']（'0'=关）。
  // 切换 / 首帧都经 WebView2 消息推给宿主，宿主同时改两个窗口并落 settings.json。
  // 安卓端没有这一行，也不发消息。
  const TOPMOST_KEY = 'wave-topmost';
  function topmostOn(){
    try { return localStorage.getItem(TOPMOST_KEY) !== '0'; } catch(e){ return true; }
  }
  function notifyHostTopmost(){
    const wv = (typeof window !== 'undefined') ? window.chrome && window.chrome.webview : null;
    if (wv && typeof wv.postMessage === 'function') wv.postMessage('wave-topmost:' + (topmostOn() ? 'on' : 'off'));
  }
  (function initTopmost(){
    const row = $('topmostRow'), sw = $('topmostSwitch');
    if (!row || !sw || IS_ANDROID) return;
    row.hidden = false;
    sw.checked = topmostOn();
    sw.addEventListener('change', () => {
      try { localStorage.setItem(TOPMOST_KEY, sw.checked ? '1' : '0'); } catch(e){}
      notifyHostTopmost();
    });
    notifyHostTopmost();   // 首帧同步，避免 settings.json 丢失后两处状态不一致
  })();
  // ---------- 透明度（全局毛玻璃强度） ----------
  // 滑块独立成「系统参数 → 透明度」一行：往左越透、往右越磨砂。
  // 只写五个 CSS 变量，底色不透明度与 backdrop-filter 模糊一起缩放；
  // 50 = 原来的观感（系数全为 1），滑到两端也不会越界（alpha 已按公式封顶）。
  const GLASS_KEY = 'wave-glass';
  const GLASS_DEFAULT = 50;
  function glassLevel(){
    try {
      const s = localStorage.getItem(GLASS_KEY);
      if (s !== null){
        const n = parseInt(s, 10);
        if (isFinite(n)) return Math.min(100, Math.max(0, n));
      }
    } catch(e){}
    return GLASS_DEFAULT;
  }
  function applyGlass(level){
    const v = Math.min(100, Math.max(0, Math.round(level) || 0));
    // 上半段（50→100）除了加糊，还压一层深色纱：白字在厚磨砂上不能反被白色底吃掉对比度。
    const up = Math.max(0, v - 50) / 50;
    const down = Math.min(v, 50) / 50;
    const thin = v <= 50 ? 0.25 + down * 0.75 : 1 + up * 0.7;           // 底色系数 .018 → .07 → .119
    const veil = v <= 50 ? 0 : up * 0.45;                               // 深色纱 0 → .45
    const blurK = Math.min(2, v <= 50 ? 0.15 + down * 0.85 : 1 + up * 1.2);  // 8px → 1.2 → 16px
    const heavy = 0.7 + 0.006 * v;                                      // .62/.74 那层：封顶 1.3，alpha 不超 1
    // 浅色白底是最终 alpha，分两段折线：0→.30，50→.72，100→.98
    const light = v <= 50 ? 0.3 + v * 0.0084 : 0.72 + (v - 50) * 0.0052;
    const st = document.documentElement.style;
    st.setProperty('--gw-a', thin.toFixed(3));
    st.setProperty('--gw-d', veil.toFixed(3));
    st.setProperty('--gw-b', blurK.toFixed(3));
    st.setProperty('--gw-h', heavy.toFixed(3));
    st.setProperty('--gw-l', light.toFixed(3));
  }
  applyGlass(glassLevel());   // 首帧就按上次的值上色，避免先亮一下再变
  // 「透明度」已从「界面」下拉里放出来，成为系统参数单独一行。
  // 仍只写同一个 wave-glass 键与 applyGlass 变量，拖动按帧生效不卡。
  (function initGlassRow(){
    const row = $('glassRow'), input = $('glassRange'), val = $('glassValue');
    if (!row || !input || !val) return;
    row.hidden = false;
    input.value = String(glassLevel());
    paintRange(input);
    val.textContent = input.value + '%';
    let raf = 0;
    input.addEventListener('input', () => {
      paintRange(input);
      val.textContent = input.value + '%';
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const v = input.value | 0;
        applyGlass(v);
        try { localStorage.setItem(GLASS_KEY, String(v)); } catch(e){}
      });
    });
  })();
  // 采集来源下拉：仅安卓显示，切换走 WaveNative.switchCapture
  (function initSource(){
    const row = $('sourceRow'), s = $('sourceSelect');
    if (!IS_ANDROID || !row || !s) return;
    row.hidden = false;
    s.value = captureSource;
    s.addEventListener('change', () => setCaptureSource(s.value, true));
    syncCaptureBars();   // 上次停在麦克风时，进页面就直接显示电平条
  })();
  // 安卓端「桌面悬浮窗」开关：只有原生桥提供 setFloatWindow 时才显示这一行。
  // 首次打开会跳系统的「显示在其他应用上层」授权页，返回后由原生回推状态。
  // 浮窗三档：off 关闭 / global 全局 / apps 指定应用。原生回推真实模式，避免下拉与实际不一致。
  let floatFilterMode = 0, floatFilterCount = 0;
  // ---------- 安卓端「应用名单」浮层 ----------
  // 原来是原生 AlertDialog：它在独立窗口里，既跟不上网页的深浅色，也做不出页内那种玻璃模糊。
  // 改成页内浮层后直接复用校准浮层 / 系统参数面板同一套样式，只把数据源换成原生桥。
  const floatPicker = (function initFloatPicker(){
    // 名单不再放在全屏浮层里，而是作为浮窗下拉「指定」档的展开区。
    // 每次展开都会重建 DOM，所以容器引用必须在 mount() 里取，不能在启动时取。
    if (!IS_ANDROID || !NATIVE || typeof NATIVE.listApps !== 'function') return null;
    let apps = [], picked = new Set(), query = '';
    let listEl = null, countEl = null, searchEl = null, io = null;

    function iconLetter(name){
      const s = (name || '').trim();
      return s ? s.charAt(0).toUpperCase() : '?';
    }
    function refreshCount(){
      if (countEl) countEl.textContent = '已选 ' + picked.size + ' 个';
    }
    function commit(){
      try { if (NATIVE.applyFloatApps) NATIVE.applyFloatApps(JSON.stringify(Array.from(picked))); } catch(e){}
    }
    function buildRow(app){
      const row = document.createElement('div');
      row.className = 'pick-row' + (picked.has(app.p) ? ' on' : '');
      row.dataset.pkg = app.p;

      const ico = document.createElement('div');
      ico.className = 'pick-ico';
      ico.textContent = iconLetter(app.n);        // 先占位，真实图标进入视口再换

      const meta = document.createElement('div');
      meta.className = 'pick-meta';
      const nm = document.createElement('div');
      nm.className = 'pick-name';
      nm.textContent = app.n;
      const pk = document.createElement('div');
      pk.className = 'pick-pkg';
      pk.textContent = app.p;
      meta.appendChild(nm);
      meta.appendChild(pk);

      const ck = document.createElement('div');
      ck.className = 'pick-check';
      ck.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l5 5 9-10"/></svg>';

      row.appendChild(ico);
      row.appendChild(meta);
      row.appendChild(ck);
      row.addEventListener('click', () => {
        if (picked.has(app.p)) picked.delete(app.p); else picked.add(app.p);
        row.classList.toggle('on', picked.has(app.p));
        refreshCount();   // 落地交给收起弹层时的 commit，勾选过程不反复写原生
      });
      return row;
    }
    function render(){
      if (!listEl) return;
      listEl.textContent = '';
      const q = query.trim().toLowerCase();
      const shown = apps.filter(a =>
        !q || a.n.toLowerCase().indexOf(q) >= 0 || a.p.toLowerCase().indexOf(q) >= 0);
      if (!shown.length){
        const em = document.createElement('div');
        em.className = 'pick-empty';
        em.textContent = apps.length
          ? '没有匹配的应用'
          : '没读到应用列表：系统可能限制了应用读取，请重试';
        listEl.appendChild(em);
        return;
      }
      // 已勾选的排在最前面，其余保持原生返回的名称顺序
      const sorted = shown.slice().sort((a, b) =>
        (picked.has(b.p) ? 1 : 0) - (picked.has(a.p) ? 1 : 0));
      const frag = document.createDocumentFragment();
      sorted.forEach(a => {
        const r = buildRow(a);
        frag.appendChild(r);
        if (io) io.observe(r);
      });
      listEl.appendChild(frag);
    }
    function load(){
      picked = new Set();
      try {
        const raw = NATIVE.floatFilterPackages ? NATIVE.floatFilterPackages() : '[]';
        picked = new Set(JSON.parse(raw || '[]'));
      } catch(e){}
      try { apps = JSON.parse(NATIVE.listApps() || '[]'); } catch(e){ apps = []; }
      query = '';
    }
    function mount(host){
      listEl = host.querySelector('.pick-list');
      countEl = host.querySelector('.pick-count');
      searchEl = host.querySelector('.float-pick-search');
      if (!listEl) return;
      // 图标懒加载：只在行进入列表视口时向原生要一次（base64 PNG），避免展开时一次性拉几百张
      io = ('IntersectionObserver' in window) ? new IntersectionObserver(entries => {
        for (const en of entries){
          if (!en.isIntersecting) continue;
          io.unobserve(en.target);
          const box = en.target.querySelector('.pick-ico');
          if (!box) continue;
          try {
            const src = NATIVE.appIcon ? NATIVE.appIcon(en.target.dataset.pkg) : '';
            if (!src) continue;
            const img = document.createElement('img');
            img.alt = '';
            img.src = src;
            box.textContent = '';
            box.appendChild(img);
          } catch(e){}
        }
      }, { root: listEl, rootMargin: '160px' }) : null;
      if (searchEl) searchEl.addEventListener('input', () => {
        query = searchEl.value || '';
        render();
      });
      const clearBtn = host.querySelector('.float-pick-clear');
      if (clearBtn) clearBtn.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        picked.clear(); refreshCount(); render();
      });
      const doneBtn = host.querySelector('.float-pick-done');
      if (doneBtn) doneBtn.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        cselClose(true);   // 统一由 cselClose 里的 commit 落地
      });
      load(); refreshCount(); render();
      listEl.scrollTop = 0;
    }
    function unmount(){
      if (io){ io.disconnect(); io = null; }
      listEl = null; countEl = null; searchEl = null;
    }
    return { mount: mount, unmount: unmount, commit: commit };
  })();

  // ---------- 联动开启（电脑端）：下拉里的进程名单选择器 ----------
  // 交互对齐安卓浮窗下拉：首行【关闭 / 启用】，搜索行 + 名单（已勾选在前）+ 底部【清空 / 完成】。
  // 数据来自本机 /api/autolaunch。**只有点「完成」才落盘**：切档、勾选、清空都只改本地草稿，
  // 收起弹层（点外面 / Esc）等于取消，草稿回滚到服务端已保存的状态。
  const alPicker = (function initAlPicker(){
    if (IS_ANDROID) return null;
    let cfg = null, running = [];
    let saving = false, pendingTip = '';
    let savedCfg = null;      // 服务端已确认的配置快照：没点「完成」就收起时用它回滚草稿
    let committed = false;    // 点过「完成」后的关闭：保留草稿，不要回滚
    let apps = [], picked = new Set(), query = '';
    let listEl = null, countEl = null, searchEl = null;
    const SELF = {python:1, pythonw:1, launcher:1, wavewidget:1, musicwaves:1, pyinstaller:1, explorer:1};
    const clone = o => JSON.parse(JSON.stringify(o));

    // 保存结果统一走底部玻璃 toast（与主题导入、另存等提示同一套），面板里不再留消息行
    function setMsg(text, err){
      if (!text) return;
      if (typeof profileMessage === 'function') profileMessage(text, !!err);
      else if (typeof window.__waveToast === 'function') window.__waveToast(text, !!err);
    }
    function setSelectValue(v){
      const s = $('alSelect');
      if (!s) return;
      // 绕过 enhanceSelects 包过的 value setter：改档位时别让 cselSync 把刚打开的弹层关掉
      const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
      const raw = d && d.set && d.set.__rawSet;
      if (raw) raw.call(s, v); else if (d && d.set) d.set.call(s, v); else s.value = v;
      const trig = s.__cselTrig, label = trig && trig.querySelector('.csel-label');
      if (label) label.textContent = v === 'on' ? '启用' : '关闭';
    }
    function renderState(){
      const section = $('autoLaunchSection');
      if (!cfg || !section) return;
      section.hidden = false;
      setSelectValue(cfg.enabled ? 'on' : 'off');
    }
    async function load(){
      try {
        const res = await fetch(API_BASE + '/api/autolaunch', {cache:'no-store'});
        const d = await res.json();
        if (!d || !d.ok) throw new Error('接口返回异常');
        cfg = d.config; running = d.running || [];
        savedCfg = clone(d.config);
        renderState();
      } catch(e){
        const section = $('autoLaunchSection');
        if (section) section.hidden = true;   // 老版本服务没有这个接口：整块隐藏
      }
    }
    async function save(tip){
      if (!cfg) return;
      if (saving){ pendingTip = tip || pendingTip; return; }
      saving = true;
      try {
        const res = await fetch(API_BASE + '/api/autolaunch', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(cfg)
        });
        const d = await res.json();
        if (!d || !d.ok) throw new Error((d && d.error) || ('HTTP ' + res.status));
        cfg = d.config; running = d.running || running;
        savedCfg = clone(d.config);
        renderState();
        setMsg(tip || '已保存');
        if (d.runKey === false && d.runKeyError) setMsg('已保存，但开机自启注册失败：' + d.runKeyError, true);
      } catch(e){
        // 落盘失败：界面退回已保存状态，别让触发器停在一个没生效的档位上
        if (savedCfg){ cfg = clone(savedCfg); renderState(); }
        setMsg('保存失败：' + sysErrText(e, '服务未响应'), true);
      } finally {
        saving = false;
        if (pendingTip){ const t = pendingTip; pendingTip = ''; save(t); }
      }
    }
    // 首行档位：启用 = 启用联动 + 开机自启守护。只改本地草稿，**不写服务**——
    // 落盘统一由「完成」触发，否则点一下关闭/启用就弹「已保存」，还把没确认的改动带出去。
    function setMode(v){
      if (!cfg) return;
      cfg.enabled = (v === 'on');
      if (v === 'on') cfg.startWithWindows = true;
      setSelectValue(v);
    }
    // 「完成」= 唯一保存点：把名单并进草稿、POST 落盘，然后由调用方收起弹层。
    function finish(){
      if (!cfg) return;
      // 名单里原有的项（含默认）无论勾选与否都保留、只切 enabled，取消勾选的仍显示在「未勾选」区；
      // 仅来自「运行中」的候选只在被勾选时才落盘，避免把系统进程写进配置。
      cfg.processes = apps.filter(a => a.seeded || picked.has(a.name.toLowerCase()))
        .map(a => ({name: a.name, label: a.label, enabled: picked.has(a.name.toLowerCase())}));
      committed = true;
      save('已保存');
    }
    // 没点「完成」就收起（点外面 / Esc / 打开别的下拉）：草稿作废，回到服务端已保存的状态
    function cancel(){
      if (committed){ committed = false; return; }
      if (!savedCfg) return;
      cfg = clone(savedCfg);
      renderState();
    }
    function buildApps(){
      const map = new Map();
      // seeded = 已在名单里的项（含默认名单）：即使取消勾选也要留着，下次还能重新勾上
      (cfg && cfg.processes || []).forEach(p => {
        if (!p || !p.name) return;
        const key = String(p.name).toLowerCase();
        map.set(key, {name: p.name, label: p.label || p.name, enabled: !!p.enabled, seeded: true});
      });
      // 仅来自「运行中」的候选不预置进名单：取消勾选/程序关闭后自然从列表消失
      (running || []).forEach(n => {
        if (!n) return;
        const key = String(n).toLowerCase();
        if (!key || SELF[key] || map.has(key)) return;
        map.set(key, {name: n, label: n, enabled: false, seeded: false});
      });
      apps = Array.from(map.values());
      picked = new Set(apps.filter(a => a.enabled).map(a => a.name.toLowerCase()));
      query = '';
    }
    function refreshCount(){ if (countEl) countEl.textContent = '已选 ' + picked.size + ' 个'; }
    function iconLetter(name){
      const s = String(name || '').trim();
      return s ? s.charAt(0).toUpperCase() : '?';
    }
    function buildRow(app){
      const row = document.createElement('div');
      row.className = 'pick-row' + (picked.has(app.name.toLowerCase()) ? ' on' : '');
      row.dataset.name = app.name;
      const ico = document.createElement('div');
      ico.className = 'pick-ico'; ico.textContent = iconLetter(app.label);
      const meta = document.createElement('div');
      meta.className = 'pick-meta';
      const nm = document.createElement('div');
      nm.className = 'pick-name'; nm.textContent = app.label;
      const pk = document.createElement('div');
      pk.className = 'pick-pkg'; pk.textContent = app.name;
      meta.appendChild(nm); meta.appendChild(pk);
      const ck = document.createElement('div');
      ck.className = 'pick-check';
      ck.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l5 5 9-10"/></svg>';
      row.appendChild(ico); row.appendChild(meta); row.appendChild(ck);
      row.addEventListener('click', () => {
        const key = app.name.toLowerCase();
        if (picked.has(key)) picked.delete(key); else picked.add(key);
        row.classList.toggle('on', picked.has(key));
        refreshCount();   // 落地交给收起弹层时的 commit，勾选过程不反复写服务
      });
      return row;
    }
    function render(){
      if (!listEl) return;
      refreshCount();
      listEl.textContent = '';
      const q = query.trim().toLowerCase();
      const shown = apps.filter(a =>
        !q || a.label.toLowerCase().indexOf(q) >= 0 || a.name.toLowerCase().indexOf(q) >= 0);
      if (!shown.length){
        const em = document.createElement('div');
        em.className = 'pick-empty';
        em.textContent = apps.length ? '没有匹配的进程' : '没读到正在运行的进程';
        listEl.appendChild(em);
        return;
      }
      // 已勾选的排在最前面，其余保持原顺序
      const sorted = shown.slice().sort((a, b) =>
        (picked.has(b.name.toLowerCase()) ? 1 : 0) - (picked.has(a.name.toLowerCase()) ? 1 : 0));
      const frag = document.createDocumentFragment();
      sorted.forEach(a => frag.appendChild(buildRow(a)));
      listEl.appendChild(frag);
    }
    function mount(host){
      listEl = host.querySelector('.pick-list');
      countEl = host.querySelector('.al-pick-count');
      searchEl = host.querySelector('.al-pick-search');
      if (!listEl) return;
      buildApps();
      if (searchEl){
        searchEl.value = query || '';
        searchEl.addEventListener('input', () => { query = searchEl.value || ''; render(); });
      }
      const clearBtn = host.querySelector('.al-pick-clear');
      if (clearBtn) clearBtn.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        picked.clear(); render();
      });
      const doneBtn = host.querySelector('.al-pick-done');
      if (doneBtn) doneBtn.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        finish();            // 唯一保存点，先落盘再收起
        cselClose(true);
      });
      render();
      listEl.scrollTop = 0;
    }
    function unmount(){ listEl = null; countEl = null; searchEl = null; }
    return { load: load, mount: mount, unmount: unmount,
             setMode: setMode, finish: finish, cancel: cancel, renderState: renderState };
  })();
  function setFloatValue(v){
    const s = $('floatSelect');
    if (!s) return;
    // 绕过 enhanceSelects 包过的 value setter：程序化回推状态时不能触发 cselSync，
    // 否则正在操作的「指定」下拉会被立刻关掉。
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    const raw = d && d.set && d.set.__rawSet;
    if (raw) raw.call(s, v); else if (d && d.set) d.set.call(s, v); else s.value = v;
    const trig = s.__cselTrig, label = trig && trig.querySelector('.csel-label');
    if (label) label.textContent = v === 'off' ? '关闭显示' : v === 'global' ? '全局开启' : '指定应用';
  }
  // 档位真正落到原生：change 监听与下拉三按钮共用。
  // 下拉里不用派发 change —— enhanceSelects 的 change → cselSync 会误把刚打开的弹层关掉。
  function applyFloatMode(v){
    // 先切模式再开浮窗：原生 pushFloatState 回推时拿到的已是新模式，触发器不会闪回「开启」。
    if (v !== 'off' && NATIVE.setFloatFilterMode){
      try { NATIVE.setFloatFilterMode(v === 'apps' ? 1 : 0); } catch(e){}
    }
    if (v === 'off' || v === 'global' || v === 'apps'){
      try { NATIVE.setFloatWindow(v !== 'off'); } catch(e){}
    }
  }
  function applyFloatSelect(){
    const s = $('floatSelect');
    if (!s) return;
    let on = false;
    try { on = !!NATIVE.floatWindowEnabled(); } catch(e){}
    setFloatValue(!on ? 'off' : (floatFilterMode === 1 ? 'apps' : 'global'));
    // 下拉里浮窗开着才显示透明度；原生手柄也会改这个值，回推时一并同步
    if (floatAlphaEl){
      floatAlphaEl.hidden = !on;
      syncFloatAlpha();
    }
  }
  // 透明度滑块收进浮窗下拉（每次展开重建 DOM），不再是系统参数里的独立一行。
  // 独立行会在「关闭 → 指定」时插进面板，把弹层锚点挤走，下拉框就不贴按钮了。
  let floatAlphaEl = null;
  function floatAlphaPct(){
    try { return Math.min(100, Math.max(20, NATIVE.floatAlpha ? (NATIVE.floatAlpha() | 0) : 100)); }
    catch(e){ return 100; }
  }
  function buildFloatAlpha(){
    if (!IS_ANDROID || !NATIVE || typeof NATIVE.setFloatAlpha !== 'function') return null;
    const row = document.createElement('div');
    row.className = 'csel-float-alpha';
    row.innerHTML = '<span class="csel-float-alpha-label">透明度</span>' +
      '<input type="range" min="20" max="100" step="5" value="100" />' +
      '<span class="csel-float-alpha-value">100%</span>';
    const alpha = row.querySelector('input'), val = row.querySelector('.csel-float-alpha-value');
    const pct = floatAlphaPct();
    alpha.value = String(pct);
    paintRange(alpha);           // 动态建的滑块没进 enhanceRanges()，轨道填充要自己刷
    val.textContent = pct + '%';
    alpha.addEventListener('input', () => {
      const v = Math.min(100, Math.max(20, alpha.value | 0));
      paintRange(alpha);         // 拖动时 value 由原生控件改，不走包装 setter，必须在这里刷 --p
      val.textContent = v + '%';
      try { NATIVE.setFloatAlpha(v); } catch(e){}
    });
    floatAlphaEl = row;
    return row;
  }
  function syncFloatAlpha(){
    if (!floatAlphaEl) return;
    const alpha = floatAlphaEl.querySelector('input'), val = floatAlphaEl.querySelector('.csel-float-alpha-value');
    const pct = floatAlphaPct();
    if (alpha && alpha.value !== String(pct)){ alpha.value = String(pct); paintRange(alpha); }
    if (val) val.textContent = pct + '%';
  }
  // 原生侧（通知栏 / 浮窗手柄）需要时打开浮窗下拉并落到「指定」档
  window.__waveOpenFloatApps = function(){
    const sel = $('floatSelect'), trig = sel && sel.__cselTrig;
    if (!trig) return;
    const wasApps = sel.value === 'apps';
    setFloatValue('apps');
    // 已经是「指定」档时不要再落原生：原生 setFloatFilterMode 可能反向调用本函数，
    // 再走一遍会反复关/开弹层（表现为滑动图层闪烁错乱）。
    if (!wasApps) applyFloatMode('apps');
    if (cselCur === sel) cselClose();
    openSelect(sel, trig);
  };
  window.__waveFloatState = function(){
    // 原生每次回推都重读模式与数量：确定名单后不用再单独走一条 __waveFloatFilter
    try {
      if (NATIVE.floatFilterMode) floatFilterMode = NATIVE.floatFilterMode() | 0;
      if (NATIVE.floatFilterAppCount) floatFilterCount = NATIVE.floatFilterAppCount() | 0;
    } catch(e){}
    applyFloatSelect();
  };
  window.__waveFloatFilter = function(mode, count){
    floatFilterMode = mode | 0;
    floatFilterCount = count | 0;
    applyFloatSelect();
  };
  (function initFloatWindow(){
    const row = $('floatRow'), sel = $('floatSelect');
    if (!IS_ANDROID || !NATIVE || typeof NATIVE.setFloatWindow !== 'function' || !row || !sel) return;
    row.hidden = false;
    try {
      floatFilterMode = NATIVE.floatFilterMode ? (NATIVE.floatFilterMode() | 0) : 0;
      floatFilterCount = NATIVE.floatFilterAppCount ? (NATIVE.floatFilterAppCount() | 0) : 0;
    } catch(e){}
    applyFloatSelect();
    sel.addEventListener('change', () => applyFloatMode(sel.value));
  })();
  // 安卓端「正在播放」玻璃条：媒体会话只读信息 + 播放控制，1s 轮询原生桥。
  // 未开通知访问时只显示「开启」按钮；开启后自动显示曲目与上一首/播放/下一首。
  (function initMediaBar(){
    const bar = $('mediaBar');
    if (!IS_ANDROID || !NATIVE || !bar || typeof NATIVE.mediaInfo !== 'function') return;
    mediaBarReady = true;
    syncCaptureBars();   // 麦克风模式下保持隐藏，避免和电平条同时出现
    const title = $('mbTitle'), sub = $('mbSub');
    const enable = $('mbEnable'), ctrl = $('mbCtrl'), play = $('mbPlay');
    const actions = bar.querySelector('.mb-actions');
    const coverImg = $('mbCoverImg'), coverPh = $('mbCoverPh');
    const ICO_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L20 12z"/></svg>';
    const ICO_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    let lastKey = '';
    function render(m){
      if (!m) return;
      window.__waveMediaRaw = m;   // 便于 adb / 悬浮窗调试时看原生返回的原始状态
      // 封面只在原生明确带回 art 字段时更新（同一首歌每秒轮询不重复传 base64）
      if (Object.prototype.hasOwnProperty.call(m, 'art')){
        if (m.art){ coverImg.src = m.art; coverImg.hidden = false; coverPh.hidden = true; }
        else { coverImg.removeAttribute('src'); coverImg.hidden = true; coverPh.hidden = false; }
      }
      const active = !!m.state && m.state !== 'none';
      const key = [m.enabled, m.error || '', m.sessions || 0, active ? m.title : '', active ? m.artist : '', active ? m.album : '', m.state].join('|');
      if (key === lastKey) return;
      lastKey = key;
      enable.hidden = !!m.enabled;
      ctrl.hidden = !active;
      // 已开通知访问但当前没有媒体会话时两个按钮都隐藏，分隔线也要一起收掉
      actions.classList.toggle('empty', enable.hidden && ctrl.hidden);
      if (!active){
        title.textContent = m.enabled ? '未检测到正在播放的媒体' : '读取媒体信息';
        sub.textContent = m.error ? ('读取失败：' + m.error)
          : m.enabled ? ('已开启通知访问 · 当前媒体会话 ' + (m.sessions || 0) + ' 个')
                      : '开启通知访问后可显示曲目并控制播放';
        return;
      }
      title.textContent = m.title || m.artist || m.album || '正在播放';
      const bits = [];
      if (m.artist) bits.push(m.artist);
      if (m.album && m.album !== m.artist) bits.push(m.album);
      sub.textContent = bits.join(' · ') || '正在播放';
      const playing = m.state === 'playing';
      if (play.dataset.state !== m.state){
        play.innerHTML = playing ? ICO_PAUSE : ICO_PLAY;
        play.dataset.state = m.state;
      }
      play.title = playing ? '暂停' : '播放';
    }
    function poll(){
      // 麦克风采集时媒体条是隐藏的，没必要每秒去原生拉一次媒体会话
      if (captureSource === 'mic') return;
      try { render(JSON.parse(NATIVE.mediaInfo() || '{}')); } catch(e){}
    }
    enable.addEventListener('click', e => { e.stopPropagation(); NATIVE.requestMediaAccess(); setTimeout(poll, 1500); });
    $('mbPrev').addEventListener('click', e => { e.stopPropagation(); NATIVE.mediaControl('prev'); setTimeout(poll, 300); });
    play.addEventListener('click', e => { e.stopPropagation(); NATIVE.mediaControl('toggle'); setTimeout(poll, 300); });
    $('mbNext').addEventListener('click', e => { e.stopPropagation(); NATIVE.mediaControl('next'); setTimeout(poll, 300); });
    window.__waveMediaRefresh = poll;   // 原生从设置页回来时可主动刷一次
    poll();
    setInterval(poll, 1000);
  })();
  $('flowSpeed').addEventListener('input', () => {
    $('flowSpeedValue').textContent = $('flowSpeed').value;
    scheduleSave();
  });
  syncThemeRow();
  // 性能档：改完立刻按新预算重设画布内部像素，并把档位同步给后端（决定推送帧率上限）
  $('perf').addEventListener('change', e => {
    perf = e.target.value;
    resize();
    pushPerf();
    saveSettings();
  });
  // 时移补偿：只影响取帧位置，不用重建画布
  $('delay').addEventListener('input', e => {
    delayMs = parseFloat(e.target.value) || 0;
    $('delayValue').textContent = String(Math.round(delayMs));
    // 手动调过就记住：安卓端连着蓝牙时不再用默认 200 覆盖它
    delayCustom = true;
    try { localStorage.setItem(DELAY_CUSTOM_KEY, '1'); } catch(err){}
    scheduleSave();
  });
  // ---------- 音源状态 ----------
  let source = 'sys';                 // 'sys' | 'local'
  let ws = null, wsUrl = null, connected = false, retryTimer = null, wsOpenTimer = null;
  let sysBands = null, sysWave = null, sysBass = 0;
  // 运行模式：local 默认 / server 服务 / receiver 接收 / off 关闭
  const MODES = ['local', 'server', 'receiver', 'off'];
  let mode = 'local';
  // 模式切换淡出/淡入时长，必须与 index.css 的 mode-fading 过渡保持一致
  const MODE_FADE_MS = 180;
  let modeFadeTimer = null, modeEnterTimer = null;
  let receiverWs = null;      // 接收模式下解析出的数据地址
  let receiverRaw = '';       // 接收模式最后使用的输入
  let recvStopped = false;    // 手动断开过：再次进入接收模式不自动连（存 localStorage，刷新后照旧）
  let localStatus = null;     // 本机 /api/status 返回
  let statusTimer = null;
  let vizCleared = false;     // 服务/关闭模式下画布是否已清空
  let vizActive = false;      // 当前确实有音频在画；无音频时四种效果都不留任何画面
  let lastSignalAt = -Infinity;  // 最近一次收到「有声音」帧的时刻（performance.now 口径）；-Infinity 表示还没收到过，避免首屏 now 很小时误判为活跃闪出 0 高度柱子
  /** 状态提示专用的静音起点：clearViz() 会把 lastSignalAt 清成 -Infinity，
   *  但「6 秒没声音才提示」必须从最后一次真正出声（或 WS 刚连上）算起，不能跟着渲染状态重置。 */
  let lastAudibleAt = -Infinity;
  const SIGNAL_EPS = 0.01;    // 后端 dB 映射下静音恰为 0；留一点余量给浮点噪声
  /** WS 已连但持续这么久没有有效频谱帧 → 视为「没采集到声音」，显示另一套文案 */
  const NO_SIGNAL_MS = 6000;
  let lastStatusText = '';   // 避免渲染循环每帧写 DOM
  let sysHold = null, sysBassHold = 0;   // 帧间峰值保底：消息堆积时也不丢瞬态
  let localBands = new Float32Array(72), localWave = new Float32Array(2048), localBass = 0;
  /** 无音频 / 断流：把画面和所有可视化状态一起归零（柱状/镜面/网格/粒子都不留残影） */
  function clearViz(){
    smooth.fill(0);
    if (sysHold) sysHold.fill(0);
    if (sysBands) sysBands.fill(0);
    if (sysWave) sysWave.fill(0);
    sysBass = 0; sysBassHold = 0;
    localBands.fill(0); localWave.fill(0); localBass = 0;
    bassSmooth = 0;
    beatMean = 0; beatVar = 0; beatLast = -1e9; beatPulse = 0; beatJustHit = 0;
    snareMean = 0; snareVar = 0; noiseMean = 0; noiseVar = 0; snareLast = -1e9; hitLast = -1e9; rhythmEnv.fill(0); rhythmRiseMean = 0; rhythmRiseVar = 0; rhythmReady = false; rhythmLastHit = -1e9;
    dq.n = 0; dq.head = dq.tail = 0; dq.lastT = -1;   // 丢掉静音前的残留帧
    lastSignalAt = -Infinity;   // 回到「尚无信号」态：重连后首帧到达前不判活，避免再次闪 0 高度柱子
    g.clearRect(0,0,cw,ch);
    $('glow').style.opacity = '0';
    vizActive = false;
  }
  // ---------- 性能档：画布内部像素上限 ----------
  // 后端（server.py / CaptureService）另有推送帧率上限，两边一起决定整机开销。
  const PERF_BUDGET = { ultra: 4200000, balanced: 2600000, smooth: 1300000 };
  let perf = $('perf').value || 'balanced';
  const pixelBudget = () => PERF_BUDGET[perf] || PERF_BUDGET.balanced;
  // ---------- 时移缓冲（蓝牙延迟补偿）----------
  // 蓝牙耳机/音箱走 A2DP，声音到耳朵比系统混音晚 150~400ms；而我们抓的是编码前的音频，
  // 于是画面总比「听到的声音」早。把收到的帧先存起来、延后 delayMs 再取出来画即可对齐。
  // 反向（提前显示）需要预测未来，做不到。
  const DQ_CAP = 220;                    // 220 帧 ≈ 2.4s @90fps，够 600ms 时移 + 卡顿余量
  const dq = { bands: [], wave: [], t: new Float64Array(DQ_CAP), bass: new Float32Array(DQ_CAP),
               head: 0, tail: 0, n: 0, lastT: -1 };
  let delayMs = 0;
  function dqInit(nb, nw){
    dq.bands.length = dq.wave.length = 0;
    for (let i=0;i<DQ_CAP;i++){
      dq.bands.push(new Float32Array(nb));
      dq.wave.push(nw ? new Float32Array(nw) : null);
    }
    if (!sysHold || sysHold.length !== nb) sysHold = new Float32Array(nb);
    dq.head = dq.tail = dq.n = 0; dq.lastT = -1;
  }
  function dqPush(bandsArr, waveArr, bass, t){
    const nb = bandsArr.length;
    if (!dq.bands.length || dq.bands[0].length !== nb) dqInit(nb, waveArr ? waveArr.length : 0);
    const i = dq.head, B = dq.bands[i], W = dq.wave[i];
    for (let k=0;k<nb;k++) B[k] = bandsArr[k] || 0;
    if (W && waveArr) for (let k=0;k<W.length;k++) W[k] = waveArr[k] || 0;
    dq.bass[i] = bass; dq.t[i] = t;
    dq.head = (i + 1) % DQ_CAP;
    if (dq.n < DQ_CAP) dq.n++;
    else dq.tail = (dq.tail + 1) % DQ_CAP;    // 满了丢最旧的
  }
  /** 取「now - delayMs」那一帧交给渲染；顺带把这段时间新跨过的帧的峰值并进 sysHold（不丢瞬态） */
  function dqPick(now){
    if (!dq.n) return false;
    const target = now - delayMs;
    let picked = -1;
    for (let n=0;n<dq.n;n++){
      const i = (dq.tail + n) % DQ_CAP;
      if (dq.t[i] <= target) picked = i; else break;
    }
    if (picked < 0) picked = dq.tail;         // 缓冲还没攒够：先用最旧的帧，别空着
    const nb = dq.bands[picked].length;
    if (!sysHold || sysHold.length !== nb) sysHold = new Float32Array(nb);
    // 峰值只并「这一轮新跨过的帧」，用帧时间戳去重。
    // 渲染循环比推送快得多，同一帧会被连着取到好几次；若每次都重并一次，sysHold 就被
    // 上一帧的峰值顶住不回落，柱子收缩时看着就是残影。
    const until = dq.t[picked];
    for (let n=0;n<dq.n;n++){
      const i = (dq.tail + n) % DQ_CAP;
      if (dq.t[i] > until) break;
      if (dq.t[i] <= dq.lastT) continue;      // 已经并过
      const B = dq.bands[i];
      for (let k=0;k<B.length;k++) if (B[k] > sysHold[k]) sysHold[k] = B[k];
      if (dq.bass[i] > sysBassHold) sysBassHold = dq.bass[i];
      dq.lastT = dq.t[i];
    }
    sysBands = dq.bands[picked];
    if (dq.wave[picked]) sysWave = dq.wave[picked];
    sysBass = dq.bass[picked];
    return true;
  }
  // 本地音乐（Web Audio）—— 播放条与「添加音乐」已停用，默认模式只监听系统音频
  const audio = $('audio');
  let audioCtx = null, analyser = null, freqData = null, timeData = null;
  let tracks = [], current = -1;
  // audio.volume = parseFloat($('vol').value);   // 音量控件随播放条一起停用
  const sens = () => parseFloat($('sensitivity').value);
  const contrastVal = () => parseFloat($('contrast').value) / 100;
  const styleVal = () => parseFloat($('style').value) / 100;
  // 回落：在律动给出的基准衰减上，按「半衰时间」做倍率偏移。50 = 与律动完全一致（向后兼容），
  // 0 = 慢 2.5 倍（更饱满），100 = 快 2.5 倍（更错落）。起音不受它影响，所以能「快落慢起」。
  const fallVal = () => parseFloat($('fall').value) / 100;
  function fallHalfFrames(){
    const base = 0.995 - styleVal() * 0.23;
    const half = Math.log(0.5) / Math.log(base);          // 律动给出的基准半衰（60fps 帧数）
    return Math.max(1, half * Math.pow(2.5, 1 - 2 * fallVal()));
  }
  function syncFallLabel(){
    const el = $('fallValue');
    if (el) el.textContent = Math.round(fallHalfFrames() * 16.67) + 'ms';
  }
  // 频谱参数标签（主题文件里的 style/fall/sensitivity/contrast 写回控件后统一刷新）
  function syncSpectrumLabels(){
    syncFallLabel();
    $('styleValue').textContent = $('style').value;
    $('sensitivityValue').textContent = Number($('sensitivity').value).toFixed(1);
    $('contrastValue').textContent = $('contrast').value;
  }
  const frameInterval = () => 1000 / parseFloat($('fps').value);
  let lastFrame = performance.now(), lastSample = lastFrame, bassSmooth = 0;
  // 开发者模式：低频鼓点包络与自适应检测状态（关闭时不参与绘制）
  let beatMean = 0, beatVar = 0, beatLast = -1e9, beatPulse = 0, beatJustHit = 0;
  // 换色触发：频带整体起伏为主、强底鼓为补充；原理同柱子起伏，与当前效果类型无关
  const SNARE_LO = 5, SNARE_HI = 7;   // bands[5..6] 约 164-328Hz（48kHz 采样），军鼓主体
  const NOISE_LO = 14, NOISE_HI = 31; // bands[14..30] 约 1.0-4.1kHz，军鼓砂噪声
  let snareMean = 0, snareVar = 0, noiseMean = 0, noiseVar = 0, snareLast = -1e9;
  let hitLast = -1e9;
  // 每频带平滑包络与「同时上冲根数」的慢基线（数秒级），柱形同款起音快 / 回落慢
  const RHY_BANDS = 72;
  const rhythmEnv = new Float32Array(RHY_BANDS);
  let rhythmRiseMean = 0, rhythmRiseVar = 0;
  // ---------- 软限幅 + 对比度 ----------
  // 软限幅：原来直接 min(1, x)，灵敏度一调高把 0.5 以上的频带全切成 1.00，
  // 响亮段落的所有柱子一样高、层次全丢。这里 0.86 以下完全线性（默认观感不变），
  // 超过后按双曲曲线平滑逼近 1 但永不截断，高端仍保留可分辨的差异。
  const SOFT_KNEE = 0.86;
  function softClip(x){
    if (x <= SOFT_KNEE) return x;
    const t = (x - SOFT_KNEE) / (1 - SOFT_KNEE);
    return SOFT_KNEE + (1 - SOFT_KNEE) * (t / (1 + t));
  }
  // 对比度：以 CENTER 为不动点的分段 S 曲线。s=0 时严格线性（可完全回退到改造前），
  // s 越大两侧拉得越开：高于中心的更高、低于中心的更低，且以中心为界高度不变，
  // 所以它只改「斜率/曲率」，不会和灵敏度（整体平移缩放）互相干扰。
  const CONTRAST_CENTER = 0.35;
  function contrastShape(x, s){
    if (s <= 0.001) return x;
    const a = s * 4;                          // 0~4；a→0 时 tanh 比值退化为线性
    const norm = Math.tanh(a);
    const c = CONTRAST_CENTER;
    if (x >= c){
      const t = (x - c) / (1 - c);
      return c + (1 - c) * (Math.tanh(a * t) / norm);
    }
    const t = (c - x) / c;
    const v = c - c * (Math.tanh(a * t) / norm);
    return v > 0 ? v : 0;
  }
  const shape = (x, s) => contrastShape(softClip(x), s);
  // 衰落：先由律动给出基准半衰，再由「回落」滑块按倍率调整；每「基准帧」保留的比例即 0.5^(1/半衰)
  const motionDecay = dt => {
    const d = Math.pow(0.5, 1 / fallHalfFrames());
    return Math.pow(d, Math.min(3, dt / 16.67));
  };
  const motionAttack = dt => 1 - Math.pow(1 - (0.05 + styleVal() * 0.35), Math.min(3, dt / 16.67));
  // 瞬态保底：强起音（鼓点/节拍器）直接跟上，不被慢速平滑吃掉
  const motionSnap = dt => 1 - Math.pow(1 - 0.65, Math.min(3, dt / 16.67));
  const canvas = $('viz'), g = canvas.getContext('2d', { alpha: true, desynchronized: true });
  let cw = 0, ch = 0;
  // 柱数提前声明：首次 resize() → repaintColors() 就要读它，放在原位置会因 TDZ 抛错。
  let N = parseInt($('bars').value, 10) || 100;
  // 主题色 → 水色：保留色相，饱和度兜底，亮度由调用方给（浅色模式下压亮度用）。
  // 不能直接拿 theme.colors 原色去画白底：薄荷/柠檬这类浅色会糊成一片灰白。
  function waterHsl(hex, light, satMin){
    const n = parseInt(hex.slice(1), 16);
    const r = ((n>>16)&255)/255, g2 = ((n>>8)&255)/255, b = (n&255)/255;
    const mx = Math.max(r,g2,b), mn = Math.min(r,g2,b), d = mx - mn;
    let h = 0;
    if (d > 1e-6){
      if (mx === r) h = ((g2 - b) / d) % 6;
      else if (mx === g2) h = (b - r) / d + 2;
      else h = (r - g2) / d + 4;
      h = (h * 60 + 360) % 360;
    }
    const L0 = (mx + mn) / 2;
    const s0 = d < 1e-6 ? 0 : d / (1 - Math.abs(2 * L0 - 1));
    return { h: Math.round(h), s: Math.round(Math.min(1, Math.max(satMin || 0.55, s0)) * 100), l: light };
  }
  // 宿主只负责算「当前该用哪三个颜色」，怎么画完全交给主题插件
  function repaintColors(){
    if (!cw || !ch) return;
    const light = lightMode();
    COL = light
      ? theme.colors.map(c => { const w = waterHsl(c, 50); return hslHex(w.h, Math.max(w.s, 60), 50); })
      : theme.colors.slice();
  }
  function rebuildPaint(){ repaintColors(); }
  function resize(){
    const r = canvas.getBoundingClientRect();
    cw = Math.max(1, r.width); ch = Math.max(1, r.height);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const q = new URLSearchParams(location.search).get('dpr');
    if (q) dpr = Math.max(0.5, Math.min(2, parseFloat(q) || dpr));
    else dpr = Math.min(dpr, Math.sqrt(pixelBudget() / (cw * ch)));  // 按性能档限制内部像素总量，2K 全屏自动降采样
    pluginDpr = dpr;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuildPaint();
    callPluginResize();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  let smooth = new Float32Array(N);
  // 分布模式：预计算每根柱子的取样位置(0~1, 乘 data.length 得频带索引)与幅度权重
  // linear 线性 / mirror 镜像(低频居中) / bell 钟形加权(中间灵敏) / both 两者叠加
  let barPos = new Float32Array(N), barWeight = new Float32Array(N);
  function rebuildLayout(){
    const mode = $('layout').value;
    const mirror = mode === 'mirror' || mode === 'both';
    const bell   = mode === 'bell'   || mode === 'both';
    const c = (N - 1) / 2;
    for (let i=0;i<N;i++){
      const d = c > 0 ? Math.abs(i - c) / c : 0;   // 0=中心, 1=两端
      barPos[i] = mirror ? d * (N - 1) / N : i / N; // 镜像时中心取最低频、两端取最高频
      barWeight[i] = bell ? 0.28 + 0.72 * (1 - d*d) : 1;  // 钟形：中心 1.0，边缘 0.28
    }
  }
  function applyBarCount(){
    const v = Math.max(16, Math.min(128, parseInt($('bars').value, 10) || 100));
    $('barValue').textContent = String(v);   // 始终同步，即使 N 未变化（如从 localStorage 恢复）
    if (v !== N){
      N = v; smooth = new Float32Array(N);
      bandOut.fill(0, N);              // 清掉减少柱数后留在尾部的旧频带值
      bandView = bandOut.subarray(0, N);
      callPluginResize();              // 让主题重建依赖柱数的缓存，并清空峰值/余晖状态
      repaintColors();
    }
    barPos = new Float32Array(N); barWeight = new Float32Array(N);
    rebuildLayout();
  }
  $('bars').addEventListener('input', () => { applyBarCount(); scheduleSave(); });
  $('layout').addEventListener('change', () => { rebuildLayout(); scheduleSave(); });
  ['theme','flowSpeed','layout','bars'].forEach(k => {
    const el = $(k); if (!el) return;
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', markThemeCustom);
  });
  $('fps').addEventListener('input', () => { $('fpsValue').textContent = $('fps').value; scheduleSave(); });
  // 只有这四项被用户改动才把下拉落到「自定义」；其它参数（含配色）与预设无关
  $('style').addEventListener('input', () => { $('styleValue').textContent = $('style').value; syncFallLabel(); markCustom(); scheduleSave(); });
  $('fall').addEventListener('input', () => { syncFallLabel(); markCustom(); scheduleSave(); });
  $('sensitivity').addEventListener('input', () => { $('sensitivityValue').textContent = Number($('sensitivity').value).toFixed(1); markCustom(); scheduleSave(); });
  $('contrast').addEventListener('input', () => {
    $('contrastValue').textContent = $('contrast').value;
    markCustom();
    scheduleSave();
  });
  // 鼓点强化已独立成常规控件，不再受「开发模式」开关约束
  $('beatBoost').addEventListener('input', () => {
    $('beatValue').textContent = $('beatBoost').value;
    scheduleSave();
  });
  // ---------- 频谱数据连接 ----------
  // 本机服务上报过的数据地址（服务改用其他端口时也能自动跟上，不必带 ?port= 参数）
  let localWsHint = null;
  const explicitPort = new URLSearchParams(location.search).get('port');
  function defaultWs(){
    if (localWsHint && !explicitPort) return localWsHint;
    // 服务只监听 IPv4（0.0.0.0），而 localhost 常先解析到 ::1，会白白多一轮失败重试
    let host = location.hostname || 'localhost';
    if (host === 'localhost' || host === '[::1]' || host === '::1') host = '127.0.0.1';
    return 'ws://' + host + ':' + (explicitPort || '8765');
  }
  // 当前模式真正需要的数据地址；null 表示不该连接
  function desiredWs(){
    if (source === 'local') return null;
    if (mode === 'receiver') return receiverWs;
    if (mode === 'server' || mode === 'off') return null;
    return defaultWs();
  }
  function scheduleRetry(){
    if (retryTimer || !desiredWs()) return;
    retryTimer = setTimeout(() => { retryTimer = null; connectSys(); }, 2000);
  }
  function closeWs(){
    if (retryTimer){ clearTimeout(retryTimer); retryTimer = null; }
    if (wsOpenTimer){ clearTimeout(wsOpenTimer); wsOpenTimer = null; }
    if (ws){ try { ws.close(); } catch(e){} ws = null; }
    wsUrl = null;
    connected = false;
  }
  // force=true：切回默认/接收地址变化时丢掉旧连接重来。旧 socket 卡在 CONNECTING 时
  // 早退会让空态一直挂着，所以模式切换必须强制重连。
  function connectSys(force){
    if (retryTimer){ clearTimeout(retryTimer); retryTimer = null; }
    if (wsOpenTimer){ clearTimeout(wsOpenTimer); wsOpenTimer = null; }
    const url = desiredWs();
    if (!url){ closeWs(); updateEmpty(); return; }
    if (!force && ws && wsUrl === url && ws.readyState === 1) return;
    if (ws){ try { ws.close(); } catch(e){} ws = null; connected = false; }
    wsUrl = url;
    let sock;
    try { sock = new WebSocket(url); }
    catch(e){ scheduleRetry(); return; }
    ws = sock;
    // 连接卡住（服务端 accept 被堵、后台被节流）时也要重来，别让空态永远留在画面上
    wsOpenTimer = setTimeout(() => {
      wsOpenTimer = null;
      if (ws !== sock || sock.readyState === 1) return;
      try { sock.close(); } catch(e){}
      scheduleRetry();
    }, 4000);
    sock.onopen = () => {
      if (ws !== sock) return;
      if (wsOpenTimer){ clearTimeout(wsOpenTimer); wsOpenTimer = null; }
      connected = true;
      clearViz();   // 丢掉上一条连接的残留帧与画面
      // 静音计时从「刚连上」开始：无播放进入应用时不立刻弹提示，满 6 秒仍未出声才显示
      lastAudibleAt = performance.now();
      $('empty').classList.add('hide');
      updateRecvState();
      // 连上后让整条面板随控制条一起淡出
      if (mode === 'receiver') showControls();
    };
    sock.onmessage = e => {
      if (ws !== sock || source !== 'sys') return;
      try {
        const d = JSON.parse(e.data);
        // 静音帧（dB 映射后全 0）不算「有音频」。系统音源在无声时干脆不推帧，
        // 所以两种断流方式统一记到 lastSignalAt，由渲染循环判活。
        if (d.bands){
          let pk = 0;
          for (let i=0;i<d.bands.length;i++) if (d.bands[i] > pk) pk = d.bands[i];
          if (pk > SIGNAL_EPS){
            lastSignalAt = performance.now();
            lastAudibleAt = lastSignalAt;   // 暂停播放后从最后一次真正出声重新计 6 秒
          }
        }
        // 先进时移缓冲，由渲染循环按 delayMs 取帧（delay=0 时等于直通）
        if (d.bands) dqPush(d.bands, d.wave || null, d.bass || 0, performance.now());
      } catch(err){ console.warn(err); }
    };
    sock.onclose = () => {
      if (ws !== sock) return;   // 旧连接被替换或已主动断开，忽略这次回调，别把新连接状态带崩
      if (wsOpenTimer){ clearTimeout(wsOpenTimer); wsOpenTimer = null; }
      ws = null; wsUrl = null;
      connected = false;
      clearViz();   // 连接断开后不再有音频，立刻抹掉画面，不等判活超时
      updateRecvState();
      if (mode === 'receiver') showControls();   // 断线时把淡出的面板唤回，方便改地址
      const next = desiredWs();
      if (!next){ updateEmpty(); return; }
      if (mode === 'receiver'){
        $('emptyTitle').textContent = '等待远程服务…';
        $('emptySub').textContent = '请检查服务地址，或确认对方已切到「服务」模式';
      } else {
        $('emptyTitle').textContent = '等待系统音频…';
        $('emptySub').textContent = '请先运行服务端，将自动重连';
      }
      updateEmpty();
      scheduleRetry();
    };
  }
  // 安卓端从桌面回到应用时由原生主动唤醒：后台 WS 被断开 + setTimeout 被节流时，
  // onclose 可能迟迟不回调，connected 还是脏的 true，画面就一直空着。
  // 不能只看 connected，必须看 socket 真实 readyState；不是 OPEN 就强制重连。
  window.__waveWake = function(){
    try {
      resize();                       // 回前台后 canvas 尺寸可能变化，重设一次
      const want = desiredWs();
      if (want && (!connected || !ws || ws.readyState !== 1)) connectSys(true);
      lastSample = performance.now(); lastFrame = lastSample;
      vizCleared = false;
    } catch(e){}
  };
  // ---------- 本地音乐：初始化 Web Audio ----------
  function initAudioGraph(){
    if (audioCtx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC){ console.warn('浏览器不支持 Web Audio API'); return false; }
    audioCtx = new AC();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;             // 与服务端分析窗口一致
    analyser.smoothingTimeConstant = 0;  // 时间平滑统一交给前端，手感与系统音源一致
    freqData = new Uint8Array(analyser.frequencyBinCount);   // 1024
    timeData = new Uint8Array(analyser.fftSize);             // 2048
    const srcNode = audioCtx.createMediaElementSource(audio);
    srcNode.connect(analyser);
    analyser.connect(audioCtx.destination);
    return true;
  }
  function resumeCtx(){ if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(()=>{}); }
  function fmtTime(s){
    if (!isFinite(s) || s < 0) s = 0;
    return Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0');
  }
  function updatePlayerInfo(){
    const nameEl = $('pName');
    if (!nameEl) return;   // 播放条已停用（默认模式只监听系统音频）
    nameEl.textContent = current >= 0 ? tracks[current].name : '未选择音乐';
    $('pCount').textContent = tracks.length ? '(' + (current+1) + '/' + tracks.length + ')' : '';
    $('playBtn').textContent = audio.paused ? '▶' : '❚❚';
  }
  function renderList(){
    const el = $('trackList');
    if (!el) return;       // 播放列表随播放条一起停用
    el.innerHTML = '';
    if (!tracks.length){
      const row = document.createElement('div');
      row.className = 'track-item empty-item';
      row.textContent = '暂无音乐，点击「添加音乐」或直接拖入音频文件';
      el.appendChild(row);
      return;
    }
    tracks.forEach((t, i) => {
      const row = document.createElement('div');
      row.className = 'track-item' + (i === current ? ' active' : '');
      const name = document.createElement('span');
      name.className = 'tn';
      name.textContent = (i+1) + '. ' + t.name;
      name.title = t.name;
      name.addEventListener('click', () => { current = i; playCurrent(); });
      const del = document.createElement('button');
      del.className = 'del'; del.textContent = '×'; del.title = '移除';
      del.addEventListener('click', e => { e.stopPropagation(); removeTrack(i); });
      row.appendChild(name); row.appendChild(del);
      el.appendChild(row);
    });
  }
  /** 最底层服务状态水印：只由「本机/远程 + WS 是否连上 + 有没有频谱」三个维度决定。
   *  浮窗被动页、关闭模式、本地音乐音源都不显示；文案按平台区分授权指引。 */
  function statusHintText(now){
    if (WIDGET_MODE || mode === 'off' || source === 'local') return '';
    // 静音起点只认最后一次真正出声 / 刚连上的时刻。lastSignalAt 会被 clearViz()
    // 在停播后清成 -Infinity，拿它判 6 秒会立刻超时，必须用独立的 lastAudibleAt。
    const silentMs = now - (Number.isFinite(lastAudibleAt) ? lastAudibleAt : now);
    if (mode === 'receiver'){
      if (!receiverWs) return '远程服务未连接 · 请填入对方地址并连接';
      if (!connected) return '远程服务连接中 · 每 2 秒重试';
      if (silentMs > NO_SIGNAL_MS) return '远程服务已连接，暂未收到频谱数据';
      return '';
    }
    if (mode === 'server'){
      // 服务模式按设计不开 WS，连通性看本机 /api/status 轮询
      if (!localStatus) return '本机服务未连接 · 正在重试';
      if (!localStatus.capture) return '本机服务已停止采集 · 请在默认模式开启监听';
      return '';
    }
    // 默认模式：WS 本身就是本机采集服务的数据通道
    if (!connected) return '本机服务未连接 · 正在重试';
    if (silentMs > NO_SIGNAL_MS){
      return IS_ANDROID
        ? '没有采集到系统音频，授权时请选择「整个屏幕」，或者切换到「麦克风」采集'
        : '没有检测到系统音频，请确认系统音频采集权限或输出设备';
    }
    return '';
  }
  function updateStatusHint(now){
    const el = $('statusHint');
    if (!el) return;
    const text = statusHintText(now == null ? performance.now() : now);
    if (text === lastStatusText) return;
    lastStatusText = text;
    if (text){ el.textContent = text; el.classList.add('show'); }
    else el.classList.remove('show');
  }
  function updateEmpty(){
    const el = $('empty');
    // 系统音源的服务状态统一交给 #statusHint，避免空态大字与水印重复出现
    if (source === 'sys' || mode !== 'local'){
      el.classList.add('hide');
    } else {
      const show = tracks.length === 0;
      if (show){
        $('emptyTitle').textContent = '还没有音乐';
        $('emptySub').textContent = '把音频文件拖进页面，或点击「添加音乐」导入';
      }
      el.classList.toggle('hide', !show);
    }
    updateStatusHint();
  }
  function playCurrent(){
    if (current < 0 || current >= tracks.length) return;
    if (!initAudioGraph()) return;
    resumeCtx();
    if (audio.src !== tracks[current].url) audio.src = tracks[current].url;
    audio.play().catch(err => console.warn('播放失败：', err));
    renderList(); updatePlayerInfo();
  }
  function step(d){
    if (!tracks.length) return;
    current = (current + d + tracks.length) % tracks.length;
    playCurrent();
  }
  function removeTrack(i){
    const t = tracks[i];
    if (!t) return;
    if (audio.src === t.url){ audio.pause(); audio.removeAttribute('src'); audio.load(); }
    URL.revokeObjectURL(t.url);
    tracks.splice(i, 1);
    if (!tracks.length) current = -1;
    else if (i < current) current--;
    else if (i === current) current = Math.min(current, tracks.length - 1);
    renderList(); updatePlayerInfo(); updateEmpty();
    if (current >= 0 && !audio.paused && source === 'local') playCurrent();
  }
  // 本地音乐导入与音源切换已停用（默认模式只监听系统音频），代码保留在此便于恢复
  /*
  function loadFiles(fileList){
    const files = Array.prototype.slice.call(fileList || []).filter(f =>
      (f.type && f.type.indexOf('audio/') === 0) || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(f.name));
    if (!files.length) return;
    if (!initAudioGraph()) return;
    const start = tracks.length;
    files.forEach(f => tracks.push({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) }));
    setSource('local');
    renderList();
    if (current < 0){ current = start; playCurrent(); }
    else updatePlayerInfo();
    updateEmpty();
  }
  // ---------- 音源切换（互斥） ----------
  function setSource(next){
    if (source === next) return;
    if (mode !== 'local') return;   // 其他模式下不使用本地音源
    source = next;
    smooth.fill(0); bassSmooth = 0;
    if (next === 'local'){
      closeWs();
      $('player').classList.remove('off');
      sysbar.classList.add('off');   // 系统媒体控制条只属于系统音源
      stopSysPolling();
      resumeCtx();
    } else {
      audio.pause();
      $('trackList').classList.remove('show');
      $('player').classList.add('off');
      sysbar.classList.remove('off');
      startSysPolling();
      $('emptyTitle').textContent = '正在连接系统音频…';
      $('emptySub').textContent = '若未显示画面，请先运行服务端';
      connectSys();
    }
    Array.prototype.forEach.call($('sources').children, b => b.classList.toggle('active', b.dataset.source === next));
    showControls(); updateEmpty(); updatePlayerInfo();
  }
  */
  // ---------- 本地数据分析（对齐服务端格式） ----------
  function readLocal(){
    if (source !== 'local') return;
    if (!analyser || audio.paused || audio.ended){
      localBands.fill(0); localWave.fill(0); localBass = 0;
      return;
    }
    analyser.getByteFrequencyData(freqData);
    const maxBin = Math.max(2, Math.floor(freqData.length * 0.72));
    for (let i=0;i<localBands.length;i++){
      const a = Math.floor(Math.pow(i / localBands.length, 1.7) * maxBin);
      const b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / localBands.length, 1.7) * maxBin));
      let sum = 0, cnt = 0;
      for (let j=a; j<b && j<freqData.length; j++){ sum += freqData[j]; cnt++; }
      localBands[i] = cnt ? (sum / cnt) / 255 : 0;
    }
    let bs = 0;
    for (let i=0;i<10;i++) bs += localBands[i];
    localBass = bs / 10;
    analyser.getByteTimeDomainData(timeData);
    for (let i=0;i<timeData.length;i++) localWave[i] = ((timeData[i] - 128) / 128) * 2.2;
  }
  // ---------- 自绘下拉：原生 select 退化成纯值容器 ----------
  // Android WebView 的 select 展开列表是系统控件（Material 列表 + 水波纹 + 48dp 行高），
  // 页面 CSS 完全够不着，所以这里只保留 select 存值/派发 change，视觉与交互全部自己画：
  // 触发器塞在原来的 .glass 行里，弹层挂在 body 上（fixed，不会被 overflow 容器裁切，
  // 下方空间不够时自动向上翻转）。选择时改 selectedIndex 并手动派发 change，
  // 现有监听、localStorage、主题系统都不用改。
  let cselCur = null, cselActive = -1, cselPop = null;
  // 全屏是 stage.requestFullscreen()：全屏时 body 上的弹层会被一起藏掉，所以挂到全屏元素里
  function cselHost(){ return document.fullscreenElement || document.body; }
  function cselPopEl(){
    if (cselPop) return cselPop;
    const p = document.createElement('div');
    p.className = 'csel-pop'; p.id = 'cselPop'; p.setAttribute('role', 'listbox');
    cselHost().appendChild(p);
    cselPop = p;
    return p;
  }
  function cselSync(sel){
    const trig = sel.__cselTrig;
    if (!trig) return;
    const opt = sel.options[sel.selectedIndex] || sel.options[0];
    const label = trig.querySelector('.csel-label');
    if (label) label.textContent = opt ? opt.textContent.trim() : '';
    trig.disabled = !!sel.disabled;
    if (cselCur === sel) cselClose();   // 值被外部程序化改掉时，别留着旧弹层
  }
  // 主题弹层的首行是「保存 / 导出 / 导入」工具栏，不能再用 children 下标直接对应 option
  function cselOpts(){
    return cselPop ? Array.prototype.slice.call(cselPop.querySelectorAll('.csel-opt')) : [];
  }
  // 主题弹层是「工具栏 + 独立滚动列表」两段结构（见 .csel-scroll），滚动容器不是弹层本身
  function cselScrollBox(){
    return (cselPop && cselPop.querySelector('.csel-scroll')) || cselPop;
  }
  function cselScrollTo(idx){
    const box = cselScrollBox();
    if (!box) return;
    const act = cselOpts()[idx];
    if (!act) return;
    const want = act.offsetTop - (box.clientHeight - act.offsetHeight) / 2;
    box.scrollTop = Math.max(0, want);
  }
  function cselHighlight(){
    if (!cselPop) return;
    cselOpts().forEach((b, i) => b.classList.toggle('active', i === cselActive));
    cselScrollTo(cselActive);
  }
  function cselMove(dir){
    if (!cselCur) return;
    const opts = cselCur.options, n = opts.length;
    let i = cselActive;
    for (let k = 0; k < n; k++){
      i = (i + dir + n) % n;
      if (!opts[i].disabled) break;
    }
    cselActive = i;
    cselHighlight();
  }
  function cselPlace(trig){
    const pop = cselPop;
    if (!pop || !trig) return;
    // 行内下拉：对齐整行而不是右边那一小段触发区（触发区只有 16px 高，
    // 按它算会出现「弹层压住行底边」的 2~8px 重叠）
    const anchor = trig.closest('.glass') || trig;
    const r = anchor.getBoundingClientRect();
    const vw = innerWidth, vh = innerHeight, pad = 8;
    const isTheme = pop.classList.contains('csel-theme');
    // 浮窗 / 联动名单弹层都含搜索框 + 列表，很高：都优先在行下方展开、不翻到顶部。
    const isTall = pop.classList.contains('csel-float') || pop.classList.contains('csel-al');
    // 名单展开后很高，底部要留够边距（含手势区），不能贴着屏幕底
    const bottomPad = isTall ? 22 : pad;
    // 宽度一律跟整行等宽：候选框和上面的按钮必须一样宽。下限压到 120px，
    // 竖屏模式/主题缩成半行后弹层也能跟着收窄，不再被 150px 下限撑得比按钮宽。
    // 浮窗/联动名单在窄面板里很窄，弹层再跟行等宽会把程序名挤成省略号
    const w = Math.min(Math.max(r.width, isTall ? 230 : 120), vw - pad * 2);
    pop.style.width = w + 'px';
    // 名单弹层上限放宽到 480；主题弹层工具栏 + 条目多，放宽到 430。
    // 优先在行下方展开：若按固定 480 算，从「关闭」切档可能因下方放不下而翻到屏幕顶部——
    // 先按剩余空间压高度，绝不翻上去。
    const below = r.bottom + 6;
    let maxH = isTall ? 480 : isTheme ? 430 : 340;
    if (isTall) maxH = Math.min(maxH, Math.max(180, vh - below - bottomPad));
    pop.style.maxHeight = Math.min(vh * 0.75, maxH) + 'px';
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    const left = Math.min(Math.max(pad, r.left), vw - pw - pad);
    let top = below;
    if (top + ph > vh - bottomPad){
      if (isTall) top = Math.max(pad, vh - bottomPad - ph);   // 贴底时上移，不翻到顶部
      else top = Math.max(pad, r.top - ph - 6);                // 其他下拉仍翻到上方
    }
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }
  function cselClose(refocus){
    if (!cselCur) return;
    const closing = cselCur;
    const trig = closing.__cselTrig;
    // 浮窗名单只在「指定」档收起时落地。点「关闭/开启」时值已经改掉，
    // 再 commit 会让原生 applyPickedApps 把 wanted 强制设回 true（点关闭反而变成开启）。
    if (closing.id === 'floatSelect' && floatPicker){
      const s = $('floatSelect');
      if (s && s.value === 'apps'){
        try { floatPicker.commit(); } catch(e){}
      }
      floatPicker.unmount();
      floatAlphaEl = null;   // 弹层已清空，别让回推状态更新到已脱离 DOM 的滑块
    }
    if (closing.id === 'alSelect' && alPicker){
      // 联动只在「完成」里落盘；这里收起时没点过完成就回滚草稿（点过则 cancel 自行跳过）
      try { alPicker.cancel(); } catch(e){}
      alPicker.unmount();
    }
    cselCur = null; cselActive = -1;
    if (trig){
      trig.setAttribute('aria-expanded', 'false');
      if (refocus) trig.focus();
    }
    if (cselPop){ cselPop.classList.remove('show'); cselPop.textContent = ''; }
  }
  function cselPick(sel, idx){
    const opt = sel.options[idx];
    if (!opt || opt.disabled) return;
    const changed = sel.selectedIndex !== idx;
    sel.selectedIndex = idx;
    cselClose(true);   // 先收起并回焦，再派发 change（避免 cselSync 抢先收起导致焦点丢失）
    if (changed) sel.dispatchEvent(new Event('change', {bubbles:true}));
    cselSync(sel);
  }
  // 主题弹层首行：保存 / 导出 / 导入。点完先收起弹层，再走各自的对话框
  function themeBar(){
    const bar = document.createElement('div');
    bar.className = 'csel-bar';
    [
      ['保存', '把当前参数与渲染方式存成一个新主题（写入 Themes/customizes）', () => saveCurrentTheme()],
      ['导出', '把当前主题导出为 .mwtheme 文件', () => exportCurrentTheme()],
      ['导入', '选择 .mwtheme / .json 文件导入主题', () => pickThemeFile()]
    ].forEach(function(item){
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'csel-act';
      b.textContent = item[0]; b.title = item[1];
      b.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        cselClose();
        item[2]();
      });
      bar.appendChild(b);
    });
    return bar;
  }
  // 浮窗「指定」档的展开区：搜索框 + 已勾选在前的应用列表 + 清空 / 完成
  function showFloatApps(pop){
    if (!floatPicker || pop.querySelector('.csel-float-apps')) return;
    pop.classList.add('has-apps');   // 只有名单展开时首行才画分割线
    const pane = document.createElement('div');
    pane.className = 'csel-float-apps';
    pane.innerHTML =
      '<div class="pick-search"><input class="float-pick-search" type="search" autocomplete="off" spellcheck="false" placeholder="搜索应用名或包名" /></div>' +
      '<div class="pick-count float-pick-count">已选 0 个</div>' +
      '<div class="pick-list"></div>' +
      '<div class="csel-float-actions">' +
        '<button type="button" class="csel-act float-pick-clear">清空</button>' +
        '<button type="button" class="csel-act float-pick-done">完成</button>' +
      '</div>';
    pop.appendChild(pane);
    floatPicker.mount(pane);
  }
  // 联动下拉的名单区：搜索行 + 已勾选在前的列表 + 清空 / 完成。
  // 每次展开都重建 DOM，容器引用由 alPicker.mount() 现取。
  function showAutoLaunchApps(pop){
    if (!alPicker || pop.querySelector('.csel-al-apps')) return;
    pop.classList.add('has-apps');
    const pane = document.createElement('div');
    pane.className = 'csel-al-apps';
    pane.innerHTML =
      '<div class="pick-search"><input class="al-pick-search" type="search" autocomplete="off" spellcheck="false" placeholder="搜索正在运行的程序" /></div>' +
      '<div class="pick-count al-pick-count">已选 0 个</div>' +
      '<div class="pick-list"></div>' +
      '<div class="csel-al-actions">' +
        '<button type="button" class="csel-act al-pick-clear">清空</button>' +
        '<button type="button" class="csel-act al-pick-done">完成</button>' +
      '</div>';
    pop.appendChild(pane);
    alPicker.mount(pane);
  }
  // 联动「关闭」档只留两档按钮 + 完成：搜索框、已选计数、名单、清空全部收起。
  // 名单 DOM 仍保留（只是隐藏），切回「启用」时原有勾选状态还在，不用重新加载。
  function syncAlBody(mode, pop, trig){
    const pane = pop.querySelector('.csel-al-apps');
    if (!pane) return;
    const off = mode === 'off';
    pane.classList.toggle('off', off);
    pop.classList.toggle('has-apps', !off);   // 首行下面的分割线只在该档展开名单位时出现
    if (trig) cselPlace(trig);                // 高度变了，重算贴靠位置
  }
  function cselOpen(sel, trig){
    if (sel.disabled) return;
    if (cselCur === sel){ cselClose(true); return; }
    cselClose();
    const pop = cselPopEl();
    const host = cselHost();
    if (pop.parentNode !== host) host.appendChild(pop);
    pop.textContent = '';
    const isTheme = sel.id === 'themePreset';
    const isFloat = sel.id === 'floatSelect';
    const isAl = sel.id === 'alSelect';
    pop.classList.toggle('csel-theme', isTheme);   // 首行工具栏 + 导入项删除键（宽度两者都跟随整行）
    pop.classList.toggle('csel-float', isFloat);   // 首行三档按钮 + 指定档展开名单
    pop.classList.toggle('csel-al', isAl);         // 首行【关闭/启用】+ 常驻名单区
    pop.classList.remove('has-apps');              // 每次打开重置，分割线跟着当前档位走
    if (isAl){
      // 首行两档：关闭 / 启用（启用 = 联动 + 开机自启守护）。点按钮只切档位草稿、不落盘，
      // 也不收起弹层；「关闭」档把搜索框和名单一起收起，只剩两档按钮 + 完成。
      const bar = document.createElement('div');
      bar.className = 'csel-bar csel-float-bar';
      [['关闭', 'off'], ['启用', 'on']].forEach(function(item){
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'csel-act' + (sel.value === item[1] ? ' on' : '');
        b.textContent = item[0]; b.dataset.val = item[1];
        b.addEventListener('click', e => {
          e.preventDefault(); e.stopPropagation();
          if (alPicker) alPicker.setMode(item[1]);   // 只改草稿 + 同步 select 值与触发器文案
          Array.prototype.forEach.call(bar.children, x => x.classList.toggle('on', x === b));
          syncAlBody(item[1], pop, trig);            // 关闭档收起搜索框与名单
        });
        bar.appendChild(b);
      });
      pop.appendChild(bar);
      showAutoLaunchApps(pop);            // 名单常驻 DOM，按档位显隐
      syncAlBody(sel.value, pop, trig);
      cselCur = sel; cselActive = Math.max(0, sel.selectedIndex);
      trig.setAttribute('aria-expanded', 'true');
      trig.setAttribute('aria-controls', pop.id);
      pop.classList.add('show');
      cselPlace(trig);
      return;
    }
    if (isFloat){
      const bar = document.createElement('div');
      bar.className = 'csel-bar csel-float-bar';
      [['关闭显示', 'off'], ['全局开启', 'global'], ['指定应用', 'apps']].forEach(function(item){
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'csel-act' + (sel.value === item[1] ? ' on' : '');
        b.textContent = item[0]; b.dataset.val = item[1];
        b.addEventListener('click', e => {
          e.preventDefault(); e.stopPropagation();
          setFloatValue(item[1]);
          applyFloatMode(item[1]);
          Array.prototype.forEach.call(bar.children, x => x.classList.toggle('on', x === b));
          if (floatAlphaEl) floatAlphaEl.hidden = item[1] === 'off';
          if (item[1] === 'apps'){
            showFloatApps(pop);   // 展开名单，弹层保持打开
            cselPlace(trig);      // 透明度行/名单展开后重算，弹层继续贴着按钮
          } else {
            cselClose(true);      // 关 / 开 直接收起
          }
        });
        bar.appendChild(b);
      });
      pop.appendChild(bar);
      const alphaRow = buildFloatAlpha();
      if (alphaRow){ alphaRow.hidden = sel.value === 'off'; pop.appendChild(alphaRow); }
      cselCur = sel; cselActive = Math.max(0, sel.selectedIndex);
      trig.setAttribute('aria-expanded', 'true');
      trig.setAttribute('aria-controls', pop.id);
      pop.classList.add('show');
      if (sel.value === 'apps') showFloatApps(pop);
      cselPlace(trig);
      return;
    }
    // 主题弹层拆成两段：工具栏固定，选项塞进自己的滚动容器（透明玻璃底才不会被滚上来的主题名穿透）
    let list = pop;
    if (isTheme){
      pop.appendChild(themeBar());
      list = document.createElement('div');
      list.className = 'csel-scroll';
      pop.appendChild(list);
    }
    Array.prototype.forEach.call(sel.options, (o, i) => {
      // 主题项右侧要放卸载按钮，而 button 里不能嵌 button，所以候选项统一用 div[role=option]
      const b = document.createElement('div');
      b.className = 'csel-opt';
      b.setAttribute('role', 'option');
      b.tabIndex = -1;
      b.setAttribute('aria-selected', i === sel.selectedIndex ? 'true' : 'false');
      if (o.disabled){ b.classList.add('is-disabled'); b.setAttribute('aria-disabled', 'true'); }
      const t = document.createElement('span'); t.className = 'csel-opt-text'; t.textContent = o.textContent.trim();
      b.appendChild(t);
      if (i === sel.selectedIndex){
        const k = document.createElement('span'); k.className = 'csel-tick'; k.textContent = '';
        b.appendChild(k);
      }
      if (isTheme){
        const th = themeByKey(o.value);
        if (th && th.scope === 'custom'){
          // 只有导入的主题能卸载：删 Themes/customizes 里的文件；内置主题不画这个按钮
          b.classList.add('has-del');
          const del = document.createElement('button');
          del.type = 'button'; del.className = 'csel-del'; del.textContent = '×';
          del.title = '卸载：删除 ' + th.file;
          del.setAttribute('aria-label', '卸载主题 ' + themeLabel(th));
          del.addEventListener('click', e => {
            e.preventDefault(); e.stopPropagation();
            deleteThemeFromPop(th, sel);
          });
          b.appendChild(del);
        }
      }
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); cselPick(sel, i); });
      list.appendChild(b);
    });
    cselCur = sel; cselActive = Math.max(0, sel.selectedIndex);
    trig.setAttribute('aria-expanded', 'true');
    trig.setAttribute('aria-controls', pop.id);
    pop.classList.add('show');
    cselPlace(trig);
    cselScrollTo(cselActive);
  }
  // 主题下拉展开前重扫 Themes/（随时丢进去的文件立刻可见），其它下拉直接展开
  function openSelect(sel, trig){
    // 已展开时再点一次 = 收起。必须在这里判，不能指望 cselOpen 里的 toggle：
    // 主题分支会先 await refreshThemes，它内部的 syncThemePresetOptions → cselSync 已经把弹层关掉，
    // 之后 cselOpen 又当"首次打开"重新画一遍，表现就是"点了收不起来"。
    if (cselCur === sel){ cselClose(true); return; }
    if (sel.id === 'themePreset' && typeof refreshThemes === 'function'){
      closePanels();   // 参数面板开着时先收掉，别让遮罩盖在弹层之外
      refreshThemes().then(() => { if (!sel.disabled) cselOpen(sel, trig); });
      return;
    }
    cselOpen(sel, trig);
  }
  // ---------- 滑块轨道填充 ----------
  // 原生 range 的已填充段跟滑块用的是系统强调色（蓝紫），和玻璃控件不统一。
  // CSS 侧已改成自绘轨道，这里负责把「当前值占比」写进 --p（轨道渐变的分界点）。
  function paintRange(el){
    const min = parseFloat(el.min || '0') || 0;
    const max = parseFloat(el.max);
    if (!Number.isFinite(max) || max <= min){ el.style.removeProperty('--p'); return; }
    let v = parseFloat(el.value);
    if (!Number.isFinite(v)) v = min;
    v = Math.min(max, Math.max(min, v));
    el.style.setProperty('--p', (((v - min) / (max - min)) * 100).toFixed(2) + '%');
  }
  function enhanceRanges(){
    // 程序化赋值（恢复设置 / 应用主题 / 播放进度）不派发 input 事件，
    // 和 select 一样包一层 value setter，才能覆盖所有调用点。
    const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (d && d.set && !d.set.__waveRangeWrapped){
      const setter = function(v){
        d.set.call(this, v);
        if (this.type === 'range') paintRange(this);
      };
      setter.__waveRangeWrapped = true;
      Object.defineProperty(HTMLInputElement.prototype, 'value', {
        configurable: true, enumerable: d.enumerable, get: d.get, set: setter
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('input[type=range]'), el => {
      paintRange(el);
      el.addEventListener('input', () => paintRange(el));
    });
  }
  function enhanceSelects(){
    // select.value 被程序化赋值（恢复设置 / 应用主题 / 切模式）时同步触发器文案。
    // 原生赋值不派发事件，这里包一层 setter，是唯一能覆盖所有调用点的办法。
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    if (d && d.set && !d.set.__cselWrapped){
      const setter = function(v){ d.set.call(this, v); if (this.__cselTrig) cselSync(this); };
      setter.__cselWrapped = true;
      setter.__rawSet = d.set;   // 供浮窗三档按钮改值时不触发 cselSync（否则会把刚打开的弹层关掉）
      Object.defineProperty(HTMLSelectElement.prototype, 'value', {
        configurable: true, enumerable: d.enumerable, get: d.get, set: setter
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('select'), sel => {
      if (sel.__cselTrig) return;
      const trig = document.createElement('button');
      trig.type = 'button';
      trig.className = 'csel-trigger';
      trig.setAttribute('role', 'combobox');
      trig.setAttribute('aria-haspopup', 'listbox');
      trig.setAttribute('aria-expanded', 'false');
      trig.innerHTML = '<span class="csel-label"></span>' +
        '<svg class="csel-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
      sel.classList.add('csel-native');
      sel.parentNode.insertBefore(trig, sel.nextSibling);
      sel.__cselTrig = trig;
      cselSync(sel);
      sel.addEventListener('change', () => cselSync(sel));
      trig.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        openSelect(sel, trig);
      });
      trig.addEventListener('keydown', e => {
        if (cselCur === sel) return;   // 已展开时交给 document 的捕获监听
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' '){
          e.preventDefault(); cselOpen(sel, trig);
        }
      });
      // 行内空白处 / 参数名也可以点开；必须吃掉默认动作，
      // 否则 <label> 会把点击转发给隐藏的 select，在 WebView 里弹出系统列表
      const row = sel.closest('label');
      if (row){
        row.addEventListener('click', e => {
          if (trig.contains(e.target)) return;
          e.preventDefault();
          openSelect(sel, trig);
        });
      }
    });
    document.addEventListener('pointerdown', e => {
      if (!cselCur) return;
      if (cselPop && cselPop.contains(e.target)) return;
      const t = cselCur.__cselTrig;
      if (t && t.contains(e.target)) return;
      cselClose();
    }, true);
    document.addEventListener('keydown', e => {
      if (!cselCur) return;
      // 焦点在弹层内的输入控件（名单搜索框）时把按键留给原生控件，
      // 否则方向键会被选项导航吃掉。Esc 仍可收起。
      if (cselPop && e.key !== 'Escape'){
        const ae = document.activeElement;
        if (ae && ae.tagName === 'INPUT' && cselPop.contains(ae)) return;
      }
      // 浮窗 / 联动弹层的搜索框 / 按钮把按键留给原生控件，别被选项导航抢走（Esc 仍可收起）
      if ((cselCur.id === 'floatSelect' || cselCur.id === 'alSelect') && e.key !== 'Escape' && cselPop){
        const ae = document.activeElement;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' ||
            (ae.closest && ae.closest('.csel-float-apps,.csel-float-bar,.csel-al-apps,.csel-al-bar')))) return;
      }
      if (e.key === 'Escape'){ e.preventDefault(); cselClose(true); return; }
      if (e.key === 'Tab'){ cselClose(); return; }
      if (e.key === 'ArrowDown'){ e.preventDefault(); cselMove(1); return; }
      if (e.key === 'ArrowUp'){ e.preventDefault(); cselMove(-1); return; }
      if (e.key === 'Home'){ e.preventDefault(); cselActive = 0; cselHighlight(); return; }
      if (e.key === 'End'){ e.preventDefault(); cselActive = cselCur.options.length - 1; cselHighlight(); return; }
      if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); cselPick(cselCur, cselActive); }
    }, true);
    // 控制条/页面滚动、窗口尺寸变化时，弹层要么跟随要么收起（滚动一律收起，最不容易错位）
    document.addEventListener('scroll', e => {
      if (!cselCur) return;
      if (cselPop && cselPop.contains(e.target)) return;
      cselClose();
    }, true);
    addEventListener('resize', () => { if (cselCur) cselPlace(cselCur.__cselTrig); });
    document.addEventListener('fullscreenchange', () => cselClose());
  }
  // ---------- 控制条显隐 ----------
  // 四态机（web / 安卓 / 悬浮窗参数窗共用同一份脚本）：
  //   intro  首次进入：圆钮 + 控制区全显，5 秒无操作两者一起隐藏
  //   hidden 全隐：鼠标移入 / 触摸只唤出圆钮（peek），不唤回控制区
  //   peek   圆钮短显：5 秒未点则回到 hidden；点圆钮进入 pinned
  //   pinned 点过圆钮：圆钮 + 控制区常驻；再点圆钮回到 peek，5 秒后圆钮也隐藏
  const stageTop = $('stageTop'), stage = $('stage'), player = $('player'), sysbar = $('sysbar');
  const revealBtn = $('revealBtn'), fsBtn = $('fullscreen'), helpBtn = $('helpBtn'), recvPanel = $('recvPanel'), serverPanel = $('serverPanel');
  const AUTO_HIDE_MS = 5000;
  const CTL = { INTRO: 'intro', HIDDEN: 'hidden', PEEK: 'peek', PINNED: 'pinned' };
  let ctlState = CTL.INTRO, hideTimer = null;
  let moreOpen = false;      // 主题参数面板弹出态
  let sysOpen = false;       // 系统参数面板弹出态
  let hoverTop = false, hoverPlayer = false, hoverSys = false, hoverRecv = false;
  const coarse = window.matchMedia && window.matchMedia('(hover: none)').matches;
  // 嵌入式打开（悬浮窗自带的 WebUI 参数窗）：鼠标停在媒体条上不再永久锁定它
  const embed = /[?&]embed=1/.test(location.search);
  if (embed) document.documentElement.classList.add('embed');
  const panelVisible = () => ctlState === CTL.INTRO || ctlState === CTL.PINNED;
  const buttonVisible = () => ctlState !== CTL.HIDDEN;
  function paintCtlState(){
    const panel = panelVisible(), button = buttonVisible();
    stageTop.classList.toggle('hidden', !panel);
    stageTop.classList.toggle('lean', mode === 'receiver' && !connected);
    revealBtn.classList.toggle('hidden', !button);
    revealBtn.classList.toggle('peek', button && !panel);
    fsBtn.classList.toggle('hidden', !button);
    fsBtn.classList.toggle('peek', button && !panel);
    helpBtn.classList.toggle('hidden', !button);
    helpBtn.classList.toggle('peek', button && !panel);
    document.documentElement.classList.toggle('ctl-open', panel);
    /* ctl-btn = 那排圆钮可见（intro/pinned/peek 都是），左右两侧的主题箭头跟着它显隐，
       这样全隐态鼠标移入唤出圆钮时，箭头也一并出现，不用先展开控制区。 */
    document.documentElement.classList.toggle('ctl-btn', button);
    // 系统媒体条 / 本地播放条和控制区共用同一显隐状态，不再各自 3 秒淡出
    sysbar.classList.toggle('hidden', !panel);
    if (player) player.classList.toggle('hidden', !panel);
    recvPanel.classList.toggle('fade', !panel && mode === 'receiver');
    serverPanel.classList.toggle('fade', !panel && mode === 'server');
    const label = panel ? '收起控制' : '展开控制';
    revealBtn.title = label;
    revealBtn.setAttribute('aria-label', label);
    revealBtn.setAttribute('aria-expanded', panel ? 'true' : 'false');
  }
  function cancelAutoHide(){ clearTimeout(hideTimer); hideTimer = null; }
  function hideAll(){
    cselClose();
    if (ctlState === CTL.HIDDEN) return;
    ctlState = CTL.HIDDEN; paintCtlState(); syncPanelSoon();
  }
  function armAutoHide(){
    cancelAutoHide();
    if (ctlState !== CTL.INTRO) return;
    hideTimer = setTimeout(() => {
      hideTimer = null;
      if (hoverTop || hoverPlayer || hoverSys || hoverRecv) { armAutoHide(); return; }
      hideAll();
    }, AUTO_HIDE_MS);
  }
  function armPeekHide(){
    cancelAutoHide();
    if (ctlState !== CTL.PEEK) return;
    hideTimer = setTimeout(hideAll, AUTO_HIDE_MS);
  }
  // 页面内部事件（连上 / 断线 / 切模式）：只刷新状态与续期，不越过用户的展开/收起决定
  function showControls(){
    if (ctlState === CTL.INTRO) armAutoHide();
    else if (ctlState === CTL.PEEK) armPeekHide();
    paintCtlState();
  }
  function pinControls(){
    cancelAutoHide();
    ctlState = CTL.PINNED; paintCtlState(); syncPanelSoon();
  }
  function wakeControls(){
    if (ctlState !== CTL.HIDDEN) return;
    ctlState = CTL.PEEK; paintCtlState(); syncPanelSoon(); armPeekHide();
  }
  // 真实操作（点击控件 / 按键 / 滚轮）只在首次全显时把状态钉住；唤醒期的触碰只续期，不展开
  function onUserAction(e){
    if (e && revealBtn.contains && revealBtn.contains(e.target)) return;
    if (ctlState === CTL.INTRO) pinControls();
    else if (ctlState === CTL.PEEK) armPeekHide();
  }
  document.addEventListener('pointerdown', onUserAction, true);
  document.addEventListener('keydown', onUserAction, true);
  document.addEventListener('wheel', onUserAction, {capture:true, passive:true});
  function toggleControls(e){
    if (e) e.stopPropagation();
    if (ctlState === CTL.PINNED){
      ctlState = CTL.PEEK; paintCtlState(); syncPanelSoon(); armPeekHide();
    } else {
      pinControls();
    }
  }
  revealBtn.addEventListener('click', toggleControls);
  revealBtn.addEventListener('touchstart', e => { e.stopPropagation(); }, {passive:true});
  stage.addEventListener('touchstart', e => {
    if (revealBtn.contains(e.target)) return;
    wakeControls();
    if (ctlState === CTL.PEEK) armPeekHide();
  }, {passive:true});
  if (!coarse){
    stage.addEventListener('mousemove', e => {
      // 触屏在部分 WebView 里会合成 mousemove，不能让它绕过「只认圆钮」的规则
      if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      wakeControls();
      if (ctlState === CTL.PEEK) armPeekHide();
    });
    stageTop.addEventListener('mouseenter', () => { hoverTop = true; cancelAutoHide(); });
    stageTop.addEventListener('mouseleave', () => { hoverTop = false; if (ctlState === CTL.INTRO) armAutoHide(); });
    sysbar.addEventListener('mouseenter', () => { if (embed) return; hoverSys = true; cancelAutoHide(); });
    sysbar.addEventListener('mouseleave', () => { hoverSys = false; if (ctlState === CTL.INTRO) armAutoHide(); });
    recvPanel.addEventListener('mouseenter', () => { hoverRecv = true; cancelAutoHide(); });
    recvPanel.addEventListener('mouseleave', () => { hoverRecv = false; if (ctlState === CTL.INTRO) armAutoHide(); });
  }
  paintCtlState();
  armAutoHide();
  // ---------- 系统媒体控制：调用本地 Python 服务（/api/media/*） ----------
  // 页面由服务托管时与接口同源；直接 file:// 打开时按当前主机 + 网页端口拼地址
  const API_BASE = (() => {
    if (location.protocol === 'http:' || location.protocol === 'https:') return '';
    const host = location.hostname || 'localhost';
    const webPort = new URLSearchParams(location.search).get('webport') || '8080';
    return 'http://' + host + ':' + webPort;
  })();
  let sysPlaying = null, sysPollTimer = null;
  // 控制后短暂锁定乐观状态：播放器刷新 SMTC PlaybackStatus 往往滞后几百毫秒，
  // 此时轮询若拿到旧值会覆盖图标造成回跳。锁窗口内只更新曲名，不覆盖播放状态。
  let sysStateLockUntil = 0;
  // 有些播放器不向 Windows 注册媒体会话，此时拿不到播放状态。
  // 用原始频谱数据的最后一次活跃时间推断：静音超过 2.6 秒视为已暂停。
  let sysLoudUntil = 0;
  function noteSysAudio(now){
    const d = sysBands;
    if (!d) return;
    let sum = 0;
    for (let i=0;i<d.length;i++) sum += d[i];
    if (sum / (d.length || 1) > 0.02) sysLoudUntil = now + 2600;
  }
  function setSysPlaying(playing){
    if (sysPlaying === playing) return;
    sysPlaying = playing;
    $('sysPlay').textContent = playing === true ? '❚❚' : '▶';
    $('sbEq').classList.toggle('on', playing === true);
  }
  function setSysLabel(text){
    const el = $('sbName');
    el.textContent = text;
    el.title = text;
  }
  async function sysFetch(path, method){
    const res = await fetch(API_BASE + path, { method: method || 'GET', cache: 'no-store' });
    let data = null;
    try { data = await res.json(); } catch(e){}
    if (!data){
      // 老版本服务没有这些接口，返回的是 HTML 而非 JSON
      if (res.status === 404) throw new Error('服务版本过旧，请重启 bat');
      throw new Error('HTTP ' + res.status);
    }
    return data;
  }
  function sysErrText(e, fallback){
    const m = e && e.message;
    if (!m || m === 'fail' || m === 'Failed to fetch' || m.indexOf('HTTP ') === 0) return fallback;
    return m;
  }
  // ---------- 联动开启（仅电脑端）：档位与名单都在自绘下拉里 ----------
  // 网页只负责编辑配置；进程轮询与触发在 WaveGuard.exe 里，改名单不用重启守护。
  // 交互（alPicker / csel-al 分支）见上方；这里只负责加载与托盘定位。
  (function initAutoLaunch(){
    const section = $('autoLaunchSection');
    if (!section || IS_ANDROID || !alPicker) return;   // 安卓端不显示，也不发接口请求
    window.__waveAutoLaunchReload = alPicker.load;
    alPicker.load();
    // 托盘「联动名单…」用 ?panel=sys 直接打开系统参数并定位到本区块
    if (new URLSearchParams(location.search).get('panel') === 'sys'){
      setTimeout(() => {
        try {
          setSysPanel(true);
          const t = setTimeout(() => { section.scrollIntoView({block: 'nearest'}); clearTimeout(t); }, 260);
        } catch(e){}
      }, 120);
    }
  })();
  async function pollSysMedia(){
    if (source !== 'sys' || document.hidden) return;
    try {
      const d = await sysFetch('/api/media/state');
      // 控制后的锁窗口内不采纳播放状态，避免读到播放器尚未刷新的旧值把图标翻回去；
      // 曲名等其余字段照常更新。窗口结束后再由下一次轮询用真实状态校正。
      if (performance.now() >= sysStateLockUntil){
        if (typeof d.playing === 'boolean') setSysPlaying(d.playing);
        else setSysPlaying(performance.now() < sysLoudUntil);
      }
      if (d.available === false){ setSysLabel('系统媒体'); return; }
      if (d.title) setSysLabel(d.title + (d.artist ? ' · ' + d.artist : ''));
      else setSysLabel('系统媒体');
    } catch(e){
      // 服务未重启或已退出：给出可操作的提示，而不是静默失败
      setSysLabel(sysErrText(e, '媒体控制不可用，请重启服务'));
      setSysPlaying(null);
    }
  }
  function startSysPolling(){
    clearInterval(sysPollTimer);
    pollSysMedia();
    sysPollTimer = setInterval(pollSysMedia, 2500);
  }
  function stopSysPolling(){
    clearInterval(sysPollTimer);
    sysPollTimer = null;
  }
  async function sysAction(action){
    const now = performance.now();
    if (action === 'playpause'){
      setSysPlaying(sysPlaying !== true);   // 先给反馈，锁窗口内不再被旧状态覆盖
      sysStateLockUntil = now + 1200;       // 覆盖 450ms 补拉 + 部分 2.5s 轮询；到点后自动以真实状态校正
    }
    try {
      const d = await sysFetch('/api/media/' + action, 'POST');
      if (!d.ok) throw new Error(d.error || 'fail');
      setTimeout(pollSysMedia, 450);        // 尽快刷新曲名（播放状态在锁窗口内被忽略）
    } catch(e){
      // 失败要立刻解除锁定，让下一次轮询把图标恢复成真实状态
      if (action === 'playpause') sysStateLockUntil = 0;
      setSysLabel(sysErrText(e, '控制失败：请确认服务已重启'));
    }
  }
  $('sysPrev').addEventListener('click', () => { showControls(); sysAction('prev'); });
  $('sysPlay').addEventListener('click', () => { showControls(); sysAction('playpause'); });
  $('sysNext').addEventListener('click', () => { showControls(); sysAction('next'); });
  // ---------- 模式：默认 / 服务 / 接收 / 关闭 ----------
  // 页面由本机服务托管（localhost 或 file://）时才去改后端模式；远程打开的页面只改自己
  const isLocalPage = () => location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]', ''].indexOf(location.hostname) >= 0;
  function isLocalWs(url){
    const m = /^wss?:\/\/([^\/:]+)/i.exec(url || '');
    if (!m) return false;
    const host = m[1].toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return true;
    return ((localStatus && localStatus.lan) || []).indexOf(host) >= 0;
  }
  // 本机是否还需要采集：默认/服务要采集；接收只有在指向本机时才有必要
  function captureWanted(){
    if (mode === 'local' || mode === 'server') return true;
    if (mode === 'receiver') return !!(receiverWs && isLocalWs(receiverWs));
    return false;
  }
  async function refreshStatus(){
    try {
      const res = await fetchTimeout(API_BASE + '/api/status', 4000);
      const d = await res.json();
      if (d && d.ok){
        localStatus = d;
        // 桌面端：后端探测「默认输出是不是蓝牙」，状态一变就按规则重算延迟（安卓走原生桥，不用这条）
        // 只在指向本机的页面生效：接收模式连的是别人的服务，对方是否蓝牙与本机无关
        if (!IS_ANDROID && isLocalPage() && typeof d.btAudio === 'boolean' && d.btAudio !== btLocal){
          btLocal = d.btAudio;
          applyAutoDelay();
        }
        renderServerPanel();
        // 本机页面用服务上报的地址，端口改动无需改参数；连不上时立刻重连一次
        if (isLocalPage() && d.localWs && localWsHint !== d.localWs){
          localWsHint = d.localWs;
          if (mode === 'local' && source === 'sys' && !connected) connectSys();
        }
        // 接收模式：地址是否指向本机决定要不要继续采集。只在两端不一致时推一次，
        // 否则每 2 秒轮询都会 POST 一次 /api/mode
        if (mode === 'receiver' && receiverWs && !!d.capture !== captureWanted()) pushMode('receiver');
        // 性能档以本页（用户选择）为准：后端是内存态，页面一刷新就回默认，这里补推一次
        if (isLocalPage() && d.perf && d.perf !== perf) pushPerf();
        return d;
      }
    } catch(e){}
    renderServerPanel();
    return null;
  }
  async function pushMode(next){
    if (!isLocalPage()) return;
    // 挂件等被动页面只负责渲染：它们没有模式下拉，一旦回调就会把托盘/其他页面设好的模式冲掉
    if (location.search.indexOf('passive=1') >= 0) return;
    // 接收模式还没解析出地址时不要动采集状态，否则会把本机采集误关掉
    if (next === 'receiver' && !receiverWs) return;
    try {
      const res = await fetch(API_BASE + '/api/mode', {
        method: 'POST', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: next, capture: captureWanted() })
      });
      const d = await res.json();
      if (d && d.ok){ localStatus = d; }
    } catch(e){ /* 服务未启动：模式只影响本页 */ }
    renderServerPanel();
  }
  /** 把性能档推给后端：决定推送帧率上限（桌面 server.py / 安卓 CaptureService 都认）。经典模式已取消，显式关掉。 */
  async function pushPerf(){
    if (!isLocalPage()) return;
    try {
      const res = await fetch(API_BASE + '/api/mode', {
        method: 'POST', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perf, legacy:false })
      });
      const d = await res.json();
      if (d && d.ok) localStatus = d;
    } catch(e){ /* 服务未启动：档位只影响本页画布 */ }
  }
  function startStatusPolling(){
    refreshStatus();
    if (statusTimer) return;
    statusTimer = setInterval(() => { if (!document.hidden) refreshStatus(); }, 2000);
  }
  function stopStatusPolling(){ if (statusTimer){ clearInterval(statusTimer); statusTimer = null; } }
  function setText(id, v){ const el = $(id); if (el) el.textContent = v; }
  function renderServerPanel(){
    const d = localStatus;
    if (!d){
      setText('spPage', '服务未连接'); setText('spWs', '请先运行服务端');
      setText('spLocal', '—'); setText('spClients', '—'); setText('spCap', '—'); setText('spDevice', '—');
      return;
    }
    setText('spPage', d.page); setText('spWs', d.ws); setText('spLocal', d.localWs);
    setText('spClients', d.clients);
    setText('spCap', d.capture ? '采集中' : '已停止');
    setText('spDevice', d.demo ? '演示数据' : (d.device || '默认输出'));
  }
  // 带超时的 fetch：对方设备不在线时浏览器可能等几十秒，这里最多等 ms 毫秒
  async function fetchTimeout(url, ms){
    const ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, ms || 2500);
    try {
      return await fetch(url, ctrl ? { cache:'no-store', signal: ctrl.signal } : { cache:'no-store' });
    } finally {
      clearTimeout(timer);
    }
  }
  // 接收：支持 ws://…、http://IP:8080（自动查 /api/status 拿数据地址）、纯 IP[:端口]
  async function resolveAddr(raw){
    raw = (raw || '').trim();
    if (!raw) return null;
    if (/^wss?:\/\//i.test(raw)){
      // 只保留协议 + 主机 + 端口，去掉可能的路径（正则要避开 // 里的斜杠）
      try { const u = new URL(raw); return u.protocol + '//' + u.host; }
      catch(e){ return null; }
    }
    let base = /^https?:\/\//i.test(raw) ? raw : 'http://' + raw;
    base = base.replace(/\/+$/, '');
    try {
      const res = await fetchTimeout(base + '/api/status', 2500);
      const d = await res.json();
      if (d && d.ok && d.ws) return d.ws;
    } catch(e){ /* 探测失败或超时：退回按主机 + 端口推断，别让状态一直停在「解析地址」 */ }
    const m = /^https?:\/\/([^\/:]+)(?::(\d+))?/i.exec(base);
    if (!m) return null;
    return 'ws://' + m[1] + ':' + (m[2] || '8765');
  }
  // 面板定位：服务 / 接收面板贴在顶部控制条正下方，宽度与左右边缘跟控制条完全一致。
  // 主题管理面板是独立居中弹窗，不在这里定位。
  // 一次算好写进两个面板的 CSS 变量，谁显示都不会错位（窄屏控制条是居中 + translate 的，
  // 宽屏是左对齐，两列时又整体居中 —— 横向按渲染盒算，纵向按排版量算，各取不受干扰的那个）。
  function syncPanelBox(){
    const bar = $('stageTop');
    if (!bar) return;
    // x 必须按实际渲染盒算：窄屏/矮屏控制条是 left:50% + translateX(-50%) 居中的，
    // offsetLeft 拿到的是变换前的布局位置，照它定位会把面板推到半个屏幕外。
    const br = bar.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    // y 反过来必须用排版量（offsetTop / offsetHeight）：收起态控制条带 translateY(-14px) 过渡，
    // 渲染盒在动画途中是中间值 —— 照它算，面板就会跟着上下抽一下（展开/收起瞬间的「位移闪现」）。
    // 排版量不受 transform 影响，展开前后完全一致，面板永远钉在同一处，只随淡入淡出。
    const x = Math.round(br.left - sr.left);
    const y = Math.round(bar.offsetTop + bar.offsetHeight + 10);
    const w = Math.round(br.width);
    const h = Math.round(Math.max(120, stage.clientHeight - y - 24));
    [$('serverPanel'), $('recvPanel')].forEach(p => {
      if (!p) return;
      p.style.setProperty('--panel-x', x + 'px');
      p.style.setProperty('--panel-y', y + 'px');
      p.style.setProperty('--panel-w', w + 'px');
      p.style.setProperty('--panel-h', h + 'px');
    });
  }
  // 控制条换行 / 视口变化 / 切换模式都会改变它自身高度，跟着重新贴一次
  const panelMode = () => mode === 'server' || mode === 'receiver';
  // 高度变化（切换模式后控制条行数变了）可能分两帧落定，连贴三帧兜住；
  // 位置量取自排版而非渲染盒，所以展开/收起的 transform 过渡不会把它带偏
  function syncPanelSoon(){
    if (!panelMode()) return;
    syncPanelBox();
    requestAnimationFrame(() => { syncPanelBox(); requestAnimationFrame(syncPanelBox); });
  }
  window.addEventListener('resize', () => { if (panelMode()) syncPanelBox(); });
  window.addEventListener('orientationchange', () => { if (panelMode()) setTimeout(syncPanelBox, 150); });
  $('stageTop').addEventListener('transitionend', e => {
    // 只关心控制条自己的过渡（子控件的 hover 过渡会冒泡上来，没必要跟着重算）
    if (e.target === e.currentTarget && panelMode()) syncPanelBox();
  });
  if (window.ResizeObserver){
    new ResizeObserver(() => { if (panelMode()) syncPanelBox(); }).observe($('stageTop'));
  }
  function updateRecvState(){
    const stop = $('recvStopBtn'), go = $('recvGo');
    if (go) go.hidden = connected;                         // 连上后不再需要「连接」
    if (stop) stop.hidden = !(receiverWs || connected);     // 没有在收/连的时候不显示「断开」
    if (mode !== 'receiver') return;
    const el = $('recvState');
    if (connected){
      el.className = 'recv-state ok';
      el.textContent = '';      // 连上就不再多一行字，面板只留地址行
    } else if (receiverWs){
      el.className = 'recv-state';
      el.textContent = '正在连接 ' + receiverWs + ' · 每 2 秒重试';
    } else {
      el.className = 'recv-state';
      el.textContent = '';
    }
  }
  // 断开 / 连接 的选择也存一份：断开后刷新页面仍保持断开，点「连接」才恢复自动连接
  const RECV_STOP_KEY = 'wave-recv-stopped';
  function setRecvStopped(on){
    recvStopped = !!on;
    try { if (recvStopped) localStorage.setItem(RECV_STOP_KEY, '1'); else localStorage.removeItem(RECV_STOP_KEY); } catch(e){}
  }
  // 断开：只结束连接与重连，地址保留在输入框和本地存储里，随时可以再连
  function disconnectReceiver(){
    if (retryTimer){ clearTimeout(retryTimer); retryTimer = null; }
    receiverWs = null;
    setRecvStopped(true);       // 断开后切模式再回来、以及刷新页面，都不自动连
    closeWs();
    $('recvPanel').classList.remove('fade');
    updateRecvState();
    updateEmpty();
    showControls();
  }
  $('recvStopBtn').addEventListener('click', () => { disconnectReceiver(); });
  let recvSeq = 0;   // 地址解析序号：期间又发起了新的连接，旧结果作废
  async function applyReceiver(raw){
    setRecvStopped(false);
    const seq = ++recvSeq;
    const el = $('recvState');
    el.className = 'recv-state';
    el.textContent = '正在解析地址…';
    // 地址先存下来：解析失败或超时，刷新页面也能看到输过什么
    receiverRaw = (raw || '').trim();
    try { localStorage.setItem('wave-receiver', receiverRaw); } catch(e){}
    let url = null;
    try {
      if (!localStatus) await refreshStatus();   // 先拿本机地址，才能判断是否连回本机
      url = await resolveAddr(receiverRaw);
    } catch(err){
      url = null;   // 解析异常（含超时）都不再卡在「正在解析地址」
    }
    if (seq !== recvSeq) return;                 // 期间点了别的地址，这次结果作废
    if (!url){
      el.className = 'recv-state err';
      el.textContent = receiverRaw ? '地址格式不正确，示例：ws://192.168.0.147:8765' : '请先填入对方地址';
      return;
    }
    const changed = url !== receiverWs;       // 同一个地址再点「连接」不该把已连状态打回未连接
    receiverWs = url;
    if (changed) connected = false;
    connectSys();
    updateRecvState();
    updateEmpty();
    pushMode('receiver');   // 指向本机时保持采集，指向其他设备时停掉本机采集
  }
  // 模式切换：先淡出随模式变化的内容，再换 body[data-mode]，最后淡入新内容。
  // 模式按钮 / 顶部圆钮不参与淡出，切换过程中仍可连续操作。初始加载传 false 不做动画。
  function setMode(next, animate){
    next = MODES.indexOf(next) >= 0 ? next : 'local';
    $('mode').value = next;              // 下拉先反映选择，淡出期间仍可继续切
    clearTimeout(modeFadeTimer);
    clearTimeout(modeEnterTimer);
    document.body.classList.remove('mode-entering');
    if (animate === false){
      document.body.classList.remove('mode-fading');
      applyMode(next);
      return;
    }
    document.body.classList.add('mode-fading');
    modeFadeTimer = setTimeout(() => {
      applyMode(next);
      // 强制重排后换类：让刚显示出来的元素从 opacity:0 过渡回 1，而不是直接跳到终值
      void document.body.offsetWidth;
      document.body.classList.remove('mode-fading');
      document.body.classList.add('mode-entering');
      modeEnterTimer = setTimeout(() => document.body.classList.remove('mode-entering'), MODE_FADE_MS + 30);
    }, MODE_FADE_MS);
  }
  function applyMode(next){
    mode = next;
    document.body.dataset.mode = next;
    $('serverPanel').classList.toggle('show', next === 'server');
    $('recvPanel').classList.toggle('show', next === 'receiver');
    if (next !== 'receiver') $('recvPanel').classList.remove('fade');
    $('offNotice').classList.toggle('show', next === 'off');
    // 接收模式画的是远端推来的频谱，本机媒体会话信息与播放控制在这里无意义：收起媒体面板。
    // 麦克风模式则换成电平条——两者都由 syncCaptureBars() 统一决定，别在这里单独写 hidden。
    if (IS_ANDROID) syncCaptureBars();
    vizCleared = false;
    if (next !== 'local'){
      source = 'sys';                 // 非默认模式不掺本地音乐
      audio.pause();
      // $('trackList').classList.remove('show');   // 播放条已停用
      stopSysPolling();
    }
    if (next === 'local'){
      if (source === 'sys') startSysPolling();
      connectSys(true);   // 切回默认一律重建 WS，避免旧连接卡住导致空态常驻
    } else if (next === 'server' || next === 'off'){
      closeWs();
    } else if (next === 'receiver'){
      closeWs();
      $('recvPanel').classList.remove('fade');
      // 手动断开过就不自动连：地址留在输入框里，点「连接」即可恢复
      if (!recvStopped && (receiverRaw || $('recvAddr').value.trim())) applyReceiver($('recvAddr').value.trim() || receiverRaw);
      else updateRecvState();
    }
    // 主题管理 / 参数面板只在「默认」模式有意义；切到其它模式先关掉，避免与服务/接收面板叠在一起
    if (next !== 'local' && moreOpen) setMorePanel(false);
    if (next !== 'local' && sysOpen) setSysPanel(false);
    if (next === 'server') startStatusPolling(); else { stopStatusPolling(); }
    pushMode(next);
    showControls();
    // 切模式会改控制条内容与行数（服务模式收起参数控件、接收未连通时进精简态），
    // 面板必须等新高度落定后再贴一次，否则还按旧高度定位 → 与按钮那行错位
    if (next === 'server' || next === 'receiver') syncPanelSoon();
    updateEmpty();
  }
  $('mode').addEventListener('change', e => { setMode(e.target.value); scheduleSave(); });
  $('recvGo').addEventListener('click', () => { applyReceiver($('recvAddr').value); showControls(); });
  $('recvAddr').addEventListener('keydown', e => {
    if (e.key === 'Enter'){ e.preventDefault(); applyReceiver($('recvAddr').value); }
  });
  // 地址行「复制」按钮：优先 Clipboard API，非安全上下文退回 execCommand
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), btn => {
    btn.addEventListener('click', () => {
      const src = $(btn.dataset.copy);
      const text = src ? src.textContent : '';
      const done = () => {
        const old = btn.textContent;
        btn.textContent = '已复制';
        setTimeout(() => { btn.textContent = old; }, 1200);
      };
      const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch(e){}
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(done, fallback);
      } else fallback();
    });
  });
  // ---------- 交互绑定 ----------
  // 音源切换已停用：默认模式只监听系统音频
  /*
  $('sources').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const ds = b.dataset.source;
    if (ds === source) return;
    setSource(ds);
    if (ds === 'local'){
      if (!tracks.length) $('fileInput').click();
      else if (current >= 0 && audio.paused) playCurrent();
    }
  });
  */
  // 全屏：与展开/收起并列的圆钮。图标/标题随全屏状态切换，显隐跟随控制区四态。
  fsBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.requestFullscreen && stage.requestFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    const full = !!document.fullscreenElement;
    document.documentElement.classList.toggle('is-fullscreen', full);
    fsBtn.title = full ? '退出全屏' : '全屏';
    fsBtn.setAttribute('aria-label', fsBtn.title);
  });

  // 使用手册：满窗页面，自带明暗切换与可收起侧边目录
  (function initHelpView(){
    const view = $('helpView'), shell = $('helpShell'), body = $('helpBody'), toc = $('helpToc');
    if (!view || !helpBtn) return;
    const toneBtn = $('helpToneBtn'), closeBtn = $('helpCloseBtn'), tocBtn = $('helpTocToggle');
    const KEY = 'wave-help-tone';
    const links = Array.prototype.slice.call(toc.querySelectorAll('a[data-target]'));
    function preferredTone(){
      try {
        const saved = localStorage.getItem(KEY);
        if (saved === 'dark' || saved === 'light') return saved;
      } catch(e){}
      return document.documentElement.getAttribute('data-tone') === 'light' ? 'light' : 'dark';
    }
    function paintToneBtn(){
      const light = view.getAttribute('data-tone') === 'light';
      toneBtn.title = light ? '切换到深色' : '切换到浅色';
      toneBtn.setAttribute('aria-label', toneBtn.title);
    }
    function paintTocBtn(){
      const collapsed = shell.classList.contains('toc-collapsed');
      tocBtn.title = collapsed ? '展开目录' : '收起目录';
      tocBtn.setAttribute('aria-label', tocBtn.title);
    }
    function setActive(link){
      links.forEach(a => a.classList.toggle('active', a === link));
    }
    function openHelp(){
      view.setAttribute('data-tone', preferredTone());
      paintToneBtn();
      if (window.innerWidth < 720) shell.classList.add('toc-collapsed');
      paintTocBtn();
      view.hidden = false;
      setActive(links[0] || null);
      body.scrollTop = 0;
    }
    function closeHelp(){ view.hidden = true; }
    helpBtn.addEventListener('click', openHelp);
    closeBtn.addEventListener('click', closeHelp);
    toneBtn.addEventListener('click', () => {
      const next = view.getAttribute('data-tone') === 'light' ? 'dark' : 'light';
      view.setAttribute('data-tone', next);
      try { localStorage.setItem(KEY, next); } catch(e){}
      paintToneBtn();
    });
    tocBtn.addEventListener('click', () => { shell.classList.toggle('toc-collapsed'); paintTocBtn(); });
    toc.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[data-target]');
      if (!a) return;
      e.preventDefault();
      const sec = $(a.getAttribute('data-target'));
      if (sec) sec.scrollIntoView({behavior:'smooth', block:'start'});
      setActive(a);
    });
    body.addEventListener('scroll', () => {
      let active = links[0] || null;
      const top = body.getBoundingClientRect().top + 24;
      links.forEach(a => {
        const sec = $(a.getAttribute('data-target'));
        if (sec && sec.getBoundingClientRect().top <= top) active = a;
      });
      setActive(active);
    }, {passive:true});
    document.addEventListener('keydown', e => {
      if (view.hidden || e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation(); closeHelp();
    }, true);
  })();

  // 本地音乐入口（添加音乐 / 拖拽 / 播放条）已停用
  /*
  // 手机端 accept 会调起只支持单选的系统媒体选择器，故移动端不加；
  // 桌面端加回类型过滤（文件类型仍由 loadFiles 二次把关）
  if (!coarse) $('fileInput').accept = 'audio/*';
  $('addBtn').addEventListener('click', () => $('fileInput').click());
  $('fileInput').addEventListener('change', e => { loadFiles(e.target.files); e.target.value = ''; });
  stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('drag'); });
  stage.addEventListener('dragleave', e => { if (!e.relatedTarget || !stage.contains(e.relatedTarget)) stage.classList.remove('drag'); });
  stage.addEventListener('drop', e => {
    e.preventDefault(); stage.classList.remove('drag'); loadFiles(e.dataTransfer.files);
  });
  $('playBtn').addEventListener('click', () => {
    if (!tracks.length){ $('fileInput').click(); return; }
    if (audio.paused) playCurrent(); else audio.pause();
  });
  $('prevBtn').addEventListener('click', () => step(-1));
  $('nextBtn').addEventListener('click', () => step(1));
  let seeking = false;
  $('seek').addEventListener('pointerdown', () => { seeking = true; });
  $('seek').addEventListener('pointerup', () => { seeking = false; });
  $('seek').addEventListener('input', e => {
    if (audio.duration) audio.currentTime = (parseInt(e.target.value,10) / 1000) * audio.duration;
  });
  $('vol').addEventListener('input', e => {
    audio.volume = parseFloat(e.target.value);
    if (audio.volume > 0) $('muteBtn').textContent = '🔊';
    scheduleSave();
  });
  $('muteBtn').addEventListener('click', () => {
    if (audio.volume > 0){ audio.dataset.prevVol = audio.volume; audio.volume = 0; $('muteBtn').textContent = '🔇'; }
    else { audio.volume = parseFloat(audio.dataset.prevVol || 0.85); $('muteBtn').textContent = '🔊'; }
  });
  $('listBtn').addEventListener('click', e => { e.stopPropagation(); $('trackList').classList.toggle('show'); });
  document.addEventListener('click', e => {
    if (!e.target.closest('#trackList') && !e.target.closest('#listBtn')) $('trackList').classList.remove('show');
  });
  audio.addEventListener('loadedmetadata', () => { $('durTime').textContent = fmtTime(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    $('curTime').textContent = fmtTime(audio.currentTime);
    if (audio.duration && !seeking) $('seek').value = Math.round(audio.currentTime / audio.duration * 1000);
  });
  */
  audio.addEventListener('play', () => { resumeCtx(); updatePlayerInfo(); });
  audio.addEventListener('pause', updatePlayerInfo);
  audio.addEventListener('ended', () => { if (tracks.length > 1) step(1); else updatePlayerInfo(); });
  document.addEventListener('keydown', e => {
    if (e.target && e.target.closest && e.target.closest('input,select,button')) return;
    if (source === 'sys'){   // 系统音源：空格/左右键同样控制系统媒体
      if (e.code === 'Space'){ e.preventDefault(); sysAction('playpause'); }
      else if (e.code === 'ArrowLeft'){ e.preventDefault(); sysAction('prev'); }
      else if (e.code === 'ArrowRight'){ e.preventDefault(); sysAction('next'); }
      return;
    }
    if (e.code === 'Space'){ e.preventDefault(); if (audio.paused) playCurrent(); else audio.pause(); }
    else if (e.code === 'ArrowLeft'){ e.preventDefault(); step(-1); }
    else if (e.code === 'ArrowRight'){ e.preventDefault(); step(1); }
  });
  // ---------- 可视化 ----------
  const bandOut = new Float32Array(128);  // 复用缓冲区，避免每帧分配（N 上限 128）
  let bandView = bandOut.subarray(0, N);  // 只把当前柱数对应的有效段交给插件，尾部旧值不再残留
  function bands(decay, attack, snap, cs){
    const out = bandOut, k = sens();
    const isSys = source === 'sys';
    // 系统音源用「帧间峰值」作为输入，等价于本地链路的 42ms 分析窗口，避免批量消息漏拍
    const data = isSys ? (sysHold || sysBands) : localBands;
    if (data){
      const len = data.length;
      for (let i=0;i<N;i++){
        const pos = barPos[i] * len, i0 = Math.floor(pos), f = pos - i0;
        let raw = data[i0] || 0;
        if (f > 0 && i0 + 1 < len) raw = raw * (1 - f) + (data[i0 + 1] || 0) * f;
        const v = shape(raw * k * barWeight[i], cs);
        const dv = v - smooth[i];
        // 强起音直接跟上（保底），普通波动仍用原有平滑，避免整体变得跳动
        smooth[i] = dv > 0.10 ? smooth[i] + dv * snap
                  : dv > 0 ? smooth[i] + dv * attack
                  : smooth[i] * decay;
        out[i] = smooth[i];
      }
    }
    return bandView;
  }
  function roundRect(x,y,w,h,r){
    r = Math.min(r, h/2, w/2);
    g.beginPath();
    g.moveTo(x+r,y); g.lineTo(x+w-r,y); g.quadraticCurveTo(x+w,y,x+w,y+r);
    g.lineTo(x+w,y+h-r); g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    g.lineTo(x+r,y+h); g.quadraticCurveTo(x,y+h,x,y+h-r);
    g.lineTo(x,y+r); g.quadraticCurveTo(x,y,x+r,y); g.closePath();
  }
  // 开发者模式：频带起伏 / 底鼓 / 军鼓三路信号，按「换色时点」选择触发源
  function detectBeat(now, dt){
    const data = source === 'sys' ? sysBands : localBands;
    const decay = Math.pow(0.86, dt / 16.67);
    if (!data || data.length < 4){ beatPulse *= decay; return; }
    const a = Math.min(1, 0.02 * dt / 16.67);
    const mode = $('rhythmMode') ? $('rhythmMode').value : 'kick_snare';

    // 底鼓（前 4 段约 0-117Hz）：融合模式用 1.4 作强拍补充，纯鼓点模式用 1.2 覆盖规律拍子
    const sub = (data[0] + data[1] + data[2] + data[3]) * 0.25;
    const d = sub - beatMean;
    beatMean += a * d;
    beatVar += a * (d * d - beatVar);
    const score = d / (Math.sqrt(Math.max(1e-6, beatVar)) + 0.02);
    const kickThr = mode === 'fusion' ? 1.4 : 1.2;
    const kickHit = score > kickThr && now - beatLast > 140;
    if (kickHit){
      beatLast = now;
      const hit = 0.45 + 0.55 * Math.min(1, (score - kickThr) / 2.5);
      beatPulse = Math.max(beatPulse, hit);
      beatJustHit = hit;   // 供粒子星云触发一次性爆发
    }

    // 军鼓：中频主体（bands 5..6）与砂噪声（bands 14..30）同时突增，双判据区分 hi-hat 与底鼓谐波
    let snareHit = false;
    const sHi = Math.min(SNARE_HI, data.length);
    const nHi = Math.min(NOISE_HI, data.length);
    if (sHi > SNARE_LO && nHi > NOISE_LO){
      let bs = 0;
      for (let i = SNARE_LO; i < sHi; i++) bs += data[i];
      bs /= (sHi - SNARE_LO);
      let ns = 0;
      for (let i = NOISE_LO; i < nHi; i++) ns += data[i];
      ns /= (nHi - NOISE_LO);
      const bd = bs - snareMean;
      snareMean += a * bd;
      snareVar += a * (bd * bd - snareVar);
      const bscore = bd / (Math.sqrt(Math.max(1e-6, snareVar)) + 0.02);
      const nd = ns - noiseMean;
      noiseMean += a * nd;
      noiseVar += a * (nd * nd - noiseVar);
      const nscore = nd / (Math.sqrt(Math.max(1e-6, noiseVar)) + 0.02);
      if (bscore > 1.3 && nscore > 1.2 && bs > 0.02 && ns > 0.01 && now - snareLast > 90){
        snareLast = now; snareHit = true;
        beatPulse = Math.max(beatPulse, 0.45);
      }
    }

    // 融合：频带整体起伏（与经典柱状同款平滑），整拍与开头乐器重音都能抓住
    let riseHit = false;
    if (mode === 'fusion'){
      const rlen = Math.min(RHY_BANDS, data.length);
      let rising = 0;
      for (let i = 0; i < rlen; i++){
        const prev = rhythmEnv[i];
        const dv = data[i] - prev;
        rhythmEnv[i] = dv > 0 ? prev + dv * 0.6 : prev * 0.90;
        if (rhythmEnv[i] - prev > 0.12) rising++;
      }
      const rs = (rising - rhythmRiseMean) / (Math.sqrt(Math.max(1e-6, rhythmRiseVar)) + 0.5);
      const ar = Math.min(1, dt / 4000);   // 慢基线约 4 秒，自适应不同歌曲的节奏密度
      rhythmRiseMean += ar * (rising - rhythmRiseMean);
      rhythmRiseVar += ar * (rising * rising - rhythmRiseVar);
      // 「灵敏度」滑块 0.5~2.5 映射为阈值 2.6~1.2（默认 0.8 约 2.4）
      const sv = Math.min(2.5, Math.max(0.5, sens()));
      const thr = 2.6 - (sv - 0.5) * 0.7;
      riseHit = rs > thr && rising >= 2;
      if (riseHit) beatPulse = Math.max(beatPulse, 0.45);
    }

    // 换色时点：按模式选触发源，统一 140ms 静默避免同一拍连换两次
    const fire = mode === 'kick' ? kickHit
               : mode === 'snare' ? snareHit
               : mode === 'fusion' ? (riseHit || kickHit)
               : (kickHit || snareHit);   // 缺省：底鼓+军鼓
    if (fire && now - hitLast > 140) hitLast = now;

    beatPulse *= decay;
  }
  function loop(now){
    requestAnimationFrame(loop);
    now = now || performance.now();
    updateStatusHint(now);
    // 服务 / 关闭模式不渲染画面：清空一次画布后空转，切回来再继续
    if (mode === 'server' || mode === 'off'){
      if (!vizCleared){ clearViz(); vizCleared = true; }
      lastSample = now; lastFrame = now;
      return;
    }
    vizCleared = false;
    // 采样与平滑不受渲染节流影响：全屏掉帧时也能抓住每个瞬态
    const sdt = Math.min(100, Math.max(1, now - lastSample));
    lastSample = now;
    const decay = motionDecay(sdt), attack = motionAttack(sdt), snap = motionSnap(sdt);
    const cs = contrastVal();
    readLocal();
    // 没有音频就彻底不画：系统音源无声时后端不推帧，带时移时多等 delayMs 让最后一帧画完；
    // 本地音源沿用 demo 的「未选择/暂停/播完」判据。
    const active = source === 'sys'
      ? (connected && (now - lastSignalAt) < Math.max(450, delayMs + 250))
      : !!(analyser && !audio.paused && !audio.ended);
    if (!active){
      if (vizActive) clearViz();
      // 无声时原生不推帧，这里主动把电平归零，否则会停在最后一次的读数上
      if (micMeterOn) updateMicMeter([0, 0]);
      lastSample = now; lastFrame = now;
      return;
    }
    vizActive = true;
    if (source === 'sys') dqPick(now);   // 从时移缓冲取「now - delayMs」那一帧
    const v = bands(decay, attack, snap, cs);
    if (micMeterOn) updateMicMeter(v);   // 麦克风条的电平，和画面用同一份柱高
    // 帧间峰值缓慢衰减，保证一批消息中较早到达的鼓点也能被画出来
    if (sysHold) for (let i=0;i<sysHold.length;i++) sysHold[i] *= 0.97;
    sysBassHold *= 0.97;
    const isSys = source === 'sys';
    if (isSys) noteSysAudio(now);   // 供媒体条在无会话时推断播放/暂停
    const rawBass = isSys ? Math.max(sysBass, sysBassHold) : localBass;
    const target = shape(rawBass * sens(), cs);   // 与柱高同一条链路，光晕/鼓点跟着一起变
    const db = target - bassSmooth;
    bassSmooth = db > 0.10 ? bassSmooth + db * snap
               : db > 0 ? bassSmooth + db * attack
               : bassSmooth * decay;
    const bass = Math.min(1, bassSmooth);
    detectBeat(now, sdt);
    if (now - lastFrame < frameInterval() - 1) return;
    lastFrame = now;
    // 流光按时间推进相位；节奏变换由频带起伏 / 强底鼓即时换色，与效果类型无关。两者都只重算配色
    if (flowOn) applyFlow(now);
    else if (rhythmOn) applyRhythm(now);
    g.clearRect(0,0,cw,ch);
    const t = now/1000;
    const boost = parseFloat($('beatBoost').value) / 100;
    const beat = beatPulse * boost;
    $('glow').style.opacity = String(Math.min(0.92, 0.18 + bass*0.32 + beat*0.38));  // CSS 合成层，避免每帧全屏渐变填充
    // 整帧绘制只有一个来源：当前主题插件。没有主题文件就留空（不再有内置效果兜底）
    if (activePlugin){
      runPluginFrame({
        bands:v, bass, beat, dt:sdt, time:t, w:cw, h:ch, tone,
        colors:COL.slice(), params:pluginParams(), beatHit:beatJustHit
      });
    }
  }
  clearViz();   // 首帧之前就是空白：CSS 的光晕默认 .18 也要压到 0，等真有声音再亮
  // ---------- 主题管理：主题库就是 Themes/ 目录，导入=写文件，卸载=删文件 ----------
  // 主题不存在 localStorage 里了：文件才是唯一来源，方便直接拖文件、也方便和外部 AI 交换。
  // 「自定义」只是下拉的一个状态，不是一份存档：参数被改过时显示它，画面仍由当前文件渲染。
  const PRESET_KEY = 'wave-theme-preset';    // 下拉当前值（主题 key 或 'custom'）
  const BASE_KEY = 'wave-theme-base';        // custom 状态下真正在渲染的主题 key
  const OVERLAY_KEY = 'wave-theme-overlay';  // 静态托管（没有本地服务）时的临时导入
  // 主题存档键与插件声明键完全同一套；系统参数不进主题/插件。
  const PROFILE_KEYS = PLUGIN_SETTING_KEYS.slice();
  const THEME_FILE_RE = /\.(mwtheme|json)$/i;
  // 主题名规定 1–6 字。老主题（含以前导入的）可能超长：不拒绝加载，只在显示时取前 5 字 + ...
  const THEME_NAME_MAX = 6;
  const nameChars = s => Array.from(String(s == null ? '' : s).trim());
  function themeNameValid(name){ const n = nameChars(name); return n.length >= 1 && n.length <= THEME_NAME_MAX; }
  function themeDisplayName(name){
    const n = nameChars(name);
    if (!n.length) return '主题';
    return n.length > THEME_NAME_MAX ? n.slice(0, 5).join('') + '...' : n.join('');
  }
  function themeLabel(t){ return t ? (t.label || themeDisplayName(t.name)) : '主题'; }
  let themes = [];          // [{ key, file, scope:'builtin'|'custom', name, label, settings, palette, plugin }]
  let themeBaseKey = '';    // 当前真正加载的插件主题
  let themeRoot = '';       // 服务端 Themes 绝对路径（面板里显示，方便手动放文件）
  let themeErrors = [];     // 被跳过的坏文件
  let themeApi = false;     // 有可读写的本地主题接口（桌面 / 安卓）
  let themeLoading = false;
  let themeSeq = 0;
  let fallbackDepth = 0;
  function saveThemePreset(){
    const sel = $('themePreset'); if (!sel) return;
    try {
      localStorage.setItem(PRESET_KEY, sel.value);
      localStorage.setItem(BASE_KEY, themeBaseKey || '');
    } catch(e){}
  }
  function setPresetValue(v, save){
    const sel = $('themePreset'); if (!sel) return;
    sel.value = v;
    if (sel.__cselTrig) cselSync(sel);
    themePresetReady = true;
    if (save) saveThemePreset();
  }
  function themeByKey(k){ return themes.find(t => t.key === k) || null; }
  // 参数被改：下拉落到「自定义」，但插件继续渲染（pluginParams() 每帧读控件，改动实时生效）
  function markCustom(){
    if (!customReady) return;
    markThemeCustom();
  }
  function markThemeCustom(){
    if (!themePresetReady) return;
    const sel = $('themePreset'); if (!sel) return;
    if (sel.value !== 'custom'){
      sel.value = 'custom';
      if (sel.__cselTrig) cselSync(sel);
    }
    saveThemePreset();
  }
  // ---- 主题下拉：Themes 里的文件 + 「自定义」 ----
  function syncThemePresetOptions(){
    const sel = $('themePreset'); if (!sel) return;
    const keep = sel.value;
    const opts = themes.map(t => [t.key, themeLabel(t), t.name]).concat([['custom', '自定义', '']]);
    sel.textContent = '';
    opts.forEach(o => {
      const op = document.createElement('option');
      op.value = o[0]; op.textContent = o[1];
      if (o[2] && o[2] !== o[1]) op.title = o[2];   // 超长名悬停仍看得到全名
      sel.appendChild(op);
    });
    if (opts.some(o => o[0] === keep)) sel.value = keep;
    else if (themeByKey(themeBaseKey)) sel.value = themeBaseKey;
    else sel.value = 'custom';
    if (sel.__cselTrig) cselSync(sel);
    syncThemeNavTitles();   // 列表变了，左右箭头的目标主题名跟着刷新
  }
  // ---- 从服务端 / 静态清单读主题 ----
  function safePlugin(raw){
    try { return sanitizePlugin(raw); } catch(e){ return null; }
  }
  function applyThemeIndex(payload){
    themeRoot = String(payload.root || '');
    themeErrors = Array.isArray(payload.errors) ? payload.errors.slice(0, 40).map(String) : [];
    const out = [];
    (Array.isArray(payload.items) ? payload.items : []).forEach(it => {
      const file = String((it && it.file) || '');
      if (!file) return;
      let raw = it.theme;
      if (typeof raw === 'string'){
        try { raw = JSON.parse(raw); } catch(e){ raw = null; }
      }
      const plugin = raw ? safePlugin(raw) : null;
      if (!plugin){
        const why = pluginRejectReason(raw);
        const msg = why ? file + '（' + why + '）' : file;
        if (themeErrors.indexOf(msg) < 0) themeErrors.push(msg);
        return;
      }
      const scope = it.scope === 'custom' ? 'custom' : 'builtin';
      const name = plugin.name || file.replace(THEME_FILE_RE, '');
      out.push({
        key:(scope === 'custom' ? 'c:' : 'b:') + file,
        file, scope,
        name, label:themeDisplayName(name),
        settings:plugin.settings || {},
        tone:plugin.tone || '',
        palette:plugin.palette,
        plugin
      });
    });
    // 同一 scope 内同主文件名只留一份（优先 .mwtheme）：手放的 xx.json 与保存出的 xx.mwtheme 会变成两个同名项
    const uniq = [];
    out.forEach(t => {
      const key = themeStem(String(t.file).replace(/^local:/, '')).toLowerCase();
      const i = uniq.findIndex(x => x.scope === t.scope && themeStem(String(x.file).replace(/^local:/, '')).toLowerCase() === key);
      if (i < 0){ uniq.push(t); return; }
      if (/\.mwtheme$/i.test(t.file) && !/\.mwtheme$/i.test(uniq[i].file)) uniq[i] = t;
    });
    themes = uniq;
  }
  async function fetchThemeList(){
    themeApi = false;
    try {
      const r = await fetch('/api/themes', {cache:'no-store'});
      if (r.ok){
        const d = await r.json();
        if (d && d.ok && Array.isArray(d.items)){
          applyThemeIndex(d);
          themeApi = true;
          return true;
        }
      }
    } catch(e){}
    return loadStaticThemes();
  }
  // 静态托管（demo / 直接开页面）没有写接口：读 Themes/index.json 清单，再逐个拉文件
  async function loadStaticThemes(){
    // 桌面/网站用 Themes/（大写），安卓 APK 的 assets 里是 themes/（小写、只读）
    const bases = ['Themes/', '../Themes/', '../themes/', 'themes/'];
    for (const base of bases){
      let idx = null;
      try { idx = await (await fetch(base + 'index.json', {cache:'no-store'})).json(); } catch(e){ continue; }
      if (!idx || !Array.isArray(idx.files)) continue;
      const items = [], errors = [];
      for (const f of idx.files){
        try {
          const txt = await (await fetch(base + encodeURIComponent(f), {cache:'no-store'})).text();
          items.push({file:f, scope:'builtin', theme:txt});
        } catch(e){ errors.push(String(f)); }
      }
      // APK / 静态目录里的 customizes/ 同样算预置：读它自己的清单，按相对路径拉取
      try {
        const cidx = await (await fetch(base + 'customizes/index.json', {cache:'no-store'})).json();
        if (cidx && Array.isArray(cidx.files)) {
          for (const f of cidx.files) {
            try {
              const txt = await (await fetch(base + 'customizes/' + encodeURIComponent(f), {cache:'no-store'})).text();
              items.push({file:'customizes/' + f, scope:'builtin', theme:txt});
            } catch(e){ errors.push('customizes/' + String(f)); }
          }
        }
      } catch(e){}
      // 静态环境下的「导入」只能放本地，仍可应用、可移除
      overlayItems().forEach(it => items.push({file:'local:' + it.file, scope:'custom', theme:it.theme}));
      applyThemeIndex({items, errors, root:base});
      return themes.length > 0;
    }
    return false;
  }
  async function refreshThemes(){
    if (themeLoading) return false;
    themeLoading = true;
    const seq = ++themeSeq;
    let ok = false;
    try { ok = await fetchThemeList(); }
    finally { themeLoading = false; }
    if (seq !== themeSeq) return ok;
    syncThemePresetOptions();
    return ok;
  }
  // ---- 应用某个主题文件 ----
  // keepSettings=true：只借用它的渲染源码（刷新恢复「自定义」时用），不覆盖用户已调好的参数
  function applyThemeEntry(t, presetValue, keepSettings){
    if (!t) return;
    themePresetReady = false; customReady = false;
    themeBaseKey = t.key;
    const settings = t.settings || {};
    if (!keepSettings){
      Object.keys(settings).forEach(k => {
        const el = $(k);
        if (el) el.value = sanitizeValue(k, settings[k]);
      });
      themeEffect = typeof settings.effect === 'string' ? settings.effect : '';
      if (t.palette){
        PALETTE_FIELDS.forEach(k => { if (HEX6.test(t.palette[k])) customPalette[k] = t.palette[k]; });
        syncPaletteInputs();
      }
      // 主题文件自带的明暗：URL ?tone= 最高优先，用户手动切过的也不被覆盖
      if (t.tone && !TONE_URL_LOCKED && !toneManual) setTone(t.tone);
    } else if (typeof settings.effect === 'string'){
      themeEffect = settings.effect;   // 「自定义」恢复：参数用用户的，effect 仍跟着文件走
    }
    applyBarCount();
    syncFallLabel(); syncSpectrumLabels();
    syncThemeRow();
    try { loadPlugin(t.plugin); }
    catch(e){ profileMessage('主题「' + themeLabel(t) + '」加载失败：' + e.message, true); }
    applyTheme();
    perf = $('perf').value || 'balanced';
    resize(); pushPerf(); rebuildLayout();
    $('fpsValue').textContent = $('fps').value;
    $('barValue').textContent = $('bars').value;
    $('beatValue').textContent = $('beatBoost').value;
    customReady = true;
    setPresetValue(presetValue || t.key, true);
    syncThemeNavTitles();   // 当前主题换了，左右箭头的目标也跟着换
    savePalette(); saveSettings();
  }
  function restoreThemePreset(){
    let saved = '', base = '';
    try { saved = localStorage.getItem(PRESET_KEY) || ''; base = localStorage.getItem(BASE_KEY) || ''; } catch(e){}
    // 老版本存档里存的是效果名（bars/blocks/…）：按插件 id 找到同名的预置主题文件
    const legacy = saved && saved.indexOf(':') < 0 ? themes.find(t => t.plugin && t.plugin.id === 'preset-' + saved) : null;
    const target = themeByKey(saved) || themeByKey(base) || legacy || themes[0];
    if (target){
      // 存档是「自定义」时仍要加载它基于的那个文件，但参数用用户自己的（localStorage 已恢复）
      const keep = saved === 'custom';
      applyThemeEntry(target, keep ? 'custom' : target.key, keep);
    } else {
      unloadPlugin();
      setPresetValue('custom', true);
    }
  }
  // 插件运行失败/超时：换一个别的主题文件，避免直接黑屏
  function fallbackTheme(){
    if (fallbackDepth > 0) return;
    fallbackDepth++;
    try {
      const t = themes.find(x => x.key !== themeBaseKey && x.scope === 'builtin')
             || themes.find(x => x.key !== themeBaseKey);
      if (t) applyThemeEntry(t);
      else { unloadPlugin(); setPresetValue('custom', true); }
    } finally { fallbackDepth--; }
  }
  function applyThemePreset(v){
    if (!v) return;
    if (v === 'custom'){ saveThemePreset(); return; }
    const t = themeByKey(v);
    if (!t) return;
    // 用户主动换主题：交还明暗控制权，让新主题自带的 tone 生效
    toneManual = false;
    try { localStorage.removeItem(TONE_MANUAL_KEY); } catch(e){}
    applyThemeEntry(t);
    profileMessage('已应用主题「' + themeLabel(t) + '」');
  }
  $('themePreset').addEventListener('change', () => applyThemePreset($('themePreset').value));
  // ---------- 快捷切主题：电脑端左右边缘箭头 / 安卓端控制面板左右滑动 ----------
  // 候选顺序 = 主题下拉里的顺序（Themes 目录扫描结果），首尾相接循环；
  // 末尾的「自定义」只是一个状态、不是主题文件，不参与循环。
  // 当前值落在「自定义」时按 themeBaseKey（真正在渲染的那个文件）定位，再往下一份走。
  function cycleTheme(dir){
    const n = themes.length;
    if (!n) return;
    const sel = $('themePreset');
    let i = themes.findIndex(t => t.key === themeBaseKey);
    if (i < 0 && sel) i = themes.findIndex(t => t.key === sel.value);
    const next = i < 0 ? (dir > 0 ? 0 : n - 1) : ((i + dir) % n + n) % n;
    const t = themes[next];
    if (t) applyThemePreset(t.key);   // 内部会同步下拉、存 localStorage、弹提示
  }
  const themePrev = $('themePrev'), themeNext = $('themeNext');
  if (themePrev && themeNext){
    if (IS_ANDROID){
      // 安卓端用手势：两枚箭头直接隐藏（CSS 的 .theme-nav[hidden] 兜住 display）
      themePrev.hidden = true; themeNext.hidden = true;
    } else {
      const jump = d => e => { e.preventDefault(); e.stopPropagation(); cycleTheme(d); };
      themePrev.addEventListener('click', jump(-1));
      themeNext.addEventListener('click', jump(1));
      /* 光标停在箭头上时不自动隐去：peek 态 5 秒静止就会连圆钮一起消失，
         鼠标正对着箭头却突然没了很别扭。进入即续期，离开按当前状态重新计时。 */
      [themePrev, themeNext].forEach(b => {
        b.addEventListener('mouseenter', () => cancelAutoHide());
        b.addEventListener('mouseleave', () => {
          if (ctlState === CTL.INTRO) armAutoHide();
          else if (ctlState === CTL.PEEK) armPeekHide();
        });
      });
    }
  }
  // 箭头 title 带上目标主题名，悬停就知道会切到哪个（主题列表还没加载时只写泛称）
  function syncThemeNavTitles(){
    const p = $('themePrev'), q = $('themeNext');
    if (!p || !q) return;
    const n = themes.length, sel = $('themePreset');
    let i = n ? themes.findIndex(t => t.key === themeBaseKey) : -1;
    if (i < 0 && n && sel) i = themes.findIndex(t => t.key === sel.value);
    const at = d => (!n ? null : themes[i < 0 ? (d > 0 ? 0 : n - 1) : ((i + d) % n + n) % n]);
    const prev = at(-1), next = at(1);
    p.title = prev ? '上一个主题：' + themeLabel(prev) : '上一个主题';
    q.title = next ? '下一个主题：' + themeLabel(next) : '下一个主题';
    p.setAttribute('aria-label', p.title);
    q.setAttribute('aria-label', q.title);
  }
  // ---- 写盘 / 删文件 ----
  // 主文件名（剥掉 .mwtheme / .json）才是「同一个主题」的身份：
  // 存/导入时据此复用已有文件，否则 xx.json 会再长出一个 xx.mwtheme 来
  function themeStem(name){
    return String(name || '').trim().replace(THEME_FILE_RE, '');
  }
  function safeThemeFile(name){
    let s = String(name || '主题').replace(/[\\/:*?"<>|\r\n\t]/g, '_').replace(/^\.+/, '').trim();
    s = s.slice(0, 60) || '主题';
    return THEME_FILE_RE.test(s) ? s : s + '.mwtheme';
  }
  // 同主文件名（不看后缀、不区分大小写）的已有项；`file` 可带 local: 前缀，比较时统一剥掉
  function themeByStem(name){
    const stem = themeStem(String(name || '').replace(/^local:/, '')).toLowerCase();
    if (!stem) return null;
    return themes.find(t => themeStem(String(t.file).replace(/^local:/, '')).toLowerCase() === stem) || null;
  }
  // 保存 / 导入落到哪个文件：同 stem 已存在就复用它（保留原来的 .json），没有才新建 .mwtheme。
  // 静态模式 themes 里的 file 带 local: 前缀，写 overlay 时要去掉，否则会存成 local:local:xx
  function resolveThemeFile(name){
    const exist = themeByStem(name);
    return exist ? String(exist.file).replace(/^local:/, '') : safeThemeFile(name);
  }
  async function postTheme(file, raw){
    const r = await fetch('/api/themes?file=' + encodeURIComponent(file), {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(raw)
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || !d.ok) throw new Error((d && d.error) || ('HTTP ' + r.status));
    return true;
  }
  async function deleteThemeFile(file){
    const r = await fetch('/api/themes?file=' + encodeURIComponent(file), {method:'DELETE'});
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || !d.ok) throw new Error((d && d.error) || ('HTTP ' + r.status));
    return true;
  }
  // 静态环境下没有后端：导入进 localStorage 覆盖层（demo 用）
  function overlayItems(){
    try { const d = JSON.parse(localStorage.getItem(OVERLAY_KEY) || '[]'); return Array.isArray(d) ? d : []; } catch(e){ return []; }
  }
  function saveOverlay(list){
    try { localStorage.setItem(OVERLAY_KEY, JSON.stringify(list.slice(0, 40))); } catch(e){}
  }
  async function putTheme(file, raw){
    if (themeApi){
      await postTheme(file, raw);
    } else {
      const list = overlayItems().filter(x => x.file !== file);
      list.push({file:file, theme:JSON.stringify(raw)});
      saveOverlay(list);
    }
    await refreshThemes();
  }
  async function dropTheme(t){
    if (themeApi){
      await deleteThemeFile(t.file);
      await refreshThemes();
      return;
    }
    if (t.file.indexOf('local:') === 0){
      saveOverlay(overlayItems().filter(x => x.file !== t.file.slice(6)));
      await refreshThemes();
      return;
    }
    throw new Error('当前环境没有本地服务，无法删除 Themes 里的文件');
  }
  // 主题下拉里点「×」：删 customizes 里的文件（内置主题没有这个按钮）
  async function deleteThemeFromPop(t, sel){
    if (!(await ui.confirm('卸载主题「' + themeLabel(t) + '」？\n会删除文件 ' + t.file, '卸载主题'))) return;
    const wasActive = themeBaseKey === t.key;
    try { await dropTheme(t); }
    catch(err){ profileMessage('卸载失败：' + err.message, true); return; }
    if (wasActive){
      const alt = themes.find(x => x.scope === 'builtin') || themes[0];
      if (alt) applyThemeEntry(alt); else { themeBaseKey = ''; unloadPlugin(); setPresetValue('custom', true); }
    }
    profileMessage('已卸载主题「' + themeLabel(t) + '」');
    // 列表内容已变，收起弹层（再展开拿到的就是刷新后的列表）。
    // 不在这里重建：dropTheme 内部 refreshThemes 的收尾同步会再关一次，重建必然闪一下又消失
    cselClose();
  }
  // 导入入口：安卓走原生 SAF，网页走隐藏的 file input
  function pickThemeFile(){
    if (NATIVE && typeof NATIVE.importProfile === 'function'){
      try { NATIVE.importProfile(); profileMessage('请在系统文件选择器中选主题文件'); }
      catch(e){ profileMessage('导入失败：' + e.message, true); }
      return;
    }
    $('profileFile').click();
  }
  // ---- 主题文件解析 / 生成 ----
  function themeFromText(text){
    let d;
    try { d = JSON.parse(text); } catch(e){ throw new Error('不是有效的 JSON 文件'); }
    if (!d || d.format !== PLUGIN_FORMAT) throw new Error('不是插件主题文件（需要 ' + PLUGIN_FORMAT + '/v1）');
    const plugin = safePlugin(d);
    if (!plugin) throw new Error(pluginRejectReason(d) || '插件格式或源码不合法（或被安全策略拒绝）');
    try { compilePlugin(plugin); } catch(e){ throw new Error('插件源码校验失败：' + e.message); }
    return { raw:d, plugin };
  }
  // 以当前控件值 + 当前主题的渲染源码，拼一份新的插件文件
  function buildCurrentTheme(name, base){
    const p = (base && base.plugin) || {};
    if (!p.runtime) throw new Error('当前没有可用的主题源码');
    const settings = {};
    PROFILE_KEYS.forEach(k => { const el = $(k); if (el) settings[k] = el.value; });
    if (settings.effect === undefined && p.settings && p.settings.effect !== undefined) settings.effect = p.settings.effect;
    const raw = {
      format:PLUGIN_FORMAT, version:1,
      tone: tone,                 // 保存/导出时把当前明暗一起写进主题文件
      id: String((p.id || 'custom') + '-copy').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'custom-theme',
      name: nameChars(name).slice(0, THEME_NAME_MAX).join('') || '主题',
      description: p.description || '',
      settings: settings,
      palette: Object.assign({}, customPalette),
      style: p.style || {},
      runtime: p.runtime,
      exportedAt: new Date().toISOString()
    };
    if (p.params) raw.params = p.params;
    if (p.aiPrompt) raw.aiPrompt = p.aiPrompt;
    if (p.aiGuide) raw.aiGuide = p.aiGuide;
    return raw;
  }
  // ---- 操作结果提示（原主题管理面板里的消息行，现改为底部浮动提示条） ----
  let msgTimer = 0;
  function profileMessage(text, err){
    const el = $('profileMsg'); if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('err', !!err);
    el.classList.toggle('show', !!text);
    clearTimeout(msgTimer);
    if (text) msgTimer = setTimeout(() => el.classList.remove('show'), err ? 5200 : 2600);
    // 全屏时 body 整个被藏起来，提示条要跟着挪进全屏元素
    const host = document.fullscreenElement;
    if (text && host && el.parentNode !== host) host.appendChild(el);
  }
  // 安卓壳（MainActivity.toast()）把原生提示也送进这条玻璃 toast：
  // 系统 Toast 是灰黑实底，和界面里的玻璃浮层不是一套风格。
  window.__waveToast = function(msg, err){ profileMessage(String(msg == null ? '' : msg), !!err); };
  // ---- 导入 / 另存 / 导出 ----
  async function saveCurrentTheme(){
    const base = themeByKey(themeBaseKey);
    if (!base){ ui.alert('当前没有可保存的主题（Themes 目录为空或尚未加载）', '保存主题'); return; }
    const name = ((await ui.prompt('主题名称（1–6 个字）：', themeLabel(base), '保存主题')) || '').trim();
    if (!name) return;
    if (!themeNameValid(name)){ ui.alert('主题名称需 1–6 个字', '保存主题'); return; }
    // 判重按主文件名：xx.json 与 xx.mwtheme 是同一个主题，不能各存一份
    const exist = themeByStem(name);
    const file = resolveThemeFile(name);
    if (exist && !(await ui.confirm('已有「' + file + '」，覆盖它？', '覆盖主题'))) return;
    let raw;
    try { raw = buildCurrentTheme(name, base); }
    catch(e){ profileMessage(e.message, true); return; }
    try {
      await putTheme(file, raw);
      const t = themes.find(x => x.file === file) || themes.find(x => x.file === 'local:' + file);
      if (t) applyThemeEntry(t); else syncThemePresetOptions();
      profileMessage('已保存到 ' + (themeApi ? 'Themes/customizes/' + file : '本地（演示页）'));
    } catch(e){ profileMessage('保存失败：' + e.message, true); }
  }
  function exportCurrentTheme(){
    const base = themeByKey(themeBaseKey);
    if (!base){ profileMessage('当前没有可导出的主题', true); return; }
    let raw;
    try { raw = buildCurrentTheme(base.name, base); }
    catch(e){ profileMessage(e.message, true); return; }
    const text = JSON.stringify(raw, null, 2);
    // 导出沿用源文件后缀：从 .json 主题导出来还是 .json，免得「导一次就多一个同名 .mwtheme」
    const filename = /\.json$/i.test(String(base.file || ''))
      ? themeStem(safeThemeFile(raw.name)) + '.json'
      : safeThemeFile(raw.name);
    if (NATIVE && typeof NATIVE.exportProfile === 'function'){
      try { NATIVE.exportProfile(text, filename); profileMessage('已交给系统保存，请选位置'); }
      catch(e){ profileMessage('导出失败：' + e.message, true); }
      return;
    }
    try {
      const url = URL.createObjectURL(new Blob([text], {type:'application/json;charset=utf-8'}));
      const a = document.createElement('a'); a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      profileMessage('已导出 ' + filename);
    } catch(e){ profileMessage('导出失败：' + e.message, true); }
  }
  async function importOneTheme(text, filename){
    const { raw, plugin } = themeFromText(String(text));
    // 新导入的主题必须遵守 1–6 字；老文件已存在的超长名仍可正常加载，只是显示时截断
    const declared = String(raw.name || '').trim() || String(filename || '').replace(THEME_FILE_RE, '').trim();
    if (!themeNameValid(declared))
      throw new Error('主题名称需 1–6 个字（当前 ' + nameChars(declared).length + ' 字）');
    // 落盘名按主文件名复用：导入 xx.json 就覆盖 xx.json，不再多出一个 xx.mwtheme
    const want = plugin.name || String(filename || '').replace(THEME_FILE_RE, '');
    const exist = themeByStem(want);
    const file = resolveThemeFile(want);
    if (exist && !(await ui.confirm('已有「' + file + '」，覆盖它？', '覆盖主题'))) return false;
    await putTheme(file, raw);
    return file;
  }
  function importProfileFiles(files){
    const arr = Array.prototype.slice.call(files || []);
    if (!arr.length) return;
    let done = 0, ok = 0, bad = 0, skipped = 0;
    const reasons = [];   // 失败原因（最多留 2 条），直接显示出来，省得用户猜哪里不合法
    const finish = () => {
      if (done !== arr.length) return;
      const parts = [];
      if (ok) parts.push(ok + ' 个成功');
      if (skipped) parts.push(skipped + ' 个跳过');
      if (bad) parts.push(bad + ' 个失败');
      if (themes.length) syncThemePresetOptions();
      const why = reasons.length ? '（' + reasons.join('；') + '）' : '';
      profileMessage('导入完成：' + (parts.join('，') || '无文件') + why, !!bad);
      if (bad && reasons.length) ui.alert('导入失败：\n' + reasons.join('\n'), '导入失败');
    };
    arr.forEach(f => {
      const r = new FileReader();
      r.onload = async () => {
        try {
          const file = await importOneTheme(String(r.result), f.name);
          if (file) ok++; else skipped++;
        } catch(e){
          bad++;
          if (reasons.length < 2) reasons.push(f.name + '：' + ((e && e.message) || e));
        }
        done++; finish();
      };
      r.onerror = () => { bad++; done++; finish(); };
      r.readAsText(f);
    });
  }
  // 安卓原生桥回调：原生读到文件文本后回传到这里，走同一套校验与写盘逻辑
  window.__waveProfileImported = async function(text){
    try {
      const file = await importOneTheme(String(text), '');
      profileMessage(file ? '已导入主题文件：' + file : '已取消导入');
    } catch(e){
      const m = '导入失败：' + e.message;
      profileMessage(m, true); ui.alert(m, '导入失败');
    }
  };
  window.__waveProfileError = function(msg){ const m = String(msg); profileMessage(m, true); ui.alert(m, '导入失败'); };
  // ---------- 主题参数 / 系统参数：固定顺序搬入两个弹窗（无编辑模式） ----------
  // 主题参数 = 分布 / 配色(含换色速度) / 律动 / 回落 / 灵敏度 / 对比度 / 柱数；
  // 系统参数 = 浮窗/采集（安卓）→ 联动（电脑）→ 性能 → 界面 → 置顶（电脑）→ 透明度 → 帧率 → 延迟。
  // 鼓点强化不再显示，内部固定 100；「效果」由主题文件决定，不是单独参数。
  const THEME_PARAMS = ['layout','theme','style','fall','sensitivity','contrast','bars'];
  // 源码顺序与展示顺序一致：index.html 里这些行也按同一序排布，renderParamPanels 只负责搬进对应弹窗。
  // 「延迟」排在最后一项，紧挨面板底部的校准按钮；桌面与安卓的明暗切换都用「界面」开关。
  // 系统参数顺序：浮窗 / 采集（仅安卓）→ 联动（仅电脑）→ 性能 → 界面 → 置顶（仅电脑）→ 透明度 → 帧率 → 延迟
  const SYSTEM_PARAMS = IS_ANDROID
          ? ['float','source','perf','tone','glass','fps','delay']
          : ['al','perf','tone','topmost','glass','fps','delay'];
  const PARAM_LABELS = {
    // 顺序与 HTML / 两个弹窗一致；effect、floatAlpha 只供旧主题文件读取，不对应可见行
    layout:'分布', theme:'配色', style:'律动', fall:'回落', sensitivity:'灵敏度', contrast:'对比度', bars:'柱数',
    float:'浮窗', source:'采集', al:'联动', perf:'性能', tone:'界面', topmost:'置顶', glass:'透明度', fps:'帧率', delay:'延迟',
    effect:'效果', floatAlpha:'透明度'
  };
  function collectParamNodes(){
    const map = {};
    Array.prototype.forEach.call(document.querySelectorAll('[data-param]'), n => {
      const p = n.getAttribute('data-param');
      (map[p] || (map[p] = [])).push(n);
    });
    return map;
  }
  function renderParamPanels(){
    cselClose();   // 参数行会被搬动，先收起可能挂着的下拉
    const groups = collectParamNodes();
    // 主题下拉紧跟模式行：未分组的参数插到主题行前面（保证主题行留在最上排）
    const anchor = $('themePreset').parentNode, tools = anchor.parentNode;
    const assigned = {};
    THEME_PARAMS.concat(SYSTEM_PARAMS).forEach(p => { assigned[p] = true; });
    // 先全部摘下来，再按固定顺序放回各自容器；不属于两组的留在控制区
    Object.keys(groups).forEach(p => groups[p].forEach(n => { if (n.parentNode) n.parentNode.removeChild(n); }));
    Object.keys(groups).forEach(p => {
      if (assigned[p]) return;
      groups[p].forEach(n => tools.insertBefore(n, anchor));
    });
    const tl = $('moreParamList'), sl = $('sysParamList');
    if (tl) THEME_PARAMS.forEach(p => (groups[p] || []).forEach(n => { n.classList.remove('more-extra'); tl.appendChild(n); }));
    if (sl) SYSTEM_PARAMS.forEach(p => (groups[p] || []).forEach(n => { n.classList.remove('more-extra'); sl.appendChild(n); }));
    syncPanelSoon();;
  }
  // 三个弹窗共用一层遮罩：任一打开即显示，全关才收起。
  // 遮罩只虚化外层 + 吃点击，点它不做任何事（关闭走面板右上角 ×）。
  const PANEL_ANIM_MS = 190;
  let moreCloseTimer = null, sysCloseTimer = null;
  function syncMask(){
    const mask = $('panelMask');
    if (mask) mask.classList.toggle('show', (moreOpen || sysOpen) && !WIDGET_MODE);
  }
  function closePanels(keep){
    if (keep !== 'more' && moreOpen) setMorePanel(false);
    if (keep !== 'sys' && sysOpen) setSysPanel(false);
  }
  // 关闭时先加 .closing 播缩放退场，动画结束再摘 .show；重复开关会清掉旧定时器
  function setMorePanel(open){
    open = !!open;
    clearTimeout(moreCloseTimer); moreCloseTimer = null;
    moreOpen = open;
    const p = $('morePanel');
    p.classList.remove('fade', 'closing');
    if (open){
      closePanels('more'); renderParamPanels(); pinControls();
      p.classList.add('show');
    } else if (p.classList.contains('show')){
      p.classList.add('closing');
      moreCloseTimer = setTimeout(() => { p.classList.remove('show', 'closing'); }, PANEL_ANIM_MS);
    }
    syncMask();
  }
  function setSysPanel(open){
    open = !!open;
    clearTimeout(sysCloseTimer); sysCloseTimer = null;
    sysOpen = open;
    const p = $('sysPanel');
    p.classList.remove('fade', 'closing');
    if (open){
      closePanels('sys'); renderParamPanels(); pinControls();
      p.classList.add('show');
      // 进程列表是实时快照，每次打开面板都重新拉一次配置与运行中进程
      try { if (window.__waveAutoLaunchReload) window.__waveAutoLaunchReload(); } catch(e){}
    } else if (p.classList.contains('show')){
      p.classList.add('closing');
      sysCloseTimer = setTimeout(() => { p.classList.remove('show', 'closing'); }, PANEL_ANIM_MS);
    }
    syncMask();
  }
  // 面板/遮罩自身的触摸事件不再冒到 stage，避免面板内上下滑被当成控制区手势
  function paramPanelsBusy(){
    return moreOpen || sysOpen
        || $('morePanel').classList.contains('closing')
        || $('sysPanel').classList.contains('closing');
  }
  ['panelMask','morePanel','sysPanel'].forEach(id => {
    const el = $(id); if (!el) return;
    ['touchstart','touchmove','touchend','touchcancel'].forEach(t =>
      el.addEventListener(t, e => e.stopPropagation(), {passive:true}));
  });
  $('moreBtn').addEventListener('click', e => { e.stopPropagation(); setMorePanel(!moreOpen); });
  $('moreClose').addEventListener('click', e => { e.stopPropagation(); setMorePanel(false); });
  $('sysBtn').addEventListener('click', e => { e.stopPropagation(); setSysPanel(!sysOpen); });
  $('sysClose').addEventListener('click', e => { e.stopPropagation(); setSysPanel(false); });
  // 延迟校准：原 calibrate.html 内联成浮层。跳转会丢掉当前可视化的 WS 连接与主题状态
  // （安卓回前台还得等重连），内联后打开/关闭都不影响后台渲染。测量与采样逻辑原样搬过来。
  const calib = (function initCalibSheet(){
    const sheet = $('calibSheet');
    if (!sheet) return null;
    const BEAT = 0.6;                    // BPM 100 → 每拍 600ms，三拍一循环：咚 咚 哒
    const PATTERN = ['kick','kick','clap'];
    const LOOKAHEAD = 0.12;              // 提前 120ms 排期
    const NEED = 8;                      // 采样次数
    const MAX_DELTA = BEAT * 1000 * 0.55; // 超过半拍视为点错，丢弃
    const TAP_OFFSET_MS = -40;           // 硬编码修正：中位数统一减 40ms
    const dots = [$('calibDot0'), $('calibDot1'), $('calibDot2')];
    let ctx = null, master = null, timer = null, pendingTimer = null;
    let nextTime = 0, step = 0, claps = [], samples = [], running = false, leaving = false;

    function initAudio(){
      if (!ctx){
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) throw new Error('当前浏览器不支持 Web Audio');
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.8;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
    }
    function kick(t){
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(165, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.9, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.26);
    }
    function clap(t){
      const len = Math.floor(ctx.sampleRate * 0.16);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.7;
      const g = ctx.createGain(); g.gain.value = 0.75;
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t);
    }
    function schedule(){
      if (!running || !ctx) return;
      // 只保留最近几秒的「恰」，长时间不点也不会让数组无限增长
      const cutoff = performance.now() - 5000;
      while (claps.length && claps[0].perf < cutoff) claps.shift();
      while (nextTime < ctx.currentTime + LOOKAHEAD){
        const type = PATTERN[step % 3];
        // 这一拍进入音频处理管的真实时刻（performance 时间轴），点击时和它比
        const processPerf = performance.now() + (nextTime - ctx.currentTime) * 1000;
        if (type === 'clap'){ clap(nextTime); claps.push({ perf: processPerf, step: step }); }
        else kick(nextTime);
        const idx = step % 3;
        const delay = Math.max(0, processPerf - performance.now());
        setTimeout((function(i){
          return function(){
            for (let k = 0; k < 3; k++) if (dots[k]) dots[k].classList.toggle('on', k === i);
            const ph = $('calibPhase');
            if (ph) ph.textContent = (i === 2) ? '恰 —— 点！' : '咚 咚 哒';
          };
        })(idx), delay);
        nextTime += BEAT;
        step++;
      }
    }
    function showCard(id){
      ['calibIntro','calibRunning','calibResult'].forEach(function(k){
        const el = $(k); if (el) el.hidden = (k !== id);
      });
      // 重播入场缩放：先摘类、强制重排，再加回去
      const el = $(id);
      if (el){ el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    }
    function clearTimers(){
      if (timer){ clearInterval(timer); timer = null; }
      if (pendingTimer){ clearTimeout(pendingTimer); pendingTimer = null; }
      for (let k = 0; k < 3; k++) if (dots[k]) dots[k].classList.remove('on');
      const ph = $('calibPhase'); if (ph) ph.textContent = '听「恰」的瞬间点击';
    }
    function start(){
      try { initAudio(); } catch(e){ $('calibTip').textContent = e.message; return; }
      clearTimers();
      samples = []; claps = []; running = true; step = 0;
      nextTime = ctx.currentTime + 0.25;
      renderProgress();
      $('calibHits').textContent = '';
      showCard('calibRunning');
      schedule();
      timer = setInterval(schedule, 25);
    }
    function renderProgress(){
      const p = $('calibProgress');
      p.innerHTML = '';
      for (let i = 0; i < NEED; i++){
        const el = document.createElement('i');
        if (i < samples.length) el.className = 'done';
        p.appendChild(el);
      }
    }
    function tap(){
      if (!running) return;
      const now = performance.now();
      let best = null, bestD = Infinity;
      for (let i = claps.length - 1; i >= 0; i--){
        const d = now - claps[i].perf;
        if (Math.abs(d) < Math.abs(bestD)){ bestD = d; best = claps[i]; }
        if (claps[i].perf < now - 2500) break;
      }
      if (!best || Math.abs(bestD) > MAX_DELTA){
        $('calibHits').textContent = '这次偏得有点多，继续跟下一拍';
        return;
      }
      samples.push(bestD);
      $('calibHits').textContent = '本次 ' + Math.round(bestD) + ' ms · 已采 ' + samples.length + '/' + NEED;
      renderProgress();
      if (samples.length >= NEED){
        running = false;
        clearTimers();
        pendingTimer = setTimeout(showResult, 260);
      }
    }
    function showResult(){
      const s = samples.slice().sort(function(a,b){ return a - b; });
      const trimmed = s.length >= 5 ? s.slice(1, -1) : s;
      const median = trimmed[Math.floor(trimmed.length / 2)];
      const raw = Math.round(median);
      const adjusted = raw + TAP_OFFSET_MS;   // 硬编码补偿：实测 200ms → 显示 160ms
      const value = Math.max(0, Math.min(600, Math.round(adjusted / 5) * 5));
      $('calibValue').textContent = String(value);
      $('calibDetail').textContent = '有效采样 ' + trimmed.length + ' 次 · 中位数 ' + raw
        + ' ms · 已补偿 ' + TAP_OFFSET_MS + ' ms'
        + (adjusted > 600 ? ' · 已限制到上限 600ms' : (adjusted < 0 ? ' · 已限制到下限 0ms' : ''));
      showCard('calibResult');
    }
    function stop(){ running = false; clearTimers(); }

    function open(){
      leaving = false;
      sheet.classList.remove('leaving');
      // 校准要安静：先把主页正在播的本地音乐暂停（关闭浮层不自动续播，避免突然出声）
      try { if (audio && !audio.paused) audio.pause(); } catch(e){}
      // 每次打开都重新判断蓝牙：用户可能中途才配对
      let bt = false;
      try { bt = !!(NATIVE && typeof NATIVE.btAudioConnected === 'function' && NATIVE.btAudioConnected()); } catch(e){}
      $('calibBtHint').innerHTML = (IS_ANDROID && !bt)
        ? '没有检测到蓝牙耳机。这个校准主要用来测蓝牙延迟；如果现在用的是扬声器，测出的值在返回主界面后会被自动清零。仍可先试试。'
        : '戴上<b>耳机</b>后点开始。会循环播放「咚 咚 哒」，请在听到<b>「恰」的瞬间</b>点击下方大按钮（或按<b>空格键</b>），重复 8 次。';
      samples = []; claps = []; running = false; step = 0;
      clearTimers();
      $('calibTip').textContent = '';
      // 先显示容器再切卡片，否则 offsetWidth 为 0，入场缩放动画不会播
      sheet.hidden = false;
      showCard('calibIntro');
    }
    function close(){
      if (leaving) return;
      leaving = true;
      stop();
      sheet.classList.add('leaving');
      setTimeout(function(){
        sheet.hidden = true;
        sheet.classList.remove('leaving');
        leaving = false;
      }, 160);
    }
    function apply(){
      const value = parseInt($('calibValue').textContent, 10) || 0;
      const d = $('delay');
      if (d){
        d.value = sanitizeValue('delay', value);
        // 走一次 input 事件，既有的监听会同步 delayMs / 文案 / 存档，不用重复写逻辑
        d.dispatchEvent(new Event('input', { bubbles:true }));
      }
      close();
    }

    $('calibStart').addEventListener('click', start);
    $('calibTap').addEventListener('click', tap);
    $('calibRestart').addEventListener('click', start);
    $('calibAgain').addEventListener('click', start);
    $('calibApply').addEventListener('click', apply);
    $('calibBack').addEventListener('click', close);
    document.addEventListener('keydown', function(e){
      if (sheet.hidden) return;
      if (e.code === 'Space' && running){ e.preventDefault(); tap(); }
      else if (e.key === 'Escape'){ e.preventDefault(); close(); }
    });
    document.addEventListener('visibilitychange', function(){
      if (document.hidden && running) stop();
    });

    return { open: open, close: close };
  })();

  const cb = $('calibBtn');
  if (cb){
    cb.hidden = false;
    cb.addEventListener('click', e => {
      e.stopPropagation();
      if (calib) calib.open();
    });
  }
  $('profileFile').addEventListener('change', e => { importProfileFiles(e.target.files); e.target.value = ''; });
  syncThemePresetOptions();   // 主题列表是异步读的，先只有「自定义」
  // 先按蓝牙连接状态定延迟（放在 URL 参数之前，?delay= 仍可覆盖）；
  // 桌面此刻还拿不到 btAudio，等 /api/status 回来再补一次
  applyAutoDelay();
  const params = new URLSearchParams(location.search);
  if (params.has('fps')){ $('fps').value = Math.max(30, Math.min(parseFloat($('fps').max), +params.get('fps') || 165)); $('fpsValue').textContent = $('fps').value; }
  if (params.has('style')) $('style').value = Math.max(0, Math.min(parseFloat($('style').max), +params.get('style') || 0));
  if (params.has('fall')) $('fall').value = sanitizeValue('fall', params.get('fall'));
  syncFallLabel();                             // 律动/回落都可能被 localStorage 或 URL 改过，标签按最终值刷新
  if (params.has('bars')){ $('bars').value = Math.max(16, Math.min(128, +params.get('bars') || 100)); applyBarCount(); }
  if (params.has('theme') && (THEMES[params.get('theme')] || params.get('theme') === 'custom')){ $('theme').value = params.get('theme'); syncThemeRow(); }
  if (params.has('flowSpeed')) $('flowSpeed').value = sanitizeValue('flowSpeed', params.get('flowSpeed'));
  $('flowSpeedValue').textContent = $('flowSpeed').value;
  if (params.has('layout')) $('layout').value = sanitizeValue('layout', params.get('layout'));
  // ?beat= 已停用：鼓点强化固定 100，不再接受外部覆盖
  if (params.has('perf')) $('perf').value = sanitizeValue('perf', params.get('perf'));
  if (params.has('contrast')) $('contrast').value = sanitizeValue('contrast', params.get('contrast'));
  if (params.has('delay')) $('delay').value = sanitizeValue('delay', params.get('delay'));
  // ?themeFile=文件名/主题名：临时指定这次显示哪个主题文件（不写回存档；?theme= 仍是配色）
  const urlTheme = params.get('themeFile') || '';
  perf = $('perf').value || 'balanced';        // URL 可能改过，重新取一次
  delayMs = parseFloat($('delay').value) || 0;
  resize();                                    // 按最终性能档重设画布内部像素
  // 接收地址：URL 参数 > 上次输入
  try {
    const savedAddr = localStorage.getItem('wave-receiver');
    if (savedAddr) $('recvAddr').value = savedAddr;
  } catch(e){}
  if (params.has('addr')) $('recvAddr').value = params.get('addr');
  receiverRaw = $('recvAddr').value.trim();
  // 上次是「断开」状态就保持断开：刷新后不自动连，点「连接」才连
  try { recvStopped = localStorage.getItem(RECV_STOP_KEY) === '1'; } catch(e){}
  // 模式：URL 参数 > localStorage（loadSettings 已恢复）> 默认
  let initMode = MODES.indexOf($('mode').value) >= 0 ? $('mode').value : 'local';
  if (params.has('mode') && MODES.indexOf(params.get('mode')) >= 0) initMode = params.get('mode');
  rebuildLayout();   // 用最终生效的分布模式与柱数预计算映射
  // 同步数值标签：无论值来自 localStorage 还是 URL 参数
  $('fpsValue').textContent = $('fps').value;
  $('styleValue').textContent = $('style').value;
  $('sensitivityValue').textContent = Number($('sensitivity').value).toFixed(1);
  $('barValue').textContent = $('bars').value;
  $('beatValue').textContent = $('beatBoost').value;
  $('delayValue').textContent = String(Math.round(delayMs));
  $('contrastValue').textContent = $('contrast').value;
  // ---------- 显示区域移动 ----------
  // 以窗口中心为原点：(0,0)=可视化层居中，偏移量只写 localStorage（不进 URL、不进后端、
  // 也不混进 wave-settings）。只平移 #viz / .glow，控制条 / 面板 / 媒体条 / 背景原地不动。
  // 手势：桌面按住画面即可拖（4px 阈值，避免误伤单击）；触屏长按 600ms 后进入拖动，
  //       这样窄屏原有的「画面上下滑 = 滚控制条」手势仍然可用。
  const VIEW_KEY = 'wave-view-offset';
  const viewDrag = { active:false, pending:null, hold:0, hideTimer:0 };
  let viewX = 0, viewY = 0, gutterDrag = null;
  function viewLimit(){
    return { x:Math.max(60, innerWidth * 0.45), y:Math.max(60, innerHeight * 0.45) };
  }
  function clampView(x, y){
    const L = viewLimit();
    // 先夹再取整：反过来会把上限本身（如 439.2）原样带出来，偏移就成了小数
    return { x:Math.round(Math.max(-L.x, Math.min(L.x, Number(x) || 0))),
             y:Math.round(Math.max(-L.y, Math.min(L.y, Number(y) || 0))) };
  }
  function readView(){
    try {
      const d = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null');
      if (d && Number.isFinite(+d.x) && Number.isFinite(+d.y)){
        const c = clampView(+d.x, +d.y); viewX = c.x; viewY = c.y;
      }
    } catch(e){}
  }
  function saveView(){ try { localStorage.setItem(VIEW_KEY, JSON.stringify({x:viewX,y:viewY})); } catch(e){} }
  function paintView(){
    const root = document.documentElement.style;
    root.setProperty('--view-x', viewX + 'px');
    root.setProperty('--view-y', viewY + 'px');
  }
  function showHud(sticky){
    const h = $('viewHud'); if (!h) return;
    clearTimeout(viewDrag.hideTimer);
    h.classList.add('show'); h.setAttribute('aria-hidden', 'false');
    if (!sticky) viewDrag.hideTimer = setTimeout(() => {
      h.classList.remove('show'); h.setAttribute('aria-hidden', 'true');
    }, 1100);
  }
  function isViewBlank(t){
    if (!(t instanceof Element)) return false;
    // 控制条网格是有实体的盒子，网格空隙里按下去 target 是 .stage-top 而不是 canvas，
    // 所以用「排除交互控件」而不是「只认 canvas」：画布、glow、stage、网格空隙都算画面空白。
    return !t.closest('.glass,.btn-row,.panel,.panel-mask,.modal-mask,.csel-pop,.theme-toast,.reveal-btn,.sysbar,.player,.notice,.view-hud,button,input,select');
  }
  function beginViewDrag(){
    viewDrag.active = true;
    document.body.classList.add('view-dragging');
    gutterDrag = null;   // 触屏：进入移动画面后不再滚控制条
    showHud(true);
  }
  function viewStart(x, y, touch){
    clearTimeout(viewDrag.hold);
    viewDrag.pending = { x, y, sx:viewX, sy:viewY, touch, armed:!touch };
    if (touch){
      viewDrag.hold = setTimeout(() => { if (viewDrag.pending) beginViewDrag(); }, 600);
    }
  }
  function viewMove(x, y){
    const p = viewDrag.pending; if (!p) return false;
    const dx = x - p.x, dy = y - p.y;
    if (!viewDrag.active){
      if (!p.armed){
        // 长按还没到就移动 = 普通滑动，交还给控制条滚动手势
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8){ clearTimeout(viewDrag.hold); viewDrag.pending = null; }
        return false;
      }
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return false;
      beginViewDrag();
    }
    const c = clampView(p.sx + dx, p.sy + dy);
    viewX = c.x; viewY = c.y; paintView(); showHud(true);
    return true;
  }
  function viewEnd(){
    clearTimeout(viewDrag.hold);
    const was = viewDrag.active;
    viewDrag.active = false; viewDrag.pending = null;
    document.body.classList.remove('view-dragging');
    if (was){ saveView(); showHud(false); }
  }
  function resetView(){ viewX = 0; viewY = 0; paintView(); saveView(); showHud(false); }
  // 桌面：按住画面直接拖；document 上收 move/up，指针拖出画布也不会丢
  stage.addEventListener('mousedown', e => {
    if (e.button !== 0 || !isViewBlank(e.target)) return;
    viewStart(e.clientX, e.clientY, false);
  });
  document.addEventListener('mousemove', e => {
    const p = viewDrag.pending;
    if (!p || p.touch) return;
    if (viewMove(e.clientX, e.clientY)) e.preventDefault();
  });
  document.addEventListener('mouseup', () => {
    if (viewDrag.pending && !viewDrag.pending.touch) viewEnd();
  });
  stage.addEventListener('dblclick', e => { if (isViewBlank(e.target)) resetView(); });
  const viewResetBtn = $('viewReset');
  if (viewResetBtn) viewResetBtn.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation(); resetView();
  });
  // 窗口变小后把偏移重新夹回可见范围，避免画面整个跑出视口
  addEventListener('resize', () => {
    const c = clampView(viewX, viewY);
    if (c.x !== viewX || c.y !== viewY){ viewX = c.x; viewY = c.y; paintView(); saveView(); }
  });
  readView(); paintView();

  // ---------- 窄屏：控制区收窄居中，左右留白直接当上下滑动区 ----------
  // 不再画右侧细轨道：手指按在控制区之外的画面上纵向滑动，下滑展开控制面板、上滑收起
  // （到达 CTL.HIDDEN 时连「展开/收起」圆钮一起隐藏）。控制区内部仍交给原生 overflow 滚动，
  // 滑块 touch-action:pan-y，互不干扰。与「长按移动画面」共用一组监听：长按激活后让位给它。
  let swipeStart = null;
  // 安卓端：左右滑动切主题（画面与控制区都能滑；电脑端用窗口边缘的箭头，见 cycleTheme 上方）
  let themeSwipe = null;
  stage.addEventListener('touchstart', e => {
    gutterDrag = null;   // 任何新手势都从零开始，避免上次 touchend 丢失后残留状态继续滚
    swipeStart = null;
    themeSwipe = null;
    // 参数面板弹出时，面板内的上下滑只滚面板自己，不碰外层控制区展开/收起
    if (paramPanelsBusy()) return;
    if (e.touches.length !== 1) return;
    const t = e.touches[0], r = stageTop.getBoundingClientRect();
    // 控制区必须按矩形判定：旧版只看横坐标，竖屏时面板虽窄、其中线仍落在同一 X 区间，
    // 于是在面板下方的画面上滑被当成「控制区内」而完全忽略。面板隐藏后整屏都算画面。
    const panelVisible = !stageTop.classList.contains('hidden');
    const inCtl = panelVisible && t.clientX > r.left && t.clientX < r.right
               && t.clientY > r.top && t.clientY < r.bottom;
    swipeStart = { x:t.clientX, y:t.clientY, inCtl:inCtl };
    if (!stageTop.classList.contains('hidden') && !inCtl){
      gutterDrag = { y:t.clientY, top:stageTop.scrollTop };
    }
    // 左右滑切主题。按在滑块 / 取色器上的横向拖动本来就是调数值（而且经 input 事件会把
    // 主题打成「自定义」），这两类控件不给手势；画面、按钮、下拉触发、媒体条、行间空隙都算。
    // 画面上的「长按移动画面」优先：按住不动 600ms 后 viewDrag.active，由它接管横向拖动。
    if (IS_ANDROID){
      const el = e.target instanceof Element ? e.target : null;
      if (!(el && el.closest('input[type=range],input[type=color]'))){
        themeSwipe = { x:t.clientX, y:t.clientY, lock:false, claimed:false };
      }
    }
    if (isViewBlank(e.target)) viewStart(t.clientX, t.clientY, true);
  }, {passive:true});
  stage.addEventListener('touchmove', e => {
    if (!e.touches.length) return;
    if (paramPanelsBusy()){ swipeStart = null; gutterDrag = null; themeSwipe = null; return; }
    // 长按移动画面已经激活：横向位移归画面，不再切主题
    if (viewDrag.active) themeSwipe = null;
    // 左右滑切主题：判定成功后整个手势都归它，后面不再滚面板、也不再拖画面
    if (themeSwipe){
      if (themeSwipe.lock){ e.preventDefault(); return; }
      const dx = e.touches[0].clientX - themeSwipe.x;
      const dy = e.touches[0].clientY - themeSwipe.y;
      // 刚看出横滑倾向就先 preventDefault：安卓 WebView 会用滚动接管横滑，几十像素后直接
      // touchcancel；等到切主题阈值再拦已经晚了。纵向手势不拦，照旧交给面板原生滚动。
      if (!themeSwipe.claimed && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2){
        themeSwipe.claimed = true;
        swipeStart = null; gutterDrag = null;
        if (viewDrag.pending){ clearTimeout(viewDrag.hold); viewDrag.pending = null; }
        e.preventDefault();
      }
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.5){
        themeSwipe.lock = true;
        swipeStart = null; gutterDrag = null;
        if (viewDrag.active) viewEnd();
        cycleTheme(dx < 0 ? 1 : -1);   // 左滑 = 下一个，右滑 = 上一个
        e.preventDefault();
        return;
      }
      // 明显竖滑：交还给面板原生滚动，本次手势不再判主题
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) themeSwipe = null;
    }
    const p = viewDrag.pending;
    if (p && p.touch){
      const moved = viewMove(e.touches[0].clientX, e.touches[0].clientY);
      if (viewDrag.active){ swipeStart = null; e.preventDefault(); return; }   // 移动画面，不再滚控制条
      if (moved) return;
    }
    // 主界面上下滑手势：只在控制区外的空白处判定，竖向位移 > 48px 且明显竖滑才触发，
    // 避免横滑切画面、斜滑调数值时误展开/收起。上滑走 hideAll() 会连圆钮一起隐藏。
    if (swipeStart && !swipeStart.inCtl && !viewDrag.active){
      const dy = e.touches[0].clientY - swipeStart.y;
      const dx = e.touches[0].clientX - swipeStart.x;
      if (Math.abs(dy) > 48 && Math.abs(dy) > Math.abs(dx) * 1.3){
        // 下滑恒展开、上滑恒收起：原来 PINNED 时下滑被跳过、HIDDEN 时上滑被跳过，
        // 用户在实际最常用的「已展开」状态下自然感觉不到手势。
        if (dy > 0) pinControls();
        else hideAll();
        swipeStart = null; gutterDrag = null;
        e.preventDefault();
        return;
      }
    }
    if (!gutterDrag) return;
    stageTop.scrollTop = gutterDrag.top + (gutterDrag.y - e.touches[0].clientY) * 1.6;
    showControls();   // 滑动期间持续续期，不会划到一半面板消失
    e.preventDefault();
  }, {passive:false});
  ['touchend','touchcancel'].forEach(t => stage.addEventListener(t, () => {
    gutterDrag = null; swipeStart = null; themeSwipe = null;
    if (viewDrag.pending && viewDrag.pending.touch) viewEnd();
  }, {passive:true}));
  customReady = true;   // 此后四项滑块的用户改动才把下拉落到「自定义」；初始化程序化赋值不算
  pushPerf();        // 后端是内存态：页面加载时把当前性能档补推一次
  // 音量控件随播放条一起停用
  // audio.volume = parseFloat($('vol').value);   // 用恢复后的音量初始化
  // if (audio.volume === 0) $('muteBtn').textContent = '🔇';
  applyTheme();
  renderList(); updatePlayerInfo();
  enhanceRanges();    // 滑块轨道填充比例（--p），把蓝紫强调色换成玻璃白
  enhanceSelects();   // 把每个 select 换成自绘下拉（值仍走原生 select）
  renderParamPanels(); // 按固定顺序把参数搬进「主题参数 / 系统参数」面板
  setMode(initMode, false);   // 默认模式会连接本机服务并开始渲染；首屏不做淡入淡出
  refreshStatus();     // 记录本机地址，供「服务」面板与接收模式判断共用
  loop();
  // 首次启动声明：确认一次后写 localStorage，之后不再出现。
  // 权限段仅安卓显示（桌面不需要录音/通知访问/投屏三类授权）。
  (function firstRunDisclaimer(){
    // 浮窗（widget=1）是鼠标穿透的纯渲染层，弹窗点不到；声明只在可交互的参数窗/浏览器里弹，
    // 由桌面宿主首次启动自动打开参数窗来呈现（见 MainWindow.MaybeFirstRunGuide）。
    if (WIDGET_MODE) return;
    const KEY = 'wave-disclaimer-ack';
    // 安卓：声明环节接管系统权限链的时机。页面 JS 一跑起来就告诉原生别走兜底，
    // 用户点「我已了解」后（或之前已确认过）才放行权限链 —— 保证「先声明、后授权」。
    const nativeReady = () => { try { if (window.WaveNative && WaveNative.disclaimerReady) WaveNative.disclaimerReady(); } catch(e){} };
    const nativeAck   = () => { try { if (window.WaveNative && WaveNative.disclaimerAck) WaveNative.disclaimerAck(); } catch(e){} };
    nativeReady();
    // 桌面宿主首次引导会给参数窗带 ?firstRun=1：即使之前确认过也强制弹声明。
    // 这样把 WidgetSettings.FirstRunGuideDone 改回 false 就能完整重现首次体验，
    // 不必再去清 WebView2 的 localStorage。
    const forceShow = /[?&]firstRun=1/.test(location.search);
    let ack = false;
    try { ack = localStorage.getItem(KEY) === '1'; } catch(e){}
    if (ack && !forceShow) { nativeAck(); return; }
    const mask = $('disclaimerMask'), ok = $('disclaimerOk');
    if (!mask || !ok) { nativeAck(); return; }
    const perm = $('disclaimerPerm');
    if (perm) perm.hidden = !IS_ANDROID;
    function close(){
      mask.classList.remove('show');
      ok.onclick = null;
      mask.onclick = null;
      try { localStorage.setItem(KEY, '1'); } catch(e){}
      nativeAck();  // 声明确认后才放行系统权限弹窗
    }
    ok.onclick = close;
    // 声明是必须确认的告知，点遮罩不关闭（避免误点掠过）
    mask.classList.add('show');
    setTimeout(() => { try { ok.focus(); } catch(e){} }, 0);
  })();
  // 主题是异步从 Themes/ 目录读的：读完再恢复上次选中的那份插件文件
  (async () => {
    await refreshThemes();
    if (urlTheme){
      const t = themes.find(x => x.key === urlTheme || x.file === urlTheme || x.name === urlTheme);
      if (t){ applyThemeEntry(t); return; }
    }
    restoreThemePreset();
    if (!themes.length) profileMessage('Themes 目录里还没有主题文件', true);
  })();
})();
