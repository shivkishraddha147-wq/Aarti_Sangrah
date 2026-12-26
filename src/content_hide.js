/* Copyright-risk review: these chalisas are hidden from the app; two titles renamed. */
(function(){
var hide={"श्री बगलामुखी चालीसा":1,"श्री गायत्री चालीसा":1,"श्री संतोषी माता चालीसा":1,"श्री शनि चालीसा (१)":1,"श्री खाटू श्याम चालीसा":1,"श्री गोपाल चालीसा":1};
var ren={"श्री शनि चालीसा (२)":"श्री शनि चालीसा","श्री वैभव लक्ष्मी चालीसा":"श्री लक्ष्मी चालीसा"};
['hi','mr'].forEach(function(l){var b=BOOKS[l];if(!b||!b.items)return;
b.items=b.items.filter(function(i){return !hide[i.title]});
b.items.forEach(function(i){if(ren[i.title])i.title=ren[i.title]});});
})();
