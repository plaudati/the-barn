// Sim tab (game sim v1, same look as the review page) and Sim vs Books tab (FanDuel / DraftKings vs sim %).
window.nbSim = Object.assign({ boxSort: {}, eSort: 'edge', eDir: -1, eGame: 'all', eMkt: 'all', eUnit: 'all', eMin: 'all', eLo: '', eHi: '' }, window.nbSim || {});
(function () {
  const DASH = '—';
  const enc = (v) => String(v).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D');
  const pct = (x) => (x == null ? DASH : (+x).toFixed(1) + '%');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const mark = (e, src, field, where) => { e.setAttribute('data-source', src); e.setAttribute('data-field', field); if (where) e.setAttribute('data-where', where); return e; };
  // Dec 2, 2026 (change 28, user): the board shows the SHRUNK edge, the same number the tracker bets on: edge_adj from
  // sim_board.py (0.4 x the model's edge for goal props, 0.3 x for the rest; computed here for older odds files). The raw model
  // edge is kept as edge_model; EV at best uses the book-anchored final %.
  const shrink = (x) => {
    if (x.__shr) return x;
    const w = x.market === 'Goal' ? 0.4 : 0.3;
    x.edge_model = x.edge;
    if (x.edge_adj == null) x.edge_adj = Math.round(w * x.edge * 10) / 10;
    if (x.final_pct == null) x.final_pct = Math.round((x.fair_pct + x.edge_adj) * 10) / 10;
    x.edge = x.edge_adj;
    if (x.best_odds != null) { const dec = x.best_odds > 0 ? 1 + x.best_odds / 100 : 1 + 100 / -x.best_odds; x.ev = Math.round(1000 * (x.final_pct / 100 * dec - 1)) / 10; }
    x.__shr = true; return x;
  };
  const shrunk = new WeakMap();   // one copied, shrunk set of rows per loaded sim_odds dataset (the dataset's own rows are not changed)
  const ok = (id) => {
    const d = dash.data(id); if (d.status !== 'ok' || !Array.isArray(d.data)) return null;
    if (id !== 'sim_odds') return d.data;
    if (!shrunk.has(d.data)) shrunk.set(d.data, d.data.map((x) => shrink(Object.assign({}, x))));
    return shrunk.get(d.data);
  };
  const odds = (a) => (a == null ? DASH : a > 0 ? '+' + a : String(a));
  // sim % -> American odds the sim would post: over 50% is a favourite (negative), 50% or under is plus money
  const simOdds = (p) => { if (p == null || !(p > 0 && p < 100)) return DASH; return p > 50 ? '-' + Math.round(100 * p / (100 - p)) : '+' + Math.round(100 * (100 - p) / p); };
  const parse = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };
  // Dec 4, 2026 (user): the PPP background test's sim % next to the live Sim % on PPP rows. Display only: nothing bets on it.
  // Home players on PP1/PP2 get 1 - (1 - p)^1.32 (shadow.py PPP_HOME, change 46); road and no-PP players keep the live %.
  // Side and PP unit come from the sim_box dataset (matched by game + player).
  const PPP_HOME = 1.32, boxIdx = new WeakMap();
  // the sim_box row for an odds row (matched by game + player); null for moneylines and totals
  const boxOf = (x) => {
    const d = dash.data('sim_box'); if (d.status !== 'ok' || !Array.isArray(d.data)) return null;
    if (!boxIdx.has(d.data)) boxIdx.set(d.data, new Map(d.data.map((b) => [b.game + '|' + b.name, b])));
    return boxIdx.get(d.data).get(x.game + '|' + x.player) || null;
  };
  // change 155: the player's line tonight (L1-L4, D1-D4), and its sort order
  const unitOf = (x) => { const b = x.player ? boxOf(x) : null; return b && b.line ? b.line : null; };
  const unitRank = (x) => { const u = unitOf(x); return u ? (u[0] === 'D' ? 10 : 0) + Number(u.slice(1)) : null; };
  const ppp132 = (x) => {
    if (x.market !== 'PPP' || x.sim_pct == null) return null;
    const b = boxOf(x); if (!b) return null;
    return b.side === 'home' && (b.pp === 'PP1' || b.pp === 'PP2') ? Math.round(1000 * (1 - Math.pow(1 - x.sim_pct / 100, PPP_HOME))) / 10 : x.sim_pct;
  };

  // ---------- Sim tab ----------
  dash.draw('sim-n', (e) => { const g = ok('sim_games'); e.textContent = g && g.length ? Number(g[0].n).toLocaleString() : DASH; if (g && g.length) mark(e, 'sim_games', 'n', 'game=' + enc(g[0].game)); });

  function scoresSVG(host, g) {
    const rows = (parse(g.top_scores) || []).slice(0, 8);
    const W = 300, rh = 22, H = rows.length * rh + 6, max = d3.max(rows, (r) => r.pct) || 1;
    const svg = d3.select(host).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Most likely final scores');
    rows.forEach((r, i) => {
      const y = i * rh + 4, w = (W - 140) * r.pct / max;
      svg.append('text').attr('x', 0).attr('y', y + 14).text(`${g.away} ${r.away}–${r.home} ${g.home}${r.end !== 'REG' ? ' ' + r.end : ''}`);
      svg.append('rect').attr('x', 96).attr('y', y + 3).attr('width', w).attr('height', 14).attr('rx', 3).attr('fill', r.away > r.home ? 'var(--sv-away)' : 'var(--sv-home)').attr('opacity', 0.85);
      svg.append('text').attr('class', 'sv-val').attr('x', 100 + w).attr('y', y + 14).text(r.pct.toFixed(1) + '%');
    });
  }
  function totalsSVG(host, g) {
    const t = parse(g.totals) || {};
    const ks = Object.keys(t).map(Number).filter((k) => k <= 12).sort((a, b) => a - b);
    const W = 300, H = 150, base = 120, max = d3.max(ks, (k) => t[k]) || 1, bw = (W - 10) / Math.max(1, ks.length);
    const svg = d3.select(host).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Total goals distribution');
    [0.5, 1].forEach((f) => svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', base - (base - 14) * f).attr('y2', base - (base - 14) * f).attr('stroke', 'var(--sv-rule)'));
    const tip = el('div', 'sv-tip'); tip.hidden = true; host.append(tip);
    ks.forEach((k, i) => {
      const h = (base - 14) * t[k] / max, x = 5 + i * bw;
      svg.append('rect').attr('x', x + 2).attr('y', base - h).attr('width', bw - 4).attr('height', h).attr('rx', 2)
        .attr('fill', k > 5.5 ? 'var(--sv-home)' : 'var(--sv-ot)').attr('opacity', k > 5.5 ? 0.8 : 0.55);
      svg.append('rect').attr('x', x).attr('y', 0).attr('width', bw).attr('height', base).attr('fill', 'transparent')
        .on('pointerenter pointermove', (ev) => { const r = host.getBoundingClientRect(), s = svg.node().getBoundingClientRect(); tip.textContent = `${k} goals: ${t[k].toFixed(1)}%`; tip.style.left = (s.left - r.left + (x + bw / 2) / W * s.width) + 'px'; tip.style.top = (s.top - r.top + (base - h) / H * s.height) + 'px'; tip.hidden = false; })
        .on('pointerleave', () => { tip.hidden = true; });
      svg.append('text').attr('x', x + bw / 2).attr('y', base + 14).attr('text-anchor', 'middle').text(k);
    });
    svg.append('text').attr('x', W - 2).attr('y', 12).attr('text-anchor', 'end').text(`peak ${max.toFixed(1)}%`);
    svg.append('text').attr('x', 5).attr('y', H - 2).text('goals in game (incl. OT/SO winner) · red = over 5.5');
  }
  const COLS = [['name', 'Player'], ['toi', 'Min'], ['g', 'G'], ['a', 'A'], ['pts', 'P'], ['sog', 'SOG'], ['anytime', 'Goal %'], ['p1', '1+ Pt'], ['p2', '2+ Pt'], ['a1', '1+ A']];
  function boxTable(g, team, all) {
    const rows = all.filter((r) => r.team === team);
    const id = g.game + '|' + team, sortKey = window.nbSim.boxSort[id] || 'anytime';
    const color = team === g.away ? 'var(--sv-away)' : 'var(--sv-home)';
    const maxA = d3.max(rows, (r) => r.anytime) || 1, maxP = d3.max(rows, (r) => r.p1) || 1;
    rows.sort((a, b) => (sortKey === 'name' ? a.name.localeCompare(b.name) : b[sortKey] - a[sortKey]));
    const tb = el('table'); tb.setAttribute('data-source', 'sim_box'); tb.setAttribute('data-row-key', 'key');
    const hr = el('tr');
    COLS.forEach(([k, l]) => {
      const th = el('th', null, l + (k === sortKey ? ' ▾' : '')); th.setAttribute('data-field', k); th.tabIndex = 0;
      th.setAttribute('aria-sort', k === sortKey ? 'descending' : 'none');
      const go = () => { window.nbSim.boxSort[id] = k; dash.draw('sim-games'); };
      th.onclick = go; th.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
      hr.append(th);
    });
    const th = el('thead'); th.append(hr); tb.append(th);
    const body = el('tbody');
    rows.forEach((r) => {
      const tr = el('tr'); tr.setAttribute('data-key', enc(r.key));
      const n = el('td', null, r.name); n.append(el('span', 'sv-u', r.line + (r.pp ? ' · ' + r.pp : ''))); tr.append(n);
      tr.append(el('td', null, r.toi == null ? DASH : (+r.toi).toFixed(1)));
      ['g', 'a', 'pts', 'sog'].forEach((k) => tr.append(el('td', null, (+r[k]).toFixed(2))));
      [['anytime', maxA], ['p1', maxP]].forEach(([k, m]) => { const td = el('td', 'sv-heat'); const i = el('i'); i.style.width = (r[k] / m * 100).toFixed(0) + '%'; i.style.background = color; td.append(i, document.createTextNode(pct(r[k]))); tr.append(td); });
      tr.append(el('td', null, pct(r.p2)), el('td', null, pct(r.a1)));
      body.append(tr);
    });
    tb.append(body);
    const w = el('div', 'sv-tw'); w.append(tb); return w;
  }
  const fsv = (v) => (v == null ? DASH : d3.format('.3f')(v).replace(/^0/, ''));
  dash.draw('sim-games', (host) => {
    const gd = dash.data('sim_games'), bd = dash.data('sim_box');
    if (gd.status !== 'ok' || bd.status !== 'ok') { host.replaceChildren(el('p', 'sv-meta', gd.status === 'error' || bd.status === 'error' ? 'Failed to load the sim.' : DASH)); return; }
    host.replaceChildren(...gd.data.map((g) => {
      const A = g.away, H = g.home, w = 'game=' + enc(g.game);
      const sheet = el('article', 'sv-sheet'); sheet.id = 'sim-' + g.game.replace('@', '-at-');
      const strip = el('div', 'sv-strip');
      const left = el('div'), m = el('div', 'sv-match'); m.append(el('span', 'sv-a', A), el('span', 'sv-at', 'at'), el('span', 'sv-h', H));
      left.append(m, el('div', 'sv-meta', [g.start, g.arena].filter(Boolean).join(' · ')));
      const gl = el('div', 'sv-goalies');
      [[A, 'away'], [H, 'home']].forEach(([t, s]) => {
        const sp = el('span'); sp.append(el('b', null, t + ' '), mark(el('span', null, g[s + '_goalie']), 'sim_games', s + '_goalie', w), document.createTextNode(' '));
        const meta = el('span', 'sv-meta', `${fsv(g[s + '_g_sv'])} SV%, GSAx ${g[s + '_g_gsax'] == null ? DASH : d3.format('+.1f')(g[s + '_g_gsax'])}`);
        sp.append(meta, el('span', 'sv-pill', g[s + '_g_status'] || 'Unconfirmed')); gl.append(sp);
      });
      strip.append(left, gl);
      const grid = el('div', 'sv-grid');
      const fav = g.win_away >= g.win_home ? 'away' : 'home';
      const c1 = el('div', 'sv-cell'); c1.append(el('p', 'sv-lab', 'Win probability'));
      const big = el('div', 'sv-big'); big.style.color = fav === 'away' ? 'var(--sv-away)' : 'var(--sv-home)';
      big.append(document.createTextNode(g[fav] + ' '), mark(el('span', null, Math.round(g['win_' + fav]) + '%'), 'sim_games', 'win_' + fav, w));
      const bar = el('div', 'sv-wbar'); bar.setAttribute('aria-hidden', 'true');
      const ba = el('span'); ba.style.width = g.win_away + '%'; ba.style.background = 'var(--sv-away)';
      const bh = el('span'); bh.style.width = g.win_home + '%'; bh.style.background = 'var(--sv-home)'; bar.append(ba, bh);
      const lg = el('div', 'sv-legend');
      const la = el('span', null, A + ' '); la.append(mark(el('span', null, pct(g.win_away)), 'sim_games', 'win_away', w));
      const lh = el('span', null, H + ' '); lh.append(mark(el('span', null, pct(g.win_home)), 'sim_games', 'win_home', w)); lg.append(la, lh);
      const kv = el('dl', 'sv-kv');
      const kvp = (k, ...v) => { const dd = el('dd'); dd.append(...v); kv.append(el('dt', null, k), dd); };
      kvp('Average score', document.createTextNode(A + ' '), mark(el('span', null, (+g.avg_away).toFixed(2)), 'sim_games', 'avg_away', w), document.createTextNode(' – '), mark(el('span', null, (+g.avg_home).toFixed(2)), 'sim_games', 'avg_home', w), document.createTextNode(' ' + H));
      kvp('Expected goals in', mark(el('span', null, (+g.lam_away).toFixed(2)), 'sim_games', 'lam_away', w), document.createTextNode(' / '), mark(el('span', null, (+g.lam_home).toFixed(2)), 'sim_games', 'lam_home', w));
      kvp('Ends in regulation', mark(el('span', null, pct(g.reg)), 'sim_games', 'reg', w));
      kvp('Overtime / shootout', mark(el('span', null, pct(g.ot)), 'sim_games', 'ot', w), document.createTextNode(' / '), mark(el('span', null, pct(g.so)), 'sim_games', 'so', w));
      c1.append(big, bar, lg, kv);
      const c2 = el('div', 'sv-cell'); c2.append(el('p', 'sv-lab', 'Most likely final scores')); mark(c2, 'sim_games', 'top_scores', w); scoresSVG(c2, g);
      const c3 = el('div', 'sv-cell'); const l3 = el('p', 'sv-lab', 'Total goals · avg '); l3.append(mark(el('span', null, (+g.total_avg).toFixed(2)), 'sim_games', 'total_avg', w));
      c3.append(l3); mark(c3, 'sim_games', 'totals', w); totalsSVG(c3, g);
      const kv3 = el('dl', 'sv-kv');
      [['Over 4.5', 'over_45'], ['Over 5.5', 'over_55'], ['Over 6.5', 'over_65']].forEach(([l, f]) => { const dd = el('dd'); dd.append(mark(el('span', null, pct(g[f])), 'sim_games', f, w)); kv3.append(el('dt', null, l), dd); });
      c3.append(kv3);
      grid.append(c1, c2, c3);
      const boxes = el('div');
      [A, H].forEach((t) => {
        const b = el('div', 'sv-box'), h = el('h3', 'sv-box-h'), s = el('span', null, t + ' box score'); s.style.color = t === A ? 'var(--sv-away)' : 'var(--sv-home)';
        h.append(s, el('span', 'sv-meta', 'per-game averages · click a column to sort')); b.append(h, boxTable(g, t, bd.data)); boxes.append(b);
      });
      sheet.append(strip, grid, boxes);
      return sheet;
    }));
  });

  // ---------- Sim vs Books tab ----------
  // change 156: the edge filter is a From / To range on the RAW edge (an empty box = no limit), both ends included
  const inRange = (e, lo, hi) => (lo === '' || e >= +lo) && (hi === '' || e <= +hi);
  // change 128: a bet must clear the bar AND its final % must cover the price's break-even (totals are never bet)
  const breakEven = (a) => (a > 0 ? 10000 / (a + 100) : -100 * a / (100 - a));
  // change 134: point bets priced +100 to +149 are not bet either (same rule as betlog.skips_price)
  const passes = (x) => x.edge > 1.5 && x.market !== 'Total' && x.final_pct >= breakEven(x.best_odds)
    && !(x.market === 'Points' && x.best_odds >= 100 && x.best_odds < 150);
  const eRows = () => {
    const r = ok('sim_odds'); if (!r) return null; const s = window.nbSim;
    return r.filter((x) => (s.eGame === 'all' || x.game === s.eGame) && (s.eMkt === 'all' || x.market === s.eMkt) && (s.eUnit === 'all' || unitOf(x) === s.eUnit) && (s.eMin !== 'bar' || passes(x)) && inRange(x.edge_model, s.eLo, s.eHi));
  };
  dash.draw('edge-game', (sel) => {
    const g = ok('sim_games');
    sel.replaceChildren(new Option('All games', 'all'), ...(g || []).map((x) => new Option(x.away + ' @ ' + x.home, x.game)));
    sel.value = window.nbSim.eGame;
    sel.onchange = () => { window.nbSim.eGame = sel.value; ['edge-table', 'edge-count'].forEach((n) => dash.draw(n)); };
  });
  dash.draw('edge-count', (e) => { const r = eRows(); e.textContent = r ? String(r.length) : DASH; });
  dash.draw('edge-5', (e) => { const r = ok('sim_odds'); e.textContent = r ? String(r.filter((x) => passes(x) && (x.best_book !== 'MGM' || x.mgm_live)).length) : DASH; });   // mgm_live: change 62 (older files: BetMGM was display only)
  dash.draw('edge-top', (e) => {
    const r = ok('sim_odds'); if (!r || !r.length) { e.textContent = DASH; return; }
    const t = r.slice().sort((a, b) => b.edge - a.edge)[0];
    e.replaceChildren(document.createTextNode(t.selection + ' '), mark(el('span', null, (t.edge > 0 ? '+' : '') + t.edge.toFixed(1)), 'sim_odds', 'edge', 'key=' + enc(t.key)), document.createTextNode(' pts'));
  });
  dash.draw('edge-ml', (e) => {
    const r = ok('sim_odds'); if (!r) { e.textContent = DASH; return; }
    const m = r.filter((x) => x.market === 'Moneyline' || x.market === 'Total').sort((a, b) => b.edge - a.edge)[0];
    if (!m) { e.textContent = DASH; return; }
    e.replaceChildren(document.createTextNode(m.selection + (m.market === 'Total' ? ' (' + m.game.replace('@', ' @ ') + ')' : '') + ' '), mark(el('span', null, (m.edge > 0 ? '+' : '') + m.edge.toFixed(1)), 'sim_odds', 'edge', 'key=' + enc(m.key)), document.createTextNode(' pts'));
  });
  dash.draw('edge-table', (tb) => {
    const r = eRows(); if (!r) { tb.replaceChildren(); return; }
    const k = window.nbSim.eSort, d = window.nbSim.eDir;
    const v = (o) => (k === 'sim132' ? ppp132(o) : k === 'unit' ? unitRank(o) : o[k]);
    const rows = r.slice().sort((a, b) => { const x = v(a), y = v(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * d; });
    tb.replaceChildren(...rows.map((x) => {
      const tr = el('tr', passes(x) ? 'sv-hit' : null); tr.setAttribute('data-key', enc(x.key));
      // Dec 4 (user): bold the highest price shown among DK / FD / BetMGM (ties all bold); best_book = the tracker's pick (DK/FD; BetMGM too on PPP rows, change 62; Bally Bet, change 153).
      const px = { DK: x.dk_odds, FD: x.fd_odds, MGM: x.mgm_odds, BALLY: x.bally_odds }, dec = (a) => (a == null ? -1 : a > 0 ? 1 + a / 100 : 1 + 100 / -a);
      const top = Math.max(...Object.values(px).map(dec));
      const best = (b) => (px[b] != null && dec(px[b]) === top ? 'sv-best' : null);
      tr.append(el('td', null, x.selection), el('td', null, unitOf(x) || DASH), el('td', null, x.game.replace('@', ' @ ')), el('td', null, x.market), el('td', null, x.line == null ? DASH : String(x.line)),
        el('td', null, pct(x.sim_pct)), el('td', null, simOdds(x.sim_pct)),
        el('td', best('DK'), odds(x.dk_odds)), el('td', null, pct(x.dk_fair)), el('td', best('FD'), odds(x.fd_odds)), el('td', null, pct(x.fd_fair)), el('td', best('MGM'), odds(x.mgm_odds)), el('td', null, pct(x.mgm_fair)), el('td', best('BALLY'), odds(x.bally_odds)), el('td', null, pct(x.bally_fair)),
        el('td', null, pct(x.fair_pct)), el('td', null, pct(x.final_pct)), el('td', null, (x.edge_model > 0 ? '+' : '') + x.edge_model.toFixed(1)), el('td', passes(x) ? 'sv-pos' : x.edge <= -1.5 ? 'sv-neg' : null, (x.edge > 0 ? '+' : '') + x.edge.toFixed(1)),
        el('td', null, x.best_book + ' ' + odds(x.best_odds)), el('td', x.ev > 0 ? 'sv-pos' : 'sv-neg', (x.ev > 0 ? '+' : '') + x.ev.toFixed(1) + '%'),
        el('td', 'sv-tag', x.no_vig));
      return tr;
    }));
  });
  document.querySelectorAll('#edge-table th[data-esort]').forEach((th) => th.classList.toggle('nb-on', th.getAttribute('data-esort') === window.nbSim.eSort));
  // change 155: one listener on the table, so a header added later (the public site's Team column) sorts too
  const edgeTable = document.getElementById('edge-table');
  if (edgeTable) edgeTable.addEventListener('click', (ev) => {
    const th = ev.target.closest('th[data-esort]'); if (!th) return;
    const k = th.getAttribute('data-esort');
    if (window.nbSim.eSort === k) window.nbSim.eDir *= -1; else { window.nbSim.eSort = k; window.nbSim.eDir = ['selection', 'team', 'unit', 'game', 'market', 'no_vig'].includes(k) ? 1 : -1; }
    edgeTable.querySelectorAll('th[data-esort]').forEach((x) => x.classList.toggle('nb-on', x.getAttribute('data-esort') === window.nbSim.eSort));
    dash.draw('edge-table');
  });
  [['edge-lo', 'eLo'], ['edge-hi', 'eHi']].forEach(([id, st]) => document.querySelectorAll('#' + id).forEach((i) => {
    i.value = window.nbSim[st];
    i.addEventListener('input', () => { window.nbSim[st] = i.value; dash.draw('edge-table'); dash.draw('edge-count'); });
  }));
  [['edge-mkt', 'eMkt'], ['edge-unit', 'eUnit'], ['edge-min', 'eMin']].forEach(([id, st]) => document.querySelectorAll('#' + id).forEach((s) => {
    s.value = window.nbSim[st];
    s.addEventListener('change', () => { window.nbSim[st] = s.value; dash.draw('edge-table'); dash.draw('edge-count'); });
  }));
})();
