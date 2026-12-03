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

  // ---------- 流光 / 节奏变换：在 7 套静态配色间插值（与 webapp 同一套算法） ----------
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
    if (now - glowAt > 120){          // 光晕是 CSS 渐变，低频更新以免每帧解析字符串
      $('glow').style.background = 'radial-gradient(ellipse 45% 55% at 50% 80%,rgba(' + glow + ',.5),transparent 70%)';
      glowAt = now;
    }
    theme.glow = glow;
    repaintColors();                  // 只重建渐变/网格配色，不清空粒子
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
    t = t*t*(3-2*t);                  // smoothstep：首尾导数为 0，过渡更柔，闭环无跳变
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

  // ---------- 自定义配色（与 webapp 同一套） ----------
  const PALETTE_KEY = 'wave-demo-palette';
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
  function themeFromPalette(){
    const gl = hexRgbStr(customPalette.glow);
    return {
      colors:[customPalette.c0, customPalette.c1, customPalette.c2], hue:[188,150], sat:88, lit:62,
      glow:gl, bg:THEMES.flow.bg,
      bgLight:'radial-gradient(1100px 520px at 50% 115%,rgba(' + gl + ',.12),transparent 70%),'
            + 'linear-gradient(160deg,#fbfcff 0%,#f4f6ff 60%,#eaf0ff 100%)'
    };
  }

  // ---------- 参数持久化 ----------
  const LS_KEY = 'wave-demo-settings';
  const PERSIST_KEYS = ['theme','layout','fps','style','fall','bars','sensitivity','contrast','vol','beatBoost','flowSpeed','rhythmMode'];
  let savedKeys = new Set();

  function sanitizeValue(k, raw){
    const el = $(k);
    if (!el) return raw;
    if (k === 'theme' || k === 'layout' || k === 'effect' || k === 'rhythmMode'){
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

  // ---------- 主题来源：演示页内嵌的 7 份预置主题 ----------
  // 官网是纯静态站，不请求任何外部主题文件，也不提供保存 / 导入 / 卸载。
  // 主题仍是 musicwave-theme-plugin/v1 插件格式，BUILTIN_THEMES 在下面「主题管理」段。
  let themePresetReady = true;   // 主题下拉的程序化切换不算「用户改过」
  let customReady = false;       // 初始化阶段的程序化赋值不算「用户改过」
  loadSettings();

  const DEFAULTS = {
    theme:'flow', layout:'bell', fps:165, style:10, fall:10,
    bars:100, sensitivity:0.8, contrast:65, vol:0.85, beatBoost:100, flowSpeed:40, rhythmMode:'kick_snare'
  };
  function applyDefaults(){
    Object.keys(DEFAULTS).forEach(k => {
      if (savedKeys.has(k)) return;
      const el = $(k);
      if (!el) return;
      const v = DEFAULTS[k];
      if (el.type === 'checkbox') el.checked = !!v;
      else el.value = sanitizeValue(k, v);
    });
  }
  applyDefaults();
  // 鼓点强化已隐藏：内部固定 100，旧存档不再覆盖
  (function(){
    const b = $('beatBoost'); if (b) b.value = 100;
    const v = $('beatValue'); if (v) v.textContent = '100';
  })();

  let theme = THEMES.neon;
  // 当前主题文件自带的 effect 值（只作为参数传给插件；界面上不再有「效果」下拉）
  let themeEffect = '';

  // ---------- 可插拔主题插件（v1）：与 webapp 同一套单文件契约 ----------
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
  const PLUGIN_BANNED = /\b(?:window|document|localStorage|sessionStorage|fetch|XMLHttpRequest|WebSocket|Worker|SharedWorker|EventSource|globalThis|self|parent|top|frames|opener|eval|Function|setTimeout|setInterval|requestAnimationFrame|importScripts|require|constructor|__proto__|prototype|import)\b/;
  let activePlugin = null;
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
      // 主题文件可声明自带明暗（light / dark），应用主题时统一切换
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
    const state = {}, api = pluginApi(state);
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
  // 挂件（widget=1）不铺底色：浅色时 #stage 保持透明，只让线条/水色变浅。
  const TONE_KEY = 'wave-tone';
  // 用户手动切过明暗：刷新时主题自带的 tone 不再覆盖；主动换主题时清除
  const TONE_MANUAL_KEY = 'wave-tone-manual';
  const TONE_URL = new URLSearchParams(location.search).get('tone');
  const TONE_URL_LOCKED = (TONE_URL === 'light' || TONE_URL === 'dark');
  const WIDGET_MODE = /[?&]widget=1/.test(location.search);
  let tone = 'dark';
  let toneManual = false;
  try { toneManual = localStorage.getItem(TONE_MANUAL_KEY) === '1'; } catch(e){}
  const lightMode = () => tone === 'light';
  function setTone(t, persist, manual){
    tone = t === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.tone = tone;
    const s = $('toneSelect');
    if (s) s.value = tone;   // 与电脑端一致：深浅色走「系统参数」下拉
    if (manual){ toneManual = true; try { localStorage.setItem(TONE_MANUAL_KEY, '1'); } catch(e){} }
    if (persist !== false){ try { localStorage.setItem(TONE_KEY, tone); } catch(e){} }
    applyTheme();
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
    // 挂件不画底片：底色一律透明，桌面才是背景；浅色只作用于绘制色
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
    // 速度滑块只属于流光（节奏变换即时换色，不需要它）；自定义配色 → 4 个取色器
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

  // 明暗：URL ?tone= > localStorage > 默认深色；深浅色下拉收进「系统参数」
  (function initTone(){
    let saved = null;
    try { saved = localStorage.getItem(TONE_KEY); } catch(e){}
    const q = TONE_URL;
    tone = (q === 'light' || (!q && saved === 'light')) ? 'light' : 'dark';
    document.documentElement.dataset.tone = tone;
    const row = $('toneRow'), s = $('toneSelect');
    if (row && s){
      row.hidden = false;
      s.value = tone;
      s.addEventListener('change', () => setTone(s.value, true, true));
    }
  })();
  $('flowSpeed').addEventListener('input', () => {
    $('flowSpeedValue').textContent = $('flowSpeed').value;
    scheduleSave();
  });
  syncThemeRow();
  // ---------- 本地音乐 ----------
  const audio = $('audio');
  let audioCtx = null, analyser = null, freqData = null, timeData = null;
  let tracks = [], current = -1;
  let demoHint = true;   // 默认 demo 曲目尚未播放时，控制条显示「请点击播放」
  let localBands = new Float32Array(72), localWave = new Float32Array(2048), localBass = 0;

  const sens = () => parseFloat($('sensitivity').value);
  const contrastVal = () => parseFloat($('contrast').value) / 100;
  const styleVal = () => parseFloat($('style').value) / 100;
  const fallVal = () => parseFloat($('fall').value) / 100;
  function fallHalfFrames(){
    const base = 0.995 - styleVal() * 0.23;
    const half = Math.log(0.5) / Math.log(base);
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
  let vizActive = false;   // 当前是否有音频在播：没有就完全不画柱子 / 网格 / 粒子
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

  const SOFT_KNEE = 0.86;
  function softClip(x){
    if (x <= SOFT_KNEE) return x;
    const t = (x - SOFT_KNEE) / (1 - SOFT_KNEE);
    return SOFT_KNEE + (1 - SOFT_KNEE) * (t / (1 + t));
  }
  const CONTRAST_CENTER = 0.35;
  function contrastShape(x, s){
    if (s <= 0.001) return x;
    const a = s * 4;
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

  const motionDecay = dt => {
    const d = Math.pow(0.5, 1 / fallHalfFrames());
    return Math.pow(d, Math.min(3, dt / 16.67));
  };
  const motionAttack = dt => 1 - Math.pow(1 - (0.05 + styleVal() * 0.35), Math.min(3, dt / 16.67));
  const motionSnap = dt => 1 - Math.pow(1 - 0.65, Math.min(3, dt / 16.67));

  const canvas = $('viz'), g = canvas.getContext('2d', { alpha: true, desynchronized: true });
  let cw = 0, ch = 0;
  let N = parseInt($('bars').value, 10) || 100;

  // 主题色 → 水色：保留色相，饱和度兜底；浅色模式下用亮度 50 压到能画在白底上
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
  // 在线体验没有后端推送，画布内部像素固定按「性能」档预算
  const PIXEL_BUDGET = 2600000;
  function resize(){
    const r = canvas.getBoundingClientRect();
    cw = Math.max(1, r.width); ch = Math.max(1, r.height);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    dpr = Math.min(dpr, Math.sqrt(PIXEL_BUDGET / (cw * ch)));
    pluginDpr = dpr;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuildPaint();
    callPluginResize();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let smooth = new Float32Array(N);
  let barPos = new Float32Array(N), barWeight = new Float32Array(N);
  function rebuildLayout(){
    const mode = $('layout').value;
    const mirror = mode === 'mirror' || mode === 'both';
    const bell   = mode === 'bell'   || mode === 'both';
    const c = (N - 1) / 2;
    for (let i=0;i<N;i++){
      const d = c > 0 ? Math.abs(i - c) / c : 0;
      barPos[i] = mirror ? d * (N - 1) / N : i / N;
      barWeight[i] = bell ? 0.28 + 0.72 * (1 - d*d) : 1;
    }
  }
  function applyBarCount(){
    const v = Math.max(16, Math.min(128, parseInt($('bars').value, 10) || 100));
    $('barValue').textContent = String(v);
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
  // 只有这四项被用户改动才触发「自定义」快照；其它参数（含配色）与预设无关
  $('style').addEventListener('input', () => { $('styleValue').textContent = $('style').value; syncFallLabel(); markCustom(); scheduleSave(); });
  $('fall').addEventListener('input', () => { syncFallLabel(); markCustom(); scheduleSave(); });
  $('sensitivity').addEventListener('input', () => { $('sensitivityValue').textContent = Number($('sensitivity').value).toFixed(1); markCustom(); scheduleSave(); });
  $('contrast').addEventListener('input', () => {
    $('contrastValue').textContent = $('contrast').value;
    markCustom();
    scheduleSave();
  });
  // 鼓点强化已独立成常规控件，不再受「开发模式」开关约束
  $('beatBoost').addEventListener('input', () => { $('beatValue').textContent = $('beatBoost').value; scheduleSave(); });

  // ---------- Web Audio ----------
  function initAudioGraph(){
    if (audioCtx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC){ console.warn('浏览器不支持 Web Audio API'); return false; }
    audioCtx = new AC();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    timeData = new Uint8Array(analyser.fftSize);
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
    const t = current >= 0 ? tracks[current] : null;
    $('pName').textContent = (demoHint && t && t.demo) ? '请点击播放' : (t ? t.name : '未选择音乐');
    $('pCount').textContent = tracks.length ? '(' + (current+1) + '/' + tracks.length + ')' : '';
    $('playBtn').textContent = audio.paused ? '▶' : '❚❚';
  }
  function renderList(){
    const el = $('trackList');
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
  function updateEmpty(){
    $('empty').classList.toggle('hide', tracks.length > 0);
  }
  function playCurrent(){
    if (current < 0 || current >= tracks.length) return;
    demoHint = false;
    if (!initAudioGraph()) return;
    resumeCtx();
    if (audio.src !== tracks[current].url) audio.src = tracks[current].url;
    audio.play().catch(err => console.warn('播放失败：', err));
    renderList(); updatePlayerInfo(); updateEmpty();
    showControls();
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
    if (!t.demo) URL.revokeObjectURL(t.url);
    tracks.splice(i, 1);
    if (!tracks.length) current = -1;
    else if (i < current) current--;
    else if (i === current) current = Math.min(current, tracks.length - 1);
    renderList(); updatePlayerInfo(); updateEmpty();
    if (current >= 0 && !audio.paused) playCurrent();
  }
  function loadFiles(fileList){
    const files = Array.prototype.slice.call(fileList || []).filter(f =>
      (f.type && f.type.indexOf('audio/') === 0) || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(f.name));
    if (!files.length) return;
    if (!initAudioGraph()) return;
    const start = tracks.length;
    files.forEach(f => tracks.push({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) }));
    renderList();
    const demoIdle = current >= 0 && tracks[current] && tracks[current].demo && demoHint;
    if (current < 0 || demoIdle){ current = start; playCurrent(); }
    else { updatePlayerInfo(); updateEmpty(); }
    showControls();
  }
  function readLocal(){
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
  // 用 .csel-opt 过滤候选项，避免拿到其它装饰节点
  function cselOpts(){
    return cselPop ? Array.prototype.filter.call(cselPop.children, n => n.classList.contains('csel-opt')) : [];
  }
  function cselScrollTo(idx){
    const pop = cselPop;
    if (!pop) return;
    const act = cselOpts()[idx];
    if (!act) return;
    const want = act.offsetTop - (pop.clientHeight - act.offsetHeight) / 2;
    pop.scrollTop = Math.max(0, want);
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
    // 宽度一律跟整行等宽：候选框和上面的按钮必须一样宽，窄了会显得错位
    const w = Math.min(Math.max(r.width, 150), vw - pad * 2);
    pop.style.width = w + 'px';
    // 演示页只有 7 份内嵌预置主题 + 「自定义」，普通高度就够
    pop.style.maxHeight = Math.min(vh * 0.6, 340) + 'px';
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    const left = Math.min(Math.max(pad, r.left), vw - pw - pad);
    let top = r.bottom + 6;
    if (top + ph > vh - pad) top = Math.max(pad, r.top - ph - 6);   // 下方放不下就翻到上方
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }
  function cselClose(refocus){
    if (!cselCur) return;
    const trig = cselCur.__cselTrig;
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
  function cselOpen(sel, trig){
    if (sel.disabled) return;
    if (cselCur === sel){ cselClose(true); return; }
    cselClose();
    const pop = cselPopEl();
    const host = cselHost();
    if (pop.parentNode !== host) host.appendChild(pop);
    pop.textContent = '';
    Array.prototype.forEach.call(sel.options, (o, i) => {
      // 候选项里还要放勾选标记，统一用 div[role=option]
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
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); cselPick(sel, i); });
      pop.appendChild(b);
    });
    cselCur = sel; cselActive = Math.max(0, sel.selectedIndex);
    trig.setAttribute('aria-expanded', 'true');
    trig.setAttribute('aria-controls', pop.id);
    pop.classList.add('show');
    cselPlace(trig);
    cselScrollTo(cselActive);
  }
  function openSelect(sel, trig){
    // 已展开时再点一次 = 收起（必须在入口判，cselOpen 里的 toggle 会被 cselSync 抢先关掉）
    if (cselCur === sel){ cselClose(true); return; }
    if (sel.id === 'themePreset') closePanels();   // 参数面板开着时先收掉，别让遮罩盖在弹层之外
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
      trig.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openSelect(sel, trig); });
      trig.addEventListener('keydown', e => {
        if (cselCur === sel) return;   // 已展开时交给 document 的捕获监听
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' '){
          e.preventDefault(); openSelect(sel, trig);
        }
      });
      // 行内空白处 / 参数名也可以点开；必须吃掉默认动作，
      // 否则 <label> 会把点击转发给隐藏的 select，在 WebView 里弹出系统列表
      const row = sel.closest('label');
      if (row){
        row.addEventListener('click', e => {
          if (trig.contains(e.target)) return;
          e.preventDefault();
          cselOpen(sel, trig);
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
  // 与 webapp / 安卓 / WebView2 参数窗共用同一套四态机：
  //   intro 首次全显 5 秒 → hidden 全隐 →（鼠标/触摸）peek 只显圆钮 5 秒
  //   peek 点圆钮 → pinned 常驻，再点回到 peek 并在 5 秒后全隐。
  const stageTop = $('stageTop'), stage = $('stage'), player = $('player');
  const revealBtn = $('revealBtn'), fsBtn = $('fullscreen'), demoTip = $('demoTip');
  const AUTO_HIDE_MS = 5000;
  const CTL = { INTRO: 'intro', HIDDEN: 'hidden', PEEK: 'peek', PINNED: 'pinned' };
  let ctlState = CTL.INTRO, hideTimer = null;
  let moreOpen = false;      // 主题参数面板弹出态
  let sysOpen = false;       // 系统参数面板弹出态
  let hoverTop = false, hoverPlayer = false;
  const coarse = window.matchMedia && window.matchMedia('(hover: none)').matches;
  const panelVisible = () => ctlState === CTL.INTRO || ctlState === CTL.PINNED;
  const buttonVisible = () => ctlState !== CTL.HIDDEN;

  function paintCtlState(){
    const panel = panelVisible(), button = buttonVisible();
    stageTop.classList.toggle('hidden', !panel);
    player.classList.toggle('hidden', !panel);
    if (demoTip) demoTip.classList.toggle('hide', !panel);
    revealBtn.classList.toggle('hidden', !button);
    revealBtn.classList.toggle('peek', button && !panel);
    fsBtn.classList.toggle('hidden', !button);
    fsBtn.classList.toggle('peek', button && !panel);
    document.documentElement.classList.toggle('ctl-open', panel);
    const label = panel ? '收起控制' : '展开控制';
    revealBtn.title = label;
    revealBtn.setAttribute('aria-label', label);
    revealBtn.setAttribute('aria-expanded', panel ? 'true' : 'false');
  }
  function cancelAutoHide(){ clearTimeout(hideTimer); hideTimer = null; }
  function hideAll(){
    cselClose();
    if (ctlState === CTL.HIDDEN) return;
    ctlState = CTL.HIDDEN; paintCtlState();
  }
  function armAutoHide(){
    cancelAutoHide();
    if (ctlState !== CTL.INTRO) return;
    hideTimer = setTimeout(() => {
      hideTimer = null;
      if (hoverTop || hoverPlayer) { armAutoHide(); return; }
      hideAll();
    }, AUTO_HIDE_MS);
  }
  function armPeekHide(){
    cancelAutoHide();
    if (ctlState !== CTL.PEEK) return;
    hideTimer = setTimeout(hideAll, AUTO_HIDE_MS);
  }
  function showControls(){
    if (ctlState === CTL.INTRO) armAutoHide();
    else if (ctlState === CTL.PEEK) armPeekHide();
    paintCtlState();
  }
  function pinControls(){
    cancelAutoHide();
    ctlState = CTL.PINNED; paintCtlState();
  }
  function wakeControls(){
    if (ctlState !== CTL.HIDDEN) return;
    ctlState = CTL.PEEK; paintCtlState(); armPeekHide();
  }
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
      ctlState = CTL.PEEK; paintCtlState(); armPeekHide();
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
      if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      wakeControls();
      if (ctlState === CTL.PEEK) armPeekHide();
    });
    stageTop.addEventListener('mouseenter', () => { hoverTop = true; cancelAutoHide(); });
    stageTop.addEventListener('mouseleave', () => { hoverTop = false; if (ctlState === CTL.INTRO) armAutoHide(); });
    player.addEventListener('mouseenter', () => { hoverPlayer = true; cancelAutoHide(); });
    player.addEventListener('mouseleave', () => { hoverPlayer = false; if (ctlState === CTL.INTRO) armAutoHide(); });
  }
  paintCtlState();
  armAutoHide();

  // ---------- 交互绑定 ----------
  // 全屏圆钮：图标/标题随全屏状态切换，显隐跟随控制区四态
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
  if (!coarse) $('fileInput').accept = 'audio/*';
  $('addBtn').addEventListener('click', () => $('fileInput').click());
  $('fileInput').addEventListener('change', e => { loadFiles(e.target.files); e.target.value = ''; });
  stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('drag'); });
  stage.addEventListener('dragleave', e => { if (!e.relatedTarget || !stage.contains(e.relatedTarget)) stage.classList.remove('drag'); });
  stage.addEventListener('drop', e => {
    e.preventDefault(); stage.classList.remove('drag'); loadFiles(e.dataTransfer.files);
  });

  $('playBtn').addEventListener('click', () => {
    showControls();
    if (!tracks.length){ $('fileInput').click(); return; }
    if (audio.paused) playCurrent(); else audio.pause();
  });
  $('prevBtn').addEventListener('click', () => { showControls(); step(-1); });
  $('nextBtn').addEventListener('click', () => { showControls(); step(1); });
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
  $('listBtn').addEventListener('click', e => { e.stopPropagation(); showControls(); $('trackList').classList.toggle('show'); });
  document.addEventListener('click', e => {
    if (!e.target.closest('#trackList') && !e.target.closest('#listBtn')) $('trackList').classList.remove('show');
  });

  audio.addEventListener('loadedmetadata', () => { $('durTime').textContent = fmtTime(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    $('curTime').textContent = fmtTime(audio.currentTime);
    if (audio.duration && !seeking) $('seek').value = Math.round(audio.currentTime / audio.duration * 1000);
  });
  audio.addEventListener('play', () => { resumeCtx(); updatePlayerInfo(); });
  audio.addEventListener('pause', updatePlayerInfo);
  audio.addEventListener('ended', () => { if (tracks.length > 1) step(1); else updatePlayerInfo(); });

  document.addEventListener('keydown', e => {
    if (e.target && e.target.closest && e.target.closest('input,select,button')) return;
    if (e.code === 'Space'){ e.preventDefault(); if (audio.paused) playCurrent(); else audio.pause(); showControls(); }
    else if (e.code === 'ArrowLeft'){ e.preventDefault(); step(-1); }
    else if (e.code === 'ArrowRight'){ e.preventDefault(); step(1); }
  });

  // ---------- 可视化 ----------
  const bandOut = new Float32Array(128);
  let bandView = bandOut.subarray(0, N);  // 只把当前柱数对应的有效段交给插件，尾部旧值不再残留
  function bands(decay, attack, snap, cs){
    const out = bandOut, k = sens();
    const data = localBands;
    if (data){
      const len = data.length;
      for (let i=0;i<N;i++){
        const pos = barPos[i] * len, i0 = Math.floor(pos), f = pos - i0;
        let raw = data[i0] || 0;
        if (f > 0 && i0 + 1 < len) raw = raw * (1 - f) + (data[i0 + 1] || 0) * f;
        const v = shape(raw * k * barWeight[i], cs);
        const dv = v - smooth[i];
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
  function detectBeat(now, dt){
    const data = localBands;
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
      beatJustHit = hit;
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
    const sdt = Math.min(100, Math.max(1, now - lastSample));
    lastSample = now;

    // 没有音频（未选择 / 暂停 / 播放结束）时清空画面，任何可视化效果都不留柱子
    const active = !!analyser && !audio.paused && !audio.ended;
    if (!active){
      if (vizActive){
        smooth.fill(0); peaks.fill(0); blockLit.fill(0);
        bassSmooth = 0; beatPulse = 0; beatJustHit = 0;
        beatMean = 0; beatVar = 0; beatLast = -1e9;
        snareMean = 0; snareVar = 0; noiseMean = 0; noiseVar = 0; snareLast = -1e9; hitLast = -1e9; rhythmEnv.fill(0); rhythmRiseMean = 0; rhythmRiseVar = 0; rhythmReady = false; rhythmLastHit = -1e9;
        clearParticles();
        if (gridPeak) gridPeak.fill(0);
        g.clearRect(0, 0, cw, ch);
        $('glow').style.opacity = '0';
        vizActive = false;
      }
      lastFrame = now;
      return;
    }
    vizActive = true;

    const decay = motionDecay(sdt), attack = motionAttack(sdt), snap = motionSnap(sdt);
    const cs = contrastVal();
    readLocal();
    const v = bands(decay, attack, snap, cs);
    const rawBass = localBass;
    const target = shape(rawBass * sens(), cs);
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
    $('glow').style.opacity = String(Math.min(0.92, 0.18 + bass*0.32 + beat*0.38));
    // 整帧绘制只有一个来源：当前主题插件。没有主题文件就留空
    if (activePlugin){
      runPluginFrame({
        bands:v, bass, beat, dt:sdt, time:t, w:cw, h:ch, tone,
        colors:COL.slice(), params:pluginParams(), beatHit:beatJustHit
      });
    }
  }

  // ---------- 主题管理：演示页内嵌的 7 份预置主题（只读） ----------
  // 官网是纯静态站，不 fetch Themes/、不写盘、不导入、不卸载。
  // 「自定义」只是下拉的一个状态：参数被改过时显示它，画面仍由当前插件渲染。
  const PRESET_KEY = 'wave-demo-theme-preset';    // 下拉当前值（主题 key 或 'custom'）
  const BASE_KEY = 'wave-demo-theme-base';        // custom 状态下真正在渲染的主题 key
  const THEME_FILE_RE = /\.(mwtheme|json)$/i;
  // 主题名 1–6 字；老的超长名只在显示层取前 5 字 + ...
  const THEME_NAME_MAX = 6;
  const nameChars = s => Array.from(String(s == null ? '' : s).trim());
  function themeDisplayName(name){
    const n = nameChars(name);
    if (!n.length) return '主题';
    return n.length > THEME_NAME_MAX ? n.slice(0, 5).join('') + '...' : n.join('');
  }
  function themeLabel(t){ return t ? (t.label || themeDisplayName(t.name)) : '主题'; }

  // 官网是纯静态站：7 份预置主题内嵌在此，与桌面 Themes/ 里的同名文件同源。
  // 每项 = [文件名, 插件 JSON 对象]；仍走 sanitizePlugin()/compilePlugin() 校验。
  const BUILTIN_THEMES = [
    ['预置主题-像素光柱.mwtheme', {
      "format": "musicwave-theme-plugin",
      "version": 1,
      "tone": "dark",
      "id": "preset-blocks",
      "name": "像素光柱",
      "description": "内置预置主题「像素光柱」导出的插件版：完整移植原效果绘制逻辑，可直接导入使用，也可整份文件交给 AI 作为新插件的生成模板。",
      "aiPrompt": "你是 MusicWaves 主题插件生成器。请严格参照本 JSON 生成一个全新的单文件插件：保留 format/version/aiPrompt/aiGuide 结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。本文件是从内置预置效果「像素光柱」导出的完整实现，runtime.source 已演示如何用 Canvas 2D 复现一个效果（含私有状态 a.state、渐变缓存、峰值/粒子缓冲等）。生成的 source 必须是返回 { init, frame, resize, dispose } 的 JS 源码字符串（≤20000 字符），只能用 a.ctx / a.state / a.params 与 api 暴露的 clamp/lerp/roundRect，禁止访问 window/document/网络/定时器/eval/Function/constructor/globalThis 等。params/settings 只能声明现有 9 个主题参数：effect/layout/theme/style/fall/sensitivity/contrast/bars/flowSpeed；禁止 perf/fps/delay/beatBoost 等系统参数，也不要自造新参数。style 只允许 bgDark/bgLight/glow，glow 必须是 r,g,b。可选顶层字段 tone 只能是 light 或 dark，用于指定主题自带明暗；不能写进 settings（settings 只收 9 个主题参数）。配色 settings.theme / params.theme.default 可取 neon/mint/peach/lemon/sky/lavender/matcha/flow(流光变换：按时间闭环渐变)/rhythm(节奏变换：根据节奏即时切换配色，不用 flowSpeed)/custom(自定义配色)。最终只输出合法 JSON，不要 Markdown 代码块、不要解释文字。",
      "aiGuide": {
        "contract": {
          "format": "musicwave-theme-plugin",
          "version": 1,
          "runtimeApiVersion": 1,
          "maxSourceChars": 20000,
          "file": "单个 .mwtheme 文件；整份文件可直接发给 AI 作为范例",
          "tone": "可选顶层字段：'light' | 'dark'。应用主题时自动切换明暗；URL ?tone= 与用户手动切换优先"
        },
        "useThisFile": [
          "本文件由内置预置主题「像素光柱」导出，runtime.source 是可直接参考的完整绘制实现。",
          "把本文件连同新效果需求一起发给 AI，要求保持字段结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。",
          "需要本机权威参数范围时在页面控制台调用 window.__wavePluginSchema()；它只返回 9 个主题参数，不含系统参数。",
          "AI 输出后可用「主题管理 → 导入主题」导入；导入时编译 runtime.source，失败会被拒绝。",
          "tone 写在顶层（不在 settings 里）：light 让主题默认浅色，dark 默认深色；省略则沿用当前明暗。"
        ],
        "io": {
          "init": "init(ctx) 可选；ctx = api 浅拷贝 + w/h/dpr/tone/colors/params，用于初始化 a.state。",
          "frame": "frame(f, api) 必需；f = { bands, bass, beat, dt, time, w, h, tone, colors, params, beatHit }；bands 已是归一化到 0~1 的频谱。",
          "resize": "resize(w, h, dpr, api) 可选；宿主窗口尺寸变化时调用。",
          "dispose": "dispose() 可选；卸载插件时清理。"
        },
        "allowedParams": [
          "effect",
          "layout",
          "theme",
          "style",
          "fall",
          "sensitivity",
          "contrast",
          "bars",
          "flowSpeed"
        ],
        "forbiddenParams": [
          "perf",
          "fps",
          "delay",
          "beatBoost"
        ],
        "styleTokens": {
          "bgDark": "深色模式背景，受控 CSS 值，禁止 < > ; { } / url() / javascript:",
          "bgLight": "浅色模式背景，同样受控；浅色下要保证绘制色可见。",
          "glow": "三个 0~255 的整数，逗号分隔，例如 90,120,255"
        },
        "runtimeRules": [
          "runtime.source 是字符串，内容形如 return { init(a){...}, frame(f,a){...}, resize(w,h,dpr,a){...}, dispose(){} };",
          "只能用 a.ctx 画 Canvas 2D；a.state 是插件私有状态；a.params 是当前主题参数值。",
          "不要操作 DOM、不要读写 localStorage、不要 fetch/WebSocket、不要 setTimeout/requestAnimationFrame。",
          "单帧尽量控制在 40ms 内；连续 3 帧超时会被宿主自动卸载。"
        ],
        "outputChecklist": [
          "JSON 可被 JSON.parse 解析，字段名严格按本文件。",
          "format=musicwave-theme-plugin、version=1、runtime.apiVersion=1。",
          "id 只含字母数字、- 或 _；name 和 description 简明。",
          "params/settings 只含 9 个主题参数中的键，可缺省但不能越界。",
          "style.glow 是 r,g,b；bgDark/bgLight 不含危险字符。",
          "runtime.source 含 frame()，且不含任何禁用全局名。",
          "tone 若出现只能是 light/dark 且必须放在顶层；不能塞进 settings。",
          "settings.theme / params.theme.default 必须是 window.__wavePluginSchema().theme.values 之一（含 flow / rhythm）。"
        ],
        "paletteValues": [
          "neon 霓虹 / mint 薄荷 / peach 蜜桃 / lemon 柠檬 / sky 天空 / lavender 薰衣草 / matcha 抹茶：7 套静态固定色",
          "flow 流光变换：按时间在这 7 套之间闭环渐变，flowSpeed 控制速度",
          "rhythm 节奏变换：根据节奏即时切换配色，无过渡、无声静止；不使用 flowSpeed",
          "custom 自定义配色：读 palette.c0/c1/c2/glow 四个颜色"
        ]
      },
      "params": {
        "effect": {
          "type": "enum",
          "label": "效果",
          "default": "blocks"
        },
        "layout": {
          "type": "enum",
          "label": "分布",
          "default": "bell"
        },
        "theme": {
          "type": "enum",
          "label": "配色",
          "default": "flow",
          "values": [
            "neon",
            "mint",
            "peach",
            "lemon",
            "sky",
            "lavender",
            "matcha",
            "flow",
            "rhythm",
            "custom"
          ]
        },
        "style": {
          "type": "number",
          "label": "律动",
          "min": 0,
          "max": 70,
          "step": 1,
          "default": "10"
        },
        "fall": {
          "type": "number",
          "label": "回落",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "10"
        },
        "sensitivity": {
          "type": "number",
          "label": "灵敏度",
          "min": 0.5,
          "max": 2.5,
          "step": 0.1,
          "default": "0.8"
        },
        "contrast": {
          "type": "number",
          "label": "对比度",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "65"
        },
        "bars": {
          "type": "number",
          "label": "柱数",
          "min": 16,
          "max": 128,
          "step": 4,
          "default": "100"
        },
        "flowSpeed": {
          "type": "number",
          "label": "流光速度",
          "min": 5,
          "max": 100,
          "step": 1,
          "default": "40"
        }
      },
      "settings": {
        "effect": "blocks",
        "layout": "bell",
        "theme": "flow",
        "style": "10",
        "fall": "65",
        "sensitivity": "0.8",
        "contrast": "65",
        "bars": "100",
        "flowSpeed": "40"
      },
      "palette": {
        "c0": "#8ef0c8",
        "c1": "#4fd1c5",
        "c2": "#b2f5ea",
        "glow": "#7fe0c8"
      },
      "style": {
        "bgDark": "radial-gradient(1100px 520px at 50% 115%,rgba(56,190,160,.24),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(120,230,200,.12),transparent 70%),linear-gradient(160deg,#0f2020 0%,#0a1718 60%,#070f11 100%)",
        "bgLight": "radial-gradient(1100px 520px at 50% 115%,rgba(70,205,170,.20),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(150,240,215,.20),transparent 70%),linear-gradient(160deg,#f5fffc 0%,#ecfaf4 60%,#e2f6ef 100%)",
        "glow": "70,200,170"
      },
      "runtime": {
        "apiVersion": 1,
        "source": "let cached={};\nfunction grad(a,f){\n  const key=f.w+'x'+f.h+'|'+f.colors.join(',')+'|'+f.bands.length;\n  if(cached.key===key)return cached;\n  const base=f.h*0.80, maxH=f.h*0.62;\n  const cols=Math.max(1,Math.min(128,f.bands.length||f.params.bars||100));\n  // 按当前柱数等分窗口：柱宽随柱数缩放，始终铺满且只画 N 根\n  const stepX=f.w/cols, cell=Math.max(2,stepX*0.82);\n  const rows=Math.max(8,Math.min(200,Math.round(maxH/cell)));\n  const gr=a.ctx.createLinearGradient(0,base-rows*cell,0,base), C=f.colors;\n  gr.addColorStop(0,C[0]);gr.addColorStop(.45,C[1]||C[0]);gr.addColorStop(1,C[2]||C[0]);\n  cached={key,gr,base,stepX,cell,rows,cols};return cached;\n}\nreturn {\n  init(a){ a.state.lit=new Uint8Array(128); a.state.peaks=new Float32Array(128); },\n  resize(w,h,dpr,a){ cached.key=''; if(a.state.lit)a.state.lit.fill(0); if(a.state.peaks)a.state.peaks.fill(0); },\n  frame(f,a){\n    const c=a.ctx, D=grad(a,f), N=f.bands.length, st=f.params.style||10;\n    const sz=Math.max(1,D.cell-Math.max(1,D.cell*0.16)), xPad=(D.stepX-D.cell)/2;\n    const kick=1+f.beat*0.10, fr=Math.min(3,f.dt/16.67);\n    c.fillStyle=D.gr; c.globalAlpha=0.92;\n    for(let col=0;col<D.cols;col++){\n      const idx=D.cols>1?Math.round(col*(N-1)/(D.cols-1)):0;\n      const want=Math.max(0,Math.min(D.rows,Math.round(f.bands[idx]*D.rows*kick)));\n      let cur=a.state.lit[col]||0;\n      if(want>cur)cur=want; else if(want<cur)cur=Math.max(want,cur-(fr>1.4?2:1));\n      a.state.lit[col]=cur;\n      const x=col*D.stepX+xPad;\n      for(let r=0;r<cur;r++) c.fillRect(x,D.base-(r+1)*D.cell+D.cell*0.08,sz,sz);\n    }\n    const pkAtk=Math.min(1,(0.05+st*0.35)*1.5*fr);\n    c.strokeStyle='#ffffff'; c.lineWidth=1; c.globalAlpha=0.6;\n    for(let col=0;col<D.cols;col++){\n      const idx=D.cols>1?Math.round(col*(N-1)/(D.cols-1)):0;\n      const val=f.bands[idx], pk=a.state.peaks[idx]||0;\n      a.state.peaks[idx]=val>pk?pk+(val-pk)*pkAtk:pk*Math.pow(0.985-st*0.18,fr);\n      const pr=Math.round(a.state.peaks[idx]*D.rows); if(pr<1)continue;\n      const x=col*D.stepX+xPad;\n      c.strokeRect(x+0.5,D.base-pr*D.cell+D.cell*0.08+0.5,sz-1,sz-1);\n    }\n    c.globalAlpha=1;\n  },\n  dispose(){}\n};"
      }
    }],
    ['预置主题-对称光柱.mwtheme', {
      "format": "musicwave-theme-plugin",
      "version": 1,
      "tone": "dark",
      "id": "preset-wave",
      "name": "对称光柱",
      "description": "内置预置主题「对称光柱」导出的插件版：完整移植原效果绘制逻辑，可直接导入使用，也可整份文件交给 AI 作为新插件的生成模板。",
      "aiPrompt": "你是 MusicWaves 主题插件生成器。请严格参照本 JSON 生成一个全新的单文件插件：保留 format/version/aiPrompt/aiGuide 结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。本文件是从内置预置效果「对称光柱」导出的完整实现，runtime.source 已演示如何用 Canvas 2D 复现一个效果（含私有状态 a.state、渐变缓存、峰值/粒子缓冲等）。生成的 source 必须是返回 { init, frame, resize, dispose } 的 JS 源码字符串（≤20000 字符），只能用 a.ctx / a.state / a.params 与 api 暴露的 clamp/lerp/roundRect，禁止访问 window/document/网络/定时器/eval/Function/constructor/globalThis 等。params/settings 只能声明现有 9 个主题参数：effect/layout/theme/style/fall/sensitivity/contrast/bars/flowSpeed；禁止 perf/fps/delay/beatBoost 等系统参数，也不要自造新参数。style 只允许 bgDark/bgLight/glow，glow 必须是 r,g,b。可选顶层字段 tone 只能是 light 或 dark，用于指定主题自带明暗；不能写进 settings（settings 只收 9 个主题参数）。配色 settings.theme / params.theme.default 可取 neon/mint/peach/lemon/sky/lavender/matcha/flow(流光变换：按时间闭环渐变)/rhythm(节奏变换：根据节奏即时切换配色，不用 flowSpeed)/custom(自定义配色)。最终只输出合法 JSON，不要 Markdown 代码块、不要解释文字。",
      "aiGuide": {
        "contract": {
          "format": "musicwave-theme-plugin",
          "version": 1,
          "runtimeApiVersion": 1,
          "maxSourceChars": 20000,
          "file": "单个 .mwtheme 文件；整份文件可直接发给 AI 作为范例",
          "tone": "可选顶层字段：'light' | 'dark'。应用主题时自动切换明暗；URL ?tone= 与用户手动切换优先"
        },
        "useThisFile": [
          "本文件由内置预置主题「对称光柱」导出，runtime.source 是可直接参考的完整绘制实现。",
          "把本文件连同新效果需求一起发给 AI，要求保持字段结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。",
          "需要本机权威参数范围时在页面控制台调用 window.__wavePluginSchema()；它只返回 9 个主题参数，不含系统参数。",
          "AI 输出后可用「主题管理 → 导入主题」导入；导入时编译 runtime.source，失败会被拒绝。",
          "tone 写在顶层（不在 settings 里）：light 让主题默认浅色，dark 默认深色；省略则沿用当前明暗。"
        ],
        "io": {
          "init": "init(ctx) 可选；ctx = api 浅拷贝 + w/h/dpr/tone/colors/params，用于初始化 a.state。",
          "frame": "frame(f, api) 必需；f = { bands, bass, beat, dt, time, w, h, tone, colors, params, beatHit }；bands 已是归一化到 0~1 的频谱。",
          "resize": "resize(w, h, dpr, api) 可选；宿主窗口尺寸变化时调用。",
          "dispose": "dispose() 可选；卸载插件时清理。"
        },
        "allowedParams": [
          "effect",
          "layout",
          "theme",
          "style",
          "fall",
          "sensitivity",
          "contrast",
          "bars",
          "flowSpeed"
        ],
        "forbiddenParams": [
          "perf",
          "fps",
          "delay",
          "beatBoost"
        ],
        "styleTokens": {
          "bgDark": "深色模式背景，受控 CSS 值，禁止 < > ; { } / url() / javascript:",
          "bgLight": "浅色模式背景，同样受控；浅色下要保证绘制色可见。",
          "glow": "三个 0~255 的整数，逗号分隔，例如 90,120,255"
        },
        "runtimeRules": [
          "runtime.source 是字符串，内容形如 return { init(a){...}, frame(f,a){...}, resize(w,h,dpr,a){...}, dispose(){} };",
          "只能用 a.ctx 画 Canvas 2D；a.state 是插件私有状态；a.params 是当前主题参数值。",
          "不要操作 DOM、不要读写 localStorage、不要 fetch/WebSocket、不要 setTimeout/requestAnimationFrame。",
          "单帧尽量控制在 40ms 内；连续 3 帧超时会被宿主自动卸载。"
        ],
        "outputChecklist": [
          "JSON 可被 JSON.parse 解析，字段名严格按本文件。",
          "format=musicwave-theme-plugin、version=1、runtime.apiVersion=1。",
          "id 只含字母数字、- 或 _；name 和 description 简明。",
          "params/settings 只含 9 个主题参数中的键，可缺省但不能越界。",
          "style.glow 是 r,g,b；bgDark/bgLight 不含危险字符。",
          "runtime.source 含 frame()，且不含任何禁用全局名。",
          "tone 若出现只能是 light/dark 且必须放在顶层；不能塞进 settings。",
          "settings.theme / params.theme.default 必须是 window.__wavePluginSchema().theme.values 之一（含 flow / rhythm）。"
        ],
        "paletteValues": [
          "neon 霓虹 / mint 薄荷 / peach 蜜桃 / lemon 柠檬 / sky 天空 / lavender 薰衣草 / matcha 抹茶：7 套静态固定色",
          "flow 流光变换：按时间在这 7 套之间闭环渐变，flowSpeed 控制速度",
          "rhythm 节奏变换：根据节奏即时切换配色，无过渡、无声静止；不使用 flowSpeed",
          "custom 自定义配色：读 palette.c0/c1/c2/glow 四个颜色"
        ]
      },
      "params": {
        "effect": {
          "type": "enum",
          "label": "效果",
          "default": "wave"
        },
        "layout": {
          "type": "enum",
          "label": "分布",
          "default": "bell"
        },
        "theme": {
          "type": "enum",
          "label": "配色",
          "default": "flow",
          "values": [
            "neon",
            "mint",
            "peach",
            "lemon",
            "sky",
            "lavender",
            "matcha",
            "flow",
            "rhythm",
            "custom"
          ]
        },
        "style": {
          "type": "number",
          "label": "律动",
          "min": 0,
          "max": 70,
          "step": 1,
          "default": "10"
        },
        "fall": {
          "type": "number",
          "label": "回落",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "10"
        },
        "sensitivity": {
          "type": "number",
          "label": "灵敏度",
          "min": 0.5,
          "max": 2.5,
          "step": 0.1,
          "default": "0.8"
        },
        "contrast": {
          "type": "number",
          "label": "对比度",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "65"
        },
        "bars": {
          "type": "number",
          "label": "柱数",
          "min": 16,
          "max": 128,
          "step": 4,
          "default": "100"
        },
        "flowSpeed": {
          "type": "number",
          "label": "流光速度",
          "min": 5,
          "max": 100,
          "step": 1,
          "default": "40"
        }
      },
      "settings": {
        "effect": "wave",
        "layout": "bell",
        "theme": "flow",
        "style": "20",
        "fall": "100",
        "sensitivity": "0.6",
        "contrast": "50",
        "bars": "100",
        "flowSpeed": "40"
      },
      "palette": {
        "c0": "#a1c4fd",
        "c1": "#7bdff2",
        "c2": "#c2e9fb",
        "glow": "#8fc9ff"
      },
      "style": {
        "bgDark": "radial-gradient(1100px 520px at 50% 115%,rgba(80,150,240,.24),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(150,220,255,.12),transparent 70%),linear-gradient(160deg,#101c2c 0%,#0a1420 60%,#070d16 100%)",
        "bgLight": "radial-gradient(1100px 520px at 50% 115%,rgba(90,160,255,.22),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(160,215,255,.26),transparent 70%),linear-gradient(160deg,#f6fbff 0%,#eaf4ff 60%,#dbeaff 100%)",
        "glow": "120,180,255"
      },
      "runtime": {
        "apiVersion": 1,
        "source": "let cached={};\nfunction grad(a,f){\n  const key=f.w+'x'+f.h+'|'+f.colors.join(',');\n  if(cached.key===key)return cached;\n  const c=a.ctx, C=f.colors, h=f.h, cy=h*0.5, sh=Math.min(h*0.42,cy-6);\n  const gr=c.createLinearGradient(0,cy-sh,0,cy+sh);\n  gr.addColorStop(0,C[2]||C[0]);gr.addColorStop(.35,C[1]||C[0]);\n  gr.addColorStop(.65,C[1]||C[0]);gr.addColorStop(1,C[0]);\n  cached={key,gr};return cached;\n}\nreturn {\n  init(a){ a.state.buf=new Float32Array(128); },\n  resize(w,h,dpr,a){ cached.key=''; if(a.state.buf)a.state.buf.fill(0); },\n  frame(f,a){\n    const c=a.ctx, D=grad(a,f), N=f.bands.length, t=f.time;\n    const stepX=f.w/N, bw=Math.max(2,stepX*0.58), cy=f.h*0.5, maxH=Math.min(f.h*0.42,cy-6);\n    const kick=1+f.beat*0.10, rad=N>=64?2:1, buf=a.state.buf;\n    for(let i=0;i<N;i++){let s=0,n=0;for(let j=-rad;j<=rad;j++){const k=i+j;if(k>=0&&k<N){s+=f.bands[k];n++;}}buf[i]=s/n;}\n    c.fillStyle=D.gr;\n    for(let i=0;i<N;i++){\n      const dyn=1+Math.sin(t*2.8+i*0.25)*0.05+Math.cos(t*1.7+i*0.4)*0.035;\n      const amp=Math.max(0,Math.min(1,buf[i]*dyn*kick));\n      if(amp<0.01)continue;\n      const halfH=amp*maxH, hh=halfH*2; if(hh<0.5)continue;\n      const y0=cy-halfH, x=i*stepX+(stepX-bw)/2, r=Math.min(bw/2,4);\n      c.globalAlpha=0.09+f.beat*0.10; a.roundRect(x-bw*0.4,y0-2,bw*1.8,hh+4,Math.min(r*1.8,(hh+4)/2)); c.fill();\n      c.globalAlpha=0.95; a.roundRect(x,y0,bw,hh,r); c.fill();\n      c.globalAlpha=0.8; c.fillStyle='#ffffff';\n      const capW=bw*0.6, capX=x+(bw-capW)/2;\n      c.fillRect(capX,y0-1,capW,2); c.fillRect(capX,y0+hh-1,capW,2);\n      c.fillStyle=D.gr;\n    }\n    c.globalAlpha=0.16; c.fillStyle=f.colors[1]||'#fff'; c.fillRect(0,cy,f.w,1);\n    c.globalAlpha=1;\n  },\n  dispose(){}\n};"
      }
    }],
    ['预置主题-弹力水波.mwtheme', {
      "format": "musicwave-theme-plugin",
      "version": 1,
      "tone": "light",
      "id": "preset-ripple",
      "name": "弹力水波",
      "description": "内置预置主题「弹力水波」导出的插件版：完整移植原效果绘制逻辑，可直接导入使用，也可整份文件交给 AI 作为新插件的生成模板。",
      "aiPrompt": "你是 MusicWaves 主题插件生成器。请严格参照本 JSON 生成一个全新的单文件插件：保留 format/version/aiPrompt/aiGuide 结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。本文件是从内置预置效果「弹力水波」导出的完整实现，runtime.source 已演示如何用 Canvas 2D 复现一个效果（含私有状态 a.state、渐变缓存、峰值/粒子缓冲等）。生成的 source 必须是返回 { init, frame, resize, dispose } 的 JS 源码字符串（≤20000 字符），只能用 a.ctx / a.state / a.params 与 api 暴露的 clamp/lerp/roundRect，禁止访问 window/document/网络/定时器/eval/Function/constructor/globalThis 等。params/settings 只能声明现有 9 个主题参数：effect/layout/theme/style/fall/sensitivity/contrast/bars/flowSpeed；禁止 perf/fps/delay/beatBoost 等系统参数，也不要自造新参数。style 只允许 bgDark/bgLight/glow，glow 必须是 r,g,b。可选顶层字段 tone 只能是 light 或 dark，用于指定主题自带明暗；不能写进 settings（settings 只收 9 个主题参数）。配色 settings.theme / params.theme.default 可取 neon/mint/peach/lemon/sky/lavender/matcha/flow(流光变换：按时间闭环渐变)/rhythm(节奏变换：根据节奏即时切换配色，不用 flowSpeed)/custom(自定义配色)。最终只输出合法 JSON，不要 Markdown 代码块、不要解释文字。",
      "aiGuide": {
        "contract": {
          "format": "musicwave-theme-plugin",
          "version": 1,
          "runtimeApiVersion": 1,
          "maxSourceChars": 20000,
          "file": "单个 .mwtheme 文件；整份文件可直接发给 AI 作为范例",
          "tone": "可选顶层字段：'light' | 'dark'。应用主题时自动切换明暗；URL ?tone= 与用户手动切换优先"
        },
        "useThisFile": [
          "本文件由内置预置主题「弹力水波」导出，runtime.source 是可直接参考的完整绘制实现。",
          "把本文件连同新效果需求一起发给 AI，要求保持字段结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。",
          "需要本机权威参数范围时在页面控制台调用 window.__wavePluginSchema()；它只返回 9 个主题参数，不含系统参数。",
          "AI 输出后可用「主题管理 → 导入主题」导入；导入时编译 runtime.source，失败会被拒绝。",
          "tone 写在顶层（不在 settings 里）：light 让主题默认浅色，dark 默认深色；省略则沿用当前明暗。"
        ],
        "io": {
          "init": "init(ctx) 可选；ctx = api 浅拷贝 + w/h/dpr/tone/colors/params，用于初始化 a.state。",
          "frame": "frame(f, api) 必需；f = { bands, bass, beat, dt, time, w, h, tone, colors, params, beatHit }；bands 已是归一化到 0~1 的频谱。",
          "resize": "resize(w, h, dpr, api) 可选；宿主窗口尺寸变化时调用。",
          "dispose": "dispose() 可选；卸载插件时清理。"
        },
        "allowedParams": [
          "effect",
          "layout",
          "theme",
          "style",
          "fall",
          "sensitivity",
          "contrast",
          "bars",
          "flowSpeed"
        ],
        "forbiddenParams": [
          "perf",
          "fps",
          "delay",
          "beatBoost"
        ],
        "styleTokens": {
          "bgDark": "深色模式背景，受控 CSS 值，禁止 < > ; { } / url() / javascript:",
          "bgLight": "浅色模式背景，同样受控；浅色下要保证绘制色可见。",
          "glow": "三个 0~255 的整数，逗号分隔，例如 90,120,255"
        },
        "runtimeRules": [
          "runtime.source 是字符串，内容形如 return { init(a){...}, frame(f,a){...}, resize(w,h,dpr,a){...}, dispose(){} };",
          "只能用 a.ctx 画 Canvas 2D；a.state 是插件私有状态；a.params 是当前主题参数值。",
          "不要操作 DOM、不要读写 localStorage、不要 fetch/WebSocket、不要 setTimeout/requestAnimationFrame。",
          "单帧尽量控制在 40ms 内；连续 3 帧超时会被宿主自动卸载。"
        ],
        "outputChecklist": [
          "JSON 可被 JSON.parse 解析，字段名严格按本文件。",
          "format=musicwave-theme-plugin、version=1、runtime.apiVersion=1。",
          "id 只含字母数字、- 或 _；name 和 description 简明。",
          "params/settings 只含 9 个主题参数中的键，可缺省但不能越界。",
          "style.glow 是 r,g,b；bgDark/bgLight 不含危险字符。",
          "runtime.source 含 frame()，且不含任何禁用全局名。",
          "tone 若出现只能是 light/dark 且必须放在顶层；不能塞进 settings。",
          "settings.theme / params.theme.default 必须是 window.__wavePluginSchema().theme.values 之一（含 flow / rhythm）。"
        ],
        "paletteValues": [
          "neon 霓虹 / mint 薄荷 / peach 蜜桃 / lemon 柠檬 / sky 天空 / lavender 薰衣草 / matcha 抹茶：7 套静态固定色",
          "flow 流光变换：按时间在这 7 套之间闭环渐变，flowSpeed 控制速度",
          "rhythm 节奏变换：根据节奏即时切换配色，无过渡、无声静止；不使用 flowSpeed",
          "custom 自定义配色：读 palette.c0/c1/c2/glow 四个颜色"
        ]
      },
      "params": {
        "effect": {
          "type": "enum",
          "label": "效果",
          "default": "ripple"
        },
        "layout": {
          "type": "enum",
          "label": "分布",
          "default": "bell"
        },
        "theme": {
          "type": "enum",
          "label": "配色",
          "default": "sky",
          "values": [
            "neon",
            "mint",
            "peach",
            "lemon",
            "sky",
            "lavender",
            "matcha",
            "flow",
            "rhythm",
            "custom"
          ]
        },
        "style": {
          "type": "number",
          "label": "律动",
          "min": 0,
          "max": 70,
          "step": 1,
          "default": "10"
        },
        "fall": {
          "type": "number",
          "label": "回落",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "10"
        },
        "sensitivity": {
          "type": "number",
          "label": "灵敏度",
          "min": 0.5,
          "max": 2.5,
          "step": 0.1,
          "default": "0.8"
        },
        "contrast": {
          "type": "number",
          "label": "对比度",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "65"
        },
        "bars": {
          "type": "number",
          "label": "柱数",
          "min": 16,
          "max": 128,
          "step": 4,
          "default": "100"
        },
        "flowSpeed": {
          "type": "number",
          "label": "流光速度",
          "min": 5,
          "max": 100,
          "step": 1,
          "default": "40"
        }
      },
      "settings": {
        "effect": "ripple",
        "layout": "bell",
        "theme": "sky",
        "style": "28",
        "fall": "45",
        "sensitivity": "0.9",
        "contrast": "50",
        "bars": "100",
        "flowSpeed": "40"
      },
      "palette": {
        "c0": "#a1c4fd",
        "c1": "#7bdff2",
        "c2": "#c2e9fb",
        "glow": "#8fc9ff"
      },
      "style": {
        "bgDark": "radial-gradient(1100px 520px at 50% 115%,rgba(80,150,240,.24),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(150,220,255,.12),transparent 70%),linear-gradient(160deg,#101c2c 0%,#0a1420 60%,#070d16 100%)",
        "bgLight": "radial-gradient(1100px 520px at 50% 115%,rgba(90,160,255,.22),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(160,215,255,.26),transparent 70%),linear-gradient(160deg,#f6fbff 0%,#eaf4ff 60%,#dbeaff 100%)",
        "glow": "120,180,255"
      },
      "runtime": {
        "apiVersion": 1,
        "source": "const LAYERS=[\n  {sp:.30,base:.47,idle:.052,audio:.075,al:.09},\n  {sp:.46,base:.58,idle:.072,audio:.11,al:.13},\n  {sp:.62,base:.68,idle:.096,audio:.15,al:.21},\n  {sp:.82,base:.81,idle:.122,audio:.20,al:.34}\n];\nconst DL=[40,47,54,62], DY=[90,81,70,57];\nfunction hsl(hex,light,satMin){\n  const n=parseInt(hex.slice(1),16), r=((n>>16)&255)/255, g2=((n>>8)&255)/255, b=(n&255)/255;\n  const mx=Math.max(r,g2,b), mn=Math.min(r,g2,b), d=mx-mn; let h=0;\n  if(d>1e-6){ if(mx===r)h=((g2-b)/d)%6; else if(mx===g2)h=(b-r)/d+2; else h=(r-g2)/d+4; h=(h*60+360)%360; }\n  const L0=(mx+mn)/2, s0=d<1e-6?0:d/(1-Math.abs(2*L0-1));\n  return {h:Math.round(h),s:Math.round(Math.min(1,Math.max(satMin||0.55,s0))*100),l:light};\n}\nconst hs=(col,al)=>'hsla('+col.h+','+col.s+'%,'+col.l+'%,'+al.toFixed(3)+')';\nlet cached={};\nfunction ensure(a,f){\n  const P=Math.max(28,Math.min(128,Math.round(f.w/10))), s=a.state;\n  if(!s.env||s.env.length!==P){\n    s.env=new Float32Array(P); s.wide=new Float32Array(P); s.lobe=new Float32Array(P);\n    s.cur=[]; s.vel=[]; s.tgt=[];\n    for(let l=0;l<4;l++){ s.cur.push(new Float32Array(P)); s.vel.push(new Float32Array(P)); s.tgt.push(new Float32Array(P)); }\n  }\n  const key=f.w+'x'+f.h+'|'+f.colors.join(',')+'|'+f.tone;\n  if(cached.key!==key){\n    cached.key=key; cached.grads=[];\n    const C=f.colors, light=f.tone==='light';\n    for(let l=0;l<4;l++){\n      const ci=l===3?0:2-l;\n      const col=hsl(C[ci]||C[0], light?DY[l]:DL[l], light?0.68:undefined);\n      const gr=a.ctx.createLinearGradient(0,f.h*0.25,0,f.h);\n      const al=LAYERS[l].al*(light?1.3:1);\n      gr.addColorStop(0,hs(col,Math.min(1,al*0.72)));\n      gr.addColorStop(.45,hs(col,al));\n      gr.addColorStop(1,hs(col,Math.min(1,al*1.55)));\n      cached.grads.push(gr);\n    }\n  }\n  return P;\n}\nreturn {\n  init(a){},\n  resize(w,h,dpr,a){ cached.key=''; },\n  frame(f,a){\n    const c=a.ctx, P=ensure(a,f), s=a.state, N=f.bands.length, t=f.time;\n    const stepX=f.w/(P-1), dt=Math.max(0.2,Math.min(3,f.dt/16.67)), kick=1+f.beat*0.16;\n    const k=0.032*dt, damp=Math.pow(0.90,dt), et=Math.min(1,0.14*dt);\n    for(let i=0;i<P;i++){\n      const idx=P>1?Math.min(N-1,Math.round(i/(P-1)*(N-1))):0;\n      s.env[i]+=(f.bands[idx]-s.env[i])*et;\n    }\n    for(let i=0;i<P;i++){\n      let sum=0, ws=0;\n      for(let d=-3;d<=3;d++){ const j=i+d<0?0:(i+d>=P?P-1:i+d), wt=4-Math.abs(d); sum+=s.env[j]*wt; ws+=wt; }\n      s.wide[i]=sum/ws;\n    }\n    const R=Math.max(4,Math.round(P/7));\n    for(let i=0;i<P;i++){\n      let sum=0, ws=0;\n      for(let d=-R;d<=R;d++){ const j=i+d<0?0:(i+d>=P?P-1:i+d), wt=R+1-Math.abs(d); sum+=s.wide[j]*wt; ws+=wt; }\n      s.lobe[i]=sum/ws;\n    }\n    for(let l=0;l<4;l++){\n      const L=LAYERS[l], cur=s.cur[l], vel=s.vel[l], tgt=s.tgt[l];\n      const baseY=L.base*f.h, idleAmp=L.idle*f.h, audioAmp=L.audio*f.h*kick;\n      for(let i=0;i<P;i++){\n        const x=P>1?i/(P-1):0, edge=Math.sin(x*Math.PI);\n        const wv=Math.sin(x*4.4+t*L.sp*0.75)*0.68+Math.sin(x*8.1-t*L.sp*0.45+1.2)*0.32;\n        tgt[i]=(wv*idleAmp-s.lobe[i]*audioAmp)*edge;\n        vel[i]=(vel[i]+(tgt[i]-cur[i])*k)*damp; cur[i]+=vel[i];\n      }\n      let px=0, py=Math.min(f.h,baseY+cur[0]);\n      c.beginPath(); c.moveTo(0,f.h); c.lineTo(0,py);\n      for(let i=1;i<P;i++){\n        const x=i*stepX, y=Math.min(f.h,baseY+cur[i]);\n        c.quadraticCurveTo(px,py,(px+x)*0.5,(py+y)*0.5); px=x; py=y;\n      }\n      c.lineTo(px,py); c.lineTo(f.w,f.h); c.closePath();\n      c.fillStyle=cached.grads[l]; c.globalAlpha=Math.min(1,0.88+f.beat*0.12); c.fill();\n    }\n    c.globalAlpha=1;\n  },\n  dispose(){}\n};"
      }
    }],
    ['预置主题-矩阵光格.mwtheme', {
      "format": "musicwave-theme-plugin",
      "version": 1,
      "tone": "dark",
      "id": "preset-grid",
      "name": "矩阵光格",
      "description": "内置预置主题「矩阵光格」导出的插件版：完整移植原效果绘制逻辑，可直接导入使用，也可整份文件交给 AI 作为新插件的生成模板。",
      "aiPrompt": "你是 MusicWaves 主题插件生成器。请严格参照本 JSON 生成一个全新的单文件插件：保留 format/version/aiPrompt/aiGuide 结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。本文件是从内置预置效果「矩阵光格」导出的完整实现，runtime.source 已演示如何用 Canvas 2D 复现一个效果（含私有状态 a.state、渐变缓存、峰值/粒子缓冲等）。生成的 source 必须是返回 { init, frame, resize, dispose } 的 JS 源码字符串（≤20000 字符），只能用 a.ctx / a.state / a.params 与 api 暴露的 clamp/lerp/roundRect，禁止访问 window/document/网络/定时器/eval/Function/constructor/globalThis 等。params/settings 只能声明现有 9 个主题参数：effect/layout/theme/style/fall/sensitivity/contrast/bars/flowSpeed；禁止 perf/fps/delay/beatBoost 等系统参数，也不要自造新参数。style 只允许 bgDark/bgLight/glow，glow 必须是 r,g,b。可选顶层字段 tone 只能是 light 或 dark，用于指定主题自带明暗；不能写进 settings（settings 只收 9 个主题参数）。配色 settings.theme / params.theme.default 可取 neon/mint/peach/lemon/sky/lavender/matcha/flow(流光变换：按时间闭环渐变)/rhythm(节奏变换：根据节奏即时切换配色，不用 flowSpeed)/custom(自定义配色)。最终只输出合法 JSON，不要 Markdown 代码块、不要解释文字。",
      "aiGuide": {
        "contract": {
          "format": "musicwave-theme-plugin",
          "version": 1,
          "runtimeApiVersion": 1,
          "maxSourceChars": 20000,
          "file": "单个 .mwtheme 文件；整份文件可直接发给 AI 作为范例",
          "tone": "可选顶层字段：'light' | 'dark'。应用主题时自动切换明暗；URL ?tone= 与用户手动切换优先"
        },
        "useThisFile": [
          "本文件由内置预置主题「矩阵光格」导出，runtime.source 是可直接参考的完整绘制实现。",
          "把本文件连同新效果需求一起发给 AI，要求保持字段结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。",
          "需要本机权威参数范围时在页面控制台调用 window.__wavePluginSchema()；它只返回 9 个主题参数，不含系统参数。",
          "AI 输出后可用「主题管理 → 导入主题」导入；导入时编译 runtime.source，失败会被拒绝。",
          "tone 写在顶层（不在 settings 里）：light 让主题默认浅色，dark 默认深色；省略则沿用当前明暗。"
        ],
        "io": {
          "init": "init(ctx) 可选；ctx = api 浅拷贝 + w/h/dpr/tone/colors/params，用于初始化 a.state。",
          "frame": "frame(f, api) 必需；f = { bands, bass, beat, dt, time, w, h, tone, colors, params, beatHit }；bands 已是归一化到 0~1 的频谱。",
          "resize": "resize(w, h, dpr, api) 可选；宿主窗口尺寸变化时调用。",
          "dispose": "dispose() 可选；卸载插件时清理。"
        },
        "allowedParams": [
          "effect",
          "layout",
          "theme",
          "style",
          "fall",
          "sensitivity",
          "contrast",
          "bars",
          "flowSpeed"
        ],
        "forbiddenParams": [
          "perf",
          "fps",
          "delay",
          "beatBoost"
        ],
        "styleTokens": {
          "bgDark": "深色模式背景，受控 CSS 值，禁止 < > ; { } / url() / javascript:",
          "bgLight": "浅色模式背景，同样受控；浅色下要保证绘制色可见。",
          "glow": "三个 0~255 的整数，逗号分隔，例如 90,120,255"
        },
        "runtimeRules": [
          "runtime.source 是字符串，内容形如 return { init(a){...}, frame(f,a){...}, resize(w,h,dpr,a){...}, dispose(){} };",
          "只能用 a.ctx 画 Canvas 2D；a.state 是插件私有状态；a.params 是当前主题参数值。",
          "不要操作 DOM、不要读写 localStorage、不要 fetch/WebSocket、不要 setTimeout/requestAnimationFrame。",
          "单帧尽量控制在 40ms 内；连续 3 帧超时会被宿主自动卸载。"
        ],
        "outputChecklist": [
          "JSON 可被 JSON.parse 解析，字段名严格按本文件。",
          "format=musicwave-theme-plugin、version=1、runtime.apiVersion=1。",
          "id 只含字母数字、- 或 _；name 和 description 简明。",
          "params/settings 只含 9 个主题参数中的键，可缺省但不能越界。",
          "style.glow 是 r,g,b；bgDark/bgLight 不含危险字符。",
          "runtime.source 含 frame()，且不含任何禁用全局名。",
          "tone 若出现只能是 light/dark 且必须放在顶层；不能塞进 settings。",
          "settings.theme / params.theme.default 必须是 window.__wavePluginSchema().theme.values 之一（含 flow / rhythm）。"
        ],
        "paletteValues": [
          "neon 霓虹 / mint 薄荷 / peach 蜜桃 / lemon 柠檬 / sky 天空 / lavender 薰衣草 / matcha 抹茶：7 套静态固定色",
          "flow 流光变换：按时间在这 7 套之间闭环渐变，flowSpeed 控制速度",
          "rhythm 节奏变换：根据节奏即时切换配色，无过渡、无声静止；不使用 flowSpeed",
          "custom 自定义配色：读 palette.c0/c1/c2/glow 四个颜色"
        ]
      },
      "params": {
        "effect": {
          "type": "enum",
          "label": "效果",
          "default": "grid"
        },
        "layout": {
          "type": "enum",
          "label": "分布",
          "default": "bell"
        },
        "theme": {
          "type": "enum",
          "label": "配色",
          "default": "flow",
          "values": [
            "neon",
            "mint",
            "peach",
            "lemon",
            "sky",
            "lavender",
            "matcha",
            "flow",
            "rhythm",
            "custom"
          ]
        },
        "style": {
          "type": "number",
          "label": "律动",
          "min": 0,
          "max": 70,
          "step": 1,
          "default": "10"
        },
        "fall": {
          "type": "number",
          "label": "回落",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "10"
        },
        "sensitivity": {
          "type": "number",
          "label": "灵敏度",
          "min": 0.5,
          "max": 2.5,
          "step": 0.1,
          "default": "0.8"
        },
        "contrast": {
          "type": "number",
          "label": "对比度",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "65"
        },
        "bars": {
          "type": "number",
          "label": "柱数",
          "min": 16,
          "max": 128,
          "step": 4,
          "default": "100"
        },
        "flowSpeed": {
          "type": "number",
          "label": "流光速度",
          "min": 5,
          "max": 100,
          "step": 1,
          "default": "40"
        }
      },
      "settings": {
        "effect": "grid",
        "layout": "bell",
        "theme": "flow",
        "style": "10",
        "fall": "10",
        "sensitivity": "0.8",
        "contrast": "65",
        "bars": "100",
        "flowSpeed": "40"
      },
      "palette": {
        "c0": "#f9f871",
        "c1": "#d9f99d",
        "c2": "#a3e635",
        "glow": "#d4ec6a"
      },
      "style": {
        "bgDark": "radial-gradient(1100px 520px at 50% 115%,rgba(200,220,100,.20),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(240,245,160,.10),transparent 70%),linear-gradient(160deg,#1c2114 0%,#12170e 60%,#0a0d08 100%)",
        "bgLight": "radial-gradient(1100px 520px at 50% 115%,rgba(215,230,110,.20),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(250,250,180,.22),transparent 70%),linear-gradient(160deg,#fffef5 0%,#fdfbe7 60%,#f7f5d6 100%)",
        "glow": "210,230,110"
      },
      "runtime": {
        "apiVersion": 1,
        "source": "let cached={};\nfunction geom(a,f){\n  const key=f.w+'x'+f.h+'|'+f.colors.join(',');\n  if(cached.key===key)return cached;\n  const w=f.w, h=f.h, small=w<760;\n  const cols=Math.max(small?10:14,Math.min(small?18:28,Math.round(w/(small?26:42))));\n  const rows=h<420?6:8, C=f.colors, gc=[];\n  for(let r=0;r<rows;r++) gc[r]=r<rows/3?(C[2]||C[0]):r<rows*2/3?(C[1]||C[0]):C[0];\n  cached={key,cols,rows,gc,peak:new Float32Array(cols)};\n  return cached;\n}\nreturn {\n  init(a){},\n  resize(w,h,dpr,a){ cached.key=''; },\n  frame(f,a){\n    const c=a.ctx, D=geom(a,f), cols=D.cols, rows=D.rows, N=f.bands.length, st=f.params.style||10;\n    if(!D.buf||D.buf.length!==cols) D.buf=new Float32Array(cols);\n    D.buf.fill(0);\n    for(let i=0;i<N;i++){\n      const ci=Math.min(cols-1,Math.max(0,Math.floor(i/N*cols)));\n      if(f.bands[i]>D.buf[ci]) D.buf[ci]=f.bands[i];\n    }\n    const gap=Math.max(2,Math.min(5,f.w*0.0032)), totalW=f.w*0.86, totalH=f.h*0.64;\n    const cellW=(totalW-(cols-1)*gap)/cols, cellH=(totalH-(rows-1)*gap)/rows;\n    const x0=(f.w-totalW)/2, y0=(f.h-totalH)/2, kick=1+f.beat*0.12;\n    const decay=Math.pow(0.985-st*0.18,Math.min(3,f.dt/16.67));\n    for(let col=0;col<cols;col++){\n      const energy=Math.min(1,D.buf[col]*kick), lit=Math.round(energy*rows), pk=D.peak[col];\n      D.peak[col]=energy>pk?energy:pk*decay;\n      const peakRow=Math.min(rows-1,Math.floor(D.peak[col]*rows)), x=x0+col*(cellW+gap);\n      for(let r=0;r<rows;r++){\n        const y=y0+(rows-1-r)*(cellH+gap), on=r<lit;\n        c.fillStyle=on?D.gc[r]:(f.colors[2]||f.colors[0]);\n        c.globalAlpha=on?Math.min(1,0.5+energy*0.5+f.beat*0.15):0.07;\n        c.fillRect(x,y,cellW,cellH);\n        if(on&&r===peakRow){ c.fillStyle='#ffffff'; c.globalAlpha=0.7; c.fillRect(x,y,cellW,Math.max(1,cellH*0.16)); }\n      }\n    }\n    c.globalAlpha=1;\n  },\n  dispose(){}\n};"
      }
    }],
    ['预置主题-粒子星云.mwtheme', {
      "format": "musicwave-theme-plugin",
      "version": 1,
      "tone": "dark",
      "id": "preset-particles",
      "name": "粒子星云",
      "description": "内置预置主题「粒子星云」导出的插件版：完整移植原效果绘制逻辑，可直接导入使用，也可整份文件交给 AI 作为新插件的生成模板。",
      "aiPrompt": "你是 MusicWaves 主题插件生成器。请严格参照本 JSON 生成一个全新的单文件插件：保留 format/version/aiPrompt/aiGuide 结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。本文件是从内置预置效果「粒子星云」导出的完整实现，runtime.source 已演示如何用 Canvas 2D 复现一个效果（含私有状态 a.state、渐变缓存、峰值/粒子缓冲等）。生成的 source 必须是返回 { init, frame, resize, dispose } 的 JS 源码字符串（≤20000 字符），只能用 a.ctx / a.state / a.params 与 api 暴露的 clamp/lerp/roundRect，禁止访问 window/document/网络/定时器/eval/Function/constructor/globalThis 等。params/settings 只能声明现有 9 个主题参数：effect/layout/theme/style/fall/sensitivity/contrast/bars/flowSpeed；禁止 perf/fps/delay/beatBoost 等系统参数，也不要自造新参数。style 只允许 bgDark/bgLight/glow，glow 必须是 r,g,b。可选顶层字段 tone 只能是 light 或 dark，用于指定主题自带明暗；不能写进 settings（settings 只收 9 个主题参数）。配色 settings.theme / params.theme.default 可取 neon/mint/peach/lemon/sky/lavender/matcha/flow(流光变换：按时间闭环渐变)/rhythm(节奏变换：根据节奏即时切换配色，不用 flowSpeed)/custom(自定义配色)。最终只输出合法 JSON，不要 Markdown 代码块、不要解释文字。",
      "aiGuide": {
        "contract": {
          "format": "musicwave-theme-plugin",
          "version": 1,
          "runtimeApiVersion": 1,
          "maxSourceChars": 20000,
          "file": "单个 .mwtheme 文件；整份文件可直接发给 AI 作为范例",
          "tone": "可选顶层字段：'light' | 'dark'。应用主题时自动切换明暗；URL ?tone= 与用户手动切换优先"
        },
        "useThisFile": [
          "本文件由内置预置主题「粒子星云」导出，runtime.source 是可直接参考的完整绘制实现。",
          "把本文件连同新效果需求一起发给 AI，要求保持字段结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。",
          "需要本机权威参数范围时在页面控制台调用 window.__wavePluginSchema()；它只返回 9 个主题参数，不含系统参数。",
          "AI 输出后可用「主题管理 → 导入主题」导入；导入时编译 runtime.source，失败会被拒绝。",
          "tone 写在顶层（不在 settings 里）：light 让主题默认浅色，dark 默认深色；省略则沿用当前明暗。"
        ],
        "io": {
          "init": "init(ctx) 可选；ctx = api 浅拷贝 + w/h/dpr/tone/colors/params，用于初始化 a.state。",
          "frame": "frame(f, api) 必需；f = { bands, bass, beat, dt, time, w, h, tone, colors, params, beatHit }；bands 已是归一化到 0~1 的频谱。",
          "resize": "resize(w, h, dpr, api) 可选；宿主窗口尺寸变化时调用。",
          "dispose": "dispose() 可选；卸载插件时清理。"
        },
        "allowedParams": [
          "effect",
          "layout",
          "theme",
          "style",
          "fall",
          "sensitivity",
          "contrast",
          "bars",
          "flowSpeed"
        ],
        "forbiddenParams": [
          "perf",
          "fps",
          "delay",
          "beatBoost"
        ],
        "styleTokens": {
          "bgDark": "深色模式背景，受控 CSS 值，禁止 < > ; { } / url() / javascript:",
          "bgLight": "浅色模式背景，同样受控；浅色下要保证绘制色可见。",
          "glow": "三个 0~255 的整数，逗号分隔，例如 90,120,255"
        },
        "runtimeRules": [
          "runtime.source 是字符串，内容形如 return { init(a){...}, frame(f,a){...}, resize(w,h,dpr,a){...}, dispose(){} };",
          "只能用 a.ctx 画 Canvas 2D；a.state 是插件私有状态；a.params 是当前主题参数值。",
          "不要操作 DOM、不要读写 localStorage、不要 fetch/WebSocket、不要 setTimeout/requestAnimationFrame。",
          "单帧尽量控制在 40ms 内；连续 3 帧超时会被宿主自动卸载。"
        ],
        "outputChecklist": [
          "JSON 可被 JSON.parse 解析，字段名严格按本文件。",
          "format=musicwave-theme-plugin、version=1、runtime.apiVersion=1。",
          "id 只含字母数字、- 或 _；name 和 description 简明。",
          "params/settings 只含 9 个主题参数中的键，可缺省但不能越界。",
          "style.glow 是 r,g,b；bgDark/bgLight 不含危险字符。",
          "runtime.source 含 frame()，且不含任何禁用全局名。",
          "tone 若出现只能是 light/dark 且必须放在顶层；不能塞进 settings。",
          "settings.theme / params.theme.default 必须是 window.__wavePluginSchema().theme.values 之一（含 flow / rhythm）。"
        ],
        "paletteValues": [
          "neon 霓虹 / mint 薄荷 / peach 蜜桃 / lemon 柠檬 / sky 天空 / lavender 薰衣草 / matcha 抹茶：7 套静态固定色",
          "flow 流光变换：按时间在这 7 套之间闭环渐变，flowSpeed 控制速度",
          "rhythm 节奏变换：根据节奏即时切换配色，无过渡、无声静止；不使用 flowSpeed",
          "custom 自定义配色：读 palette.c0/c1/c2/glow 四个颜色"
        ]
      },
      "params": {
        "effect": {
          "type": "enum",
          "label": "效果",
          "default": "particles"
        },
        "layout": {
          "type": "enum",
          "label": "分布",
          "default": "bell"
        },
        "theme": {
          "type": "enum",
          "label": "配色",
          "default": "flow",
          "values": [
            "neon",
            "mint",
            "peach",
            "lemon",
            "sky",
            "lavender",
            "matcha",
            "flow",
            "rhythm",
            "custom"
          ]
        },
        "style": {
          "type": "number",
          "label": "律动",
          "min": 0,
          "max": 70,
          "step": 1,
          "default": "10"
        },
        "fall": {
          "type": "number",
          "label": "回落",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "10"
        },
        "sensitivity": {
          "type": "number",
          "label": "灵敏度",
          "min": 0.5,
          "max": 2.5,
          "step": 0.1,
          "default": "0.8"
        },
        "contrast": {
          "type": "number",
          "label": "对比度",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "65"
        },
        "bars": {
          "type": "number",
          "label": "柱数",
          "min": 16,
          "max": 128,
          "step": 4,
          "default": "100"
        },
        "flowSpeed": {
          "type": "number",
          "label": "流光速度",
          "min": 5,
          "max": 100,
          "step": 1,
          "default": "40"
        }
      },
      "settings": {
        "effect": "particles",
        "layout": "bell",
        "theme": "flow",
        "style": "10",
        "fall": "10",
        "sensitivity": "0.8",
        "contrast": "65",
        "bars": "100",
        "flowSpeed": "40"
      },
      "palette": {
        "c0": "#ffb3a7",
        "c1": "#ff8fab",
        "c2": "#ffd6a5",
        "glow": "#ff9f9b"
      },
      "style": {
        "bgDark": "radial-gradient(1100px 520px at 50% 115%,rgba(235,140,145,.22),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(255,190,160,.10),transparent 70%),linear-gradient(160deg,#24151c 0%,#170e14 60%,#0d090d 100%)",
        "bgLight": "radial-gradient(1100px 520px at 50% 115%,rgba(255,150,150,.18),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(255,205,170,.18),transparent 70%),linear-gradient(160deg,#fff8f5 0%,#fff2ef 60%,#ffeae4 100%)",
        "glow": "255,150,140"
      },
      "runtime": {
        "apiVersion": 1,
        "source": "const MAX=140;\nreturn {\n  init(a){\n    const s=a.state; s.pool=[];\n    for(let i=0;i<MAX;i++) s.pool.push({on:false,x:0,y:0,vx:0,vy:0,life:0,max:1,size:2,color:'#fff'});\n    s.cursor=0; s.count=0;\n  },\n  resize(w,h,dpr,a){},\n  frame(f,a){\n    const s=a.state, c=a.ctx, w=f.w, h=f.h, bass=f.bass, C=f.colors;\n    const cx=w*0.5, cy=h*0.52;\n    const spawn=(x,y,ang,sp,life,size,color)=>{\n      if(s.count>=MAX)return;\n      const p=s.pool[s.cursor]; s.cursor=(s.cursor+1)%MAX;\n      p.on=true; p.x=x; p.y=y; p.vx=Math.cos(ang)*sp; p.vy=Math.sin(ang)*sp;\n      p.life=life; p.max=life; p.size=size; p.color=color; s.count++;\n    };\n    if(f.beatHit>0){\n      const hit=f.beatHit, n=Math.round(14+hit*20);\n      for(let q=0;q<n;q++){\n        const ang=Math.random()*Math.PI*2, sp=1.2+Math.random()*(2.4+hit*3.2);\n        spawn(cx,cy,ang,sp,500+Math.random()*500,2+Math.random()*3,C[q%3]||'#fff');\n      }\n    }\n    if(bass>0.1&&Math.random()<bass*0.35){\n      const ang=Math.random()*Math.PI*2;\n      spawn(cx+(Math.random()-0.5)*w*0.18,cy+(Math.random()-0.5)*h*0.22,ang,0.4+Math.random()*0.8,600+Math.random()*400,1.5+Math.random()*2,C[2]||'#fff');\n    }\n    const fr=Math.min(3,f.dt/16.67), drag=Math.pow(0.985,fr);\n    for(let i=0;i<MAX;i++){\n      const p=s.pool[i]; if(!p.on)continue;\n      p.life-=f.dt; if(p.life<=0){ p.on=false; s.count--; continue; }\n      p.x+=p.vx*fr; p.y+=p.vy*fr; p.vx*=drag; p.vy*=drag;\n      const al=p.life/p.max;\n      c.globalAlpha=Math.min(1,al*al*0.9+f.beat*0.08); c.fillStyle=p.color;\n      c.fillRect(p.x,p.y,p.size,p.size);\n    }\n    c.globalAlpha=1;\n  },\n  dispose(){}\n};"
      }
    }],
    ['预置主题-经典柱状.mwtheme', {
      "format": "musicwave-theme-plugin",
      "version": 1,
      "tone": "dark",
      "id": "preset-bars",
      "name": "经典柱状",
      "description": "内置预置主题「经典柱状」导出的插件版：完整移植原效果绘制逻辑，可直接导入使用，也可整份文件交给 AI 作为新插件的生成模板。",
      "aiPrompt": "你是 MusicWaves 主题插件生成器。请严格参照本 JSON 生成一个全新的单文件插件：保留 format/version/aiPrompt/aiGuide 结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。本文件是从内置预置效果「经典柱状」导出的完整实现，runtime.source 已演示如何用 Canvas 2D 复现一个效果（含私有状态 a.state、渐变缓存、峰值/粒子缓冲等）。生成的 source 必须是返回 { init, frame, resize, dispose } 的 JS 源码字符串（≤20000 字符），只能用 a.ctx / a.state / a.params 与 api 暴露的 clamp/lerp/roundRect，禁止访问 window/document/网络/定时器/eval/Function/constructor/globalThis 等。params/settings 只能声明现有 9 个主题参数：effect/layout/theme/style/fall/sensitivity/contrast/bars/flowSpeed；禁止 perf/fps/delay/beatBoost 等系统参数，也不要自造新参数。style 只允许 bgDark/bgLight/glow，glow 必须是 r,g,b。可选顶层字段 tone 只能是 light 或 dark，用于指定主题自带明暗；不能写进 settings（settings 只收 9 个主题参数）。配色 settings.theme / params.theme.default 可取 neon/mint/peach/lemon/sky/lavender/matcha/flow(流光变换：按时间闭环渐变)/rhythm(节奏变换：根据节奏即时切换配色，不用 flowSpeed)/custom(自定义配色)。最终只输出合法 JSON，不要 Markdown 代码块、不要解释文字。",
      "aiGuide": {
        "contract": {
          "format": "musicwave-theme-plugin",
          "version": 1,
          "runtimeApiVersion": 1,
          "maxSourceChars": 20000,
          "file": "单个 .mwtheme 文件；整份文件可直接发给 AI 作为范例",
          "tone": "可选顶层字段：'light' | 'dark'。应用主题时自动切换明暗；URL ?tone= 与用户手动切换优先"
        },
        "useThisFile": [
          "本文件由内置预置主题「经典柱状」导出，runtime.source 是可直接参考的完整绘制实现。",
          "把本文件连同新效果需求一起发给 AI，要求保持字段结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。",
          "需要本机权威参数范围时在页面控制台调用 window.__wavePluginSchema()；它只返回 9 个主题参数，不含系统参数。",
          "AI 输出后可用「主题管理 → 导入主题」导入；导入时编译 runtime.source，失败会被拒绝。",
          "tone 写在顶层（不在 settings 里）：light 让主题默认浅色，dark 默认深色；省略则沿用当前明暗。"
        ],
        "io": {
          "init": "init(ctx) 可选；ctx = api 浅拷贝 + w/h/dpr/tone/colors/params，用于初始化 a.state。",
          "frame": "frame(f, api) 必需；f = { bands, bass, beat, dt, time, w, h, tone, colors, params, beatHit }；bands 已是归一化到 0~1 的频谱。",
          "resize": "resize(w, h, dpr, api) 可选；宿主窗口尺寸变化时调用。",
          "dispose": "dispose() 可选；卸载插件时清理。"
        },
        "allowedParams": [
          "effect",
          "layout",
          "theme",
          "style",
          "fall",
          "sensitivity",
          "contrast",
          "bars",
          "flowSpeed"
        ],
        "forbiddenParams": [
          "perf",
          "fps",
          "delay",
          "beatBoost"
        ],
        "styleTokens": {
          "bgDark": "深色模式背景，受控 CSS 值，禁止 < > ; { } / url() / javascript:",
          "bgLight": "浅色模式背景，同样受控；浅色下要保证绘制色可见。",
          "glow": "三个 0~255 的整数，逗号分隔，例如 90,120,255"
        },
        "runtimeRules": [
          "runtime.source 是字符串，内容形如 return { init(a){...}, frame(f,a){...}, resize(w,h,dpr,a){...}, dispose(){} };",
          "只能用 a.ctx 画 Canvas 2D；a.state 是插件私有状态；a.params 是当前主题参数值。",
          "不要操作 DOM、不要读写 localStorage、不要 fetch/WebSocket、不要 setTimeout/requestAnimationFrame。",
          "单帧尽量控制在 40ms 内；连续 3 帧超时会被宿主自动卸载。"
        ],
        "outputChecklist": [
          "JSON 可被 JSON.parse 解析，字段名严格按本文件。",
          "format=musicwave-theme-plugin、version=1、runtime.apiVersion=1。",
          "id 只含字母数字、- 或 _；name 和 description 简明。",
          "params/settings 只含 9 个主题参数中的键，可缺省但不能越界。",
          "style.glow 是 r,g,b；bgDark/bgLight 不含危险字符。",
          "runtime.source 含 frame()，且不含任何禁用全局名。",
          "tone 若出现只能是 light/dark 且必须放在顶层；不能塞进 settings。",
          "settings.theme / params.theme.default 必须是 window.__wavePluginSchema().theme.values 之一（含 flow / rhythm）。"
        ],
        "paletteValues": [
          "neon 霓虹 / mint 薄荷 / peach 蜜桃 / lemon 柠檬 / sky 天空 / lavender 薰衣草 / matcha 抹茶：7 套静态固定色",
          "flow 流光变换：按时间在这 7 套之间闭环渐变，flowSpeed 控制速度",
          "rhythm 节奏变换：根据节奏即时切换配色，无过渡、无声静止；不使用 flowSpeed",
          "custom 自定义配色：读 palette.c0/c1/c2/glow 四个颜色"
        ]
      },
      "params": {
        "effect": {
          "type": "enum",
          "label": "效果",
          "default": "bars"
        },
        "layout": {
          "type": "enum",
          "label": "分布",
          "default": "bell"
        },
        "theme": {
          "type": "enum",
          "label": "配色",
          "default": "flow",
          "values": [
            "neon",
            "mint",
            "peach",
            "lemon",
            "sky",
            "lavender",
            "matcha",
            "flow",
            "rhythm",
            "custom"
          ]
        },
        "style": {
          "type": "number",
          "label": "律动",
          "min": 0,
          "max": 70,
          "step": 1,
          "default": "10"
        },
        "fall": {
          "type": "number",
          "label": "回落",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "10"
        },
        "sensitivity": {
          "type": "number",
          "label": "灵敏度",
          "min": 0.5,
          "max": 2.5,
          "step": 0.1,
          "default": "0.8"
        },
        "contrast": {
          "type": "number",
          "label": "对比度",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "65"
        },
        "bars": {
          "type": "number",
          "label": "柱数",
          "min": 16,
          "max": 128,
          "step": 4,
          "default": "100"
        },
        "flowSpeed": {
          "type": "number",
          "label": "流光速度",
          "min": 5,
          "max": 100,
          "step": 1,
          "default": "40"
        }
      },
      "settings": {
        "effect": "bars",
        "layout": "bell",
        "theme": "flow",
        "style": "10",
        "fall": "10",
        "sensitivity": "0.8",
        "contrast": "65",
        "bars": "100",
        "flowSpeed": "40"
      },
      "palette": {
        "c0": "#ff5ac8",
        "c1": "#8b6bff",
        "c2": "#25d7f5",
        "glow": "#7f82ff"
      },
      "style": {
        "bgDark": "radial-gradient(1100px 520px at 50% 115%,rgba(64,86,220,.28),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(0,184,217,.14),transparent 70%),linear-gradient(160deg,#11152a 0%,#0b0e1c 60%,#080a14 100%)",
        "bgLight": "radial-gradient(1100px 520px at 50% 115%,rgba(255,120,210,.16),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(70,200,255,.16),transparent 70%),linear-gradient(160deg,#fdf7ff 0%,#f4f1ff 60%,#ecf7ff 100%)",
        "glow": "90,120,255"
      },
      "runtime": {
        "apiVersion": 1,
        "source": "let cached={};\nfunction grad(a,f){\n  const key=f.w+'x'+f.h+'|'+f.colors.join(',')+'|'+f.params.effect;\n  if(cached.key===key)return cached;\n  const mirror=f.params.effect==='floor';\n  const base=mirror?f.h*0.58:f.h*0.80, maxH=mirror?f.h*0.46:f.h*0.62;\n  const gr=a.ctx.createLinearGradient(0,base-maxH,0,base), C=f.colors;\n  gr.addColorStop(0,C[0]);gr.addColorStop(.45,C[1]||C[0]);gr.addColorStop(1,C[2]||C[0]);\n  cached={key,gr,base,maxH};return cached;\n}\nreturn {\n  init(a){ a.state.peaks=new Float32Array(128); },\n  resize(w,h,dpr,a){ cached.key=''; if(a.state.peaks)a.state.peaks.fill(0); },\n  frame(f,a){\n    const c=a.ctx, D=grad(a,f), base=D.base, maxH=D.maxH, N=f.bands.length;\n    const mirror=f.params.effect==='floor';\n    const stepX=f.w/N, bw=Math.max(2,stepX*0.62), room=Math.max(4,f.h-base-8);\n    const kick=1+f.beat*0.12, st=f.params.style||10, fr=Math.min(3,f.dt/16.67);\n    const pkAtk=Math.min(1,(0.05+st*0.35)*1.5*fr);\n    c.fillStyle=D.gr;\n    for(let i=0;i<N;i++){\n      const val=f.bands[i], h=Math.max(3,val*maxH*kick);\n      const x=i*stepX+(stepX-bw)/2, y0=base-h;\n      c.globalAlpha=0.95; a.roundRect(x,y0,bw,h,bw/2); c.fill();\n      if(mirror){\n        const rh=Math.min(h*0.62,room);\n        c.globalAlpha=0.26; a.roundRect(x,base+3,bw,rh*0.6,bw/2); c.fill();\n        c.globalAlpha=0.10; a.roundRect(x,base+3+rh*0.6,bw,rh*0.4,bw/2); c.fill();\n      }else{\n        c.globalAlpha=0.16; a.roundRect(x,base+5,bw,Math.min(h*0.38,room),bw/2); c.fill();\n      }\n      const pk=a.state.peaks[i]||0;\n      a.state.peaks[i]=val>pk?pk+(val-pk)*pkAtk:pk*Math.pow(0.985-st*0.18,fr);\n      c.globalAlpha=0.75; c.fillStyle='#ffffff';\n      c.fillRect(x,base-Math.max(a.state.peaks[i]*maxH,3)-3,bw,2);\n      c.fillStyle=D.gr;\n    }\n    if(mirror){ c.globalAlpha=0.32; c.fillStyle=f.colors[1]||'#fff'; c.fillRect(0,base,f.w,1); }\n    c.globalAlpha=1;\n  },\n  dispose(){}\n};"
      }
    }],
    ['预置主题-镜面地板.mwtheme', {
      "format": "musicwave-theme-plugin",
      "version": 1,
      "tone": "dark",
      "id": "preset-floor",
      "name": "镜面地板",
      "description": "内置预置主题「镜面地板」导出的插件版：完整移植原效果绘制逻辑，可直接导入使用，也可整份文件交给 AI 作为新插件的生成模板。",
      "aiPrompt": "你是 MusicWaves 主题插件生成器。请严格参照本 JSON 生成一个全新的单文件插件：保留 format/version/aiPrompt/aiGuide 结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。本文件是从内置预置效果「镜面地板」导出的完整实现，runtime.source 已演示如何用 Canvas 2D 复现一个效果（含私有状态 a.state、渐变缓存、峰值/粒子缓冲等）。生成的 source 必须是返回 { init, frame, resize, dispose } 的 JS 源码字符串（≤20000 字符），只能用 a.ctx / a.state / a.params 与 api 暴露的 clamp/lerp/roundRect，禁止访问 window/document/网络/定时器/eval/Function/constructor/globalThis 等。params/settings 只能声明现有 9 个主题参数：effect/layout/theme/style/fall/sensitivity/contrast/bars/flowSpeed；禁止 perf/fps/delay/beatBoost 等系统参数，也不要自造新参数。style 只允许 bgDark/bgLight/glow，glow 必须是 r,g,b。可选顶层字段 tone 只能是 light 或 dark，用于指定主题自带明暗；不能写进 settings（settings 只收 9 个主题参数）。配色 settings.theme / params.theme.default 可取 neon/mint/peach/lemon/sky/lavender/matcha/flow(流光变换：按时间闭环渐变)/rhythm(节奏变换：根据节奏即时切换配色，不用 flowSpeed)/custom(自定义配色)。最终只输出合法 JSON，不要 Markdown 代码块、不要解释文字。",
      "aiGuide": {
        "contract": {
          "format": "musicwave-theme-plugin",
          "version": 1,
          "runtimeApiVersion": 1,
          "maxSourceChars": 20000,
          "file": "单个 .mwtheme 文件；整份文件可直接发给 AI 作为范例",
          "tone": "可选顶层字段：'light' | 'dark'。应用主题时自动切换明暗；URL ?tone= 与用户手动切换优先"
        },
        "useThisFile": [
          "本文件由内置预置主题「镜面地板」导出，runtime.source 是可直接参考的完整绘制实现。",
          "把本文件连同新效果需求一起发给 AI，要求保持字段结构，只改 id/name/tone/description/params/settings/palette/style/runtime.source。",
          "需要本机权威参数范围时在页面控制台调用 window.__wavePluginSchema()；它只返回 9 个主题参数，不含系统参数。",
          "AI 输出后可用「主题管理 → 导入主题」导入；导入时编译 runtime.source，失败会被拒绝。",
          "tone 写在顶层（不在 settings 里）：light 让主题默认浅色，dark 默认深色；省略则沿用当前明暗。"
        ],
        "io": {
          "init": "init(ctx) 可选；ctx = api 浅拷贝 + w/h/dpr/tone/colors/params，用于初始化 a.state。",
          "frame": "frame(f, api) 必需；f = { bands, bass, beat, dt, time, w, h, tone, colors, params, beatHit }；bands 已是归一化到 0~1 的频谱。",
          "resize": "resize(w, h, dpr, api) 可选；宿主窗口尺寸变化时调用。",
          "dispose": "dispose() 可选；卸载插件时清理。"
        },
        "allowedParams": [
          "effect",
          "layout",
          "theme",
          "style",
          "fall",
          "sensitivity",
          "contrast",
          "bars",
          "flowSpeed"
        ],
        "forbiddenParams": [
          "perf",
          "fps",
          "delay",
          "beatBoost"
        ],
        "styleTokens": {
          "bgDark": "深色模式背景，受控 CSS 值，禁止 < > ; { } / url() / javascript:",
          "bgLight": "浅色模式背景，同样受控；浅色下要保证绘制色可见。",
          "glow": "三个 0~255 的整数，逗号分隔，例如 90,120,255"
        },
        "runtimeRules": [
          "runtime.source 是字符串，内容形如 return { init(a){...}, frame(f,a){...}, resize(w,h,dpr,a){...}, dispose(){} };",
          "只能用 a.ctx 画 Canvas 2D；a.state 是插件私有状态；a.params 是当前主题参数值。",
          "不要操作 DOM、不要读写 localStorage、不要 fetch/WebSocket、不要 setTimeout/requestAnimationFrame。",
          "单帧尽量控制在 40ms 内；连续 3 帧超时会被宿主自动卸载。"
        ],
        "outputChecklist": [
          "JSON 可被 JSON.parse 解析，字段名严格按本文件。",
          "format=musicwave-theme-plugin、version=1、runtime.apiVersion=1。",
          "id 只含字母数字、- 或 _；name 和 description 简明。",
          "params/settings 只含 9 个主题参数中的键，可缺省但不能越界。",
          "style.glow 是 r,g,b；bgDark/bgLight 不含危险字符。",
          "runtime.source 含 frame()，且不含任何禁用全局名。",
          "tone 若出现只能是 light/dark 且必须放在顶层；不能塞进 settings。",
          "settings.theme / params.theme.default 必须是 window.__wavePluginSchema().theme.values 之一（含 flow / rhythm）。"
        ],
        "paletteValues": [
          "neon 霓虹 / mint 薄荷 / peach 蜜桃 / lemon 柠檬 / sky 天空 / lavender 薰衣草 / matcha 抹茶：7 套静态固定色",
          "flow 流光变换：按时间在这 7 套之间闭环渐变，flowSpeed 控制速度",
          "rhythm 节奏变换：根据节奏即时切换配色，无过渡、无声静止；不使用 flowSpeed",
          "custom 自定义配色：读 palette.c0/c1/c2/glow 四个颜色"
        ]
      },
      "params": {
        "effect": {
          "type": "enum",
          "label": "效果",
          "default": "floor"
        },
        "layout": {
          "type": "enum",
          "label": "分布",
          "default": "bell"
        },
        "theme": {
          "type": "enum",
          "label": "配色",
          "default": "flow",
          "values": [
            "neon",
            "mint",
            "peach",
            "lemon",
            "sky",
            "lavender",
            "matcha",
            "flow",
            "rhythm",
            "custom"
          ]
        },
        "style": {
          "type": "number",
          "label": "律动",
          "min": 0,
          "max": 70,
          "step": 1,
          "default": "10"
        },
        "fall": {
          "type": "number",
          "label": "回落",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "10"
        },
        "sensitivity": {
          "type": "number",
          "label": "灵敏度",
          "min": 0.5,
          "max": 2.5,
          "step": 0.1,
          "default": "0.8"
        },
        "contrast": {
          "type": "number",
          "label": "对比度",
          "min": 0,
          "max": 100,
          "step": 5,
          "default": "65"
        },
        "bars": {
          "type": "number",
          "label": "柱数",
          "min": 16,
          "max": 128,
          "step": 4,
          "default": "100"
        },
        "flowSpeed": {
          "type": "number",
          "label": "流光速度",
          "min": 5,
          "max": 100,
          "step": 1,
          "default": "40"
        }
      },
      "settings": {
        "effect": "floor",
        "layout": "bell",
        "theme": "flow",
        "style": "10",
        "fall": "10",
        "sensitivity": "0.8",
        "contrast": "65",
        "bars": "100",
        "flowSpeed": "40"
      },
      "palette": {
        "c0": "#c3aed6",
        "c1": "#a7a1e6",
        "c2": "#e0c3fc",
        "glow": "#b09ae8"
      },
      "style": {
        "bgDark": "radial-gradient(1100px 520px at 50% 115%,rgba(150,120,230,.24),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(200,170,255,.10),transparent 70%),linear-gradient(160deg,#1b1630 0%,#120e20 60%,#0a0813 100%)",
        "bgLight": "radial-gradient(1100px 520px at 50% 115%,rgba(165,140,240,.18),transparent 70%),radial-gradient(700px 380px at 15% -10%,rgba(210,185,255,.18),transparent 70%),linear-gradient(160deg,#faf8ff 0%,#f3efff 60%,#ebe5ff 100%)",
        "glow": "170,140,240"
      },
      "runtime": {
        "apiVersion": 1,
        "source": "let cached={};\nfunction grad(a,f){\n  const key=f.w+'x'+f.h+'|'+f.colors.join(',')+'|'+f.params.effect;\n  if(cached.key===key)return cached;\n  const mirror=f.params.effect==='floor';\n  const base=mirror?f.h*0.58:f.h*0.80, maxH=mirror?f.h*0.46:f.h*0.62;\n  const gr=a.ctx.createLinearGradient(0,base-maxH,0,base), C=f.colors;\n  gr.addColorStop(0,C[0]);gr.addColorStop(.45,C[1]||C[0]);gr.addColorStop(1,C[2]||C[0]);\n  cached={key,gr,base,maxH};return cached;\n}\nreturn {\n  init(a){ a.state.peaks=new Float32Array(128); },\n  resize(w,h,dpr,a){ cached.key=''; if(a.state.peaks)a.state.peaks.fill(0); },\n  frame(f,a){\n    const c=a.ctx, D=grad(a,f), base=D.base, maxH=D.maxH, N=f.bands.length;\n    const mirror=f.params.effect==='floor';\n    const stepX=f.w/N, bw=Math.max(2,stepX*0.62), room=Math.max(4,f.h-base-8);\n    const kick=1+f.beat*0.12, st=f.params.style||10, fr=Math.min(3,f.dt/16.67);\n    const pkAtk=Math.min(1,(0.05+st*0.35)*1.5*fr);\n    c.fillStyle=D.gr;\n    for(let i=0;i<N;i++){\n      const val=f.bands[i], h=Math.max(3,val*maxH*kick);\n      const x=i*stepX+(stepX-bw)/2, y0=base-h;\n      c.globalAlpha=0.95; a.roundRect(x,y0,bw,h,bw/2); c.fill();\n      if(mirror){\n        const rh=Math.min(h*0.62,room);\n        c.globalAlpha=0.26; a.roundRect(x,base+3,bw,rh*0.6,bw/2); c.fill();\n        c.globalAlpha=0.10; a.roundRect(x,base+3+rh*0.6,bw,rh*0.4,bw/2); c.fill();\n      }else{\n        c.globalAlpha=0.16; a.roundRect(x,base+5,bw,Math.min(h*0.38,room),bw/2); c.fill();\n      }\n      const pk=a.state.peaks[i]||0;\n      a.state.peaks[i]=val>pk?pk+(val-pk)*pkAtk:pk*Math.pow(0.985-st*0.18,fr);\n      c.globalAlpha=0.75; c.fillStyle='#ffffff';\n      c.fillRect(x,base-Math.max(a.state.peaks[i]*maxH,3)-3,bw,2);\n      c.fillStyle=D.gr;\n    }\n    if(mirror){ c.globalAlpha=0.32; c.fillStyle=f.colors[1]||'#fff'; c.fillRect(0,base,f.w,1); }\n    c.globalAlpha=1;\n  },\n  dispose(){}\n};"
      }
    }],
  ];

  let themes = [];          // [{ key, file, scope:'builtin', name, tone, settings, palette, plugin }]
  let themeBaseKey = '';    // 当前真正加载的插件主题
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

  // ---- 主题下拉：内嵌预置主题 + 「自定义」 ----
  function syncThemePresetOptions(){
    const sel = $('themePreset'); if (!sel) return;
    const keep = sel.value;
    const opts = themes.map(t => [t.key, themeLabel(t), t.name]).concat([['custom', '自定义', '']]);
    sel.textContent = '';
    opts.forEach(o => {
      const op = document.createElement('option');
      op.value = o[0]; op.textContent = o[1];
      if (o[2] && o[2] !== o[1]) op.title = o[2];
      sel.appendChild(op);
    });
    if (opts.some(o => o[0] === keep)) sel.value = keep;
    else if (themeByKey(themeBaseKey)) sel.value = themeBaseKey;
    else sel.value = 'custom';
    if (sel.__cselTrig) cselSync(sel);
  }

  // ---- 载入内嵌的预置主题（与桌面同一套插件校验）----
  function safePlugin(raw){
    try { return sanitizePlugin(raw); } catch(e){ return null; }
  }
  function loadBuiltinThemes(){
    themes = BUILTIN_THEMES.map(function(item){
      const plugin = safePlugin(item[1]);
      if (!plugin) return null;      // 内嵌定义由构建时保证合法，真坏了就跳过而不是白屏
      const name = plugin.name || item[0].replace(THEME_FILE_RE, '');
      return {
        key:'b:' + item[0], file:item[0], scope:'builtin',
        name, label:themeDisplayName(name),
        tone:plugin.tone || '',
        settings:plugin.settings || {},
        palette:plugin.palette,
        plugin:plugin
      };
    }).filter(Boolean);
    return themes.length;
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
    resize(); rebuildLayout();
    $('fpsValue').textContent = $('fps').value;
    $('barValue').textContent = $('bars').value;
    $('beatValue').textContent = $('beatBoost').value;
    customReady = true;
    setPresetValue(presetValue || t.key, true);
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
  // ---------- 主题参数 / 系统参数：固定顺序搬入两个弹窗（无编辑模式） ----------
  // 主题参数 = 分布 / 配色(含换色速度) / 律动 / 回落 / 灵敏度 / 对比度 / 柱数；
  // 系统参数 = 深浅色 / 性能 / 帧率 / 延迟；鼓点强化不显示，内部固定 100。
  // 「效果」不在其中：画什么由主题下拉（内嵌的 7 份预置主题）决定。
  const THEME_PARAMS = ['layout','theme','style','fall','sensitivity','contrast','bars'];
  const SYSTEM_PARAMS = ['tone','perf','fps','delay'];
  const PARAM_LABELS = {
    layout:'分布', perf:'性能', style:'律动', fall:'回落', sensitivity:'灵敏度', contrast:'对比度',
    theme:'配色', effect:'效果', fps:'帧率', bars:'柱数', delay:'延迟', tone:'深浅色'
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
    ;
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
    } else if (p.classList.contains('show')){
      p.classList.add('closing');
      sysCloseTimer = setTimeout(() => { p.classList.remove('show', 'closing'); }, PANEL_ANIM_MS);
    }
    syncMask();
  }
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

  // ---------- 初始化 ----------
  const params = new URLSearchParams(location.search);
  if (params.has('fps')){ $('fps').value = Math.max(30, Math.min(parseFloat($('fps').max), +params.get('fps') || 165)); }
  if (params.has('style')) $('style').value = Math.max(0, Math.min(parseFloat($('style').max), +params.get('style') || 0));
  if (params.has('fall')) $('fall').value = sanitizeValue('fall', params.get('fall'));
  if (params.has('bars')) $('bars').value = Math.max(16, Math.min(128, +params.get('bars') || 100));
  if (params.has('theme') && (THEMES[params.get('theme')] || params.get('theme') === 'custom')){ $('theme').value = params.get('theme'); syncThemeRow(); }
  if (params.has('flowSpeed')) $('flowSpeed').value = sanitizeValue('flowSpeed', params.get('flowSpeed'));
  if (params.has('layout')) $('layout').value = sanitizeValue('layout', params.get('layout'));
  if (params.has('beat')) $('beatBoost').value = sanitizeValue('beatBoost', params.get('beat'));
  if (params.has('contrast')) $('contrast').value = sanitizeValue('contrast', params.get('contrast'));
  // ?themeFile=文件名/主题名：临时指定这次显示哪个主题文件（?theme= 仍是配色）
  const urlTheme = params.get('themeFile') || '';

  // ---------- 显示区域移动 ----------
  // 以窗口中心为原点：(0,0)=可视化层居中，偏移量只写 localStorage（不进 URL、不进后端、
  // 也不混进 wave-settings）。只平移 #viz / .glow，控制条 / 面板 / 播放条 / 背景原地不动。
  // 手势：桌面按住画面即可拖（4px 阈值）；触屏长按 600ms 后进入拖动，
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
    // demo 的控制条是 .demo-bar（有实体的 grid 盒子），网格空隙按下去 target 是它本身；
    // 所以用「排除交互控件」而不是「只认 canvas」：画布 / glow / stage / 网格空隙都算画面空白。
    return !t.closest('.glass,.btn-row,.add-btn,.demo-home,.source-switch,.panel,.panel-mask,.modal-mask,.csel-pop,.theme-toast,.reveal-btn,.sysbar,.player,.notice,.view-hud,.demo-tip,button,input,select,a');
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
  // 不再画右侧细轨道：手指按在控制区之外的画面上纵向拖动，就滚动控制条本身。
  // 控制区内部仍交给原生 overflow 滚动（滑块 touch-action:pan-y），两套手势互不干扰。
  // 与上面的「长按移动画面」共用一组 touch 监听：长按激活后 gutterDrag 被清空，滚控制条让位。
  stage.addEventListener('touchstart', e => {
    gutterDrag = null;   // 任何新手势都从零开始，避免上次 touchend 丢失后残留状态继续滚
    if (paramPanelsBusy()) return;   // 面板内上下滑只滚面板自己
    if (e.touches.length !== 1) return;
    const t = e.touches[0], r = stageTop.getBoundingClientRect();
    const inCtl = t.clientX > r.left && t.clientX < r.right;
    if (!stageTop.classList.contains('hidden') && !inCtl){
      gutterDrag = { y:t.clientY, top:stageTop.scrollTop };
    }
    if (isViewBlank(e.target)) viewStart(t.clientX, t.clientY, true);
  }, {passive:true});
  stage.addEventListener('touchmove', e => {
    if (!e.touches.length) return;
    if (paramPanelsBusy()){ gutterDrag = null; return; }
    const p = viewDrag.pending;
    if (p && p.touch){
      const moved = viewMove(e.touches[0].clientX, e.touches[0].clientY);
      if (viewDrag.active){ e.preventDefault(); return; }   // 移动画面，不再滚控制条
      if (moved) return;
    }
    if (!gutterDrag) return;
    stageTop.scrollTop = gutterDrag.top + (gutterDrag.y - e.touches[0].clientY) * 1.6;
    showControls();   // 滑动期间持续续期，不会划到一半面板消失
    e.preventDefault();
  }, {passive:false});
  ['touchend','touchcancel'].forEach(t => stage.addEventListener(t, () => {
    gutterDrag = null;
    if (viewDrag.pending && viewDrag.pending.touch) viewEnd();
  }, {passive:true}));

  applyBarCount();
  syncFallLabel();
  $('fpsValue').textContent = $('fps').value;
  $('flowSpeedValue').textContent = $('flowSpeed').value;
  $('styleValue').textContent = $('style').value;
  $('sensitivityValue').textContent = Number($('sensitivity').value).toFixed(1);
  $('beatValue').textContent = $('beatBoost').value;
  $('contrastValue').textContent = $('contrast').value;
  applyTheme();
  audio.volume = parseFloat($('vol').value);
  if (audio.volume === 0) $('muteBtn').textContent = '🔇';

  // 默认载入同目录 demo.mp3：只准备播放，不自动出声
  (function loadDemoTrack(){
    const demoUrl = new URL('demo.mp3', location.href).href;
    tracks.push({ name: 'demo', url: demoUrl, demo: true });
    current = 0;
    audio.src = demoUrl;
    audio.load();
  })();

  customReady = true;   // 此后四项滑块的用户改动才写自定义快照；初始化程序化赋值不算

  // 主题是内嵌常量：同步载入后恢复上次选中的那份
  loadBuiltinThemes();
  enhanceRanges();    // 滑块轨道填充比例（--p），把蓝紫强调色换成玻璃白
  enhanceSelects();
  syncThemePresetOptions();
  renderParamPanels();
  renderList(); updatePlayerInfo(); updateEmpty();
  loop();
  if (urlTheme){
    const t = themes.find(x => x.key === urlTheme || x.file === urlTheme || x.name === urlTheme);
    if (t) applyThemeEntry(t); else restoreThemePreset();
  } else {
    restoreThemePreset();
  }
  showControls();
})();
