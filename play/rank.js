// Mind Cases · Detective career ranks. One XP record on this phone, shared by every game.
// Constable → Head Constable → Sub-Inspector → Inspector → ACP → DCP → Commissioner
const K = 'mc_rank', DAY_CAP = 400;   // at most 400 XP a day, so nobody can farm a rank in one evening
export const RANKS = [
  [0, '🔰', 'Constable', 'कांस्टेबल', 'कॉन्स्टेबल'],
  [150, '⭐', 'Head Constable', 'हेड कांस्टेबल', 'हेड कॉन्स्टेबल'],
  [500, '⭐⭐', 'Sub-Inspector', 'सब-इंस्पेक्टर', 'सब-इन्स्पेक्टर'],
  [1200, '🌟', 'Inspector', 'इंस्पेक्टर', 'इन्स्पेक्टर'],
  [2500, '🏅', 'ACP', 'ACP', 'ACP'],
  [5000, '🛡️', 'DCP', 'DCP', 'DCP'],
  [9000, '👑', 'Commissioner', 'कमिश्नर', 'कमिशनर'],
];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const J = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
/* first time: start from what the player has already done, so old players aren't all Constables */
function seed() {
  const cr = J('mc_cricket'), cc = J('mc_city_v1');
  const solved = cc.bz && cc.bz.solved ? Object.keys(cc.bz.solved).length : 0;
  const xp = Math.min(1200, (cr.live || 0) * 20 + (cr.trophy || 0) * 40 + solved * 15 + (cc.solved ? Object.keys(cc.solved).length * 25 : 0));
  return { xp, seen: -1, d: today(), dx: 0 };
}
export function getR() { const s = J(K); if (typeof s.xp !== 'number') { const n = seed(); try { localStorage.setItem(K, JSON.stringify(n)); } catch (e) {} return n; } return s; }
export function rankOf(xp) { let i = 0; while (i < RANKS.length - 1 && xp >= RANKS[i + 1][0]) i++; return i; }
export function rankName(i, lang) { const r = RANKS[i] || RANKS[0]; return lang === 'hi' ? r[3] : lang === 'mr' ? r[4] : r[2]; }
export function badge(i) { return (RANKS[i] || RANKS[0])[1]; }
export function progress(xp) { const i = rankOf(xp), a = RANKS[i][0], b = RANKS[i + 1] ? RANKS[i + 1][0] : null; return { i, a, b, frac: b ? (xp - a) / (b - a) : 1, need: b ? b - xp : 0 }; }
/* add XP for something done in a game; returns what was really added (the daily cap may cut it) */
export function addXP(n) {
  const s = getR(); n = Math.max(0, Math.round(n || 0)); const d = today(); if (s.d !== d) { s.d = d; s.dx = 0; }
  const g = Math.min(n, Math.max(0, DAY_CAP - (s.dx || 0))); const before = rankOf(s.xp);
  s.xp += g; s.dx = (s.dx || 0) + g; try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {}
  return { gained: g, xp: s.xp, rank: rankOf(s.xp), up: rankOf(s.xp) > before, capped: g < n };
}
/* the city shows the promotion once and pays the reward */
export function takePromotion() { const s = getR(); const r = rankOf(s.xp); if (s.seen === -1) { s.seen = r; try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} return null; }
  if (r > (s.seen || 0)) { const from = s.seen || 0; s.seen = r; try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} return { from, to: r }; } return null; }
