// Ciel nocturne 2D : étoiles aléatoires à traînées, rotation autour de l'étoile polaire (haut droite, à ~14 % des bords)
export function startStars(c) {
  const x = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, S = [], px, py, last = 0;
  const TURN = 240; // secondes pour un tour complet
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0);
    px = w * .86; py = h * .16; // étoile polaire loin du coin
    const maxR = Math.hypot(px, h - py), n = Math.min(2400, Math.round(w * h / 900));
    S = Array.from({ length: n }, () => ({ r: Math.sqrt(Math.random()) * maxR, a: Math.random() * 6.283, s: Math.random() < .1 ? 2 : 1, b: .35 + Math.random() * .65 }));
  }
  function draw(t) {
    requestAnimationFrame(draw);
    if (document.hidden || t - last < 33) return; last = t;
    x.clearRect(0, 0, w, h);
    const rot = still ? 0 : t / 1000 * 6.283 / TURN, tr = still ? 0 : .012;
    for (const s of S) {
      const a = s.a + rot, X = px + s.r * Math.cos(a), Y = py + s.r * Math.sin(a);
      if (X < -4 || X > w + 4 || Y < -4 || Y > h + 4) continue;
      x.strokeStyle = `rgba(205,220,255,${s.b})`; x.lineWidth = s.s;
      if (tr) { x.beginPath(); x.arc(px, py, s.r, a - tr, a); x.stroke(); } else x.fillRect(X, Y, s.s, s.s);
    }
    x.fillStyle = '#fff'; x.shadowColor = '#bcd0ff'; x.shadowBlur = 8; x.fillRect(px - 1, py - 1, 3, 3); x.shadowBlur = 0;
  }
  addEventListener('resize', size); size(); requestAnimationFrame(draw);
}
