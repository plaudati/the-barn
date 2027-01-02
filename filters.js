// Change 161 (Jan 1, 2027; user): the "My filters" tab, drawn like an old game program: paper bets on the user's four line/edge filters.
// Dataset `filters` (out/nhl_filters_<D>.json, written by filter_sheet/filter_sheet.py barn D). Same picks as the NHL Filter Book sheet.
// It carries the public site's ticket colours and fonts itself, so it looks the same in the private Barn (where those are not loaded).
(function () {
  const SETS = [   // ids = the labels in research/calib_since_2026-12-22/filters.py
    { id: 'L1 goal, edge 0-3', slot: 'L1', bet: 'To score', who: 'First line', short: 'L1 goal' },
    { id: 'L2 goal, edge 3-6', slot: 'L2', bet: 'To score', who: 'Second line', short: 'L2 goal' },
    { id: 'L2 1+ point, edge 3-6', slot: 'L2', bet: '1+ point', who: 'Second line', short: 'L2 point' },
    { id: 'D1 1+ point, edge 0-3', slot: 'D1', bet: '1+ point', who: 'Top D pair', short: 'D1 point' }];
  const TEAM = { ANA: '#F47A38', BOS: '#FFB81C', BUF: '#003087', CAR: '#CC0000', CBJ: '#002654', CGY: '#C8102E', CHI: '#CF0A2C', COL: '#6F263D', DAL: '#006847', DET: '#CE1126', EDM: '#FF4C00', FLA: '#C8102E', LAK: '#2b2b2b', MIN: '#154734', MTL: '#AF1E2D', NJD: '#CE1126', NSH: '#FFB81C', NYI: '#00539B', NYR: '#0038A8', OTT: '#C52032', PHI: '#F74902', PIT: '#2b2b2b', SEA: '#001628', SJS: '#006D75', STL: '#002F87', TBL: '#002868', TOR: '#00205B', UTA: '#6CACE4', VAN: '#00205B', VGK: '#8a7335', WPG: '#041E42', WSH: '#C8102E' };
  const st = document.createElement('style');
  st.textContent = `
  .pg{--tk-title:"Alfa Slab One",Rockwell,Georgia,serif;--tk-head:Oswald,"Arial Narrow",sans-serif;--tk-body:"Libre Franklin",system-ui,sans-serif;--tk-navy2:#1b2540;--tk-line:#34416a;--tk-cream:#f4f0e6;--tk-dim:#aab4cf;
    --tk-paper:#fbf5e6;--tk-stub:#f1e6c8;--tk-ink:#1c1c1c;--tk-mut:#6a6354;--tk-rule:#ddd2b3;--tk-red:#8e1b24;--tk-gold:#e9c46a;--tk-ok:#1d6b3f;--tk-bad:#b3261e;font-family:var(--tk-body)}
  .pg-bar{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;margin:0 0 14px}
  html body .nb .pg-bar h2{font-family:var(--tk-head);font-size:28px;line-height:1.1;text-transform:uppercase;color:var(--tk-cream);margin:0} .pg-bar p{margin:2px 0 0;color:var(--tk-dim);font-size:14px}
  .pg-nav{display:flex;gap:8px;align-items:center} html body .nb .pg-nav .dash-select{background:var(--tk-navy2);color:var(--tk-cream);border-color:var(--tk-line)}
  html body .nb .pg-nav .pp-arrow{background:var(--tk-navy2);color:var(--tk-cream);border-color:var(--tk-line)}
  .pg-grid{display:grid;align-items:start;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
  .pg-page{background:var(--tk-paper);color:var(--tk-ink);border-radius:10px;overflow:hidden;box-shadow:0 8px 20px rgba(0,0,0,.4);display:flex;flex-direction:column}
  .pg-top{display:grid;grid-template-columns:auto minmax(0,1fr) 132px;align-items:stretch;border-bottom:3px solid var(--tk-ink)}
  .pg-slot{background:var(--tk-red);color:var(--tk-cream);font-family:var(--tk-title);font-size:36px;line-height:1;display:flex;align-items:center;justify-content:center;width:82px}
  .pg-name{padding:12px 14px} .pg-name b{display:block;font-family:var(--tk-head);font-size:24px;line-height:1.15;text-transform:uppercase} .pg-name span{color:var(--tk-mut);font-size:13px}
  .pg-stub{background:var(--tk-stub);border-left:2px dashed #a99a72;padding:10px 12px;text-align:center} .pg-stub b{display:block;font-family:var(--tk-head);font-size:24px;line-height:1.15} .pg-stub span{display:block;font-size:12px;color:var(--tk-mut);white-space:nowrap} .pg-stub .pg-u{font-size:18px}
  .pg-up{color:var(--tk-ok)} .pg-dn{color:var(--tk-bad)}
  .pg-row{display:grid;grid-template-columns:44px minmax(0,1fr) 66px 66px;gap:10px;align-items:center;padding:10px 14px;border-top:1px solid var(--tk-rule)} .pg-row.done{grid-template-columns:44px minmax(0,1fr) 62px 66px 66px} .pg-row:first-child{border-top:0}
  .pg-chip{background:var(--tc);color:var(--ti);font-size:12px;font-weight:800;text-align:center;border-radius:3px;padding:5px 0}
  .pg-who b{font-family:var(--tk-head);font-size:18px;font-weight:700;line-height:1.2;display:block} .pg-who span{font-size:12.5px;color:var(--tk-mut)} .pg-who em{font-style:normal;font-weight:800;color:var(--tk-red);white-space:nowrap}
  .pg-who b i{font:600 15px var(--tk-body);color:var(--tk-mut);white-space:nowrap}
  .pg-price{text-align:center;font-family:var(--tk-head);font-weight:700;font-size:19px;line-height:1.15;border:1px solid #c9bc97;border-radius:5px;padding:4px 2px} .pg-price small{display:block;font:700 11px var(--tk-body);color:var(--tk-mut)}
  .pg-price.best{background:var(--tk-gold);border-color:#b98f2c} .pg-price.best small{color:#4d3c10} .pg-price.na{color:var(--tk-mut)}
  .pg-res{text-align:center;font-family:var(--tk-head);font-weight:700;font-size:17px;line-height:1.1;border:2px solid transparent;border-radius:5px;padding:4px 2px} .pg-res small{display:block;font:700 11px var(--tk-body)}
  .pg-res.won{border-color:var(--tk-ok);color:var(--tk-ok);transform:rotate(-4deg)} .pg-res.lost{color:var(--tk-mut);font-weight:500}
  .pg-none{padding:22px 14px;margin:0;color:var(--tk-mut);text-align:center;font-size:14px}
  .pg-note{color:var(--tk-dim);font-size:13px;line-height:1.5;margin:8px 2px 18px;max-width:80ch}
  @media(max-width:900px){.pg-grid{grid-template-columns:1fr}}
  @media(max-width:480px){.pg-top{grid-template-columns:auto minmax(0,1fr) 112px}.pg-slot{width:58px;font-size:25px}.pg-name{padding:10px}.pg-name b{font-size:19px}.pg-stub{padding:10px 6px}.pg-row{grid-template-columns:38px minmax(0,1fr) 58px 58px;gap:7px;padding:10px}.pg-row.done{grid-template-columns:38px minmax(0,1fr) 52px 52px 52px;gap:5px}.pg-who b{font-size:16px}.pg-price{font-size:16px}.pg-res{font-size:14px}}`;
  document.head.append(st);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sg = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const day = (d, w) => new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: w, month: 'short', day: 'numeric' });
  const units = (x) => (x.result === 'Won' ? (x.odds > 0 ? x.odds / 100 : 100 / -x.odds) : x.result === 'Lost' ? -1 : 0);
  const tally = (r) => { const g = r.filter((x) => x.result === 'Won' || x.result === 'Lost'), w = g.filter((x) => x.result === 'Won').length;
    return { n: g.length, w, l: g.length - w, u: g.reduce((a, x) => a + units(x), 0) }; };
  const cls = (v) => (v < 0 ? 'pg-dn' : 'pg-up');
  const chip = (t) => `style="--tc:${TEAM[t] || '#444'};--ti:${['BOS', 'NSH', 'ANA', 'UTA', 'EDM'].includes(t) ? '#111' : '#fff'}"`;
  const am = (o) => (o == null ? '—' : (o > 0 ? '+' : '') + o);
  const dec = (o) => (o > 0 ? 1 + o / 100 : 1 + 100 / -o);
  const book = (x, k) => { const o = x[k], p = x[k === 'dk' ? 'fd' : 'dk'], best = o != null && (p == null || dec(o) >= dec(p));
    return `<div class="pg-price${best ? ' best' : ''}${o == null ? ' na' : ''}"><small>${k.toUpperCase()}</small>${am(o)}</div>`; };
  let at = 0;
  dash.draw('my-filters', (el) => {
    const d = dash.data('filters'), g = dash.data('games');
    if (d.status !== 'ok' || !Array.isArray(d.data)) { el.innerHTML = '<p class="ar-mut">No filter picks yet.</p>'; return; }
    const D = d.data.filter((x) => SETS.some((s) => s.id === x.filter)), slate = g.status === 'ok' && Array.isArray(g.data) ? g.data : [];
    const games = Object.fromEntries(slate.map((x) => [x.game, x.start_utc]));
    // the board's own day, so a night when nobody fits still shows as tonight
    const first = slate.map((x) => x.start_utc).filter(Boolean).sort()[0], today = first ? new Date(first).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) : '';
    const nights = [...new Set(D.map((x) => x.date).concat(today || []))].sort().reverse();
    at = Math.max(0, Math.min(at, nights.length - 1));
    const night = nights[at] || '', isNow = night === today, now = D.filter((x) => x.date === night), t = tally(now), done = t.n > 0;
    const time = (x) => (isNow && games[x.game] ? ', ' + new Date(games[x.game]).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) : '');
    const pages = SETS.map((s) => { const mine = now.filter((x) => x.filter === s.id), a = tally(mine), open = mine.length - a.n;   // the corner: this filter, the night shown
      const rows = mine.slice().sort((p, q) => q.edge - p.edge).map((x) => {
        const other = now.filter((y) => y.player === x.player && y.team === x.team && y.filter !== x.filter).map((y) => (SETS.find((z) => z.id === y.filter) || {}).short);
        const box = x.result === 'Won' ? `<div class="pg-res won">Won<small>${sg(units(x), 2)}u</small></div>` : x.result === 'Lost' ? `<div class="pg-res lost">Lost<small>−1.00u</small></div>` : '<div></div>';
        return `<div class="pg-row${done ? ' done' : ''}"><div class="pg-chip" ${chip(x.team)}>${esc(x.team)}</div><div class="pg-who"><b>${isNow ? nbPick.link(x.player, x.team, esc(x.player)) : esc(x.player)} ${x.proj == null ? '' : `<i>(${(+x.proj).toFixed(1)})</i>`}</b><span>${esc(x.game.replace('@', ' @ '))}${time(x)}${other.length ? ` <em>Also ${other.join(', ')}</em>` : ''}</span></div>
          ${done ? box : ''}${book(x, 'dk')}${book(x, 'fd')}</div>`; }).join('');
      return `<section class="pg-page"><div class="pg-top"><div class="pg-slot">${s.slot}</div><div class="pg-name"><b>${s.bet}</b><span>${s.who}</span></div>
        <div class="pg-stub"><b class="${a.n ? cls(a.u) : ''}">${a.w}-${a.l}</b><b class="pg-u ${a.n ? cls(a.u) : ''}">${sg(a.u, 2)}u</b><span>${!mine.length ? 'no picks' : open ? `${open} pending` : isNow ? 'tonight' : day(night, 'short')}</span></div></div>
        <div>${rows || `<p class="pg-none">${isNow && !done ? 'Nobody fits tonight.' : 'Nobody fit that night.'}</p>`}</div></section>`; }).join('');
    el.innerHTML = `<div class="pg"><div class="pg-bar"><div><h2>${isNow && !done ? "Tonight's filter picks" : (night ? day(night, 'long') : 'No picks yet')}</h2><p>${now.length} picks${done ? `, ${t.w}-${t.l}, ${sg(t.u, 2)}u` : ''}</p></div>
      <div class="pg-nav"><button class="pp-arrow" id="mf-old" aria-label="Earlier night"${at >= nights.length - 1 ? ' disabled' : ''}>‹</button>
      <select class="dash-select" id="mf-day" aria-label="Night">${nights.map((d, i) => `<option value="${i}"${i === at ? ' selected' : ''}>${day(d, 'short')}</option>`).join('')}</select>
      <button class="pp-arrow" id="mf-new" aria-label="Later night"${at === 0 ? ' disabled' : ''}>›</button></div></div><div class="pg-grid">${pages}</div>
      <p class="pg-note">The number in brackets is how many goals the model projects for the player's team. The gold box is the better price; a dash means that book had none. Paper bets, 1 unit each at the better price: not the model's bets and not real money. The corner of each page is that filter's record and units for the day shown.</p></div>`;
    const go = (i, id) => { at = i; dash.draw('my-filters'); const b = document.getElementById(id); if (b) b.focus(); };
    el.querySelector('#mf-old').onclick = () => go(at + 1, 'mf-old'); el.querySelector('#mf-new').onclick = () => go(at - 1, 'mf-new');
    el.querySelector('#mf-day').onchange = (e) => go(+e.target.value, 'mf-day');
  });
})();
