(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var S = {lang: 'hi', mode: 'dev', fs: 1, night: false, vol: 0.7, bell: false, idx: 0, pages: [], itemStart: {}, busy: false, last: null};
  var stage = $('#stage'), book = $('#book'), app = $('#app');
  var measureLeaf = null;

  /* ---------- storage ---------- */
  try {
    var j = JSON.parse(localStorage.getItem('aarti-sangrah-v1') || '{}');
    if (j.lang === 'hi' || j.lang === 'mr') S.lang = j.lang;
    if (j.mode === 'dev' || j.mode === 'rom') S.mode = j.mode;
    if (typeof j.fs === 'number' && j.fs >= 0.8 && j.fs <= 1.7) S.fs = j.fs;
    S.night = !!j.night;
    if (typeof j.vol === 'number' && j.vol >= 0 && j.vol <= 1) S.vol = j.vol;
    S.last = j.last || null;
  } catch (e) {}
  function save() {
    try { localStorage.setItem('aarti-sangrah-v1', JSON.stringify({lang: S.lang, mode: S.mode, fs: S.fs, night: S.night, vol: S.vol, last: S.last})); } catch (e) {}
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
  function B() { return BOOKS[S.lang]; }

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
      case 'ixe': return '<button class="ix" data-item="' + b.k + '"><span class="ixt"><b>' + esc(b.x) + '</b><i>' + esc(b.sub) + '</i></span><span class="ixn">' + (S.itemStart[b.k] != null ? S.itemStart[b.k] : '00') + '</span></button>';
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
    if (p.kind === 'index') return D(B().indexTitle);
    if (p.kind === 'item') { var it = B().items[p.item]; return D(it.title, tlOf(it)); }
    return '';
  }
  function cover() {
    var b = B(), cont = '';
    if (S.last && S.last.lang === S.lang && b.items[S.last.item] && S.itemStart[S.last.item] != null) {
      var it = b.items[S.last.item];
      cont = '<button class="cov-cont" data-resume="1">' + (S.mode === 'rom' ? 'Pichla page: ' : 'पिछला पन्ना: ') + esc(D(it.title, tlOf(it))) + '</button>';
    }
    return '<div class="cov"><div class="cov-frame"><div class="cov-om">ॐ</div>' +
      '<div class="cov-inv">' + esc(D(b.invoke)) + '</div>' +
      '<h1>' + esc(D(b.cover)) + '</h1><div class="cov-sub">' + esc(D(b.coverSub)) + '</div>' +
      '<div class="cov-lang">' + esc(D(b.name)) + '</div>' +
      '<button class="cov-open" data-go="1">' + (S.mode === 'rom' ? 'Kholein' : 'खोलें') + ' ›</button>' + cont +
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
    el.innerHTML = '<div class="p-head"><span class="p-run">' + esc(runTitle(p)) + '</span>' + toggleHTML() + '</div>' +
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
    var b = B(), pages = [{kind: 'cover'}];
    /* index */
    var ib = [{t: 'ixh', x: D(b.indexTitle)}];
    ['aarti', 'katha', 'chalisa', 'prarthana'].forEach(function (c) {
      var list = [];
      b.items.forEach(function (it, k) { if (it.cat === c) list.push(k); });
      if (!list.length) return;
      ib.push({t: 'ixc', x: D(b.cats[c])});
      list.forEach(function (k) { ib.push({t: 'ixe', k: k, x: D(b.items[k].title, tlOf(b.items[k])), sub: D(b.items[k].sub, tlOf(b.items[k]))}); });
    });
    S.itemStart = {};
    var ip = paginate(ib, function (arr) { return {kind: 'index', blocks: arr}; });
    pages = pages.concat(ip);
    /* items */
    b.items.forEach(function (it, k) {
      var blocks = [{t: 'title', x: D(it.title, tlOf(it)), sub: D(it.sub, tlOf(it)), bi: -1}];
      it.blocks.forEach(function (bl, bi) { blocks.push({t: bl.t, x: D(bl.x, tlOf(it)), bi: bi}); });
      var ps = paginate(blocks, function (arr) {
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
    if (p && p.kind === 'item') { S.last = {lang: S.lang, item: p.item, bi: p.bi0}; save(); }
    document.querySelectorAll('#langSeg button').forEach(function (bt) { bt.classList.toggle('on', bt.getAttribute('data-l') === S.lang); });
    document.documentElement.lang = S.lang;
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
      if (m !== S.mode) { var a = anchorOf(S.idx); S.mode = m; save(); rebuild(a); }
    } else if (t.hasAttribute('data-item')) {
      goTo(S.itemStart[+t.getAttribute('data-item')]);
    } else if (t.hasAttribute('data-go')) {
      goTo(+t.getAttribute('data-go'));
    } else if (t.hasAttribute('data-resume')) {
      var s = S.last, found = S.itemStart[s.item];
      for (var i = found; i < S.pages.length && S.pages[i].kind === 'item' && S.pages[i].item === s.item; i++) if (S.pages[i].bi0 <= s.bi) found = i;
      goTo(found);
    } else if (t.id === 'prev') turn(-1);
    else if (t.id === 'next') turn(1);
    else if (t.id === 'btnIdx') goTo(1);
    else if (t.id === 'bell') bellSet(!S.bell);
    else if (t.hasAttribute('data-l')) {
      var l = t.getAttribute('data-l');
      if (l !== S.lang) {
        var wasCover = S.idx === 0;
        S.lang = l; save(); rebuild(wasCover ? {kind: 'cover'} : {kind: 'index', n: 1});
      }
    } else if (t.id === 'fPlus' || t.id === 'fMinus') {
      var nf = Math.round((S.fs + (t.id === 'fPlus' ? 0.1 : -0.1)) * 10) / 10;
      if (nf >= 0.8 && nf <= 1.7 && nf !== S.fs) { var a2 = anchorOf(S.idx); S.fs = nf; save(); rebuild(a2); }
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
    rt = setTimeout(function () { if (!S.busy) rebuild(anchorOf(S.idx)); }, 200);
  });

  /* ---------- start ---------- */
  document.body.classList.toggle('night', S.night);
  bellUI();
  rebuild({kind: 'cover'});
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!S.busy) rebuild(anchorOf(S.idx)); });
  window.__app = S; window.__goTo = goTo;
})();
