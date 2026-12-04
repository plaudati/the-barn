// Stand-in for The Barn's board engine (`dash`), so the Barn's own page and scripts run as a plain static site.
window.dash = (function () {
  const DATA = window.BARN_DATA || {}, calcs = {}, memo = {}, draws = {};
  const get = (id) => {
    if (id in memo) return memo[id];
    if (calcs[id]) {
      const c = calcs[id], ins = c.inputs.map(get);
      if (ins.some((x) => x == null)) return null;
      try { memo[id] = c.fn(...ins); } catch (e) { console.error('calc ' + id, e); memo[id] = null; }
      return memo[id];
    }
    return id in DATA ? DATA[id] : null;
  };
  const run = (n) => document.querySelectorAll('[data-draw="' + n + '"]').forEach((e) => {
    if (e.closest('[hidden]')) return;
    try { draws[n](e); } catch (err) { console.error('draw ' + n, err); }
  });
  return {
    calc: (name, spec) => { calcs[name] = spec; },
    data: (id) => { const v = get(id); return v == null ? { status: 'error', data: null } : { status: 'ok', data: v }; },
    draw: (n, fn) => { if (fn) { draws[n] = fn; run(n); } else if (draws[n]) run(n); },
    setLink: (id) => { try { history.replaceState(null, '', '#' + id); } catch (e) {} },
    _all: () => Object.keys(draws).forEach(run)
  };
})();
