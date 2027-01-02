// Change 162 (Jan 2, 2027; user): tap a player's name on "Tonight's bets" or "My filters" for tonight's sim, the opposing
// goalie's recent games, the player's last games and season line. Display only: every number comes from the board's datasets.
// The goalie is the one the sim used (sim_games), so a line refresh that swaps a starter moves the name and the chances
// together. tracker.js and filters.js call nbPick.link(), so this file loads before them.
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
  const get = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : []; };
  const num = (v, d) => (v == null ? '—' : Number(v).toFixed(d));
  const sv = (v) => (v == null ? '—' : Number(v).toFixed(3).replace(/^0/, ''));
  const am = (o) => (o == null ? '—' : (o > 0 ? '+' : '−') + Math.abs(o));
  const md = (d) => esc(String(d).replace('-', '/'));

  const st = document.createElement('style');
  st.textContent = `
  .pk-name{font:inherit;color:inherit;letter-spacing:inherit;text-transform:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit;text-decoration:underline dotted;text-underline-offset:3px}
  .pk-name:hover,.pk-name:focus-visible{text-decoration-style:solid}
  .pk{position:absolute;z-index:60;left:50%;transform:translateX(-50%);width:min(620px,calc(100% - 20px));max-height:80vh;overflow:auto;background:#fbf5e6;color:#1c1c1c;border-radius:10px;box-shadow:0 0 0 1px #1c1c1c,0 16px 50px rgba(0,0,0,.55);font:13px/1.4 "Libre Franklin",system-ui,sans-serif;text-align:left}
  .pk-hd{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-bottom:3px solid #1c1c1c}
  html body .pk h3{margin:0;font-size:22px;line-height:1.2;color:#1c1c1c} .pk-sub{color:#5d5648;font-size:12px;margin:4px 0}
  .pk-x{font:400 26px/1 system-ui;background:none;border:0;color:#1c1c1c;cursor:pointer;padding:2px 8px}
  .pk-b{padding:2px 16px 16px} html body .pk h4{margin:14px 0 6px;font-size:14px;font-weight:700;color:#8e1b24}
  .pk-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
  .pk-t{background:#f1e6c8;border-radius:6px;padding:7px 4px;text-align:center;font-size:12px} .pk-t b{display:block;font-size:20px;line-height:1.25} .pk-t span{display:block;color:#5d5648;font-size:11px}
  .pk-score{font-size:18px;font-weight:700;margin-right:8px}
  .pk-warn{background:#f6d9a8;border-radius:6px;padding:7px 10px;margin:6px 0}
  .pk-scroll{overflow-x:auto}
  html body .pk table{width:100%;border-collapse:collapse;font-size:12px;color:#1c1c1c;background:none}
  html body .pk th,html body .pk td{text-align:right;padding:3px 4px;white-space:nowrap;color:#1c1c1c;background:none;border:0}
  html body .pk th{color:#5d5648;font-weight:400;font-size:12px;text-transform:none;letter-spacing:0} html body .pk td{border-top:1px solid #ddd2b3}
  html body .pk th:nth-child(-n+3),html body .pk td:nth-child(-n+3){text-align:left}`;
  document.head.append(st);

  window.nbPick = {
    // a name that opens the pop-up; html is already-escaped text to show
    link: (name, team, html) => `<button type="button" class="pk-name" data-pk="${esc(team + '|' + name)}" aria-haspopup="dialog">${html}</button>`,
  };

  let who = null, opener = null;
  const table = (head, rows, none) => (rows.length
    ? `<div class="pk-scroll"><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`
    : `<p class="pk-sub">${none}</p>`);
  const tile = (big, label, small) => `<div class="pk-t"><b>${big}</b>${label}${small ? `<span>${small}</span>` : ''}</div>`;

  function body(team, name) {
    const mine = (r) => r.team === team && norm(r.name) === norm(name);
    const p = get('players').find(mine), b = get('sim_box').find(mine);
    const g = get('sim_games').find((x) => x.away === team || x.home === team);
    const side = g ? (g.away === team ? 'away' : 'home') : null, other = side === 'away' ? 'home' : 'away', opp = g ? g[other] : '';
    const parts = [];
    let sim = '<p class="pk-sub">Not in tonight\'s sim.</p>';
    if (b && g) {
      const odds = get('sim_odds').filter((r) => r.team === team && r.player && norm(r.player) === norm(name));
      const price = (market, start) => { const r = odds.find((x) => x.market === market && String(x.selection).startsWith(start));
        return r ? `DK ${am(r.dk_odds)} · FD ${am(r.fd_odds)}` : ''; };
      const pct = (v) => (v == null ? '—' : Math.round(v) + '%');
      const fav = g.win_home >= g.win_away ? 'home' : 'away';
      sim = `<div><span class="pk-score">${esc(team)} ${num(g['avg_' + side], 1)}, ${esc(opp)} ${num(g['avg_' + other], 1)}</span>
        <span class="pk-sub">projected score · ${esc(g[fav])} wins ${pct(g['win_' + fav])} · total ${num(g.total_avg, 1)}</span></div>
        <div class="pk-g">${tile(pct(b.anytime), 'Goal', price('Goal', 'Anytime'))}${tile(pct(b.a1), 'Assist', price('Assists', '1+'))}${tile(pct(b.p1), 'Point', price('Points', '1+'))}${tile(pct(b.ppp1), 'PPP', 'power-play point')}</div>`;
    }
    parts.push(`<h4>Tonight's sim${g ? ` (${Number(g.n).toLocaleString()} games)` : ''}</h4>${sim}`);

    if (g && g[other + '_goalie']) {
      const gname = g[other + '_goalie'], list = get('goalies').filter((x) => x.team === opp);
      const info = list.find((x) => norm(x.name) === norm(gname)), now = list.find((x) => x.role === 'Projected');
      const key = info ? info.key : opp + '-' + gname;
      // the goalies list is newer than the sim when a swap could not be re-simmed
      const moved = now && norm(now.name) !== norm(gname);
      const status = !moved && info && info.status ? info.status : g[other + '_g_status'];
      const five = get('cold_goalies').find((x) => x.key === key), year = get('gplayers').find((x) => x.key === key);
      const line = [five ? `Last ${five.gp}: ${esc(five.record)}, ${sv(five.sv_pct)} save %, ${num(five.gaa, 2)} goals against per game.` : '',
        year && year.gp ? `Season: ${sv(year.sv_pct)}, ${num(year.gaa, 2)}.` : ''].join(' ');
      const log = get('glogs').filter((r) => r.key === key).sort((x, y) => x.n - y.n)
        .map((r) => [md(r.date), esc(r.opp), esc(r.result), r.sa, r.ga, sv(r.sv_pct)]);
      parts.push(`<h4>Facing: ${esc(gname)}, ${esc(opp)} (${esc(String(status || 'unconfirmed').toLowerCase())})</h4>` +
        (moved ? `<p class="pk-warn">⚠ ${esc(now.name)} is now listed to start. The chances above still use ${esc(gname)}.</p>` : '') +
        `<p class="pk-sub">${line}</p>` + table(['Date', 'Opp', 'Result', 'Shots', 'Goals in', 'Save %'], log, 'No recent games logged.'));
    }

    const games = get('gamelogs').filter((r) => r.key === team + '-' + (p ? p.name : name)).sort((x, y) => x.n - y.n)
      .map((r) => [md(r.date), esc(r.opp), esc(r.result), r.g, r.a, r.p, r.sog, r.ppp, esc(r.toi)]);
    parts.push(`<h4>Last 4 games</h4>${table(['Date', 'Opp', 'Result', 'G', 'A', 'P', 'SOG', 'PPP', 'TOI'], games, 'No games logged.')}`);
    if (p) parts.push(`<h4>Season</h4><div class="pk-g">${tile(p.gp, 'games')}${tile(p.g + '-' + p.a, 'goals-assists')}${tile(p.ppp, 'PPP')}${tile(esc(p.toi), 'ice time')}</div>`);
    const tag = [team, b && b.line, b && b.pp, opp ? 'tonight vs ' + opp : ''].filter(Boolean).map(esc).join(' · ');
    return `<div class="pk-hd"><div><h3 id="pk-title">${esc(p ? p.name : name)}</h3><div class="pk-sub" style="margin:0">${tag}</div></div>
      <button type="button" class="pk-x" aria-label="Close">×</button></div><div class="pk-b">${parts.join('')}</div>`;
  }

  const panel = document.getElementById('pick-pop');
  dash.draw('pick-pop', (e) => { if (who) e.innerHTML = body(who[0], who[1]); });
  const close = (refocus) => { panel.hidden = true; who = null; if (refocus && opener && opener.isConnected) opener.focus({ preventScroll: true }); };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-pk]');
    if (b) {
      const at = b.dataset.pk.indexOf('|');
      who = [b.dataset.pk.slice(0, at), b.dataset.pk.slice(at + 1)]; opener = b;
      panel.style.top = Math.max(0, Math.round(b.getBoundingClientRect().top - document.querySelector('.nb').getBoundingClientRect().top - 60)) + 'px';
      panel.hidden = false; panel.scrollTop = 0;
      dash.draw('pick-pop');
      const x = panel.querySelector('.pk-x'); if (x) x.focus({ preventScroll: true });
    } else if (!panel.hidden) {
      if (ev.target.closest('.pk-x')) close(true);
      else if (!ev.target.closest('#pick-pop')) close(false);
    }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !panel.hidden) close(true); });
})();
