// Power-play points on the "Sim vs books" tab (added Dec 3, 2026): each player's sim chance of 1+ power-play point (ppp1, from the
// sim_box dataset; sim.py counts PP goals and assists since change 34's 5v5 / PP split) and the American odds that % implies.
// Model only: no book prices are pulled for PPP yet, so there is no edge column and the tracker never sees these rows.
window.nbPpp = Object.assign({ sort: 'ppp1', dir: -1, min: 5 }, window.nbPpp || {});
(function () {
  const DASH = '—';
  const enc = (v) => String(v).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const mark = (e, field, key) => { e.setAttribute('data-source', 'sim_box'); e.setAttribute('data-field', field); e.setAttribute('data-where', 'key=' + enc(key)); return e; };
  const pct = (x) => (x == null ? DASH : (+x).toFixed(1) + '%');
  const simOdds = (p) => { if (p == null || !(p > 0 && p < 100)) return DASH; return p > 50 ? '-' + Math.round(100 * p / (100 - p)) : '+' + Math.round(100 * (100 - p) / p); };
  // Dec 11, 2026 (user, change 88): PPP fix % and odds (ppp1_fix in sim_box, from ppp_fix.py's change 87 test); display only.
  // Dec 4, 2026 (user): the PPP background test's % (home PP1/PP2 x1.32, shadow.py change 46); display only.
  const p132 = (x) => (x.ppp1 == null ? null : x.side === 'home' && (x.pp === 'PP1' || x.pp === 'PP2') ? Math.round(1000 * (1 - Math.pow(1 - x.ppp1 / 100, 1.32))) / 10 : x.ppp1);
  const rows = () => {
    const d = dash.data('sim_box'); if (d.status !== 'ok' || !Array.isArray(d.data)) return null;
    const g = (window.nbSim && window.nbSim.eGame) || 'all';
    return d.data.filter((x) => x.ppp1 != null && x.ppp1 >= window.nbPpp.min && (g === 'all' || x.game === g));
  };
  dash.draw('ppp-count', (e) => { const r = rows(); e.textContent = r ? String(r.length) : DASH; });
  dash.draw('ppp-table', (tb) => {
    const r = rows(); if (!r) { tb.replaceChildren(); return; }
    const k = window.nbPpp.sort, s = window.nbPpp.dir;
    const val = (x) => (k === 'odds' ? x.ppp1 : k === 'ppp132' ? p132(x) : k === 'fixodds' ? x.ppp1_fix : x[k]);
    r.sort((a, b) => { const x = val(a), y = val(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * (k === 'odds' || k === 'fixodds' ? -s : s); });
    tb.replaceChildren(...r.map((x) => {
      const tr = el('tr'); tr.setAttribute('data-key', enc(x.key));
      tr.append(el('td', null, x.name), el('td', null, x.team), el('td', null, x.game.replace('@', ' @ ')), el('td', null, x.pp || 'none'),
        mark(el('td', null, pct(x.ppp1)), 'ppp1', x.key), el('td', null, simOdds(x.ppp1)), el('td', null, pct(p132(x))), el('td', null, simOdds(p132(x))), el('td', null, pct(x.ppp1_fix)), el('td', null, simOdds(x.ppp1_fix)),
        mark(el('td', null, x.ppp == null ? DASH : (+x.ppp).toFixed(2)), 'ppp', x.key), el('td', null, pct(x.p1)));
      return tr;
    }));
  });
  const redraw = () => { dash.draw('ppp-table'); dash.draw('ppp-count'); };
  document.addEventListener('click', (ev) => {
    const th = ev.target.closest('#ppp-table th[data-psort]'); if (!th) return;
    const k = th.getAttribute('data-psort');
    if (window.nbPpp.sort === k) window.nbPpp.dir *= -1; else { window.nbPpp.sort = k; window.nbPpp.dir = ['name', 'team', 'game', 'pp'].includes(k) ? 1 : -1; }
    document.querySelectorAll('#ppp-table th[data-psort]').forEach((x) => x.classList.toggle('nb-on', x.getAttribute('data-psort') === window.nbPpp.sort));
    dash.draw('ppp-table');
  });
  document.addEventListener('change', (ev) => {
    if (ev.target.id === 'ppp-min') { window.nbPpp.min = +ev.target.value; redraw(); }
    if (ev.target.id === 'edge-game') setTimeout(redraw, 0);      // follow the tab's game filter
  });
})();
