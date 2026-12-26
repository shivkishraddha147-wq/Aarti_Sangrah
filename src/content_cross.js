/* Cross-fill (now only language-neutral Sanskrit Gita; Hindi/Marathi books are otherwise separate): items that exist in only one language are added to the other (original text kept, tagged) */
(function () {
  var skipHi = ['गणेश चतुर्थी व्रत कथा','संकष्टी चतुर्थी व्रत कथा','वट सावित्री व्रत कथा','हरतालिका तीज व्रत कथा','महाशिवरात्रि व्रत कथा','निर्जला एकादशी व्रत कथा','शनिवार (शनिदेव) व्रत कथा','नवरात्रि कथा · माँ दुर्गा और महिषासुर','त्वमेव माता च पिता त्वमेव','वक्रतुण्ड महाकाय','शान्ताकारं भुजगशयनं','या कुन्देन्दुतुषारहारधवला','गायत्री मन्त्र','महामृत्युंजय मन्त्र'];
  var skipMr = ['श्री गणेश चतुर्थीची कथा','संकष्टी चतुर्थीची कथा','वटसावित्रीची कथा','हरितालिकेची कथा','महाशिवरात्रीची कथा','निर्जला एकादशीची कथा','शनिदेवाची कथा','नवरात्र कथा · देवी आणि महिषासुर','वक्रतुंड महाकाय','शांताकारं भुजगशयनं','या कुंदेंदुतुषारहारधवला','गायत्री मंत्र','महामृत्युंजय मंत्र'];
  function norm(t) { return t.replace(/\s+/g, '').replace(/व्रतकथा/g, 'व्रतकथा'); }
  function fill(from, to, tag, tl, skip) {
    var have = {};
    to.items.forEach(function (it) { have[norm(it.title)] = 1; });
    var add = [];
    from.items.forEach(function (it) {
      if (it.cat !== 'gita' || skip.indexOf(it.title) >= 0 || have[norm(it.title)]) return;
      var c = {cat: it.cat, title: it.title, sub: it.sub, blocks: it.blocks.filter(function (b) { return b.t !== 'p'; })};
      c.tl = it.tl || tl;
      add.push(c);
    });
    add.forEach(function (c) { to.items.push(c); });
  }
  var hiOrig = BOOKS.hi.items.slice(), mrOrig = BOOKS.mr.items.slice();
  fill({items: hiOrig}, BOOKS.mr, '(हिन्दी)', 'hi', skipHi);
  fill({items: mrOrig}, BOOKS.hi, '(मराठी)', 'mr', skipMr);
})();
