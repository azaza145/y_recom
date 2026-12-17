// Reels pédagogiques verticaux (720×1280, 12 s) : une accroche, un extrait de code tapé,
// le résultat en direct, puis l'idée à retenir. Chaque reel renvoie à une leçon du catalogue.
// Rendu par scripts/media/render.mjs (avec scenes.js).
import { C, seg, ease } from './scenes.js'

export const RW = 720, RH = 1280
const clamp = x => Math.max(0, Math.min(1, x))
const lerp = (a, b, t) => a + (b - a) * t

function text(g, s, x, y, { size = 28, color = C.ink, weight = 500, align = 'left', font = 'Inter', alpha = 1, base = 'alphabetic' } = {}) {
  g.save(); g.globalAlpha *= alpha; g.fillStyle = color; g.textAlign = align; g.textBaseline = base
  g.font = `${weight} ${size}px ${font === 'mono' ? "'DejaVu Sans Mono', Menlo, Consolas, monospace" : font === 'display' ? "'Inter Tight', Inter, sans-serif" : 'Inter, sans-serif'}`
  g.fillText(s, x, y); g.restore()
}
function rr(g, x, y, w, h, r, fill, stroke, alpha = 1, dash) {
  g.save(); g.globalAlpha *= alpha; g.beginPath(); g.roundRect(x, y, Math.max(0, w), Math.max(0, h), r)
  if (fill) { g.fillStyle = fill; g.fill() }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2.5; if (dash) g.setLineDash(dash); g.stroke() }
  g.restore()
}
function line(g, x1, y1, x2, y2, color = C.strong, w = 2, alpha = 1, dash) {
  g.save(); g.globalAlpha *= alpha; g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; if (dash) g.setLineDash(dash)
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore()
}
function arrow(g, x1, y1, x2, y2, color, t = 1) {
  const x = lerp(x1, x2, t), y = lerp(y1, y2, t); line(g, x1, y1, x, y, color, 4)
  if (t < 0.05) return
  const a = Math.atan2(y2 - y1, x2 - x1)
  g.save(); g.fillStyle = color; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 16 * Math.cos(a - 0.45), y - 16 * Math.sin(a - 0.45)); g.lineTo(x - 16 * Math.cos(a + 0.45), y - 16 * Math.sin(a + 0.45)); g.fill(); g.restore()
}
function wrap(g, s, maxW, size, weight = 700) {
  g.save(); g.font = `${weight} ${size}px 'Inter Tight', Inter, sans-serif`
  const out = []; let cur = ''
  for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w } else cur = t }
  out.push(cur); g.restore(); return out
}

