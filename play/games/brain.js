/* Mind Cases · Daily Brain Puzzle engine.
   A puzzle is plain data (games/brain.json), so new puzzles need no app update.
   Stage is 360 x 420; items are emoji or text placed by their centre.
   Steps: tap, drag (to / away), order, answer, hold, tapN. Each step may show / hide / swap items. */
const W = 360, H = 420;
const txt = (v, L) => v == null ? '' : typeof v === 'string' ? v : (v[L] ?? (L === 'mr' ? v.hi : null) ?? v.en ?? '');

export default function run({ el, pz, lang: L, onWin, onWrong, onMsg }) {
  el.innerHTML = '';
  const stage = document.createElement('div');
  stage.className = 'bz-stage';
  stage.style.cssText = `position:relative;width:${W}px;height:${H}px;transform-origin:0 0;touch-action:none`;
  el.appendChild(stage);
  const fit = () => { const r = el.getBoundingClientRect(); const k = Math.min(r.width / W, r.height / H); stage.style.transform = `scale(${k})`; stage.style.left = ((r.width - W * k) / 2) + 'px'; stage.style.top = ((r.height - H * k) / 2) + 'px'; stage.style.position = 'absolute'; stage._k = k };
  fit(); const ro = new ResizeObserver(fit); ro.observe(el);

  /* expand grids into items */
  const items = [];
  for (const it of pz.items || []) {
    if (it.grid) { const g = it.grid; let i = 0;
      for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++, i++) {
        const odd = g.odd && g.odd.i === i;
        items.push({ id: odd ? g.odd.id : 'g' + i, e: odd ? g.odd.e : g.e, x: g.x0 + c * g.dx, y: g.y0 + r * g.dy, s: g.s });
      }
    } else items.push(Object.assign({}, it));
  }
  const byId = {};
  for (const it of items) {
    const d = document.createElement('div');
    d.className = 'bz-it' + (it.btn ? ' bz-btn' : '') + (it.drag ? ' bz-drag' : '');
    d.textContent = it.e || txt(it.t, L);
    const s = it.s || 50;
    d.style.cssText += `left:${it.x}px;top:${it.y}px;font-size:${s}px;z-index:${it.z || (it.drag ? 5 : 2)};` + (it.c ? `color:${it.c};` : '') + (it.r ? `--r:${it.r}deg;` : '');
    if (it.hidden) d.style.display = 'none';
    it.el = d; it.x0 = it.x; it.y0 = it.y; it.s = s;
    stage.appendChild(d); byId[it.id] = it;
  }

  const steps = pz.win.seq || [pz.win];
  let si = 0, wrongs = 0, ord = [], taps = 0, done = false, t0 = performance.now(), holdT = null;
  const step = () => steps[si];
  const ids = v => Array.isArray(v) ? v : v == null ? [] : [v];

  function wrong(it) {
    wrongs++; onWrong && onWrong(wrongs);
    const e = it && it.el; if (e) { e.classList.remove('bz-no'); void e.offsetWidth; e.classList.add('bz-no') }
    stage.classList.remove('bz-shake'); void stage.offsetWidth; stage.classList.add('bz-shake');
  }
  function pop(it) { const e = it.el; e.classList.remove('bz-yes'); void e.offsetWidth; e.classList.add('bz-yes') }
  function finishStep(it) {
    const st = step();
    for (const id of ids(st.show)) if (byId[id]) { byId[id].el.style.display = ''; pop(byId[id]) }
    for (const id of ids(st.hide)) if (byId[id]) byId[id].el.style.display = 'none';
    if (st.swap) for (const id in st.swap) if (byId[id]) { byId[id].el.textContent = txt(st.swap[id], L); pop(byId[id]) }
    if (st.say) onMsg && onMsg(txt(st.say, L));
    if (it) pop(it);
    si++; ord = []; taps = 0;
    if (si >= steps.length) { done = true; setTimeout(() => onWin && onWin(Math.round(performance.now() - t0), wrongs), 650) }
    else if (step().answer != null) showPad();
  }

  /* question words like [🔍|mg] are tappable too */
  function onTap(id, it) {
    if (done) return; const st = step();
    if (st.tap != null) { if (ids(st.tap).includes(id)) return finishStep(it); if (!(it && (it.drag || it.deco))) wrong(it); return }
    if (st.order) { if (st.order[ord.length] === id) { ord.push(id); if (it) pop(it); if (ord.length === st.order.length) finishStep(it) } else if (st.order.includes(id) || !(it && it.deco)) { ord = []; wrong(it) } return }
    if (st.tapN != null) { if (id === st.tapN) { taps++; if (it) pop(it); if (taps >= (st.n || 5)) finishStep(it) } else if (!(it && (it.drag || it.deco))) wrong(it); return }
    if (st.hold != null) { if (id !== st.hold && !(it && (it.drag || it.deco))) wrong(it); return }
    if (it && !it.drag && !it.deco) wrong(it);
  }
  const qTap = (id) => onTap(id, null);

  /* pointer: tap, drag, hold */
  let drag = null;
  const pt = ev => { const r = stage.getBoundingClientRect(), k = stage._k || 1; return { x: (ev.clientX - r.left) / k, y: (ev.clientY - r.top) / k } };
  stage.addEventListener('pointerdown', ev => {
    if (done) return;
    const e = ev.target.closest('.bz-it'); if (!e) return;
    const it = items.find(i => i.el === e); if (!it) return;
    ev.preventDefault(); const p = pt(ev);
    drag = { it, sx: p.x, sy: p.y, ox: it.x, oy: it.y, moved: false };
    try { stage.setPointerCapture(ev.pointerId) } catch (er) {}
    const st = step();
    if (st.hold === it.id) { it.el.classList.add('bz-press'); holdT = setTimeout(() => { holdT = null; it.el.classList.remove('bz-press'); if (!done && step().hold === it.id) finishStep(it) }, st.ms || 1500) }
  });
  stage.addEventListener('pointermove', ev => {
    if (!drag) return; const p = pt(ev), dx = p.x - drag.sx, dy = p.y - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 8) { drag.moved = true; if (holdT) { clearTimeout(holdT); holdT = null; drag.it.el.classList.remove('bz-press') } }
    if (drag.moved && drag.it.drag) { const it = drag.it; it.x = Math.max(10, Math.min(W - 10, drag.ox + dx)); it.y = Math.max(10, Math.min(H - 10, drag.oy + dy)); it.el.style.left = it.x + 'px'; it.el.style.top = it.y + 'px'; it.el.style.zIndex = 20 }
  });
  const up = () => {
    if (!drag) return; const { it, moved } = drag; drag = null;
    if (holdT) { clearTimeout(holdT); holdT = null; it.el.classList.remove('bz-press'); }
    if (done) return;
    it.el.style.zIndex = it.z || 5;
    if (!moved) return onTap(it.id, it);
    if (!it.drag) return;
    const st = step();
    if (st.drag != null && ids(st.drag).includes(it.id)) {
      if (st.away != null) { if (Math.hypot(it.x - it.x0, it.y - it.y0) > (st.away || 70)) finishStep(it); return }
      for (const tid of ids(st.to)) { const t = byId[tid]; if (!t || t.el.style.display === 'none') continue;
        if (Math.hypot(it.x - t.x, it.y - t.y) < Math.max(44, (it.s + t.s) * .45)) { if (st.consume) it.el.style.display = 'none'; else { it.x = t.x; it.y = t.y - t.s * .15; it.el.style.left = it.x + 'px'; it.el.style.top = it.y + 'px' } return finishStep(t) } }
    }
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);

  /* number pad for answer steps */
  let pad = null;
  function showPad() {
    if (pad) return; pad = document.createElement('div'); pad.className = 'bz-pad';
    const scr = document.createElement('div'); scr.className = 'bz-scr'; scr.textContent = '?'; pad.appendChild(scr);
    let v = '';
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];
    const g = document.createElement('div'); g.className = 'bz-keys';
    for (const k of keys) { const b = document.createElement('button'); b.textContent = k; if (k === 'OK') b.className = 'ok';
      b.onclick = () => { if (done) return;
        if (k === '⌫') v = v.slice(0, -1); else if (k === 'OK') { if (!v) return; if (v === String(step().answer)) { pad.classList.add('bz-good'); finishStep(null) } else { v = ''; wrong(null); scr.classList.remove('bz-no'); void scr.offsetWidth; scr.classList.add('bz-no') } }
        else if (v.length < 6) v += k;
        scr.textContent = v || '?' };
      g.appendChild(b) }
    pad.appendChild(g); el.appendChild(pad);
  }
  if (step().answer != null) showPad();

  return { qTap, stop() { done = true; ro.disconnect(); if (holdT) clearTimeout(holdT); el.innerHTML = '' } };
}

/* question text with [word|id] parts → DOM */
export function questionNode(q, L, onTap) {
  const s = txt(q, L), box = document.createElement('div'); box.className = 'bz-q';
  const re = /\[([^|\]]+)\|([^\]]+)\]/g; let last = 0, m;
  while ((m = re.exec(s))) { if (m.index > last) box.appendChild(document.createTextNode(s.slice(last, m.index)));
    const sp = document.createElement('span'); sp.className = 'bz-qw'; sp.textContent = m[1]; const id = m[2]; sp.onclick = () => onTap(id, sp); box.appendChild(sp); last = re.lastIndex }
  if (last < s.length) box.appendChild(document.createTextNode(s.slice(last)));
  return box;
}
export { txt };
