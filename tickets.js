// Change 74 (Dec 7, 2026; user): the public site's "Game Tickets" look. The marquee header, plus team colours and jersey
// numbers added on top of what the Barn's own scripts draw. No data or logic changes; team colours only, no logos or photos.
(function () {
  const D = window.BARN_DATA || {}, NUM = window.BARN_NUMBERS || {};
  const TEAM = { ANA: '#F47A38', BOS: '#FFB81C', BUF: '#003087', CAR: '#CC0000', CBJ: '#002654', CGY: '#C8102E', CHI: '#CF0A2C', COL: '#6F263D', DAL: '#006847', DET: '#CE1126', EDM: '#FF4C00', FLA: '#C8102E', LAK: '#2b2b2b', MIN: '#154734', MTL: '#AF1E2D', NJD: '#CE1126', NSH: '#FFB81C', NYI: '#00539B', NYR: '#0038A8', OTT: '#C52032', PHI: '#F74902', PIT: '#2b2b2b', SEA: '#001628', SJS: '#006D75', STL: '#002F87', TBL: '#002868', TOR: '#00205B', UTA: '#6CACE4', VAN: '#00205B', VGK: '#8a7335', WPG: '#041E42', WSH: '#C8102E' };
  const ink = (t) => (['BOS', 'NSH', 'ANA', 'UTA', 'EDM'].includes(t) ? '#111' : '#fff');
  const paint = (e, t) => { e.style.setProperty('--tc', TEAM[t] || '#444'); e.style.setProperty('--ti', ink(t)); };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ---------- marquee ----------
  const hero = document.getElementById('hero'), title = document.getElementById('title');
  if (hero && title) {
    const day = (title.textContent.split('·')[1] || '').trim();
    title.textContent = 'The Barn';
    const season = (D.tracker || []).filter((x) => x.result === 'W' || x.result === 'L').reduce((a, x) => a + (x.units || 0), 0);
    const bets = (D.tonight || []).length;
    hero.prepend(el('div', 'tk-bulbs'));
    hero.append(el('p', 'tk-sub', [day, bets ? bets + ' bets' : '', 'season ' + (season >= 0 ? '+' : '') + season.toFixed(1) + 'u'].filter(Boolean).join(' · ')));
    const slate = el('div', 'tk-slate');
    (D.games || []).slice().sort((a, b) => String(a.start_utc).localeCompare(String(b.start_utc))).forEach((g) => {
      const box = el('div', 'tk-game'), line = el('div'), a = el('i'), h = el('i');
      paint(a, g.away); paint(h, g.home);
      line.append(a, document.createTextNode(g.away + ' @ ' + g.home), h);
      box.append(line, el('b', null, g.start_utc ? new Date(g.start_utc).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) : ''));
      slate.append(box);
    });
    if (slate.children.length) hero.append(slate);
    hero.append(el('div', 'tk-bulbs'));
  }

  // ---------- tickets, power-play cards and team chips ----------
  const cell = (label, value, cls) => { const s = el('span', cls); s.append(el('small', null, label), document.createTextNode(value)); return s; };
  function decorate() {
    document.querySelectorAll('#tab-tonight .sl-slip:not([data-tk])').forEach((card) => {
      card.dataset.tk = '1';
      const head = card.querySelector('header span'), who = card.querySelector('.sl-who'), foot = card.querySelector('.sl-foot');
      const team = head ? (head.textContent.split('·')[1] || '').trim() : '';
      if (!TEAM[team] || !foot) return;
      paint(card, team);
      head.textContent = head.textContent.split('·')[0].trim();
      const [edge, stake, units] = foot.children;
      const set = (s, label) => { if (s) s.replaceChildren(el('small', null, label), document.createTextNode(s.textContent.replace(label + ' ', ''))); };
      set(edge, 'Edge'); set(stake, 'Stake'); if (units && units.textContent) set(units, 'Units');
      const no = NUM[team + '|' + (who ? who.textContent : '')];
      if (no != null) foot.prepend(cell('No.', String(no)));
      foot.prepend(cell('Team', team, 'tk-tm'));
    });
    document.querySelectorAll('.pp-deck .sl-slip:not([data-tk]):not(.pp-empty)').forEach((card) => {
      card.dataset.tk = '1';
      const who = card.querySelector('.sl-who'); if (!who) return;
      const name = who.firstChild.textContent.trim(), row = (D.ppp_board || []).find((x) => x.today && x.player === name);
      if (!row) return;
      paint(card, row.team);
      const what = card.querySelector('.sl-what'), no = NUM[row.team + '|' + name];
      if (what) what.textContent = row.team + (no != null ? ' #' + no : '') + ' · ' + what.textContent;
    });
    // change 115: Sim vs books' price table gets the same Team column as the power-play table below it (chips come from the loop below)
    const et = document.getElementById('edge-table');
    if (et) {
      const hr = et.querySelector('thead tr');
      if (hr && !hr.querySelector('.tk-teamcol')) {
        const th = el('th', 'tk-teamcol', 'Team'); th.setAttribute('data-esort', 'team'); hr.children[0].after(th);   // change 155: sortable
      }
      const byKey = new Map((D.sim_odds || []).map((x) => [x.key, x.team]));
      et.querySelectorAll('tbody tr[data-key]').forEach((tr) => {
        if (tr.querySelector('.tk-teamcol') || !tr.children.length) return;
        let k = tr.dataset.key;
        if (!byKey.has(k)) { try { k = decodeURIComponent(k); } catch (e) { /* keep as is */ } }
        tr.children[0].after(el('td', 'tk-teamcol', byKey.get(k) || '—'));
      });
      const lede = document.querySelector('#tab-edge .sv-lede'), w = lede && document.createTreeWalker(lede, NodeFilter.SHOW_TEXT);
      for (let n = w && w.nextNode(); n; n = w.nextNode()) if (n.data.includes('rows above +1.5 are green')) n.data = n.data.replace('rows above +1.5 are green', 'edges above +1.5 are highlighted green');
    }
    // any table cell that is just a team code becomes a team-colour chip
    document.querySelectorAll('.nb td:not([data-tk])').forEach((td) => {
      td.dataset.tk = '1';
      const t = td.textContent;
      if (!TEAM[t] || td.children.length) return;
      const chip = el('span', 'tk-team', t); paint(chip, t); td.replaceChildren(chip);
    });
  }
  const root = document.querySelector('.nb');
  if (root) {
    let queued = false;
    new MutationObserver(() => { if (!queued) { queued = true; queueMicrotask(() => { queued = false; decorate(); }); } }).observe(root, { childList: true, subtree: true });
  }
  window.tkDecorate = decorate;
})();