// ---------- résultats en direct (t de 0 à 1, dans la boîte b) ----------
const R = {
  flex(g, t, b) {
    const k = ease(seg(t, 0.1, 0.8)), s = 90
    line(g, b.x + b.w / 2, b.y + 20, b.x + b.w / 2, b.y + b.h - 20, C.line, 2, 1, [8, 8])
    line(g, b.x + 20, b.y + b.h / 2, b.x + b.w - 20, b.y + b.h / 2, C.line, 2, 1, [8, 8])
    rr(g, lerp(b.x + 24, b.x + b.w / 2 - s / 2, k), lerp(b.y + 24, b.y + b.h / 2 - s / 2, k), s, s, 14, C.accent)
  },
  grid(g, t, b) {
    const w = lerp(b.w - 40, b.w * 0.5, 0.5 - 0.5 * Math.cos(seg(t, 0.05, 0.95) * Math.PI * 2)), cols = Math.max(1, Math.floor(w / 140))
    const cw = (w - (cols - 1) * 12) / cols
    rr(g, b.x + 20, b.y + 20, w, b.h - 40, 14, null, C.strong, 1, [8, 8])
    for (let i = 0; i < 8; i++) { const c = i % cols, r = Math.floor(i / cols); const h = Math.min(80, (b.h - 60) / Math.ceil(8 / cols) - 12); rr(g, b.x + 30 + c * (cw + 12) - (c ? 0 : 0), b.y + 30 + r * (h + 12), cw - 20 / cols, h, 10, i % 3 ? C.ink : C.accent) }
    text(g, `${cols} colonne${cols > 1 ? 's' : ''}`, b.x + b.w - 20, b.y + b.h + 44, { size: 26, font: 'mono', color: C.muted, align: 'right' })
  },
  semantic(g, t, b) {
    const k = seg(t, 0.35, 0.55) > 0.5
    const rows = [['header', 70], ['nav', 50], ['main', 150], ['footer', 60]]
    let y = b.y + 20
    rows.forEach(([n, h]) => {
      rr(g, b.x + 20, y, b.w - 40, h, 10, k ? C.soft : C.sunk, k ? C.accent : null)
      text(g, k ? `<${n}>` : '<div>', b.x + 40, y + h / 2, { size: 28, font: 'mono', base: 'middle', color: k ? C.accentInk : C.muted, weight: 600 })
      y += h + 12
    })
  },
  vars(g, t, b) {
    const cols = ['#2c3df5', '#16161a', '#7d88f8', '#2c3df5'], f = seg(t, 0.05, 0.95) * 3, i = Math.min(2, Math.floor(f)), col = f % 1 < 0.75 ? cols[i] : cols[i + 1]
    rr(g, b.x + 30, b.y + 40, 260, 70, 35, col); text(g, 'Bouton', b.x + 160, b.y + 76, { size: 28, color: '#fff', align: 'center', weight: 600, base: 'middle' })
    text(g, 'Un lien', b.x + 330, b.y + 86, { size: 30, color: col, weight: 600 }); line(g, b.x + 330, b.y + 96, b.x + 440, b.y + 96, col, 3)
    rr(g, b.x + 30, b.y + 150, b.w - 60, 26, 13, C.sunk); rr(g, b.x + 30, b.y + 150, (b.w - 60) * 0.65, 26, 13, col)
    text(g, `--accent: ${col}`, b.x + 30, b.y + 240, { size: 30, font: 'mono', color: col, weight: 600 })
  },
  mobile(g, t, b) {
    const k = ease(seg(t, 0.3, 0.7)), w = lerp(220, b.w - 40, k), x = b.x + (b.w - w) / 2, two = w > 420
    rr(g, x, b.y + 10, w, b.h - 20, 22, C.surface, C.ink)
    rr(g, x + 20, b.y + 30, w - 40, 40, 8, C.ink)
    if (two) { rr(g, x + 20, b.y + 86, (w - 52) * 0.62, b.h - 136, 10, C.sunk); rr(g, x + 32 + (w - 52) * 0.62, b.y + 86, (w - 52) * 0.38, b.h - 136, 10, C.accent) }
    else { rr(g, x + 20, b.y + 86, w - 40, (b.h - 148) * 0.6, 10, C.sunk); rr(g, x + 20, b.y + 98 + (b.h - 148) * 0.6, w - 40, (b.h - 148) * 0.4, 10, C.accent) }
    text(g, two ? '≥ 600 px : 2 colonnes' : 'mobile : 1 colonne', b.x + b.w / 2, b.y + b.h + 44, { size: 26, font: 'mono', color: C.muted, align: 'center' })
  },
  mapfilter(g, t, b) {
    const nums = [1, 2, 3, 4, 5, 6], fo = seg(t, 0.1, 0.4), mo = seg(t, 0.5, 0.8), cw = 86
    text(g, 'filter(pair)', b.x + 20, b.y + 40, { size: 24, font: 'mono', color: C.muted })
    nums.forEach((n, i) => { const odd = n % 2; rr(g, b.x + 20 + i * (cw + 10), b.y + 60, cw, 70, 12, odd ? C.sunk : C.ink, null, odd ? 1 - fo * 0.8 : 1); text(g, String(n), b.x + 20 + i * (cw + 10) + cw / 2, b.y + 96, { size: 30, color: odd ? C.muted : '#fff', align: 'center', base: 'middle', weight: 600, alpha: odd ? 1 - fo * 0.8 : 1 }) })
    text(g, 'map(x × 10)', b.x + 20, b.y + 200, { size: 24, font: 'mono', color: C.muted, alpha: seg(t, 0.45, 0.5) })
    ;[2, 4, 6].forEach((n, i) => { const a = seg(mo, i * 0.25, i * 0.25 + 0.4); rr(g, b.x + 20 + i * (cw + 40), b.y + 220, cw + 30, 70, 12, C.accent, null, a); text(g, String(n * 10), b.x + 20 + i * (cw + 40) + (cw + 30) / 2, b.y + 256, { size: 30, color: '#fff', align: 'center', base: 'middle', weight: 700, alpha: a }) })
  },
  fetch(g, t, b) {
    rr(g, b.x + 20, b.y + 40, 200, 150, 16, C.surface, C.ink); text(g, 'Navigateur', b.x + 120, b.y + 125, { size: 26, align: 'center', weight: 600 })
    rr(g, b.x + b.w - 220, b.y + 40, 200, 150, 16, C.ink); text(g, 'Serveur', b.x + b.w - 120, b.y + 125, { size: 26, align: 'center', weight: 600, color: '#fff' })
    arrow(g, b.x + 230, b.y + 85, b.x + b.w - 230, b.y + 85, C.ink, ease(seg(t, 0.05, 0.35)))
    text(g, 'GET /lecons', b.x + b.w / 2, b.y + 70, { size: 22, font: 'mono', align: 'center', alpha: seg(t, 0.2, 0.3) })
    arrow(g, b.x + b.w - 230, b.y + 150, b.x + 230, b.y + 150, C.accent, ease(seg(t, 0.4, 0.65)))
    text(g, '200 · JSON', b.x + b.w / 2, b.y + 180, { size: 22, font: 'mono', align: 'center', color: C.accent, alpha: seg(t, 0.55, 0.65) })
    ;['Flexbox', 'Grille CSS', 'Formulaires'].forEach((n, i) => { const a = seg(t, 0.7 + i * 0.08, 0.78 + i * 0.08); rr(g, b.x + 20, b.y + 230 + i * 50, b.w - 40, 40, 8, C.sunk, null, a); text(g, n, b.x + 40, b.y + 258 + i * 50, { size: 24, alpha: a }) })
  },
  alt(g, t, b) {
    const ok = seg(t, 0.45, 0.55) > 0.5
    rr(g, b.x + 20, b.y + 20, 280, 220, 14, C.sunk)
    g.save(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(b.x + 40, b.y + 220); g.lineTo(b.x + 130, b.y + 100); g.lineTo(b.x + 200, b.y + 180); g.lineTo(b.x + 240, b.y + 140); g.lineTo(b.x + 290, b.y + 220); g.fill(); g.restore()
    g.save(); g.fillStyle = C.accent; g.beginPath(); g.arc(b.x + 240, b.y + 70, 26, 0, Math.PI * 2); g.fill(); g.restore()
    rr(g, b.x + 320, b.y + 60, b.w - 340, 150, 18, ok ? C.accent : C.surface, ok ? null : C.strong, seg(t, 0.05, 0.15))
    const lines = ok ? ['« Coucher de soleil', 'sur la montagne »'] : ['« image »', '(aucune info)']
    lines.forEach((l, i) => text(g, l, b.x + 340, b.y + 120 + i * 40, { size: 26, color: ok ? '#fff' : C.muted, weight: ok ? 600 : 500, alpha: seg(t, 0.05, 0.15) }))
    text(g, 'Lecteur d’écran', b.x + 320, b.y + 40, { size: 22, color: C.muted })
  },
  label(g, t, b) {
    const click = seg(t, 0.35, 0.45) > 0.5
    text(g, 'E-mail', b.x + 30, b.y + 60, { size: 30, weight: 600 })
    rr(g, b.x + 30, b.y + 90, b.w - 60, 76, 12, C.surface, click ? C.accent : C.strong)
    if (click) { rr(g, b.x + 24, b.y + 84, b.w - 48, 88, 16, null, C.soft, 1); line(g, b.x + 54, b.y + 108, b.x + 54, b.y + 148, C.ink, 3, Math.floor(t * 12) % 2) }
    // pointeur qui clique sur le libellé
    const px = lerp(b.x + b.w - 80, b.x + 90, ease(seg(t, 0.05, 0.35))), py = lerp(b.y + 260, b.y + 52, ease(seg(t, 0.05, 0.35)))
    g.save(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + 40); g.lineTo(px + 11, py + 30); g.lineTo(px + 28, py + 30); g.closePath(); g.fill(); g.restore()
    text(g, click ? 'Clic sur le libellé → le champ prend le focus' : '', b.x + 30, b.y + 240, { size: 24, color: C.accentInk, weight: 600 })
  },
  loop(g, t, b) {
    const n = Math.min(5, Math.floor(seg(t, 0.05, 0.85) * 5.999))
    for (let i = 0; i < 5; i++) rr(g, b.x + 20 + i * ((b.w - 40) / 5), b.y + 30, (b.w - 40) / 5 - 12, 90, 12, i < n ? C.accent : C.sunk)
    for (let i = 0; i < 5; i++) text(g, String(i), b.x + 20 + i * ((b.w - 40) / 5) + ((b.w - 40) / 5 - 12) / 2, b.y + 76, { size: 32, align: 'center', base: 'middle', weight: 700, color: i < n ? '#fff' : C.muted })
    rr(g, b.x + 20, b.y + 150, b.w - 40, 170, 12, C.ink)
    for (let i = 0; i < n; i++) text(g, `> Étape ${i}`, b.x + 40, b.y + 186 + i * 30, { size: 22, font: 'mono', color: '#f4f3ef' })
  },
}

export const REELS = [
  { id: 'reel-flex-centrer', topic: 'CSS', hook: 'Centrer une div en 3 lignes', lesson: 'lecture-working-with-css-flexbox',
    code: ['.boite {', '  display: flex;', '  justify-content: center;', '  align-items: center;', '}'], takeaway: 'Flexbox aligne sur deux axes.', result: R.flex },
  { id: 'reel-grid-auto', topic: 'CSS', hook: 'Une galerie responsive en une ligne', lesson: 'lecture-working-with-css-grid',
    code: ['.galerie {', '  display: grid;', '  grid-template-columns:', '    repeat(auto-fill,', '      minmax(120px, 1fr));', '}'], takeaway: 'Les colonnes suivent la largeur, sans media query.', result: R.grid },
  { id: 'reel-html-semantique', topic: 'HTML', hook: 'Arrêtez les div partout', lesson: 'lecture-importance-of-semantic-html',
    code: ['<header>…</header>', '<nav>…</nav>', '<main>…</main>', '<footer>…</footer>'], takeaway: 'Les balises sémantiques guident lecteurs d’écran et moteurs.', result: R.semantic },
  { id: 'reel-css-variables', topic: 'CSS', hook: 'Changer tout un thème avec une variable', lesson: 'lecture-working-with-css-variables',
    code: [':root {', '  --accent: #2c3df5;', '}', '.bouton {', '  background: var(--accent);', '}'], takeaway: 'Une valeur, définie une fois, partout.', result: R.vars },
  { id: 'reel-mobile-dabord', topic: 'Responsive', hook: 'Pensez mobile d’abord', lesson: 'lecture-best-practices-for-responsive-web-design',
    code: ['.page { display: grid; }', '', '@media (min-width: 600px) {', '  .page {', '    grid-template-columns: 2fr 1fr;', '  }', '}'], takeaway: 'Une colonne par défaut, plus quand l’écran le permet.', result: R.mobile },
  { id: 'reel-map-filter', topic: 'JavaScript', hook: 'filter puis map en 10 secondes', lesson: 'lecture-working-with-higher-order-functions-and-callbacks',
    code: ['[1, 2, 3, 4, 5, 6]', '  .filter(x => x % 2 === 0)', '  .map(x => x * 10)', '// [20, 40, 60]'], takeaway: 'filter garde, map transforme.', result: R.mapfilter },
  { id: 'reel-fetch', topic: 'JavaScript', hook: 'Charger des données avec fetch', lesson: 'lecture-understanding-asynchronous-programming',
    code: ['const res = await fetch(', '  "/lecons")', 'const lecons =', '  await res.json()', 'afficher(lecons)'], takeaway: 'await attend la réponse sans bloquer la page.', result: R.fetch },
  { id: 'reel-alt-image', topic: 'Accessibilité', hook: 'Le texte alternatif décrit l’image', lesson: 'lecture-importance-of-accessibility-and-good-html-structure',
    code: ['<img', '  src="montagne.jpg"', '  alt="Coucher de soleil', '       sur la montagne">'], takeaway: 'Décrivez ce que l’image apporte, en une phrase.', result: R.alt },
  { id: 'reel-label-for', topic: 'HTML', hook: 'Un libellé cliquable pour chaque champ', lesson: 'lecture-working-with-forms',
    code: ['<label for="email">', '  E-mail', '</label>', '<input id="email"', '  type="email">'], takeaway: 'for relie le libellé au champ : plus grand, plus clair.', result: R.label },
  { id: 'reel-boucle-for', topic: 'JavaScript', hook: 'La boucle for, pas à pas', lesson: 'lecture-working-with-loops',
    code: ['for (let i = 0; i < 5; i++) {', '  console.log(`Étape ${i}`)', '}'], takeaway: 'Départ, condition, pas : la boucle s’arrête seule.', result: R.loop },
]

/** p : 0 → 1 sur 10,5 s ; still = image d'aperçu. */
export function reelFrame(g, reel, p, n) {
  g.fillStyle = C.paper; g.fillRect(0, 0, RW, RH)
  // en-tête
  text(g, `Recsys Lab · Reel ${String(n + 1).padStart(2, '0')}`, 48, 84, { size: 24, color: C.muted })
  g.save(); g.font = '600 22px Inter, sans-serif'; const tw = g.measureText(reel.topic).width + 32; g.restore()
  rr(g, RW - 48 - tw, 56, tw, 40, 20, C.ink); text(g, reel.topic, RW - 48 - tw / 2, 77, { size: 22, color: '#fff', align: 'center', base: 'middle', weight: 600 })
  // accroche
  const hk = ease(seg(p, 0, 0.08))
  wrap(g, reel.hook, RW - 96, 56).forEach((l, i) => text(g, l, 48, 190 + i * 64 + (1 - hk) * 20, { size: 56, font: 'display', weight: 700, alpha: hk }))
  // code tapé
  const top = 360, total = reel.code.join('').length, typed = Math.floor(seg(p, 0.1, 0.45) * total)
  rr(g, 48, top, RW - 96, 64 + reel.code.length * 44, 18, C.ink, null, seg(p, 0.06, 0.12))
  let left = typed
  reel.code.forEach((l, i) => {
    const s = l.slice(0, Math.max(0, left)); left -= l.length
    text(g, s, 80, top + 62 + i * 44, { size: 26, font: 'mono', color: l.trim().startsWith('//') ? '#a9a59b' : '#f4f3ef' })
  })
  // résultat
  const by = top + 64 + reel.code.length * 44 + 40, bh = Math.min(380, RH - 170 - 24 - by)
  const ra = seg(p, 0.45, 0.52)
  rr(g, 48, by, RW - 96, bh, 18, C.surface, C.line, ra)
  text(g, 'Résultat', 72, by - 14, { size: 22, color: C.muted, alpha: ra })
  if (ra > 0) { g.save(); g.globalAlpha = ra; reel.result(g, seg(p, 0.5, 0.88), { x: 48, y: by, w: RW - 96, h: bh - 60 }); g.restore() }
  // à retenir
  const ta = ease(seg(p, 0.88, 0.96))
  rr(g, 0, RH - 170, RW, 170, 0, C.accent, null, ta)
  wrap(g, reel.takeaway, RW - 96, 34, 600).forEach((l, i) => text(g, l, 48, RH - 108 + i * 44, { size: 34, color: '#fff', weight: 600, font: 'display', alpha: ta }))
}
