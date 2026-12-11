// Change 63 (Dec 5, 2026; user): the "Power play" tab. Three ways of picking 1+ power-play point bets side by side, all scored at
// 1 unit a bet: the live model (the real tracker), the home boost test and the trend rule. Dataset ppp_board (tracker_data.py).
// Change 70 (Dec 6; user): home/road chip on every pick, BOTH when the trend rule and the home boost test picked the same player,
// a Side filter and column. Change 75 (Dec 8): the trend rule is now home only, so its home/road tiles and split lines are gone.
// Change 83 (Dec 10; user): From / To date range at the top; score cards, chart and the pick table follow it (today's picks do not).
// Change 86 (Dec 11; user): a fourth way, Home vs weak PK (home_pk_ppp.py): every home player +250 or shorter vs a bottom-10 PK; four columns.
// Change 88 (Dec 11; user): a fifth way, PPP fix (ppp_fix.py, the change 87 background test): the tracker rule on the fixed PPP %.
// The long notes and accuracy tables below it come from ppptest.js. Colours checked for colour-blind safety on the dark panel.
(function () {
  const st = document.createElement('style'); st.textContent = '.pp-bt{margin-top:10px;padding:8px 10px;border:1px dashed #3a4a68;border-radius:8px;opacity:.82}.pp-bt>summary{cursor:pointer;list-style-position:inside}.pp-bt[open]>summary{margin-bottom:6px}.pp-bt-h{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#8fa0bd;margin-bottom:4px}.pp-bt .ar-mini b{font-size:15px}.pp-side{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.08em;padding:2px 7px;border-radius:99px;margin-left:8px;vertical-align:3px}.pp-side.h{background:#163d2c;color:#3ddc84;border:1px solid #2c7a55}.pp-side.r{background:#1a263b;color:#8fa0bd;border:1px solid #33425f}.pp-both{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.06em;padding:2px 7px;border-radius:99px;background:#3a2414;color:#ff9a62!important;border:1px solid #d95926;margin-left:6px}.ar-table .pp-side{margin-left:0}.pp-split{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid #25324a}.pp-split div{background:#0f1726;border:1px solid #25324a;border-radius:10px;padding:7px 9px}.pp-split b{display:block;font-size:16px}.pp-split small{color:#8fa0bd;font-size:11px}.pp-key{display:inline-block;width:18px;height:8px;margin-right:6px;vertical-align:middle}.nb .pp-scores,.nb .pp-decks{grid-template-columns:repeat(5,minmax(0,1fr))}@media (max-width:1300px){.nb .pp-scores,.nb .pp-decks{grid-template-columns:repeat(3,minmax(0,1fr))}}@media (max-width:900px){.nb .pp-scores,.nb .pp-decks{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:620px){.nb .pp-scores,.nb .pp-decks{grid-template-columns:1fr}}'; document.head.append(st);
  const SETS = [
    { id: 'model', name: 'Model', color: '#3987e5', how: 'The normal sim. These are real tracker bets: edge over +1.5 after shrinking.' },
    { id: 'boost', name: 'Home boost', color: '#d95926', how: 'Test: home power-play players get a bigger chance, then the same betting rule.' },
    { id: 'rule', name: 'Trend rule', color: '#199e70', how: 'Test: a home team\u2019s top-3 power-play scorer against one of the 8 teams that allow the most power-play goals per minute shorthanded.' },
    { id: 'pk', name: 'Home vs weak PK', color: '#e3b341', how: 'Test: every home player priced +250 or shorter against one of the 10 teams that allow the most power-play goals per minute shorthanded. No sim.' },
    { id: 'fix', name: 'PPP fix', color: '#b07ce8', how: 'Test: the sim with home first-unit chances raised (more against leaky penalty kills) and second-unit chances cut, then the same betting rule as the model.' }];
  // Season backtest per card (Oct 14 - Dec 3, BetMGM close prices; in-sample, so shown dimmed, collapsed and apart from the live record)
  const BT = { model: { n: 81, rec: '24-57', u: 14.75, note: 'Tracker rule; loses without its 5 biggest winners.' },
    boost: { n: 341, rec: '100-241', u: 29.39, note: 'Setting chosen before a Dec 8 grading fix; unproven.' },
    rule: { n: 248, rec: '94-154', u: 44.69, when: 'Oct 15\u2013Dec 7', note: 'New rule from Dec 8: the best of 610 tried, so expect less.' },
    pk: { n: 309, rec: '135-174', u: 80.06, when: 'Oct 18\u2013Dec 10', note: 'Oct 18\u2013Dec 2 (BetMGM closes): +35.61u on 242, 97-145. Dec 3\u201310 (morning prices): +44.45u on 67, 38-29. Found Dec 11 after looking at both, so expect less.' },
    fix: { n: 419, rec: '136-283', u: 63.10, when: 'Oct 18\u2013Dec 10', note: 'Oct 18\u2013Dec 2 (BetMGM closes): +33.15u on 359, the nights the settings were fitted on. Dec 3\u201310 (morning prices, not used to fit): +29.95u on 60. Halves of the season it was not fitted on: +19.6u on 293 (one half lost 2.35u).' } };
  const byId = Object.fromEntries(SETS.map((s) => [s.id, s]));
  const F = { set: '', side: '', from: '', to: '', result: '', key: 'date', dir: -1, shown: 100 };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const am = (o) => (o == null ? '—' : (o > 0 ? '+' : '') + o);
  const dec = (o) => (o > 0 ? 1 + o / 100 : 1 + 100 / -o);
  const sg = (v, d) => (v == null ? '—' : (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + Math.abs(v).toFixed(d == null ? 2 : d));
  const day = (d) => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const et = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) + ' ET' : '');
  const pc = (v) => (v == null ? '—' : Number(v).toFixed(1) + '%');
  const pub = () => !!window.BARN_PUBLIC;
  const isHome = (x) => x.team === String(x.game).split('@')[1];
  const sideChip = (x) => (isHome(x) ? '<span class="pp-side h">HOME</span>' : '<span class="pp-side r">ROAD</span>');
  let ALL = [];
  const inRange = (x) => (!F.from || x.date >= F.from) && (!F.to || x.date <= F.to);
  const both = (x) => (x.set === 'rule' || x.set === 'boost') && ALL.some((y) => y.set === (x.set === 'rule' ? 'boost' : 'rule') && y.date === x.date && y.player === x.player);
  const LINES = [{ name: 'Model', color: '#3987e5', f: (x) => x.set === 'model' }, { name: 'Home boost', color: '#d95926', f: (x) => x.set === 'boost' },
    { name: 'Trend rule', color: '#199e70', f: (x) => x.set === 'rule' }, { name: 'Home vs weak PK', color: '#e3b341', f: (x) => x.set === 'pk' },
    { name: 'PPP fix', color: '#b07ce8', f: (x) => x.set === 'fix' }];
  const key = (s) => `<svg class="pp-key" viewBox="0 0 18 8"><line x1="1" x2="17" y1="4" y2="4" stroke="${s.color}" stroke-width="3"${s.dash ? ' stroke-dasharray="5 3"' : ''}/></svg>`;
  const dot = (s) => `<i class="pp-dot" style="background:${byId[s].color}"></i>`;

  function tally(r) {
    const g = r.filter((x) => x.result === 'W' || x.result === 'L'), w = g.filter((x) => x.result === 'W').length;
    const u = g.reduce((a, x) => a + (x.units || 0), 0);
    return { w, l: g.length - w, n: g.length, u, per: g.length ? 100 * u / g.length : null, pend: r.filter((x) => x.result === 'Pending').length,
      since: r.length ? r.map((x) => x.date).sort()[0] : null };
  }
  const scoreCard = (s, r) => {
    const t = tally(r);
    return `<div class="ar-card pp-score" style="border-top:3px solid ${s.color}"><div class="ar-lab">${dot(s.id)}${s.name}</div>
      <div class="ar-hero ${!t.n ? 'ar-mut' : t.u >= 0 ? 'ar-pos' : 'ar-neg'}">${t.n ? sg(t.u) + 'u' : '—'}</div>
      <div class="ar-mini"><div><b>${t.w}-${t.l}</b><span class="ar-lab">Record</span></div><div><b>${t.per == null ? '—' : sg(t.per, 1) + '%'}</b><span class="ar-lab">Per bet</span></div>
        <div><b>${pub() ? t.n : t.pend}</b><span class="ar-lab">${pub() ? 'Graded' : 'Pending'}</span></div></div>
      ${(() => { const b = BT[s.id]; if (!b) return ''; const cu = t.u + b.u, cn = t.n + b.n;
        return `<details class="pp-bt"><summary class="pp-bt-h">Backtest \u00b7 ${b.when || 'Oct 14\u2013Dec 3'} \u00b7 not a live record</summary>
        <div class="ar-mini"><div><b>${sg(b.u)}u</b><span class="ar-lab">Units</span></div><div><b>${b.rec || b.n + ' bets'}</b><span class="ar-lab">${b.rec ? b.n + ' bets' : 'Record n/a'}</span></div><div><b>${sg(100 * b.u / b.n, 1)}%</b><span class="ar-lab">Per bet</span></div></div>
        <p class="ar-note">${b.note} Live + backtest: ${sg(cu)}u on ${cn} bets (${sg(100 * cu / cn, 1)}% per bet).</p></details>`; })()}
      <p class="ar-note">${s.how}${t.since ? ' Since ' + day(t.since) + '.' : ''}</p></div>`;
  };

  function race(D) {
    const days = [...new Set(D.filter((x) => x.result === 'W' || x.result === 'L').map((x) => x.date))].sort();
    if (!days.length) return '<p class="ar-mut">Nothing graded yet.</p>';
    const lines = LINES.map((s) => {
      const r = D.filter((x) => s.f(x) && (x.result === 'W' || x.result === 'L'));
      if (!r.length) return { s, pts: [] };
      const first = days.indexOf(r.map((x) => x.date).sort()[0]);
      let c = 0;
      return { s, pts: [{ i: first, c: 0 }].concat(days.slice(first).map((d, k) => {
        const x = r.filter((y) => y.date === d), u = x.reduce((a, y) => a + (y.units || 0), 0); c += u;
        return { i: first + k + 1, c, d, u, w: x.filter((y) => y.result === 'W').length, n: x.length };
      })) };
    });
    const vals = [0].concat(...lines.map((l) => l.pts.map((p) => p.c))), lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo || 1;
    const W = 700, H = 200, x = (i) => 46 + (W - 130) * i / Math.max(days.length, 1), y = (v) => 18 + (H - 48) * (hi - v) / sp, every = Math.ceil(days.length / 7);
    // keep the end labels from sitting on top of each other
    const ends = lines.filter((l) => l.pts.length).map((l) => { const p = l.pts[l.pts.length - 1]; return { l, p, ly: y(p.c) + 4 }; }).sort((a, b) => a.ly - b.ly);
    ends.forEach((e, i) => { if (i && e.ly < ends[i - 1].ly + 14) e.ly = ends[i - 1].ly + 14; });
    return `<div class="pp-legend">${lines.map((l) => `<span>${key(l.s)}${l.s.name}${l.pts.length ? '' : ' (nothing graded yet)'}</span>`).join('')}</div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Running units for each way of picking">
      <line x1="46" x2="${W - 84}" y1="${y(0)}" y2="${y(0)}" stroke="#25324a"/><text x="6" y="${y(0) + 4}" fill="#8fa0bd" font-size="11">0u</text>` +
      days.map((d, i) => ((days.length - 1 - i) % every === 0 ? `<text x="${x(i + 1)}" y="${H - 6}" text-anchor="middle" fill="#8fa0bd" font-size="11">${day(d)}</text>` : '')).join('') +
      lines.filter((l) => l.pts.length).map((l) => `<polyline fill="none" stroke="${l.s.color}" stroke-width="2"${l.s.dash ? ` stroke-dasharray="${l.s.dash}"` : ''} points="${l.pts.map((p) => x(p.i) + ',' + y(p.c)).join(' ')}"/>` +
        l.pts.filter((p) => p.d).map((p) => `<g data-tip="${l.s.name}, ${day(p.d)}: ${p.w}-${p.n - p.w}, ${sg(p.u)}u that day, ${sg(p.c)}u total"><circle cx="${x(p.i)}" cy="${y(p.c)}" r="10" fill="transparent"/>
          <circle cx="${x(p.i)}" cy="${y(p.c)}" r="4" fill="${l.s.color}" stroke="#131c2e" stroke-width="2"/></g>`).join('')).join('') +
      ends.map((e) => `<text x="${x(e.p.i) + 10}" y="${e.ly}" fill="#eef3fb" font-size="12" font-weight="700">${sg(e.p.c)}u</text>`).join('') + '</svg>';
  }

  // change 64 (user): one bet slip per way, today's picks only, with arrows to step through them (puck time order)
  const at = { model: 0, boost: 0, rule: 0, pk: 0, fix: 0 };
  const deck = (D, set) => D.filter((x) => x.set === set && x.today).sort((a, b) => String(a.start_utc).localeCompare(String(b.start_utc)) ||
    (b.edge || 0) - (a.edge || 0) || String(a.player).localeCompare(String(b.player)));
  function slip(x, also) {
    const top = (k) => { const o = x[k], q = x[k === 'dk' ? 'mgm' : 'dk']; return o != null && (q == null || dec(o) >= dec(q)); };
    const res = { W: '<span class="sl-won">✓ Won</span>', L: '<span class="sl-lost">✗ Lost</span>', Void: 'Void' }[x.result] || 'Pending';
    const note = x.set === 'rule' || x.set === 'pk' ? `${x.opp} penalty kill #${x.opp_rank} weakest` : x.set === 'fix' ? `Fix ${pc(x.fix)} vs book ${pc(x.fair)} · edge ${sg(x.edge, 1)}` : `Edge ${sg(x.edge, 1)}`;
    const end = x.result === 'Pending' ? `<span>${x.today && x.start_utc ? et(x.start_utc) : 'To play'}</span>` : `<span class="${x.units > 0 ? 'sl-won' : x.units < 0 ? 'sl-lost' : ''}">${sg(x.units)}u</span>`;
    return `<article class="sl-slip r${x.result}"><header><span>${esc(x.game.replace('@', ' @ '))} · ${day(x.date)}</span><span>${res}</span></header>
      <div class="sl-who">${esc(x.player)}${sideChip(x)}</div><div class="sl-what">1+ PPP</div>
      <div class="sl-books">${[['dk', 'DraftKings'], ['mgm', 'BetMGM']].map(([k, n]) => `<div class="${top(k) ? 'top' : ''}">${n}<b>${am(x[k])}</b></div>`).join('')}</div>
      <div class="sl-foot"><span>${esc(note)}</span><span>Stake 1u</span>${end}</div>
      <div class="pp-also">${also.length ? 'Also picked by ' + also.map((s) => `<span>${dot(s)}${byId[s].name}</span>`).join('') + (both(x) ? '<span class="pp-both">BOTH</span>' : '') : 'Only this way picked it'}</div></article>`;
  }
  function holder(D, s) {
    const r = deck(D, s.id), n = r.length;
    at[s.id] = n ? ((at[s.id] % n) + n) % n : 0;
    const x = r[at[s.id]];
    const also = x ? SETS.map((o) => o.id).filter((id) => id !== s.id && D.some((y) => y.set === id && y.date === x.date && y.player === x.player)) : [];
    const arrow = (step, glyph, label) => `<button type="button" class="pp-arrow" data-pstep="${step}" data-pway="${s.id}" aria-label="${label} ${s.name} pick" ${n < 2 ? 'disabled' : ''}>${glyph}</button>`;
    return `<h3 class="pp-set">${dot(s.id)}${s.name}</h3>
      ${x ? slip(x, also) : '<article class="sl-slip pp-empty">' + 'No picks today.' + '</article>'}
      <div class="pp-nav">${arrow(-1, '‹', 'Previous')}<span class="ar-mut" aria-live="polite">${n ? at[s.id] + 1 : 0} of ${n}</span>${arrow(1, '›', 'Next')}</div>`;
  }
  function decks(D) {
    if (pub()) return '';   // today's picks stay off the public page
    const T = D.filter((x) => x.today), players = new Set(T.map((x) => x.player)).size;
    const head = T.length ? `Today's picks \u00b7 ${players} players (${day(T[0].date)})` : "Today's picks";
    return `<h2 class="pp-h">${head}</h2><p class="ar-note">Use the arrows to move through each way's picks for today. The better price is highlighted.</p>
      <div class="pp-decks">${SETS.map((s) => `<div class="pp-deck" data-pdeck="${s.id}">${holder(D, s)}</div>`).join('')}</div>`;
  }

  const sel = (k, label, opts, f) => `<select class="dash-select" data-pf="${k}" aria-label="${label}"><option value="">${label}: all</option>` +
    opts.map((o) => `<option value="${esc(o)}" ${F[k] === o ? 'selected' : ''}>${esc(f ? f(o) : o)}</option>`).join('') + '</select>';
  const th = (k, t, l) => `<th class="${l ? 'l' : ''}"><button type="button" data-ps="${k}" class="${F.key === k ? 'on' : ''}">${t}${F.key === k ? (F.dir < 0 ? ' ▼' : ' ▲') : ''}</button></th>`;
  // Change 84 (Dec 10; user): the same From / To boxes also sit in the pick table's filter row, as on the Tracker tab; both set one range.
  const range = (dates) => {
    const dsel = (k, label) => `<select class="dash-select" data-pr="${k}" aria-label="${label} date"><option value="">${label}: ${k === 'from' ? 'first day' : 'latest'}</option>` +
      dates.map((o) => `<option value="${o}" ${F[k] === o ? 'selected' : ''}>${day(o)}</option>`).join('') + '</select>';
    return `<span class="ar-mut">Dates</span>${dsel('from', 'From')}${dsel('to', 'To')}` + (F.from || F.to ? '<button type="button" class="dash-select" data-prange style="cursor:pointer">All dates</button>' : '');
  };
  function history(D) {
    const r = D.filter((x) => (!F.set || x.set === F.set) && (!F.side || (F.side === 'both' ? both(x) : (F.side === 'home') === isHome(x))) && (!F.result || x.result === F.result));
    r.sort((a, b) => { const p = a[F.key], q = b[F.key]; if (p == null && q == null) return 0; if (p == null) return 1; if (q == null) return -1;
      return (p > q ? 1 : p < q ? -1 : String(a.player).localeCompare(String(b.player)) * F.dir) * F.dir; });
    const t = tally(r);
    const price = (x, k) => (x[k] == null ? '<span class="ar-mut">·</span>' : x.odds === x[k] ? `<span class="ar-best">${am(x[k])}</span>` : am(x[k]));
    const res = (x) => ({ W: '<span class="ar-pos">✓ Won</span>', L: '<span class="ar-neg">✗ Lost</span>', Void: '<span class="ar-mut">Void</span>' }[x.result] || '<span class="ar-mut">Pending</span>');
    return `<h2 class="pp-h">Every power-play pick</h2>
      <div class="ar-filters">${range([...new Set(ALL.map((x) => x.date))].sort().reverse())}${sel('set', 'Way', SETS.map((s) => s.id), (s) => byId[s].name)}${sel('side', 'Side', ['home', 'road', 'both'], (v) => ({ home: 'Home', road: 'Road', both: 'Both tests' }[v]))}${sel('result', 'Result', pub() ? ['W', 'L', 'Void'] : ['W', 'L', 'Pending', 'Void'])}
        <span class="ar-mut">${r.length} picks · ${t.w}-${t.l} · ${sg(t.u)}u</span></div>
      <div class="ar-card" style="padding:6px"><div class="ar-scroll"><table class="ar-table"><thead><tr>${th('date', 'Date', 1)}${th('set', 'Way', 1)}${th('player', 'Player', 1)}${th('game', 'Game', 1)}<th class="l"><span class="ar-lab">Side</span></th>${th('dk', 'DraftKings')}${th('mgm', 'BetMGM')}${th('edge', 'Edge')}${th('result', 'Result')}${th('units', 'Units')}</tr></thead><tbody>` +
      (r.slice(0, F.shown).map((x) => `<tr><td class="l ar-mut">${day(x.date)}</td><td class="l">${dot(x.set)}${byId[x.set].name}</td><td class="l"><b>${esc(x.player)}</b></td><td class="l ar-mut">${esc(x.game.replace('@', ' @ '))}</td><td class="l">${sideChip(x)}${both(x) ? '<span class="pp-both">BOTH</span>' : ''}</td>
        <td>${price(x, 'dk')}</td><td>${price(x, 'mgm')}</td><td>${x.edge == null ? '<span class="ar-mut">·</span>' : sg(x.edge, 1)}</td><td>${res(x)}</td>
        <td class="${x.units > 0 ? 'ar-pos' : x.units < 0 ? 'ar-neg' : 'ar-mut'}">${sg(x.units)}</td></tr>`).join('') || '<tr><td class="l" colspan="10">No picks match.</td></tr>') +
      `</tbody></table></div>${r.length > F.shown ? `<button type="button" class="ar-more" data-pmore>Show more (${r.length - F.shown} left)</button>` : ''}</div>
      <p class="ar-note">1 unit a pick for all five, so they compare fairly. The highlighted price is the one the pick is scored at. The trend rule and Home vs weak PK have no edge number: they do not use the sim. Side: HOME or ROAD for the player's team; BOTH = the trend rule and the home boost test picked him the same night.</p>`;
  }

  dash.draw('power', (e) => {
    const d = dash.data('ppp_board');
    if (d.status !== 'ok' || !Array.isArray(d.data)) { e.innerHTML = '<p class="ar-mut">No power-play data yet.</p>'; return; }
    ALL = d.data; const dates = [...new Set(ALL.map((x) => x.date))].sort().reverse();
    const D = ALL.filter(inRange), on = F.from || F.to;
    e.innerHTML = `<div class="ar-filters">${range(dates)}
        <span class="ar-mut">${on ? 'Score cards, chart and table show ' + (F.from ? day(F.from) : 'the first day') + ' to ' + (F.to ? day(F.to) : 'the latest') + '.' : 'All dates.'}</span></div>
      <div class="pp-scores">${SETS.map((s) => scoreCard(s, D.filter((x) => x.set === s.id))).join('')}</div>
      ${decks(ALL)}
      <div class="ar-card"><div class="ar-lab">Running total, 1u a pick</div>${race(D)}</div>
      <div data-ppp-history>${history(D)}</div>`;
  });
  const redraw = () => { const h = document.querySelector('[data-ppp-history]'), d = dash.data('ppp_board'); if (h && d.status === 'ok') h.innerHTML = history(d.data.filter(inRange)); };
  document.addEventListener('click', (ev) => {
    const s = ev.target.closest('[data-ps]');
    if (s) { const k = s.getAttribute('data-ps'); if (F.key === k) F.dir *= -1; else { F.key = k; F.dir = ['set', 'player', 'game'].includes(k) ? 1 : -1; } redraw(); }
    else if (ev.target.closest('[data-prange]')) { F.from = F.to = ''; F.shown = 100; dash.draw('power'); }
    else if (ev.target.closest('[data-pmore]')) { F.shown += 200; redraw(); }
    const a = ev.target.closest('[data-pstep]'), d = dash.data('ppp_board');
    if (a && d.status === 'ok') {
      const set = a.getAttribute('data-pway'), step = a.getAttribute('data-pstep');
      at[set] += Number(step);
      const box = document.querySelector(`[data-pdeck="${set}"]`);
      box.innerHTML = holder(d.data, byId[set]);
      box.querySelector(`[data-pstep="${step}"]`).focus({ preventScroll: true });
    }
  });
  document.addEventListener('change', (ev) => {
    const k = ev.target.getAttribute && ev.target.getAttribute('data-pf');
    if (k) { F[k] = ev.target.value; F.shown = 100; redraw(); }
    const rk = ev.target.getAttribute && ev.target.getAttribute('data-pr');
    if (rk) { F[rk] = ev.target.value; if (F.from && F.to && F.from > F.to) { if (rk === 'from') F.to = F.from; else F.from = F.to; } F.shown = 100; dash.draw('power'); }
  });
})();
