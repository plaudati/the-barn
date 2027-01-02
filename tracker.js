// Change 62 (Dec 5, 2026; user): the Tracker tab ("Arena": every logged bet, sortable and filterable) and the Tonight's bets tab
// ("Bet slips"). Datasets tracker / tonight come from tracker_data.py. PPP rows carry the DraftKings and BetMGM prices (Bally Bet not shown, change 158).
(function () {
  // Change 83 (Dec 10; user): From / To date range replaces the one-date filter (totals, chart and table all follow it).
  const S = { from: '', to: '', market: '', result: '', book: '', key: 'date', dir: -1, shown: 150 };
  const T = { market: '', sort: 'time' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const am = (o) => (o == null ? '—' : (o > 0 ? '+' : '') + o);
  const dec = (o) => (o > 0 ? 1 + o / 100 : 1 + 100 / -o);
  const sg = (v, d) => (v == null ? '—' : (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + Math.abs(v).toFixed(d == null ? 2 : d));
  const day = (d) => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const et = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) + ' ET' : '');
  const uniq = (r, k) => [...new Set(r.map((x) => x[k]))];
  const get = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const best = (x, k) => x[k] != null && ['dk', 'mgm'].every((b) => x[b] == null || dec(x[k]) >= dec(x[b]));
  const tot = (r) => {
    const g = r.filter((x) => x.result === 'W' || x.result === 'L'), w = g.filter((x) => x.result === 'W').length;
    const u = g.reduce((a, x) => a + (x.units || 0), 0), st = g.reduce((a, x) => a + (x.stake || 0), 0);
    return { n: r.length, w, l: g.length - w, u, roi: st ? 100 * u / st : 0, pend: r.filter((x) => x.result === 'Pending').length };
  };

  // ---------------- Tracker
  function curve(r) {
    const days = uniq(r.filter((x) => x.result !== 'Pending'), 'date').sort();
    if (!days.length) return '<p class="ar-mut">No graded bets in this filter.</p>';
    let c = 0; const p = days.map((d) => { const u = r.filter((x) => x.date === d).reduce((a, x) => a + (x.units || 0), 0); c += u; return { d, u, c }; });
    const W = 700, H = 180, all = [0].concat(p.map((q) => q.c)), lo = Math.min(...all), hi = Math.max(...all), sp = hi - lo || 1;
    const x = (i) => 44 + (W - 96) * i / p.length, y = (v) => 28 + (H - 54) * (hi - v) / sp;
    const pts = [[x(0), y(0)]].concat(p.map((q, i) => [x(i + 1), y(q.c)])), every = Math.ceil(p.length / 7), end = pts[pts.length - 1];
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Running units by day">
      <line x1="44" x2="${W - 40}" y1="${y(0)}" y2="${y(0)}" stroke="#25324a"/><text x="6" y="${y(0) + 4}" fill="#8fa0bd" font-size="11">0u</text>
      <polyline fill="none" stroke="#5bb8ff" stroke-width="2" points="${pts.map((q) => q.join()).join(' ')}"/>` +
      p.map((q, i) => `<g data-tip="${day(q.d)}: ${sg(q.u)}u that day, ${sg(q.c)}u total"><rect x="${x(i + 1) - 10}" y="0" width="20" height="${H}" fill="transparent"/>
        <circle cx="${x(i + 1)}" cy="${y(q.c)}" r="3.5" fill="#5bb8ff" stroke="#131c2e" stroke-width="1.5"/></g>` +
        ((p.length - 1 - i) % every === 0 ? `<text x="${x(i + 1)}" y="${H - 5}" text-anchor="middle" fill="#8fa0bd" font-size="11">${day(q.d)}</text>` : '')).join('') +
      `<text x="${end[0]}" y="${end[1] - 10}" text-anchor="middle" fill="#eef3fb" font-size="12" font-weight="700">${sg(p[p.length - 1].c)}u</text></svg>`;
  }
  const sel = (k, label, opts, f) => `<select class="dash-select" data-tf="${k}" aria-label="${label}"><option value="">${label}: all</option>` +
    opts.map((o) => `<option value="${esc(o)}" ${S[k] === o ? 'selected' : ''}>${esc(f ? f(o) : o)}</option>`).join('') + '</select>';
  const dsel = (k, label, opts) => `<select class="dash-select" data-tf="${k}" aria-label="${label} date"><option value="">${label}: ${k === 'from' ? 'first day' : 'latest'}</option>` +
    opts.map((o) => `<option value="${esc(o)}" ${S[k] === o ? 'selected' : ''}>${esc(day(o))}</option>`).join('') + '</select>';
  const range = (ds) => `<span class="ar-mut">Dates</span>${dsel('from', 'From', ds)}${dsel('to', 'To', ds)}` +
    (S.from || S.to ? '<button type="button" class="dash-select" data-trange style="cursor:pointer">All dates</button>' : '');
  const th = (k, t, l) => `<th class="${l ? 'l' : ''}"><button type="button" data-ts="${k}" class="${S.key === k ? 'on' : ''}">${t}${S.key === k ? (S.dir < 0 ? ' ▼' : ' ▲') : ''}</button></th>`;
  const ppp = (x, k) => (x.market !== 'PPP' || x[k] == null ? '<span class="ar-mut">·</span>' : best(x, k) ? `<span class="ar-best">${am(x[k])}</span>` : am(x[k]));
  const resCell = (x) => ({ W: '<span class="ar-pos">✓ Won</span>', L: '<span class="ar-neg">✗ Lost</span>', Void: '<span class="ar-mut">Void</span>' }[x.result] || '<span class="ar-mut">Pending</span>');

  dash.draw('tracker', (e) => {
    const D = get('tracker'); if (!D) { e.innerHTML = '<p class="ar-mut">No tracker data yet.</p>'; return; }
    const r = D.filter((x) => (!S.from || x.date >= S.from) && (!S.to || x.date <= S.to) && ['market', 'result', 'book'].every((k) => !S[k] || x[k] === S[k]));
    r.sort((a, b) => { const p = a[S.key], q = b[S.key]; if (p == null && q == null) return 0; if (p == null) return 1; if (q == null) return -1;
      return (p > q ? 1 : p < q ? -1 : (b.edge || 0) - (a.edge || 0)) * S.dir; });
    const t = tot(r);
    e.innerHTML = `<div class="ar-board"><div class="ar-card"><div class="ar-lab">Units won or lost</div><div class="ar-hero ${t.u >= 0 ? 'ar-pos' : 'ar-neg'}">${sg(t.u)}</div>
        <div class="ar-mini"><div><b>${t.w}-${t.l}</b><span class="ar-lab">Record</span></div><div><b>${sg(t.roi, 1)}%</b><span class="ar-lab">Return</span></div><div><b>${t.pend}</b><span class="ar-lab">Pending</span></div></div></div>
      <div class="ar-card"><div class="ar-lab">Running total by day</div>${curve(r)}</div></div>
      <div class="ar-filters">${range(uniq(D, 'date').sort().reverse())}${sel('market', 'Market', uniq(D, 'market').sort())}${sel('result', 'Result', ['W', 'L', 'Pending', 'Void'])}${sel('book', 'Book', uniq(D, 'book').sort())}<span class="ar-mut">${r.length} bets</span></div>
      <div class="ar-card" style="padding:6px"><div class="ar-scroll"><table class="ar-table"><thead><tr>${th('date', 'Date', 1)}${th('game', 'Game', 1)}${th('bet', 'Bet', 1)}${th('market', 'Market', 1)}${th('edge', 'Edge')}${th('odds', 'Odds')}${th('book', 'Book')}${th('dk', 'DK PPP')}${th('mgm', 'MGM PPP')}${th('stake', 'Stake')}${th('result', 'Result')}${th('units', 'Units')}</tr></thead><tbody>` +
      (r.slice(0, S.shown).map((x) => `<tr><td class="l ar-mut">${day(x.date)}</td><td class="l">${esc(x.game.replace('@', ' @ '))}</td><td class="l"><b>${esc(x.bet)}</b></td><td class="l ar-mut">${esc(x.market)}</td>
        <td>${sg(x.edge, 1)}</td><td><b>${am(x.odds)}</b></td><td class="ar-mut">${esc(x.book)}</td><td>${ppp(x, 'dk')}</td><td>${ppp(x, 'mgm')}</td><td>${x.stake == null ? '—' : x.stake + 'u'}</td><td>${resCell(x)}</td>
        <td class="${x.units > 0 ? 'ar-pos' : x.units < 0 ? 'ar-neg' : 'ar-mut'}">${sg(x.units)}</td></tr>`).join('') || '<tr><td class="l" colspan="12">No bets match.</td></tr>') +
      `</tbody></table></div>${r.length > S.shown ? `<button type="button" class="ar-more" data-tmore>Show more (${r.length - S.shown} left)</button>` : ''}</div>
      <p class="ar-note">Edge: before Dec 3 it is the model's raw edge; from Dec 3 it is the shrunk edge the bets are chosen on. Stakes before Dec 3 were 0.5u to 1.5u by edge.</p>`;
  });

  // ---------------- Tonight's bets
  dash.draw('tonight', (e) => {
    const D = get('tonight'); if (!D || !D.length) { e.innerHTML = '<p>No bets posted yet today.</p>'; return; }
    const r = D.filter((x) => !T.market || x.market === T.market);
    const key = { time: (a, b) => String(a.start_utc).localeCompare(String(b.start_utc)) || b.edge - a.edge, edge: (a, b) => b.edge - a.edge, odds: (a, b) => dec(b.odds) - dec(a.odds) };
    r.sort(key[T.sort]);
    const t = tot(r), games = uniq(D, 'game').length, staked = r.reduce((a, x) => a + (x.stake || 0), 0);
    const card = (x) => {
      const parts = x.bet.split(' · '), who = parts.length > 1 ? parts[1] : x.bet, what = parts.length > 1 ? parts[0] : x.market;
      const price = x.market === 'PPP' && !String(x.book).startsWith('BALLY')   // a bet logged at Bally keeps its own price line
        ? `<div class="sl-books">${[['dk', 'DraftKings'], ['mgm', 'BetMGM']].map(([k, n]) => `<div class="${x[k] != null && best(x, k) ? 'top' : ''}">${n}<b>${am(x[k])}</b></div>`).join('')}</div>`
        : `<div class="sl-price"><span class="sl-odds">${am(x.odds)}</span><span>${x.book === 'DK' ? 'DraftKings' : x.book === 'FD' ? 'FanDuel' : x.book === 'BALLY' ? 'Bally Bet' : esc(x.book)}</span></div>`;
      const res = { W: '<span class="sl-won">✓ Won</span>', L: '<span class="sl-lost">✗ Lost</span>' }[x.result] || (x.result === 'Void' ? 'Void' : et(x.start_utc));
      return `<article class="sl-slip r${x.result}"><header><span>${esc(x.game.replace('@', ' @ '))}${x.team ? ' · ' + esc(x.team) : ''}</span><span>${res}</span></header>
        <div class="sl-who">${x.team && parts.length > 1 && !['Moneyline', 'Total'].includes(x.market) ? nbPick.link(who, x.team, esc(who)) : esc(who)}</div><div class="sl-what">${esc(what)}</div>${price}
        <div class="sl-foot"><span>Edge ${sg(x.edge, 1)}</span><span>Stake ${x.stake}u</span><span>${x.units == null ? '' : sg(x.units) + 'u'}</span></div></article>`;
    };
    e.innerHTML = `<div class="sl-stats"><div class="sl-st"><small>${day(D[0].date)}</small><b>${r.length} bets</b><small>across ${games} games</small></div>
        <div class="sl-st"><small>Total stake</small><b>${staked.toFixed(2)}u</b><small>${t.pend} still pending</small></div>
        <div class="sl-st"><small>Tonight so far</small><b>${t.w}-${t.l}</b><small>${sg(t.u)}u</small></div></div>
      <div class="sl-bar"><div class="sl-chips">${[''].concat(uniq(D, 'market').sort()).map((m) => `<button type="button" data-nm="${esc(m)}" class="${T.market === m ? 'on' : ''}">${esc(m || 'All')}</button>`).join('')}</div>
        <select class="dash-select" data-nsort aria-label="Sort bets">${[['time', 'Puck drop'], ['edge', 'Biggest edge'], ['odds', 'Longest odds']].map(([k, n]) => `<option value="${k}" ${T.sort === k ? 'selected' : ''}>Sort: ${n}</option>`).join('')}</select></div>
      <div class="sl-grid">${r.map(card).join('')}</div>`;
  });

  document.addEventListener('click', (ev) => {
    const s = ev.target.closest('[data-ts]'), m = ev.target.closest('[data-nm]');
    if (s) { const k = s.getAttribute('data-ts'); if (S.key === k) S.dir *= -1; else { S.key = k; S.dir = ['game', 'bet', 'market', 'book'].includes(k) ? 1 : -1; } dash.draw('tracker'); }
    else if (ev.target.closest('[data-trange]')) { S.from = S.to = ''; S.shown = 150; dash.draw('tracker'); }
    else if (ev.target.closest('[data-tmore]')) { S.shown += 300; dash.draw('tracker'); }
    else if (m) { T.market = m.getAttribute('data-nm'); dash.draw('tonight'); }
  });
  document.addEventListener('change', (ev) => {
    const k = ev.target.getAttribute && ev.target.getAttribute('data-tf');
    if (k) { S[k] = ev.target.value; if (S.from && S.to && S.from > S.to) { if (k === 'from') S.to = S.from; else S.from = S.to; } S.shown = 150; dash.draw('tracker'); }
    else if (ev.target.hasAttribute && ev.target.hasAttribute('data-nsort')) { T.sort = ev.target.value; dash.draw('tonight'); }
  });
  document.addEventListener('mousemove', (ev) => {
    const g = ev.target.closest && ev.target.closest('[data-tip]'); let tip = document.getElementById('bt-tip');
    if (!g) { if (tip) tip.style.display = 'none'; return; }
    if (!tip) { tip = document.createElement('div'); tip.id = 'bt-tip'; document.body.appendChild(tip); }
    tip.textContent = g.getAttribute('data-tip'); tip.style.display = 'block';
    tip.style.left = Math.min(ev.clientX + 12, window.innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (ev.clientY + 12) + 'px';
  });
})();
