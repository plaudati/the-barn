// The notes at the bottom of the "Power play" tab (change 63; first built as the "PPP test" tab, change 51). Records and picks are in power.js.
// Background test (shadow.py, change 46: home PP1/PP2 x1.32; never bet) from the shadow_ppp dataset (out/nhl_shadow_ppp_<D>.json),
// then PPP accuracy (live nights + the 49-night replay) from the model_summary dataset's ppp_* / calib_ppp rows (model_log.py).
(function () {
  const DASH = '—';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fx = (v, d) => (v == null ? DASH : Number(v).toFixed(d == null ? 2 : d));
  const sg = (v, d) => (v == null ? DASH : (v > 0 ? '+' : '') + Number(v).toFixed(d == null ? 2 : d));
  const pc = (v) => (v == null ? DASH : Number(v).toFixed(1) + '%');
  const odds = (o) => (o == null ? DASH : (o > 0 ? '+' : '') + o);
  const td = (t, cls) => el('td', cls || null, t == null ? DASH : String(t));
  function tbl(head, body) {
    const t = el('table'), th = el('thead'), hr = el('tr');
    head.forEach((h) => hr.append(el('th', null, h))); th.append(hr); t.append(th);
    const tb = el('tbody'); body.forEach((cells) => { const tr = el('tr'); cells.forEach((c) => tr.append(c)); tb.append(tr); }); t.append(tb);
    const w = el('div', 'sv-edge-wrap'); w.style.maxHeight = 'none'; w.append(t); return w;
  }
  function card(title, intro, ...kids) {
    const s = el('section', 'sv-notes'); s.append(el('h2', null, title));
    if (intro) { const p = el('p', null, intro); p.style.margin = '0 0 10px'; p.style.color = 'var(--sv-muted)'; p.style.maxWidth = '85ch'; s.append(p); }
    s.append(...kids.filter(Boolean)); return s;
  }
  const h3 = (t) => { const h = el('h3', null, t); h.style.cssText = 'margin:14px 0 6px;font-size:1rem'; return h; };
  const bullets = (rs) => { const ul = el('ul'); ul.style.cssText = 'margin:0 0 6px;padding-left:20px;max-width:95ch;line-height:1.5'; rs.forEach((r) => ul.append(el('li', null, r.text))); return ul; };
  function shadowPart(S) {
    const notes = S.filter((r) => r.section === 'note'), tests = S.filter((r) => r.section === 'test');
    const out = [card('The home power-play boost (x1.32): how it works', 'A test version of the sim that gives home power-play players a bigger chance of a power-play point. Nothing is staked on it.', bullets(notes))];
    if (tests.length) out.push(card('How the test was picked', 'Every PPP idea tried on Dec 4. Each was fitted on Oct 14 to Nov 15 and scored on Nov 16 to Dec 3, nights it never saw. Brier: lower is more accurate (all players; priced = players BetMGM priced, where the book scored .18294). Bets: tracker rule at the BetMGM close, 1u each.',
      tbl(['Version', 'Brier', 'Brier, priced', 'Bets', 'Units', 'Without best night', 'Verdict'], tests.map((r) => [td(r.label), td(r.brier), td(r.brier_priced), td(r.bets), td(r.units), td(r.no_best), td(r.note || '')]))));
    return out;
  }

  function accuracyPart(R) {
    const rows = (s) => R.filter((r) => r.section === s);
    const pn = rows('ppp_note'), live = rows('calib_ppp'), pr = rows('ppp_role'), pbc = rows('ppp_bt_calib'), pm = rows('ppp_market'), pb = rows('ppp_bets');
    if (!(pn.length || pr.length || pbc.length)) return [];
    const cal = (rs) => tbl(['Sim says', 'Players', 'Avg sim %', 'Happened'], rs.map((r) => [td(r.label), td(Number(r.n).toLocaleString()), td(pc(r.v1)), td(pc(r.v2))]));
    return [card('How accurate is the live sim on PPP?', 'The live sim\'s 1+ power-play point chances, checked two ways: the live log, which grows each night (from Dec 3), and a replay that re-ran today\'s sim on 49 past nights and graded it against what happened and against BetMGM\'s prices.',
      pn.length ? bullets(pn) : null,
      live.length ? h3('Live nights: are the probabilities honest?') : null, live.length ? cal(live) : null,
      pr.length ? h3('By power-play role') : null,
      pr.length ? tbl(['Role', 'Live players', 'Live sim %', 'Live happened', 'Replay players', 'Replay sim %', 'Replay happened'],
        pr.map((r) => [td(r.label), td(r.n), td(pc(r.v1)), td(pc(r.v2)), td(r.text ? Number(r.text).toLocaleString() : DASH), td(pc(r.v3)), td(pc(r.v4))])) : null,
      pbc.length ? h3('Replay: are the probabilities honest?') : null, pbc.length ? cal(pbc) : null,
      pm.length ? h3('Replay: players BetMGM priced') : null,
      pm.length ? tbl(['', 'All nights', 'Saved nights', 'Rebuilt nights'], pm.map((r) => { const b = r.label.indexOf('Brier') === 0; return [td(r.label + (b ? ' (sim, then book)' : '')), td(b ? fx(r.v1) : pc(r.v1)), td(b ? fx(r.v2) : pc(r.v2)), td(b ? DASH : pc(r.v3))]; })) : null,
      pb.length ? h3('Replay: Over 1+ PPP at the BetMGM close, 1 unit each (live sim)') : null,
      pb.length ? tbl(['Rule', 'Bets', 'W-L', 'Hit %', 'Units', 'Per bet'], pb.map((r) => [td(r.label), td(Number(r.n).toLocaleString()), td(r.text || DASH), td(pc(r.v1)), td(sg(r.v2)), td(r.v3 == null ? DASH : sg(r.v3, 1) + '%')])) : null)];
  }

  dash.draw('ppp-test', (host) => {
    const s = dash.data('shadow_ppp'), m = dash.data('model_summary');
    const out = [];
    if (s.status === 'ok' && Array.isArray(s.data)) out.push(...shadowPart(s.data)); else out.push(el('p', 'sv-meta', s.status === 'error' ? 'Failed to load the background test.' : DASH));
    if (m.status === 'ok' && Array.isArray(m.data)) out.push(...accuracyPart(m.data));
    host.replaceChildren(...out); host.style.display = 'grid'; host.style.gap = '20px';
  });
})();
