/* Devanagari -> Hinglish (roman) transliterator, with schwa deletion */
var Translit = (function () {
  var CONS = {'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'n','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'n','ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','ळ':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h'};
  var IV = {'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o','औ':'au','ऑ':'o','ऍ':'e'};
  var MV = {'ा':'a','ि':'i','ी':'i','ु':'u','ू':'oo','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au','ॉ':'o','ॅ':'e'};
  var LABIAL = 'पफबभम';
  var DIG = {'०':'0','१':'1','२':'2','३':'3','४':'4','५':'5','६':'6','७':'7','८':'8','९':'9'};
  var GYA = '';

  function isCons(ch) { return CONS.hasOwnProperty(ch) || ch === GYA; }

  var OVR = {'कृष्ण': 'krishna', 'कृष्णा': 'krishna', 'राधेकृष्ण': 'radhekrishna', 'सीताराम': 'sitaram', 'स्वामी': 'swami', 'विठ्ठल': 'vitthal'};
  function word(w, lang) {
    if (lang !== 'sa' && OVR.hasOwnProperty(w)) return OVR[w];
    w = w.replace(/़/g, '').replace(/ज्ञ/g, GYA);
    var units = [], i = 0, n = w.length;
    while (i < n) {
      var ch = w[i];
      if (IV.hasOwnProperty(ch)) {
        units.push({c: '', v: IV[ch], inh: false, nas: '', vis: ''});
        i++;
      } else if (isCons(ch)) {
        var c = ch === GYA ? (lang === 'mr' ? 'dny' : 'gy') : CONS[ch];
        i++;
        var v = 'a', inh = true, cl = false;
        while (i < n) {
          if (w[i] === '्') {
            i++;
            if (i < n && isCons(w[i])) { c += (w[i] === GYA ? (lang === 'mr' ? 'dny' : 'gy') : CONS[w[i]]); cl = true; i++; continue; }
            v = ''; inh = false; break;
          } else if (MV.hasOwnProperty(w[i])) { v = MV[w[i]]; inh = false; i++; break; }
          else break;
        }
        units.push({c: c, v: v, inh: inh, nas: '', vis: '', cl: cl});
      } else if (ch === 'ं' || ch === 'ँ') {
        var u = units[units.length - 1];
        var nx = w[i + 1];
        var nas = (lang === 'sa' || (nx && LABIAL.indexOf(nx) >= 0)) ? 'm' : 'n';
        if (u) { u.nas = nas; u.inh = false; } else units.push({c: nas, v: '', inh: false, nas: '', vis: ''});
        i++;
      } else if (ch === 'ः') {
        var u2 = units[units.length - 1];
        if (u2) { u2.vis = 'h'; u2.inh = false; }
        i++;
      } else if (DIG[ch]) {
        units.push({c: DIG[ch], v: '', inh: false, nas: '', vis: '', raw: true});
        i++;
      } else {
        units.push({c: ch === 'ऽ' ? '' : (ch === 'ॐ' ? 'om' : ch), v: '', inh: false, nas: '', vis: '', raw: true});
        i++;
      }
    }
    function hasV(u) { return !u.raw && (u.v !== '' ) ; }
    var last = units.length - 1;
    if (last >= 0 && units[last].inh && lang !== 'sa') { units[last].v = ''; units[last].inh = false; }
    for (var k = 1; k < units.length - 1; k++) {
      var u3 = units[k];
      if (u3.inh && !u3.cl && lang !== 'sa' && hasV(units[k - 1]) && hasV(units[k + 1]) && !(lang === 'mr' && units[k + 1].nas)) { u3.v = ''; u3.inh = false; }
    }
    var out = '';
    units.forEach(function (u) {
      var v = u.v;
      if (u.nas) {
        if (v === 'e' && lang !== 'mr') { v = 'ei'; }
        else if (v === 'ai') { v = 'ai'; }
      }
      out += u.c + v + u.nas + u.vis;
    });
    return out;
  }

  function text(s, lang) {
    if (!s) return '';
    return s.replace(/[ऀ-ॿ]+/g, function (m) {
      if (m === '।') return '|';
      return word(m, lang);
    }).replace(/।/g, '|').replace(/॥/g, '||');
  }

  function tx(s, lang) {
    s = s.replace(/॥/g, ' ‖ ').replace(/।/g, ' | ');
    var r = text(s, lang);
    return r.replace(/\s+\|\s*$/, ' |').replace(/ ‖ /g, ' || ').replace(/\s{2,}/g, ' ').replace(/\s+([,.;!?])/g, '$1').trim();
  }
  return {tx: tx, word: word};
})();
if (typeof module !== 'undefined') module.exports = Translit;
