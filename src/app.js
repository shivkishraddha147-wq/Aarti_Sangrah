(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var S = {lang: null, mod: null, view: 'home', mode: 'dev', fs: 1, night: false, vol: 0.7, bell: false, idx: 0, pages: [], itemStart: {}, busy: false, favs: {hi: [], mr: []}, marks: {hi: {}, mr: {}}, recent: [], cur: null, jp: {}, jsnd: true, jt: 1};
  var stage = $('#stage'), book = $('#book'), app = $('#app');
  var measureLeaf = null;

  /* ---------- storage ---------- */
  try { var jj = JSON.parse(localStorage.getItem('aarti-jp-v1') || '{}'); if (jj.c && typeof jj.c === 'object') S.jp = jj.c; if (jj.s === false) S.jsnd = false; if (jj.t > 0) S.jt = jj.t; } catch (e) {}
  function saveJp() { try { localStorage.setItem('aarti-jp-v1', JSON.stringify({c: S.jp, s: S.jsnd, t: S.jt})); } catch (e) {} }
  try {
    var j = JSON.parse(localStorage.getItem('aarti-sangrah-v1') || '{}');
    if (j.mode === 'dev' || j.mode === 'rom') S.mode = j.mode;
    if (typeof j.fs === 'number' && j.fs >= 0.8 && j.fs <= 1.7) S.fs = j.fs;
    S.night = !!j.night;
    if (typeof j.vol === 'number' && j.vol >= 0 && j.vol <= 1) S.vol = j.vol;
    if (j.favs) { ['hi', 'mr'].forEach(function (l) { if (Array.isArray(j.favs[l])) S.favs[l] = j.favs[l].filter(function (x) { return typeof x === 'string'; }); }); }
    if (j.marks) { ['hi', 'mr'].forEach(function (l) { var o = j.marks[l]; if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { var v = o[k]; if (v && typeof v.t === 'string' && typeof v.bi === 'number') S.marks[l][k] = {t: v.t, bi: v.bi}; }); }); }
    if (Array.isArray(j.recent)) S.recent = j.recent.filter(function (x) { return x && typeof x.t === 'string' && (x.l === 'hi' || x.l === 'mr'); }).slice(0, 20);
  } catch (e) {}
  function save() {
    try { localStorage.setItem('aarti-sangrah-v1', JSON.stringify({lang: S.lang, mode: S.mode, fs: S.fs, night: S.night, vol: S.vol, favs: S.favs, marks: S.marks, recent: S.recent})); } catch (e) {}
  }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function tlOf(it) { return it.sa ? 'sa' : (it.tl || null); }
  function D(s, t) {
    if (!s) return '';
    if (S.mode !== 'rom') return s;
    var lang = t === true ? 'sa' : (t || S.lang);
    return s.split('\n').map(function (l) { return Translit.tx(l, lang); }).join('\n');
  }
  function B() { return BOOKS[S.lang || 'hi']; }
  function dn(n) { return String(n).replace(/\d/g, function (d) { return '०१२३४५६७८९'.charAt(d); }); }
  var MODS = [
    {id: 'aarti', cat: 'aarti', ic: '🪔', hi: 'आरती', mr: 'आरती', en: 'Aarti'},
    {id: 'chalisa', cat: 'chalisa', ic: '📿', hi: 'चालीसा', mr: 'चालीसा', en: 'Chalisa'},
    {id: 'katha', cat: 'katha', ic: '📖', hi: 'कथा', mr: 'कथा', en: 'Katha'},
    {id: 'sapt', cat: 'saptashati', ic: '🔱', hi: 'दुर्गा सप्तशती', mr: 'दुर्गा सप्तशती', en: 'Durga Saptashati'},
    {id: 'prarthana', cat: 'prarthana', ic: '🙏', hi: 'प्रार्थना · स्तोत्र', mr: 'प्रार्थना · स्तोत्र', en: 'Prarthana'},
    {id: 'jaap', cat: 'jaap', ic: '🕉️', hi: 'जाप', mr: 'जप', en: 'Jaap'},
    {id: 'sundar', cat: 'sundar', ic: '🚩', hi: 'सुंदरकांड', mr: 'सुंदरकांड', en: 'Sundarkand'},
    {id: 'manas', cat: 'manas', ic: '🏹', hi: 'रामचरितमानस', mr: 'रामचरितमानस', en: 'Ram Charit Manas'},
    {id: 'gita', cat: 'gita', ic: '☸️', hi: 'भगवद् गीता', mr: 'भगवद्गीता', en: 'Bhagwat Gita'},
    {id: 'fav', ic: '♥', hi: 'पसंदीदा', mr: 'आवडते', en: 'Favourites'},
    {id: 'recent', ic: '🕘', hi: 'हाल में पढ़े', mr: 'नुकतेच वाचलेले', en: 'Recent'}
  ];
  function modOf(id) { for (var i = 0; i < MODS.length; i++) if (MODS[i].id === id || MODS[i].cat === id) return MODS[i]; return MODS[0]; }
  function modName(m) { return m[S.lang || 'hi']; }
  function titleIdx(l) { var o = {}; BOOKS[l].items.forEach(function (it, k) { o[it.title] = k; }); return o; }
  function itemsOf(id, l) {
    var b = BOOKS[l], m = modOf(id), out = [];
    if (id === 'fav') { var ti = titleIdx(l); S.favs[l].forEach(function (t) { if (ti[t] != null) out.push(ti[t]); }); return out; }
    if (id === 'recent') { var t2 = titleIdx(l); S.recent.forEach(function (r) { if (r.l === l && t2[r.t] != null && out.length < 10) out.push(t2[r.t]); }); return out; }
    b.items.forEach(function (it, k) { if (it.cat === m.cat) out.push(k); });
    return out;
  }
  function markMod(k) { return modOf(B().items[k].cat).id; }
  function markPageIdx(modId) {
    var mk = S.marks[S.lang][modId]; if (!mk) return -1;
    var ti = titleIdx(S.lang), k = ti[mk.t], r = -1;
    if (k == null) return -1;
    for (var i = 0; i < S.pages.length; i++) { var p = S.pages[i]; if (p.kind === 'item' && p.item === k && p.bi0 <= mk.bi) r = i; }
    return r;
  }
  function isFav(k) { return S.favs[S.lang].indexOf(B().items[k].title) >= 0; }
  function subOf(it) {
    var s = it.sub || '';
    if (it.cat !== 'katha') return s;
    var n = 0; it.blocks.forEach(function (b) { if (b.t === 'h' && /अध्याय/.test(b.x)) n++; });
    s = s.replace(/\s*·?\s*(पाँच|पाच)\s*अध्याय/, '').replace(/^\s*·\s*/, '');
    return dn(n || 1) + ' अध्याय' + (s ? ' · ' + s : '');
  }


  /* ---------- jaap mala (108 rudraksh) ---------- */
  var JN = 108, JSTEP = 360 / 108;
  function jpKey(k) { return S.lang + '|' + B().items[k].title; }
  function jpCnt(k) { return S.jp[jpKey(k)] || 0; }
  var JTG = [1, 3, 5, 11, 21, 27, 54, 108], JGAP = 58;
  /* done = completed malas, cur = bead 0..108 (0 = meru, start), full = a mala has just been completed */
  function jpParts(n) { var done = Math.floor(n / JN), r = n - done * JN, full = n > 0 && r === 0; return {cur: full ? JN : r, done: done, full: full, mala: full ? done : done + 1}; }
  function LB(dv, rm) { return S.mode === 'rom' ? rm : dv; }
  function jpNum(n) { return S.mode === 'rom' ? String(n) : dn(n); }
  function jpBeadsSvg(pc, n) {
    var s = '';
    for (var i = 0; i <= JN + 1; i++) {
      var y = i * JGAP, mer = (i === 0 || i === JN + 1);
      if (mer) s += '<g class="mr" data-i="' + i + '"><circle cx="150" cy="' + y + '" r="30" class="bd sm"/><path d="M150 ' + (y + 28) + 'v26" class="tas"/><circle cx="150" cy="' + (y + 58) + '" r="4" class="bd sm"/></g>';
      else s += '<g class="bg' + (n > 0 && i <= pc.cur ? ' on' : '') + (n > 0 && i === pc.cur ? ' cu' : '') + '" data-i="' + i + '"><circle cx="150" cy="' + y + '" r="25" class="bd"/>' +
        '<path d="M135 ' + (y - 9) + 'q6 -7 12 0M153 ' + (y + 7) + 'q7 5 12 -2M138 ' + (y + 12) + 'q4 3 9 0M150 ' + (y - 18) + 'v6" class="gv"/></g>';
    }
    return s;
  }
  function jpBeadY(cur) { return 210 - cur * JGAP; }
  function jpHTML(b) {
    var n = jpCnt(b.k), pc = jpParts(n);
    var mand = '<svg class="jpmd" viewBox="0 0 300 300" aria-hidden="true">';
    for (var p = 0; p < 12; p++) mand += '<path d="M150 150C130 110 130 60 150 18C170 60 170 110 150 150Z" transform="rotate(' + (p * 30) + ' 150 150)"/>';
    mand += '<circle cx="150" cy="150" r="146"/><circle cx="150" cy="150" r="108"/><circle cx="150" cy="150" r="70"/></svg>';
    var svg = '<svg class="jps" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
      '<radialGradient id="jpRdk" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#c98a52"/><stop offset=".55" stop-color="#7a3d1c"/><stop offset="1" stop-color="#2e1407"/></radialGradient>' +
      '<radialGradient id="jpGld" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#d89a22"/><stop offset="1" stop-color="#7a4a00"/></radialGradient></defs>' +
      '<line x1="150" y1="-3000" x2="150" y2="3000" class="jpl"/>' +
      '<g class="jpb" style="transform:translateY(' + jpBeadY(pc.cur) + 'px)">' + jpBeadsSvg(pc, n) + '</g></svg>';
    return '<div class="jpw" data-k="' + b.k + '"><div class="jpd"><button class="jpt" data-jp="' + b.k + '" aria-label="Jaap">' + mand + '<span class="jpg"></span>' + svg + '</button></div>' +
      '<div class="jpcard"><div class="jpm' + (b.x.length > 22 ? ' lg' : '') + '">' + esc(b.x) + '</div>' +
      '<div class="jpbs"><button class="jpbtn" data-jpsnd="1" aria-label="Sound">' + (S.jsnd ? '🔔' : '🔕') + '</button><span class="jpk">' + LB('कुल जाप', 'Kul jaap') + ' <b>' + jpNum(n) + '</b></span>' +
      '<button class="jpbtn" data-jpundo="' + b.k + '">−१</button><button class="jpbtn" data-jpreset="' + b.k + '">' + LB('रीसेट', 'Reset') + '</button></div></div>' +
      '<div class="jpdock"><div class="jpcn"><b class="jpn">' + jpNum(pc.cur) + '</b><i class="jpo">/ ' + jpNum(JN) + '</i></div>' +
      '<div class="jpcb">' + LB('वर्तमान मोती', 'CURRENT BEAD') + ' · <span class="jpbn">' + jpNum(pc.cur) + '</span> ' + LB('/', 'of') + ' ' + jpNum(JN) + '</div>' +
      '<button class="jpmal' + (pc.full ? ' ok' : '') + '" data-jptg="1"><span class="jpr">' + jpMalaTxt(pc) + '</span></button></div></div>';
  }
  function jpMalaTxt(pc) { return LB('माला', 'MALA') + ' ' + jpNum(pc.mala) + ' / ' + jpNum(S.jt) + (pc.full ? ' ✔' : ''); }
  function jpUpdate(root, n, instant) {
    var pc = jpParts(n);
    var g = root.querySelector('.jpb');
    if (g) {
      if (instant) { g.style.transition = 'none'; }
      g.style.transform = 'translateY(' + jpBeadY(pc.cur) + 'px)';
      if (instant) { void g.getBoundingClientRect(); g.style.transition = ''; }
    }
    var bs = root.querySelectorAll('.bg'); for (var i = 0; i < bs.length; i++) { var ix = +bs[i].getAttribute('data-i'); bs[i].classList.toggle('on', ix <= pc.cur && n > 0); bs[i].classList.toggle('cu', ix === pc.cur && n > 0); }
    root.querySelector('.jpn').textContent = jpNum(pc.cur);
    root.querySelector('.jpbn').textContent = jpNum(pc.cur);
    root.querySelector('.jpr').textContent = jpMalaTxt(pc);
    root.querySelector('.jpmal').classList.toggle('ok', pc.full);
    root.querySelector('.jpk b').textContent = jpNum(n);
  }
  var jAC = null;
  function jpTick() {
    if (!S.jsnd) return;
    try {
      jAC = jAC || new (window.AudioContext || window.webkitAudioContext)();
      var o = jAC.createOscillator(), g = jAC.createGain(), t = jAC.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.06);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28 * S.vol + 0.02, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g); g.connect(jAC.destination); o.start(t); o.stop(t + 0.1);
    } catch (e) {}
  }

  function blockHTML(b) {
    switch (b.t) {
      case 'title': return '<div class="bt"><div class="orn">❖</div><h2>' + esc(b.x) + '</h2><div class="bs">' + esc(b.sub) + '</div><div class="rule"></div></div>';
      case 'h': return '<h3 class="bh">' + esc(b.x) + '</h3>';
      case 'v': return '<div class="bv">' + b.x.split('\n').map(esc).join('<br>') + '</div>';
      case 'r': return '<div class="br">' + b.x.split('\n').map(esc).join('<br>') + '</div>';
      case 'p': return '<p class="bp' + (b.c ? ' bc' : '') + '">' + esc(b.x) + '</p>';
      case 'n': return '<p class="bn">' + esc(b.x) + '</p>';
      case 'ixh': return '<h2 class="ixh">' + esc(b.x) + '</h2>';
      case 'ixc': return '<h3 class="ixc">' + esc(b.x) + '</h3>';
      case 'ixm': var mpg = markPageIdx(S.mod); return '<button class="ixm" data-gomark="1"><span class="ixmi">🔖</span><span class="ixt"><b>' + esc(b.x) + '</b><i>' + esc(b.sub) + (mpg > 0 ? ' · ' + LB('पन्ना', 'page') + ' ' + jpNum(mpg) : '') + '</i></span></button>';
      case 'jp': return jpHTML(b);
      case 'ixe': return '<button class="ix' + (b.mk ? ' mk' : '') + '" data-item="' + b.k + '"><span class="ixt"><b>' + (b.mk ? '🔖 ' : '') + esc(b.x) + '</b><i>' + esc(b.sub) + '</i></span><span class="ixn">' + (S.itemStart[b.k] != null ? S.itemStart[b.k] : '00') + '</span></button>';
    }
    return '';
  }

  /* ---------- leaf (one page) ---------- */
  function toggleHTML() {
    return '<div class="tg" role="group" aria-label="Script">' +
      '<button data-mode="dev" class="' + (S.mode === 'dev' ? 'on' : '') + '">देवनागरी</button>' +
      '<button data-mode="rom" class="' + (S.mode === 'rom' ? 'on' : '') + '">Hinglish</button></div>';
  }
  function runTitle(p) {
    if (!p) return '';
    if (p.kind === 'index') return D(modName(modOf(S.mod)));
    if (p.kind === 'item') { var it = B().items[p.item]; return D(it.title, tlOf(it)); }
    return '';
  }
  function cover() {
    var b = B(), m = modOf(S.mod);
    return '<div class="cov"><div class="cov-frame"><div class="cov-om">ॐ</div>' +
      '<div class="cov-inv">' + esc(D(b.invoke)) + '</div>' +
      '<h1>' + esc(D(modName(m))) + '</h1><div class="cov-sub">' + esc(D(b.cover)) + '</div>' +
      '<div class="cov-lang">' + esc(D(b.name)) + '</div>' +
      '<button class="cov-open" data-go="1">' + (S.mode === 'rom' ? 'Kholein' : 'खोलें') + ' ›</button>' +
      '<div class="cov-hint">' + (S.mode === 'rom' ? 'page palatne ke liye swipe karein' : 'पन्ना पलटने के लिए स्वाइप करें') + '</div></div></div>';
  }
  function leaf(i, forMeasure) {
    var el = document.createElement('section');
    el.className = 'leaf' + (forMeasure ? ' measure' : '');
    var p = forMeasure ? null : S.pages[i];
    var body = '';
    if (!forMeasure && p) {
      if (p.kind === 'cover') body = cover();
      else body = p.blocks.map(blockHTML).join('');
    }
    var fv = (p && p.kind === 'item') ? '<button class="fv' + (isFav(p.item) ? ' on' : '') + '" data-fav="' + p.item + '" aria-label="Favourite">' + (isFav(p.item) ? '♥' : '♡') + '</button>' : '';
    var bm = '';
    if (p && p.kind === 'item') { var bon = markPageIdx(markMod(p.item)) === i; bm = '<button class="fv bm' + (bon ? ' on' : '') + '" data-mark="' + i + '" aria-label="Bookmark">' + (bon ? '🔖' : '🏷') + '</button>'; }
    el.innerHTML = '<div class="p-head"><span class="p-run">' + esc(runTitle(p)) + '</span>' + bm + fv + toggleHTML() + '</div>' +
      '<div class="p-body' + (p && p.kind === 'cover' ? ' is-cover' : '') + '">' + body + '</div>' +
      '<div class="p-foot">' + (p && i > 0 ? '— ' + i + ' —' : '&nbsp;') + '</div>';
    return el;
  }

  /* ---------- pagination ---------- */
  var mb = null;
  function setBlocks(arr) { mb.innerHTML = arr.map(blockHTML).join(''); }
  function fits() { return mb.scrollHeight <= mb.clientHeight + 1; }

  function paginate(blocks, make) {
    var pages = [], cur = [];
    function flush() {
      if (!cur.length) return;
      var carry = null;
      if (cur.length > 1 && cur[cur.length - 1].t === 'h') carry = cur.pop();
      pages.push(make(cur));
      cur = carry ? [carry] : [];
    }
    function tryAdd(b) { setBlocks(cur.concat([b])); return fits(); }
    blocks.forEach(function (b) {
      if (tryAdd(b)) { cur.push(b); return; }
      var splittable = b.t === 'p' || b.t === 'v' || b.t === 'r';
      if (!splittable) { flush(); cur.push(b); return; }
      var unit = b.t === 'p' ? ' ' : '\n';
      var rest = b.x.split(unit === ' ' ? /\s+/ : '\n'), first = true;
      var guard = 0;
      while (rest.length && guard++ < 400) {
        var mk = function (arr) { return {t: b.t, x: arr.join(unit), bi: b.bi, c: b.t === 'p' && !first ? 1 : 0}; };
        if (tryAdd(mk(rest))) { cur.push(mk(rest)); rest = []; break; }
        var lo = 0, hi = rest.length - 1;
        while (lo < hi) {
          var mid = Math.ceil((lo + hi) / 2);
          if (tryAdd(mk(rest.slice(0, mid)))) lo = mid; else hi = mid - 1;
        }
        var minK = b.t === 'p' ? 6 : 1;
        if (lo < minK && cur.length) { flush(); continue; }
        if (lo < 1) lo = 1;
        cur.push(mk(rest.slice(0, lo)));
        rest = rest.slice(lo);
        first = false;
        flush();
      }
    });
    flush();
    return pages;
  }

  function rebuild(anchor) {
    if (measureLeaf) measureLeaf.remove();
    app.style.setProperty('--fs', S.fs);
    measureLeaf = leaf(0, true);
    stage.appendChild(measureLeaf);
    mb = measureLeaf.querySelector('.p-body');
    var b = B(), pages = [{kind: 'cover'}], m = modOf(S.mod), L = itemsOf(S.mod, S.lang);
    var ib = [{t: 'ixh', x: D(modName(m))}];
    var mkk = (S.mod !== 'fav' && S.mod !== 'recent') ? S.marks[S.lang][S.mod] : null;
    function ent(k) { var it = b.items[k]; return {t: 'ixe', k: k, x: D(it.title, tlOf(it)), sub: D(subOf(it), tlOf(it)), mk: !!(mkk && mkk.t === it.title)}; }
    if (mkk && titleIdx(S.lang)[mkk.t] != null && L.length) { var mit = b.items[titleIdx(S.lang)[mkk.t]]; ib.push({t: 'ixm', x: D('बुकमार्क पर जाएँ'), sub: D(mit.title, tlOf(mit))}); }
    if (!L.length) {
      var msg = S.mod === 'fav' ? 'अभी कोई पसंदीदा नहीं है। किसी भी आरती, चालीसा या कथा के पन्ने पर ♡ दबाएँ।' : S.mod === 'recent' ? 'अभी तक कुछ नहीं पढ़ा गया।' : 'इस खंड की सामग्री जल्द जोड़ी जाएगी।';
      ib.push({t: 'n', x: D(msg)});
    } else if (S.mod === 'fav') {
      ['aarti', 'chalisa', 'katha', 'saptashati', 'prarthana', 'jaap', 'sundar', 'manas', 'gita'].forEach(function (c) {
        var ks = L.filter(function (k) { return b.items[k].cat === c; });
        if (!ks.length) return;
        ib.push({t: 'ixc', x: D(modName(modOf(c)))});
        ks.forEach(function (k) { ib.push(ent(k)); });
      });
    } else { var lg = null; L.forEach(function (k) {
      var it = b.items[k];
      if (it.grp && it.grp !== lg) { lg = it.grp; ib.push({t: 'ixc', x: D(it.grp)}); }
      var e = ent(k);
      if (it.grp) e.x = D(it.title === it.grp ? 'सम्पूर्ण ' + it.grp : it.title.replace(it.grp + ' · ', ''), tlOf(it));
      ib.push(e);
    }); }
    S.itemStart = {};
    var ip = paginate(ib, function (arr) { return {kind: 'index', blocks: arr}; });
    pages = pages.concat(ip);
    L.forEach(function (k) {
      var it = b.items[k];
      var blocks = [{t: 'title', x: D(it.title, tlOf(it)), sub: D(subOf(it), tlOf(it)), bi: -1}];
      it.blocks.forEach(function (bl, bi) { blocks.push({t: bl.t, x: D(bl.x, bl.sa ? 'sa' : tlOf(it)), bi: bi}); });
      var ps = it.jp ? [{kind: 'item', item: k, blocks: [{t: 'jp', x: D(it.blocks[0].x, 'sa'), k: k, bi: 0}], bi0: 0}] : paginate(blocks, function (arr) {
        return {kind: 'item', item: k, blocks: arr, bi0: arr[0].bi};
      });
      S.itemStart[k] = pages.length;
      pages = pages.concat(ps);
    });
    S.pages = pages;
    /* the index shows page numbers: they depend only on count, heights equal, so set now */
    /* restore position */
    var idx = 0;
    if (anchor) {
      if (anchor.kind === 'item') {
        for (var i = 0; i < pages.length; i++) {
          var p = pages[i];
          if (p.kind === 'item' && p.item === anchor.item && p.bi0 <= anchor.bi) idx = i;
        }
      } else if (anchor.kind === 'index') {
        idx = Math.min(anchor.n || 1, ip.length);
      }
    }
    S.idx = idx;
    mount(leaf(idx));
    updateNav();
  }

  function anchorOf(i) {
    var p = S.pages[i];
    if (!p) return {kind: 'cover'};
    if (p.kind === 'item') return {kind: 'item', item: p.item, bi: p.bi0};
    if (p.kind === 'index') return {kind: 'index', n: i};
    return {kind: 'cover'};
  }

  /* ---------- navigation ---------- */
  function mount(el) { book.innerHTML = ''; book.className = ''; book.appendChild(el); }
  function updateNav() {
    var N = S.pages.length;
    $('#pg').textContent = S.idx === 0 ? (S.mode === 'rom' ? 'Aavaran' : 'आवरण') : S.idx + ' / ' + (N - 1);
    $('#prev').disabled = S.idx <= 0;
    $('#next').disabled = S.idx >= N - 1;
    var p = S.pages[S.idx];
    if (p && p.kind === 'item') noteRecent(p.item);
    document.documentElement.lang = S.lang || 'hi';
  }
  function noteRecent(k) {
    var t = B().items[k].title, key = S.lang + '|' + t;
    if (S.cur === key) return;
    S.cur = key;
    S.recent = S.recent.filter(function (r) { return !(r.l === S.lang && r.t === t); });
    S.recent.unshift({l: S.lang, t: t});
    S.recent = S.recent.slice(0, 20);
    save();
  }

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function tween(from, to, ms, step, done) {
    var t0 = null;
    function f(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / ms);
      step(from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(f); else done();
    }
    requestAnimationFrame(f);
  }
  function setup(dir) {
    var t = S.idx + dir;
    var under = leaf(dir > 0 ? t : S.idx), top = leaf(dir > 0 ? S.idx : t);
    under.classList.add('under'); top.classList.add('top');
    book.innerHTML = ''; book.className = 'turning';
    book.appendChild(under); book.appendChild(top);
    return {dir: dir, under: under, top: top, t: t};
  }
  function apply(g, p) {
    g.top.style.transform = 'rotateY(' + (-p * 105) + 'deg)';
    g.top.style.setProperty('--sh', (p * 0.55).toFixed(3));
    g.under.style.setProperty('--us', ((1 - p) * 0.45).toFixed(3));
  }
  function finish(t) {
    S.idx = t; S.busy = false; mount(leaf(t)); updateNav();
  }
  function turn(dir) {
    var t = S.idx + dir;
    if (S.busy || t < 0 || t >= S.pages.length) return;
    S.busy = true;
    var g = setup(dir);
    var a = dir > 0 ? 0 : 1, z = dir > 0 ? 1 : 0;
    apply(g, a);
    tween(a, z, 460, function (p) { apply(g, p); }, function () { finish(t); });
  }
  function goTo(i) {
    if (S.busy || i === S.idx || i < 0 || i >= S.pages.length) return;
    if (Math.abs(i - S.idx) === 1) { turn(i - S.idx); return; }
    S.idx = i; mount(leaf(i)); updateNav();
    try { book.animate([{opacity: 0}, {opacity: 1}], {duration: 220}); } catch (e) {}
  }



  /* ---------- views: home (language) / menu (modules) / book ---------- */
  function tileCount(m) { return itemsOf(m.id, S.lang).length; }
  function isStandalone() { try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { return false; } }
  var dip = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dip = e; });
  window.addEventListener('appinstalled', function () { dip = null; var b = document.querySelector('.instb'); if (b) b.style.display = 'none'; });
  function doInstall() {
    var n = $('#instn'); if (!n) return;
    if (dip) { dip.prompt(); try { dip.userChoice.then(function () { dip = null; }); } catch (e) {} return; }
    var ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/i.test(ua), framed = false;
    try { framed = window.top !== window.self; } catch (e) { framed = true; }
    var m;
    if (framed) m = 'इंस्टॉल के लिए इस ऐप का सीधा लिंक Chrome (Android) या Safari (iPhone) में खोलें, फिर यही बटन दबाएँ।';
    else if (ios) m = 'iPhone: Safari में नीचे Share (⬆︎) दबाएँ → "Add to Home Screen" चुनें।';
    else m = 'Android: Chrome में ऊपर ⋮ मेन्यू → "Install app" या "Add to Home screen" चुनें।';
    n.textContent = m;
  }
  function renderHome() {
    var h = $('#home');
    function tile(l, nm, en) {
      var f = S.favs[l].length;
      return '<button class="tile big" data-pick="' + l + '"><b>' + nm + '</b><i>' + en + '</i>' + (f ? '<span class="tc">♥ ' + dn(f) + '</span>' : '') + '</button>';
    }
    h.innerHTML = '<div class="hm"><div class="hm-om">ॐ</div><div class="hm-inv">श्री गणेशाय नमः</div><h1>आरती संग्रह</h1>' +
      '<div class="hm-sub">भाषा चुनें · Bhasha chunein</div>' + tile('hi', 'हिन्दी', 'Hindi') + tile('mr', 'मराठी', 'Marathi') + (isStandalone() ? '' : '<button class="instb" data-install="1">📲 ऐप इंस्टॉल करें · Install app</button>') + '<div class="instn" id="instn"></div></div>';
  }
  function renderMenu() {
    var h = $('#menu'), html = '<div class="mn-h">' + (S.lang === 'hi' ? 'हिन्दी' : 'मराठी') + '</div><div class="grid">';
    var order = ['fav', 'recent', 'aarti', 'chalisa', 'katha', 'sapt', 'prarthana', 'jaap', 'sundar', 'manas', 'gita'];
    order.forEach(function (id) {
      var m = modOf(id), n = tileCount(m), soon = !n && id !== 'fav' && id !== 'recent';
      html += '<button class="tile' + (id === 'fav' || id === 'recent' ? ' half' : '') + (soon ? ' soon' : '') + '" data-mod="' + id + '"><span class="ti">' + m.ic + '</span><b>' + esc(modName(m)) + '</b><i>' + esc(m.en) + '</i><span class="tc">' + (soon ? 'जल्द आ रहा है' : dn(n) + (S.marks[S.lang][id] ? ' · 🔖' : '')) + '</span></button>';
    });
    h.innerHTML = html + '</div>';
  }
  function showView(v, init) {
    S.view = v;
    app.setAttribute('data-view', v);
    if (v === 'home') renderHome();
    else if (v === 'menu') renderMenu();
    var m = v === 'book' ? modName(modOf(S.mod)) : v === 'menu' ? (S.lang === 'hi' ? 'हिन्दी' : 'मराठी') : 'आरती संग्रह';
    $('.bar .ttl').textContent = v === 'book' ? (S.lang === 'hi' ? 'हिन्दी · ' : 'मराठी · ') + m : m;
    if (!init) { try { history.pushState({v: v}, ''); } catch (e) {} }
  }
  function openAtMark() {
    var mk = S.marks[S.lang][S.mod], ti = titleIdx(S.lang);
    if (mk && ti[mk.t] != null && S.mod !== 'fav' && S.mod !== 'recent') {
      rebuild({kind: 'item', item: ti[mk.t], bi: mk.bi});
      toast(S.mode === 'rom' ? 'Bookmark par pahunche 🔖' : 'बुकमार्क वाले पन्ने पर 🔖');
    } else rebuild({kind: 'cover'});
  }
  function goBack() {
    if (S.view === 'book') showView('menu');
    else if (S.view === 'menu') showView('home');
  }
  try { history.replaceState({v: 'home'}, ''); window.addEventListener('popstate', function () { if (S.view !== 'home') { var v = S.view; S.view = v; if (v === 'book') showView('menu', true); else showView('home', true); } }); } catch (e) {}

  /* ---------- ghanti (temple bell) ---------- */
  /*BELL_START*/
  function makeBellURL() {
    var sr = 22050, dur = 6.4, n = Math.floor(sr * dur), buf = new Float32Array(n);
    var parts = [[1, 1.0, 1.4], [2.01, 0.55, 0.9], [2.76, 0.45, 0.6], [4.07, 0.3, 0.4], [5.4, 0.2, 0.25], [6.9, 0.12, 0.15]];
    var strikes = [0, 0.55, 1.15, 1.65, 2.25, 2.8, 3.4, 3.95, 4.55, 5.1], base = [1180, 1255];
    strikes.forEach(function (t0, k) {
      var f0 = base[k % 2], amp = 0.8 + ((k * 37) % 20) / 100, start = Math.floor(t0 * sr), len = Math.floor(3.5 * sr);
      for (var i = 0; i < len; i++) {
        var t = i / sr, s = 0;
        for (var q = 0; q < parts.length; q++) s += parts[q][1] * Math.exp(-t / parts[q][2]) * Math.sin(2 * Math.PI * f0 * parts[q][0] * t);
        if (t < 0.004) s += (Math.random() * 2 - 1) * 0.5 * (1 - t / 0.004);
        buf[(start + i) % n] += amp * s * (t < 0.002 ? t / 0.002 : 1);
      }
    });
    var peak = 0, i2;
    for (i2 = 0; i2 < n; i2++) if (Math.abs(buf[i2]) > peak) peak = Math.abs(buf[i2]);
    var g = 0.85 / (peak || 1), bytes = new ArrayBuffer(44 + n * 2), v = new DataView(bytes);
    function ws(o, str) { for (var z = 0; z < str.length; z++) v.setUint8(o + z, str.charCodeAt(z)); }
    ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, n * 2, true);
    for (i2 = 0; i2 < n; i2++) v.setInt16(44 + i2 * 2, Math.max(-1, Math.min(1, buf[i2] * g)) * 32767, true);
    return {url: URL.createObjectURL(new Blob([bytes], {type: 'audio/wav'})), samples: buf, gain: g};
  }
  /*BELL_END*/
  var bellAudio = null, toastT = null;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function bellUI() {
    var b = $('#bell'); b.classList.toggle('on', S.bell); b.setAttribute('aria-pressed', S.bell ? 'true' : 'false');
    $('#vol').style.visibility = S.bell ? 'visible' : 'hidden';
  }
  function bellSet(on) {
    if (!on) {
      S.bell = false;
      if (bellAudio) { try { bellAudio.pause(); } catch (e) {} }
      bellUI(); return;
    }
    try {
      if (!bellAudio) {
        bellAudio = new Audio(makeBellURL().url);
        bellAudio.loop = true;
        bellAudio.preload = 'auto';
        bellAudio.addEventListener('pause', function () { if (S.bell) { S.bell = false; bellUI(); } });
        try {
          if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({title: 'घंटी · Ghanti', artist: 'आरती संग्रह'});
            navigator.mediaSession.setActionHandler('pause', function () { bellSet(false); });
            navigator.mediaSession.setActionHandler('play', function () { bellSet(true); });
          }
        } catch (e2) {}
      }
      bellAudio.volume = S.vol;
      var pr = bellAudio.play();
      S.bell = true; bellUI();
      if (pr && pr.catch) pr.catch(function () { S.bell = false; bellUI(); toast(S.mode === 'rom' ? 'Ghanti nahi baj saki. Dobara dabayein.' : 'घंटी नहीं बज सकी। फिर से दबाएँ।'); });
    } catch (e) { S.bell = false; bellUI(); toast('Audio support nahi mila'); }
  }
  $('#vol').value = S.vol;
  $('#vol').addEventListener('input', function (e) { S.vol = +e.target.value; if (bellAudio) bellAudio.volume = S.vol; save(); });
  window.__makeBell = makeBellURL;

  /* ---------- gestures ---------- */
  var gs = null;
  stage.addEventListener('pointerdown', function (e) {
    if (S.busy || e.button > 0) return;
    gs = {x: e.clientX, y: e.clientY, t: e.timeStamp, drag: null, id: e.pointerId, tgt: e.target};
  });
  stage.addEventListener('pointermove', function (e) {
    if (!gs) return;
    var dx = e.clientX - gs.x, dy = e.clientY - gs.y, W = stage.clientWidth;
    if (!gs.drag) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        var dir = dx < 0 ? 1 : -1, t = S.idx + dir;
        if (t < 0 || t >= S.pages.length) return;
        gs.drag = setup(dir); gs.drag.prog = 0;
        try { stage.setPointerCapture(gs.id); } catch (er) {}
        S.busy = true;
      } else return;
    }
    var g = gs.drag, mv = g.dir > 0 ? -dx : dx;
    var prog = Math.max(0, Math.min(1, mv / (W * 0.85)));
    g.prog = prog;
    apply(g, g.dir > 0 ? prog : 1 - prog);
    e.preventDefault();
  });
  function endDrag(e, cancel) {
    if (!gs) return;
    var g = gs.drag, dt = Math.max(1, e.timeStamp - gs.t), dx = e.clientX - gs.x;
    var tgt = gs.tgt;
    gs = null;
    if (g) {
      var fast = Math.abs(dx) / dt > 0.5 && g.prog > 0.07;
      var done = !cancel && (g.prog > 0.3 || fast);
      var cur = g.dir > 0 ? g.prog : 1 - g.prog;
      var target = done ? (g.dir > 0 ? 1 : 0) : (g.dir > 0 ? 0 : 1);
      tween(cur, target, 280, function (p) { apply(g, p); }, function () { done ? finish(g.t) : (S.busy = false, mount(leaf(S.idx))); });
      return;
    }
    if (cancel || Math.abs(dx) > 8) return;
    if (tgt && tgt.closest && tgt.closest('button,a')) return;
    var r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (x > 0.72) turn(1); else if (x < 0.28) turn(-1);
  }
  stage.addEventListener('pointerup', function (e) { endDrag(e, false); });
  stage.addEventListener('pointercancel', function (e) { endDrag(e, true); });

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button') : null;
    if (!t) return;
    if (t.hasAttribute('data-mode')) {
      var m = t.getAttribute('data-mode');
      if (m !== S.mode) { var a = anchorOf(S.idx); S.mode = m; save(); if (S.view === 'book') rebuild(a); }
    } else if (t.hasAttribute('data-install')) {
      doInstall();
    } else if (t.hasAttribute('data-jp')) {
      var jk = +t.getAttribute('data-jp'), jkey = jpKey(jk), jn = (S.jp[jkey] || 0) + 1;
      S.jp[jkey] = jn; saveJp();
      var jr = t.closest('.jpw'); if (jr) jpUpdate(jr, jn, jpParts(jn).cur === 1 && jn > 1);
      jpTick();
      var full = jpParts(jn).full;
      try { if (navigator.vibrate) navigator.vibrate(full ? [70, 50, 70] : 10); } catch (e) {}
      if (full) toast(S.mode === 'rom' ? 'Ek mala poori hui 🙏' : 'एक माला पूर्ण हुई 🙏');
    } else if (t.hasAttribute('data-jptg')) {
      S.jt = JTG[(JTG.indexOf(S.jt) + 1) % JTG.length]; saveJp();
      var tr = t.closest('.jpw'); if (tr) jpUpdate(tr, jpCnt(+tr.getAttribute('data-k')));
    } else if (t.hasAttribute('data-jpundo')) {
      var uk = +t.getAttribute('data-jpundo'), ukey = jpKey(uk), un = S.jp[ukey] || 0;
      if (un > 0) { S.jp[ukey] = un - 1; saveJp(); var ur = t.closest('.jpw'); if (ur) jpUpdate(ur, un - 1, jpParts(un - 1).cur === JN); }
    } else if (t.hasAttribute('data-jpsnd')) {
      S.jsnd = !S.jsnd; saveJp(); t.textContent = S.jsnd ? '🔔' : '🔕';
    } else if (t.hasAttribute('data-jpreset')) {
      var rk = +t.getAttribute('data-jpreset'), rkey = jpKey(rk);
      if ((S.jp[rkey] || 0) > 0 && window.confirm(S.mode === 'rom' ? 'Is jaap ki ginti 0 karein?' : 'इस जाप की गिनती शून्य करें?')) { S.jp[rkey] = 0; saveJp(); var rr = t.closest('.jpw'); if (rr) jpUpdate(rr, 0, true); }
    } else if (t.hasAttribute('data-gomark')) {
      var gm = markPageIdx(S.mod); if (gm >= 0) goTo(gm);
    } else if (t.hasAttribute('data-item')) {
      goTo(S.itemStart[+t.getAttribute('data-item')]);
    } else if (t.hasAttribute('data-go')) {
      goTo(+t.getAttribute('data-go'));
    } else if (t.hasAttribute('data-pick')) {
      S.lang = t.getAttribute('data-pick'); showView('menu');
    } else if (t.hasAttribute('data-mod')) {
      S.mod = t.getAttribute('data-mod'); S.cur = null; showView('book'); openAtMark();
    } else if (t.hasAttribute('data-mark')) {
      var mi = +t.getAttribute('data-mark'), mp = S.pages[mi];
      if (mp && mp.kind === 'item') {
        var mm = markMod(mp.item), had = markPageIdx(mm) === mi;
        if (had) delete S.marks[S.lang][mm]; else S.marks[S.lang][mm] = {t: B().items[mp.item].title, bi: mp.bi0};
        save();
        document.querySelectorAll('.bm').forEach(function (bt) { bt.classList.toggle('on', !had); bt.textContent = had ? '🏷' : '🔖'; });
        var anc = anchorOf(S.idx); rebuild(anc);
        toast(had ? (S.mode === 'rom' ? 'Bookmark hataya' : 'बुकमार्क हटाया गया') : (S.mode === 'rom' ? 'Bookmark laga diya 🔖' : 'बुकमार्क लगा दिया 🔖'));
      }
    } else if (t.hasAttribute('data-fav')) {
      var fk = +t.getAttribute('data-fav'), ft = B().items[fk].title, fl = S.favs[S.lang], fi = fl.indexOf(ft);
      if (fi >= 0) fl.splice(fi, 1); else fl.push(ft);
      save();
      document.querySelectorAll('.fv[data-fav="' + fk + '"]').forEach(function (bt) { var on = fi < 0; bt.classList.toggle('on', on); bt.textContent = on ? '♥' : '♡'; });
      toast(fi < 0 ? (S.mode === 'rom' ? 'Pasandeeda me joda' : 'पसंदीदा में जोड़ा गया ♥') : (S.mode === 'rom' ? 'Pasandeeda se hataya' : 'पसंदीदा से हटाया गया'));
    } else if (t.id === 'btnIdx') {
      if (S.view === 'book') goTo(1);
    } else if (t.id === 'backBtn') {
      goBack();
    } else if (t.id === 'fPlus' || t.id === 'fMinus') {
      var nf = Math.round((S.fs + (t.id === 'fPlus' ? 0.1 : -0.1)) * 10) / 10;
      if (nf >= 0.8 && nf <= 1.7 && nf !== S.fs) { var a2 = anchorOf(S.idx); S.fs = nf; save(); if (S.view === 'book') rebuild(a2); else app.style.setProperty('--fs', S.fs); }
    } else if (t.id === 'nightBtn') {
      S.night = !S.night; document.body.classList.toggle('night', S.night); save();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1);
  });

  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (!S.busy && S.view === 'book') rebuild(anchorOf(S.idx)); }, 200);
  });

  /* ---------- start ---------- */
  document.body.classList.toggle('night', S.night);
  bellUI();
  app.style.setProperty('--fs', S.fs);
  showView('home', true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!S.busy && S.view === 'book') rebuild(anchorOf(S.idx)); });
  window.__app = S; window.__goTo = goTo;
  window.__open = function (l, m) { S.lang = l; S.mod = m; S.cur = null; showView('book'); openAtMark(); };
  try { if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }); } catch (e) {}
})();
