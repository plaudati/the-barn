// "Model accuracy" tab: summary of the daily model log (minutes, probabilities, games, lineups, goalies). Reads the model_summary dataset (flat rows: section, label, n, v1..v4, text).
(function () {
  const DASH = '—';
  const enc = (v) => String(v).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const mark = (e, field, r) => { e.setAttribute('data-source', 'model_summary'); e.setAttribute('data-field', field); e.setAttribute('data-where', 'section=' + enc(r.section) + '&label=' + enc(r.label)); return e; };
  const fx = (v, d) => (v == null ? DASH : Number(v).toFixed(d == null ? 2 : d));
  const sg = (v, d) => (v == null ? DASH : (v > 0 ? '+' : '') + Number(v).toFixed(d == null ? 2 : d));
  const pc = (v) => (v == null ? DASH : Number(v).toFixed(1) + '%');
  const pc0 = (v) => (v == null ? DASH : Number(v).toFixed(0) + '%');
  const rows = (R, s) => R.filter((r) => r.section === s);

  function tbl(head, body) {
    const t = el('table'), th = el('thead'), hr = el('tr');
    head.forEach((h) => hr.append(el('th', null, h))); th.append(hr); t.append(th);
    const tb = el('tbody'); body.forEach((cells) => { const tr = el('tr'); cells.forEach((c) => tr.append(c)); tb.append(tr); }); t.append(tb);
    const w = el('div', 'sv-edge-wrap'); w.style.maxHeight = 'none'; w.append(t); return w;
  }
  const td = (text, field, r, cls) => { const c = el('td', cls || null, text); if (field && r) mark(c, field, r); return c; };
  function card(title, intro, ...kids) {
    const s = el('section', 'sv-notes'); s.append(el('h2', null, title));
    if (intro) { const p = el('p', null, intro); p.style.margin = '0 0 10px'; p.style.color = 'var(--sv-muted)'; p.style.maxWidth = '85ch'; s.append(p); }
    s.append(...kids); return s;
  }
  function tile(label, value, sub, r, field) {
    const t = el('div', 'sv-tile'); t.append(el('p', 'sv-lab', label));
    const big = el('div', 'sv-big', value); if (r) mark(big, field, r); t.append(big);
    if (sub) t.append(el('div', 'sv-meta', sub)); return t;
  }

  function render(host, R) {
    const out = [];
    const hl = (lab) => rows(R, 'headline').find((r) => r.label === lab);
    const tiles = el('div', 'sv-tiles');
    const nights = hl('Nights logged'), pg = hl('Player-games scored'), sim = hl('Sim minutes: average miss'), sea = hl('Season-average minutes: average miss'), l4 = hl('Last-4-game minutes: average miss');
    if (nights) tiles.append(tile('Nights logged', String(nights.v1), nights.text, nights, 'v1'));
    if (pg) tiles.append(tile('Player-games scored', Number(pg.v1).toLocaleString(), null, pg, 'v1'));
    if (sim) tiles.append(tile('Sim minutes, average miss', fx(sim.v1) + ' min', 'what the model uses', sim, 'v1'));
    if (sea) tiles.append(tile('Season-average minutes', fx(sea.v1) + ' min', 'no injury adjustment', sea, 'v1'));
    if (l4) tiles.append(tile('Last-4-games minutes', fx(l4.v1) + ' min', 'recent usage', l4, 'v1'));
    out.push(tiles);

    const note = rows(R, 'note')[0];
    if (note) { const p = el('p', 'sv-meta', note.text); p.style.margin = '0'; out.push(mark(p, 'text', note)); }

    const m = rows(R, 'methods');
    if (m.length) out.push(card('Minutes: how far off were we?', 'Average miss is how many minutes a projection was away from the real ice time, ignoring direction. Bias above zero means projected too high.',
      tbl(['Method', 'Players', 'Average miss (min)', 'Bias (min)', 'Within 2 min', 'Within 3 min'], m.map((r) => [td(r.label), td(String(r.n), 'n', r), td(fx(r.v1), 'v1', r), td(sg(r.v2), 'v2', r), td(pc0(r.v3), 'v3', r), td(pc0(r.v4), 'v4', r)]))));

    const sl = rows(R, 'slot');
    if (sl.length) out.push(card('By line slot', 'Average miss in minutes by where the player was projected to play.',
      tbl(['Slot', 'Players', 'Sim', 'Season average', 'Last 4 games', 'Sim bias'], sl.map((r) => [td(r.label), td(String(r.n), 'n', r), td(fx(r.v1), 'v1', r), td(fx(r.v2), 'v2', r), td(fx(r.v3), 'v3', r), td(sg(r.v4), 'v4', r)]))));

    const mv = rows(R, 'moves'), ab = rows(R, 'absence');
    if (mv.length) out.push(card('When injuries moved a player\'s minutes', 'The sim reassigns minutes when a regular is out. This compares how far it moved players with how far they actually moved from their season average.',
      tbl(['Group', 'Players', 'Sim moved by (min)', 'Actually moved by (min)', 'Sim miss', 'Season-average miss'], mv.map((r) => [td(r.label), td(String(r.n), 'n', r), td(sg(r.v1), 'v1', r), td(sg(r.v2), 'v2', r), td(fx(r.v3), 'v3', r), td(fx(r.v4), 'v4', r)])),
      ...(ab.length ? [(() => { const h = el('h3', null, 'By how many regulars were missing from the team'); h.style.cssText = 'margin:14px 0 6px;font-size:1rem'; return h; })(),
        tbl(['Team group', 'Players', 'Sim miss', 'Season-average miss'], ab.map((r) => [td(r.label), td(String(r.n), 'n', r), td(fx(r.v1), 'v1', r), td(fx(r.v2), 'v2', r)]))] : [])));

    const nt = rows(R, 'night');
    if (nt.length) out.push(card('By night', 'Nights are tagged with the sim features in use, so changes to the model can be compared fairly.',
      tbl(['Night', 'Players', 'Sim miss', 'Season average', 'Last 4 games', 'Sim features'], nt.slice().reverse().map((r) => [td(r.label), td(String(r.n), 'n', r), td(fx(r.v1), 'v1', r), td(fx(r.v2), 'v2', r), td(fx(r.v3), 'v3', r), td(r.text || DASH, 'text', r)]))));

    const calGrid = (list) => {
      const cal = list.map(([s, name]) => [s, name, rows(R, s)]).filter((x) => x[2].length); if (!cal.length) return null;
      const grid = el('div'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px';
      cal.forEach(([s, name, rs]) => { const b = el('div'); const h = el('h3', null, name); h.style.cssText = 'margin:0 0 6px;font-size:1rem'; b.append(h, tbl(['Sim says', 'Players', 'Avg sim %', 'Happened'], rs.map((r) => [td(r.label), td(String(r.n), 'n', r), td(pc(r.v1), 'v1', r), td(pc(r.v2), 'v2', r)]))); grid.append(b); });
      return grid;
    };
    const all = calGrid([['calib_goal', 'Anytime goal'], ['calib_point', '1+ point'], ['calib_assist', '1+ assist'], ['calib_ppp', '1+ power-play point (from Dec 3)']]);
    if (all) out.push(card('Are the probabilities honest?', 'Players are grouped by the chance the sim gave them. If the sim is well calibrated, "Happened" is close to "Avg sim %". Small groups swing a lot, so wait for more nights.', all));
    // change 136: the same tables for nights simmed with today's model only
    const since = rows(R, 'calib_since')[0];
    if (since) {
      const day = new Date(since.text + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const grid = calGrid([['since_goal', 'Anytime goal'], ['since_point', '1+ point'], ['since_assist', '1+ assist'], ['since_ppp', '1+ power-play point']]);
      const count = since.v1 ? since.v1 + (since.v1 === 1 ? ' night, ' : ' nights, ') + Number(since.n).toLocaleString() + ' player-games so far.' : 'No nights scored yet; the tables fill in after the first morning run.';
      out.push(card('Are the probabilities honest? Since ' + day, 'Only nights since the ' + day + ' changes to assists and power-play points, so older versions of the model are not mixed in. ' + count, ...(grid ? [grid] : [])));
    }

    // Dec 4 (change 51): the PPP write-up and replay live on the "Power play" tab (ppptest.js; the background test was stopped Dec 15, change 103); only the 1+ PPP grid table stays here
    if (rows(R, 'calib_ppp').length) { const p = el('p', 'sv-meta', 'Power-play points: the full write-up and the 49-night replay are on the Power play tab.'); p.style.margin = '0'; out.push(p); }

    const kv = (title, intro, rs, fmt) => rs.length ? card(title, intro, tbl(['Measure', 'Value'], rs.map((r) => [td(r.label), td(fmt(r), 'v1', r)]))) : null;
    const g = rows(R, 'game');
    if (g.length) out.push(card('Games', 'Winner picks, total goals and Over/Under compared with the final scores.',
      tbl(['Measure', 'Sim / result', 'What happened', 'Notes'], g.map((r) => {
        const pcts = (r.text || '').indexOf('percent') === 0;
        return [td(r.label), td(r.v1 == null ? DASH : (pcts ? pc(r.v1) : (Number.isInteger(r.v1) && !r.text ? String(r.v1) : (r.text === 'goals' && r.label.indexOf('absolute') < 0 ? sg(r.v1) : fx(r.v1)))), 'v1', r), td(r.v2 == null ? DASH : pc(r.v2), 'v2', r), td(r.text === 'goals' ? 'goals' : (r.text || '').replace('percent of games', 'share of games').replace('percent: sim, actual', 'sim average, then actual'))];
      }))));
    const ln = rows(R, 'lineup'), gl = rows(R, 'goalie');
    if (ln.length || gl.length) {
      const body = ln.concat(gl).map((r) => [td(r.label), td(String(r.v1), 'v1', r), td(r.v2 == null ? '' : String(r.v2), 'v2', r)]);
      out.push(card('Lineups and goalies', 'Who dressed compared with the projected lineup, and who started in goal.', tbl(['Measure', 'Count', 'Second count'], body)));
    }
    host.replaceChildren(...out.filter(Boolean));
    host.style.display = 'grid'; host.style.gap = '20px';
  }

  dash.draw('model-summary', (host) => {
    const d = dash.data('model_summary');
    if (d.status !== 'ok' || !Array.isArray(d.data)) { host.replaceChildren(el('p', 'sv-meta', d.status === 'error' ? 'Failed to load the model summary.' : DASH)); return; }
    render(host, d.data);
  });
  window.nbModelRender = render;
})();
