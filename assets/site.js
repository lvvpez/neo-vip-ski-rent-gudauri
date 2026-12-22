(function () {
  var f = document.querySelector('.panel'); if (!f) return;
  var t = JSON.parse(f.dataset.t), out = f.querySelector('.bubble'), send = f.querySelector('.send'), E = f.elements;
  var want = new URLSearchParams(location.search).get('set');
  if (want === 'ski' || want === 'sb') E.set.value = want;
  function day(v) { return v ? new Date(v + 'T12:00').toLocaleDateString(t.loc, { day: 'numeric', month: 'long' }) : ''; }
  function draw() {
    if (E.from.value) { E.to.min = E.from.value; if (E.to.value && E.to.value < E.from.value) E.to.value = E.from.value; }
    var a = day(E.from.value), b = day(E.to.value), h = E.height.value, rows = [
      [t.dates, a || b ? (a || '…') + ' – ' + (b || '…') : ''],
      [t.height, h ? h + ' ' + t.cm : ''], [t.shoe, E.shoe.value], [t.lvl, E.lvl.value]];
    var hi = t.hi.replace('{}', t[E.set.value]);
    send.href = 'https://wa.me/995551110792?text=' + encodeURIComponent([hi].concat(rows.map(function (r) { return r[0] + ': ' + r[1]; }), t.ask).join('\n'));
    out.textContent = hi;
    rows.forEach(function (r) {
      out.appendChild(document.createElement('br')); out.appendChild(document.createTextNode(r[0] + ': '));
      var n = document.createElement(r[1] ? 'b' : 'i'); n.textContent = r[1] || '…'; out.appendChild(n);
    });
    out.appendChild(document.createElement('br')); out.appendChild(document.createTextNode(t.ask));
  }
  f.addEventListener('input', draw); f.addEventListener('change', draw); f.addEventListener('submit', function (e) { e.preventDefault(); });
  draw();
})();
