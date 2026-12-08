// Changes 76-77 (Dec 8, 2026; user): the trend rule's log on the PUBLIC site's Power play tab: every date, one fold-out row per night
// with picks, and the reason for the others. BetMGM closing prices throughout (change 78: Dec 4-7 are part of the same backtest).
// Public only (added by site_build.py), so a "site_build.py pull" of the private Barn never removes it. The picks are a fixed
// backtest (research/trend_backtest_2026-12-08/trend_log.json), not the live record, and do not change day to day.
(function () {
  const L = window.BARN_TREND_BT, tab = document.getElementById('tab-ppp');
  if (!L || !L.length || !tab) return;
  const st = document.createElement('style');
  st.textContent = [
    '.tb{padding:16px 18px;margin-top:16px}',
    '.tb-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}',
    '.tb-stamp{border:1.5px dashed var(--tk-bad,#b3261e);color:var(--tk-bad,#b3261e);border-radius:4px;padding:2px 9px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em}',
    '.tb-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin:12px 0}',
    '.tb-none{display:flex;justify-content:space-between;gap:10px;padding:6px 4px 6px 19px;border-bottom:1px solid var(--tk-rule,#ddd2b3);font-size:12px;color:var(--tk-mut,#6a6354)}.tb-none span:last-child{text-align:right}',
    '.tb-np{padding:6px 4px 8px 19px;border-top:1px dotted var(--tk-rule,#ddd2b3);font-size:11px;color:var(--tk-mut,#6a6354)}',
    '.tb-tile{border:1px solid #c9bc97;border-radius:8px;padding:7px 11px}.tb-tile:first-child{border:2px solid var(--tk-ink,#1c1c1c)}',
    '.tb-tile small{display:block;font-size:11px;color:var(--tk-mut,#6a6354)}.tb-tile b{font-family:var(--tk-head,inherit);font-size:21px;white-space:nowrap}',
    '.tb svg{display:block;width:100%;height:auto;margin-bottom:10px}',
    '.tb-row,.tb-night>summary{display:grid;grid-template-columns:minmax(0,1fr) 44px 56px 62px;gap:8px;align-items:center}',
    '.tb-row{font-size:11px;font-weight:800;text-transform:uppercase;color:var(--tk-mut,#6a6354);border-bottom:3px solid var(--tk-ink,#1c1c1c);padding:0 4px 5px}',
    '.tb-night{border-bottom:1px solid var(--tk-rule,#ddd2b3)}',
    '.tb-night>summary{cursor:pointer;list-style:none;padding:10px 4px;font-weight:800;font-size:13px}.tb-night>summary::-webkit-details-marker{display:none}',
    '.tb-night>summary span:first-child::before{content:"\\25B8";display:inline-block;width:15px;color:var(--tk-red,#8e1b24)}.tb-night[open]>summary span:first-child::before{content:"\\25BE"}',
    '.tb-pick{display:grid;grid-template-columns:minmax(0,1fr) 54px 52px 62px;gap:8px;align-items:center;padding:7px 4px 7px 19px;border-top:1px dotted var(--tk-rule,#ddd2b3);font-size:13px}',
    '.tb-pick small{display:block;color:var(--tk-mut,#6a6354);font-size:11px}',
    '.tb-odds{background:#f5d878;border-radius:6px;text-align:center;font-weight:800;padding:2px 0}',
    '.tb .r{text-align:right}.tb .g{color:var(--tk-ok,#1d6b3f)}.tb .x{color:var(--tk-bad,#b3261e)}',
    '@media (max-width:560px){.tb{padding:14px 12px}}'
  ].join('');
  document.head.append(st);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sg = (v) => (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + Math.abs(v).toFixed(2);
  const cls = (v) => (v >= 0 ? 'g' : 'x');
  const tally = (r) => { const w = r.filter((x) => x.w).length; return { n: r.length, rec: w + '-' + (r.length - w), u: r.reduce((a, x) => a + x.u, 0) }; };
  const day = (d) => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const picks = (es) => es.reduce((a, e) => a.concat(e.picks), []);
  const nights = L.filter((e) => e.picks.length);
  const first = day(nights[0].d), last = day(L[L.length - 1].d), month = (m) => L.filter((e) => e.d.slice(5, 7) === m);

  const tile = (label, es) => { const t = tally(picks(es)); return `<div class="tb-tile"><small>${label}, ${t.rec}</small><b class="${cls(t.u)}">${sg(t.u)}u</b></div>`; };
  const tiles = tile('All', L) + tile('Oct', month('10')) + tile('Nov', month('11')) + tile(`Dec 1–${last.split(' ')[1]}`, month('12'));

  let c = 0;
  const run = [0].concat(nights.map((e) => (c += tally(e.picks).u)));
  const lo = Math.min(...run), hi = Math.max(...run), W = 640, H = 110;
  const X = (i) => 28 + (W - 92) * i / (run.length - 1), Y = (v) => 8 + (H - 30) * (hi - v) / (hi - lo || 1);
  const chart = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Backtest running total, ${first} to ${last}: ${sg(c)} units">
    <line x1="28" x2="${W - 64}" y1="${Y(0)}" y2="${Y(0)}" stroke="#b9ab8c" stroke-dasharray="3 4"/><text x="2" y="${Y(0) + 4}" font-size="11" fill="#6a6354">0u</text>
    <polyline fill="none" stroke="#199e70" stroke-width="2.5" stroke-linejoin="round" points="${run.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>
    <circle cx="${X(run.length - 1)}" cy="${Y(c)}" r="4" fill="#199e70"/><text x="${X(run.length - 1) + 9}" y="${Y(c) + 4}" font-size="12" font-weight="800" fill="#1c1c1c">${sg(c)}u</text>
    <text x="28" y="${H - 4}" font-size="11" fill="#6a6354">${first}</text><text x="${W - 64}" y="${H - 4}" text-anchor="end" font-size="11" fill="#6a6354">${day(nights[nights.length - 1].d)}</text></svg>`;

  const pick = (x) => `<div class="tb-pick"><span><b>${esc(x.p)}</b><small>${esc(x.g)} · PK #${x.k}</small></span>
    <span class="tb-odds">${x.o > 0 ? '+' : ''}${x.o}</span><span class="r ${x.w ? 'g' : 'x'}">${x.w ? '✓ Won' : '✗ Lost'}</span><span class="r ${cls(x.u)}">${sg(x.u)}</span></div>`;
  const row = (e, open) => {
    const np = e.unpriced.length ? `Fit the rule but no price posted, so not counted: ${e.unpriced.map(esc).join(', ')}.` : '';
    if (!e.picks.length) return `<div class="tb-none"><span>${day(e.d)}</span><span>${esc(e.why)}${np ? ': ' + e.unpriced.map(esc).join(', ') : ''}</span></div>`;
    const r = e.picks.slice().sort((a, b) => (b.w - a.w) || a.g.localeCompare(b.g) || a.p.localeCompare(b.p)), t = tally(r);
    return `<details class="tb-night"${open ? ' open' : ''}><summary><span>${day(e.d)}</span><span class="r">${t.n}</span><span class="r">${t.rec}</span><span class="r ${cls(t.u)}">${sg(t.u)}</span></summary>${r.map(pick).join('')}${np ? `<div class="tb-np">${np}</div>` : ''}</details>`;
  };
  // the opening stretch, before any team had 8 games, is one line
  const early = L.filter((e) => e.why === 'No team had played 8 games yet'), rest = L.filter((e) => !early.includes(e)).reverse();
  const rows = rest.map((e, i) => row(e, i === 0)).join('') +
    (early.length ? `<div class="tb-none"><span>${day(early[0].d)}–${day(early[early.length - 1].d)}</span><span>${early[0].why}</span></div>` : '');

  const box = document.createElement('div');
  box.className = 'tb ar-card';
  box.innerHTML = `<div class="tb-top"><h2 class="pp-h" style="margin:0">Trend rule backtest</h2><span class="tb-stamp">Backtest, never bet</span></div>
    <p class="ar-note">The trend rule replayed on every date, ${day(L[0].d)} to ${last}: 1 unit on 1+ power-play point at BetMGM’s closing price. It was the best of 610 rules tried on the games through Dec 3, so expect less from here. PK #1 = the weakest penalty kill that night.</p>
    <div class="tb-tiles">${tiles}</div>${chart}
    <div class="tb-row"><span>Night</span><span class="r">Picks</span><span class="r">Record</span><span class="r">Units</span></div>
    ${rows}`;
  tab.insertBefore(box, tab.querySelector('.pp-more'));
})();
