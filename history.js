// "Model history" tab (added Dec 3, 2026): the plain-English running doc of how the model works and every dated change
// (nhl-refresh/MODEL_HISTORY.html). Its body is the board file history.html (made by nhl-refresh/barn_history.py), loaded
// the first time the tab opens and styled here with the board's own colours.
(function () {
  const css = `
  #tab-history .mh { font-size: 14px; line-height: 1.5; color: var(--color-fg); max-width: 980px; }
  #tab-history .mh .sub { color: var(--color-fg-muted); margin: 0 0 14px; }
  #tab-history .mh h2 { font-size: 18px; margin: 26px 0 8px; padding-bottom: 4px; border-bottom: 2px solid var(--color-border-line); }
  #tab-history .mh h3 { font-size: 15px; margin: 14px 0 4px; }
  #tab-history .mh p { margin: 4px 0 8px; }
  #tab-history .mh ul { margin: 4px 0 10px 20px; padding: 0; }
  #tab-history .mh li { margin-bottom: 3px; }
  #tab-history .mh table { border-collapse: collapse; width: 100%; margin: 8px 0 12px; font-size: 13px; }
  #tab-history .mh th { text-align: left; padding: 5px 8px; border-bottom: 2px solid var(--color-border-line); }
  #tab-history .mh td { padding: 5px 8px; border-bottom: 1px solid var(--color-border-line); vertical-align: top; }
  #tab-history .mh .box { background: var(--color-panel); border-left: 4px solid var(--color-ok); padding: 8px 12px; margin: 10px 0; border-radius: 4px; }
  #tab-history .mh .warn { border-left-color: var(--color-warn); }
  #tab-history .mh .date { font-weight: 700; white-space: nowrap; }
  #tab-history .mh code { font-family: Menlo, Consolas, monospace; font-size: 12px; background: var(--color-panel); padding: 0 3px; border-radius: 3px; }
  #tab-history .mh .small { font-size: 12px; color: var(--color-fg-muted); }
  #tab-history .mh .change { margin-bottom: 14px; padding-bottom: 6px; border-bottom: 1px dashed var(--color-border-line); }
  #tab-history .mh-find { margin: 6px 0 14px; }
  #tab-history .mh-find input { padding: 6px 10px; width: min(360px, 100%); border: 1px solid var(--color-border-line); border-radius: 6px; background: var(--color-bg); color: var(--color-fg); }
  #tab-history .mh-hit { background: var(--color-warn); color: var(--color-bg); }`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  let loaded = false;
  window.loadHistory = async function () {
    if (loaded) return; loaded = true;
    const box = document.getElementById('history-body'); const msg = document.getElementById('history-msg');
    // Dec 4 fix: try a few paths, give up after 10 s each instead of hanging on "Loading…"
    const tries = ['history.html', './history.html', 'files/history.html'];
    let last = '';
    for (const u of tries) {
      try {
        const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 10000);
        const r = await fetch(u, { cache: 'no-cache', signal: ac.signal }); clearTimeout(t);
        if (!r.ok) { last = u + ': HTTP ' + r.status; continue; }
        const txt = await r.text();
        if (!/class="change"/.test(txt)) { last = u + ': not the history file'; continue; }
        box.innerHTML = txt; msg.hidden = true; return;
      } catch (e) { last = u + ': ' + (e.name === 'AbortError' ? 'timed out' : e.message); }
    }
    loaded = false; msg.textContent = 'Could not load the model history (' + last + '). Click the tab again to retry.';
  };
  // Dec 4 fix: the page opens #tab-history before this file loads, so start here too
  const sec = document.getElementById('tab-history');
  if (sec && !sec.hidden) window.loadHistory();
  // filter: show only the dated changes that mention the words typed (e.g. "assist", "PP", "Dec 3")
  document.addEventListener('input', (ev) => {
    if (ev.target.id !== 'history-find') return;
    const q = ev.target.value.trim().toLowerCase();
    document.querySelectorAll('#history-body .change').forEach((c) => { c.hidden = !!q && !c.textContent.toLowerCase().includes(q); });
  });
})();
