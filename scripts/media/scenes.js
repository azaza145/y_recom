// Scènes des médias pédagogiques (vidéos + schémas), dessinées sur un canvas 1280×720
// dans la palette du site. draw(g, p) : p va de 0 (début de l'animation) à 1 (état final).
// Rendu par scripts/media/render.mjs ; même source pour la vidéo et le schéma d'un concept.

export const C = {
  paper: '#f4f3ef', surface: '#ffffff', sunk: '#ebe9e3', ink: '#16161a', muted: '#5e5c57',
  line: '#dedbd3', strong: '#c9c5bb', accent: '#2c3df5', accentInk: '#1f2bc2', soft: '#e6e8fe',
  tints: ['#2c3df5', '#16161a', '#8a867c', '#7d88f8', '#c9c5bb'],
}
export const W = 1280, H = 720

const clamp = x => Math.max(0, Math.min(1, x))
export const seg = (p, a, b) => clamp((p - a) / (b - a))
export const ease = t => 1 - (1 - t) ** 3
const lerp = (a, b, t) => a + (b - a) * t

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646 }

// ---------- primitives ----------
function text(g, s, x, y, { size = 26, color = C.ink, weight = 500, align = 'left', font = 'Inter', alpha = 1, base = 'alphabetic' } = {}) {
  g.save(); g.globalAlpha *= alpha; g.fillStyle = color; g.textAlign = align; g.textBaseline = base
  g.font = `${weight} ${size}px ${font === 'mono' ? "'JetBrains Mono', monospace" : font === 'display' ? "'Inter Tight', Inter, sans-serif" : 'Inter, sans-serif'}`
  g.fillText(s, x, y); g.restore()
}
function rr(g, x, y, w, h, r, fill, stroke, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.beginPath(); g.roundRect(x, y, Math.max(0, w), h, r)
  if (fill) { g.fillStyle = fill; g.fill() }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke() }
  g.restore()
}
function line(g, x1, y1, x2, y2, color = C.strong, w = 2, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore()
}
function arrow(g, x1, y1, x2, y2, color = C.ink, w = 3, alpha = 1, t = 1) {
  const x = lerp(x1, x2, t), y = lerp(y1, y2, t)
  line(g, x1, y1, x, y, color, w, alpha)
  if (t < 0.05) return
  const a = Math.atan2(y2 - y1, x2 - x1), h = 14
  g.save(); g.globalAlpha *= alpha; g.fillStyle = color; g.beginPath(); g.moveTo(x, y)
  g.lineTo(x - h * Math.cos(a - 0.45), y - h * Math.sin(a - 0.45)); g.lineTo(x - h * Math.cos(a + 0.45), y - h * Math.sin(a + 0.45)); g.fill(); g.restore()
}
function dot(g, x, y, r, fill, alpha = 1, stroke) {
  g.save(); g.globalAlpha *= alpha; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, Math.PI * 2)
  if (fill) { g.fillStyle = fill; g.fill() }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2.5; g.stroke() }
  g.restore()
}
function chip(g, s, x, y, { on = false, alpha = 1, size = 22, strike = false } = {}) {
  g.save(); g.font = `500 ${size}px Inter, sans-serif`; const w = g.measureText(s).width + 28; g.restore()
  rr(g, x, y, w, size + 20, (size + 20) / 2, on ? C.accent : C.surface, on ? null : C.strong, alpha)
  text(g, s, x + 14, y + (size + 20) / 2, { size, color: on ? '#fff' : C.ink, alpha, base: 'middle' })
  if (strike) line(g, x + 10, y + (size + 20) / 2, x + w - 10, y + (size + 20) / 2, C.muted, 2, alpha)
  return w
}
function hbar(g, x, y, w, h, frac, color = C.accent) {
  rr(g, x, y, w, h, h / 2, C.sunk)
  rr(g, x, y, w * clamp(frac), h, h / 2, color)
}

// ---------- scènes ----------
const LESSONS = ['Mise en page Flexbox', 'Formulaires HTML', 'Bases de JavaScript', 'Grille CSS', 'Accessibilité', 'API et fetch']

export const SCENES = [
  {
    id: 'popularite', title: 'Popularité', caption: 'Le même classement pour tout le monde : on trie par audience.',
    draw(g, p) {
      const views = [920, 610, 1480, 380, 1130, 240], max = 1480
      const order = views.map((v, i) => i).sort((a, b) => views[b] - views[a])
      const sortT = ease(seg(p, 0.55, 0.85))
      views.forEach((v, i) => {
        const rank = order.indexOf(i), y = 150 + lerp(i, rank, sortT) * 86
        const grow = ease(seg(p, 0.05 + i * 0.05, 0.45 + i * 0.05))
        const top = sortT > 0.5 && rank < 3
        text(g, LESSONS[i], 120, y + 30, { size: 26 })
        hbar(g, 470, y + 8, 560, 30, (v / max) * grow, top ? C.accent : C.ink)
        text(g, `${Math.round(v * grow)} vues`, 1050, y + 32, { size: 22, font: 'mono', color: C.muted })
        if (top) text(g, `#${rank + 1}`, 80, y + 31, { size: 22, font: 'mono', color: C.accent, alpha: seg(p, 0.85, 0.95), align: 'right' })
      })
    },
  },
  {
    id: 'tokenisation', title: 'Tokenisation', caption: 'Le texte devient des mots normalisés, sans mots vides, plus des bigrammes.',
    draw(g, p) {
      const words = ['Créer', 'une', 'mise', 'en', 'page', 'réactive', 'avec', 'CSS']
      const stop = new Set(['une', 'en', 'avec'])
      const norm = { Créer: 'creer', mise: 'mise', page: 'page', réactive: 'reactive', CSS: 'css' }
      text(g, '« Créer une mise en page réactive avec CSS »', W / 2, 150, { size: 34, align: 'center', font: 'display', weight: 600, alpha: seg(p, 0, 0.1) })
      let x = 110
      words.forEach((w, i) => {
        const a = seg(p, 0.1 + i * 0.03, 0.2 + i * 0.03), gone = stop.has(w) ? seg(p, 0.4, 0.5) : 0
        x += chip(g, seg(p, 0.5, 0.6) > 0.5 && norm[w] ? norm[w] : w, x, 250, { alpha: a * (1 - gone * 0.7), strike: gone > 0.5 }) + 14
      })
      text(g, '1. découper   2. retirer les mots vides   3. enlever accents et majuscules', 110, 360, { size: 22, color: C.muted, alpha: seg(p, 0.45, 0.55) })
      const bi = ['creer mise', 'mise page', 'page reactive', 'reactive css']
      text(g, 'Bigrammes', 110, 450, { size: 24, weight: 600, alpha: seg(p, 0.65, 0.72) })
      let bx = 110
      bi.forEach((b, i) => { bx += chip(g, b, bx, 480, { on: true, alpha: seg(p, 0.7 + i * 0.05, 0.78 + i * 0.05) }) + 14 })
    },
  },
  {
    id: 'tfidf', title: 'TF-IDF', caption: 'Un mot pèse lourd s’il est fréquent ici et rare ailleurs.',
    draw(g, p) {
      const rows = [['flexbox', 0.8, 0.9], ['css', 0.9, 0.25], ['page', 0.6, 0.15], ['alignement', 0.5, 0.75]]
      text(g, 'mot', 120, 160, { size: 22, color: C.muted }); text(g, 'TF (dans la leçon)', 360, 160, { size: 22, color: C.muted })
      text(g, 'IDF (rareté)', 640, 160, { size: 22, color: C.muted }); text(g, 'poids', 920, 160, { size: 22, color: C.muted })
      rows.forEach(([w, tf, idf], i) => {
        const y = 200 + i * 110
        text(g, w, 120, y + 38, { size: 30, font: 'mono', alpha: seg(p, 0, 0.1) })
        hbar(g, 360, y + 18, 220, 26, tf * ease(seg(p, 0.1, 0.35)), C.ink)
        text(g, '×', 610, y + 40, { size: 30, color: C.muted, alpha: seg(p, 0.35, 0.4), align: 'center' })
        hbar(g, 640, y + 18, 220, 26, idf * ease(seg(p, 0.35, 0.6)), C.ink)
        text(g, '=', 890, y + 40, { size: 30, color: C.muted, alpha: seg(p, 0.6, 0.65), align: 'center' })
        hbar(g, 920, y + 18, 240, 26, tf * idf * ease(seg(p, 0.65, 0.9)), C.accent)
      })
      text(g, 'w = (1 + ln tf) · idf', 120, 630, { size: 24, font: 'mono', color: C.muted, alpha: seg(p, 0.85, 0.95) })
    },
  },
  {
    id: 'cosinus', title: 'Similarité cosinus', caption: 'Deux textes sont proches si leurs vecteurs pointent dans la même direction.',
    draw(g, p) {
      const ox = 240, oy = 600, L = 420
      line(g, ox, oy, ox + 520, oy, C.strong, 2); line(g, ox, oy, ox, oy - 470, C.strong, 2)
      const vecs = [{ a: 0.62, label: 'profil', col: C.accent }, { a: 0.5, label: 'Flexbox', col: C.ink, cos: 0.99 }, { a: 1.2, label: 'Formulaires', col: C.muted, cos: 0.66 }, { a: 0.12, label: 'Grille CSS', col: C.muted, cos: 0.87 }]
      vecs.forEach((v, i) => {
        const t = ease(seg(p, 0.05 + i * 0.12, 0.3 + i * 0.12))
        const x2 = ox + Math.cos(v.a) * L, y2 = oy - Math.sin(v.a) * L
        arrow(g, ox, oy, x2, y2, v.col, i ? 4 : 6, 1, t)
        text(g, v.label, x2 + 14, y2 - 8, { size: 24, weight: i ? 500 : 700, color: v.col, alpha: seg(p, 0.25 + i * 0.12, 0.35 + i * 0.12) })
      })
      const a = seg(p, 0.65, 0.8)
      g.save(); g.strokeStyle = C.accent; g.lineWidth = 3; g.globalAlpha = a; g.beginPath(); g.arc(ox, oy, 130, -0.62, -0.5); g.stroke(); g.restore()
      vecs.slice(1).forEach((v, i) => text(g, `cos(profil, ${v.label}) = ${v.cos.toFixed(2)}`, 820, 220 + i * 60, { size: 24, font: 'mono', color: i === 0 ? C.accent : C.ink, alpha: seg(p, 0.75 + i * 0.06, 0.85 + i * 0.06) }))
    },
  },
  {
    id: 'profil', title: 'Profil utilisateur', caption: 'Intérêts saisis et leçons aimées se fondent en un seul vecteur.',
    draw(g, p) {
      text(g, 'Intérêts', 110, 150, { size: 24, weight: 600 })
      let x = 110;['css', 'flexbox', 'accessibilité'].forEach((w, i) => { x += chip(g, w, x, 175, { alpha: seg(p, i * 0.06, 0.1 + i * 0.06) }) + 12 })
      text(g, 'Leçons aimées', 110, 320, { size: 24, weight: 600 })
      ;['Mise en page Flexbox', 'Accessibilité'].forEach((w, i) => { chip(g, w, 110, 345 + i * 70, { on: true, alpha: seg(p, 0.15 + i * 0.06, 0.25 + i * 0.06) }) })
      arrow(g, 560, 340, 700, 340, C.ink, 3, 1, ease(seg(p, 0.35, 0.5)))
      const terms = [['flexbox', 0.95], ['css', 0.8], ['accessibilite', 0.7], ['aria', 0.45], ['grille', 0.3], ['javascript', 0.05]]
      text(g, 'Vecteur profil', 740, 150, { size: 24, weight: 600, alpha: seg(p, 0.45, 0.55) })
      terms.forEach(([t, v], i) => {
        text(g, t, 740, 210 + i * 70, { size: 22, font: 'mono', alpha: seg(p, 0.5, 0.6) })
        hbar(g, 950, 192 + i * 70, 220, 22, v * ease(seg(p, 0.55 + i * 0.05, 0.8 + i * 0.03)))
      })
    },
  },
  {
    id: 'contenu', title: 'Filtrage par contenu', caption: 'On compare le profil à chaque leçon, puis on trie par score.',
    draw(g, p) {
      rr(g, 90, 280, 200, 120, 16, C.accent); text(g, 'profil', 190, 350, { size: 30, color: '#fff', align: 'center', weight: 600 })
      const scores = [0.91, 0.34, 0.12, 0.78, 0.66, 0.08]
      const order = scores.map((s, i) => i).sort((a, b) => scores[b] - scores[a]), sortT = ease(seg(p, 0.6, 0.85))
      scores.forEach((s, i) => {
        const y = 110 + lerp(i, order.indexOf(i), sortT) * 88
        const a = seg(p, 0.05 + i * 0.05, 0.15 + i * 0.05)
        line(g, 290, 340, 470, y + 34, C.line, 2, a * (1 - sortT))
        rr(g, 470, y, 430, 68, 12, C.surface, C.line, a)
        text(g, LESSONS[i], 494, y + 43, { size: 24, alpha: a })
        const sv = ease(seg(p, 0.25 + i * 0.04, 0.5 + i * 0.04))
        hbar(g, 930, y + 24, 200, 20, s * sv, order.indexOf(i) < 3 && sortT > 0.5 ? C.accent : C.ink)
        text(g, (s * sv).toFixed(2), 1150, y + 42, { size: 22, font: 'mono', color: C.muted, alpha: a })
      })
    },
  },
  {
    id: 'collaboratif', title: 'Filtrage collaboratif', caption: 'Des personnes aux goûts proches suggèrent ce que vous n’avez pas encore vu.',
    draw(g, p) {
      const users = [['Vous', 200, 200], ['Sara', 200, 360], ['Yanis', 200, 520]]
      const items = [['Flexbox', 1000, 150], ['Grille CSS', 1000, 290], ['Formulaires', 1000, 430], ['Fetch', 1000, 570]]
      const links = [[0, 0], [0, 1], [1, 0], [1, 1], [1, 2], [2, 3], [2, 2]]
      links.forEach(([u, it], k) => {
        const t = ease(seg(p, 0.1 + k * 0.04, 0.3 + k * 0.04))
        line(g, users[u][1] + 40, users[u][2], lerp(users[u][1] + 40, items[it][1] - 60, t), lerp(users[u][2], items[it][2], t), u === 1 && seg(p, 0.5, 0.6) > 0.5 ? C.ink : C.strong, 3)
      })
      users.forEach(([n, x, y], i) => { dot(g, x, y, 34, i === 0 ? C.accent : C.ink, seg(p, 0, 0.1)); text(g, n, x - 50, y + 8, { size: 24, align: 'right', alpha: seg(p, 0, 0.1) }) })
      items.forEach(([n, x, y], i) => { rr(g, x - 60, y - 30, 220, 60, 12, C.surface, i === 2 && seg(p, 0.7, 0.8) > 0.5 ? C.accent : C.line, seg(p, 0, 0.1)); text(g, n, x - 40, y + 8, { size: 24, alpha: seg(p, 0, 0.1) }) })
      text(g, 'Sara aime 2 leçons comme vous', 200, 425, { size: 22, color: C.muted, align: 'center', alpha: seg(p, 0.5, 0.6) })
      arrow(g, users[0][1] + 40, users[0][2], items[2][1] - 60, items[2][2], C.accent, 5, 1, ease(seg(p, 0.7, 0.9)))
      text(g, 'Suggestion : Formulaires', 600, 640, { size: 28, weight: 700, color: C.accent, align: 'center', alpha: seg(p, 0.85, 0.95) })
    },
  },
  {
    id: 'matrice', title: 'Matrice utilisateur × leçon', caption: 'Les cases vides sont à prédire : c’est tout le travail du moteur.',
    draw(g, p) {
      const R = rng(7), nU = 6, nI = 8, cx = 300, cy = 150, s = 70
      for (let i = 0; i < nI; i++) text(g, `L${i + 1}`, cx + i * s + s / 2, cy - 20, { size: 20, font: 'mono', color: C.muted, align: 'center' })
      for (let u = 0; u < nU; u++) {
        text(g, `U${u + 1}`, cx - 24, cy + u * s + s / 2 + 7, { size: 20, font: 'mono', color: C.muted, align: 'right' })
        for (let i = 0; i < nI; i++) {
          const r = R(), known = r < 0.45, k = (u * nI + i) / (nU * nI)
          rr(g, cx + i * s + 4, cy + u * s + 4, s - 8, s - 8, 10, C.surface, C.line)
          if (known) dot(g, cx + i * s + s / 2, cy + u * s + s / 2, 8 + r * 30, C.ink, seg(p, k * 0.4, k * 0.4 + 0.1))
          else dot(g, cx + i * s + s / 2, cy + u * s + s / 2, 6 + R() * 18, C.accent, seg(p, 0.55 + k * 0.35, 0.65 + k * 0.35))
        }
      }
      dot(g, 940, 250, 14, C.ink); text(g, 'note connue', 970, 258, { size: 22 })
      dot(g, 940, 310, 14, C.accent, seg(p, 0.5, 0.6)); text(g, 'note prédite', 970, 318, { size: 22, alpha: seg(p, 0.5, 0.6) })
    },
  },
  {
    id: 'mmr', title: 'Diversité avec MMR', caption: 'Chaque choix équilibre pertinence et différence avec ce qui est déjà choisi.',
    draw(g, p) {
      const R = rng(3), pts = []
      for (let i = 0; i < 26; i++) { const cl = i % 3; pts.push({ x: [380, 760, 560][cl] + (R() - 0.5) * 220, y: [260, 300, 520][cl] + (R() - 0.5) * 170, rel: cl === 0 ? 0.6 + R() * 0.4 : 0.3 + R() * 0.5 }) }
      const picked = [], left = pts.map((_, i) => i)
      for (let k = 0; k < 5; k++) {
        let best = -1, bv = -9
        for (const i of left) {
          const red = picked.length ? Math.max(...picked.map(j => 1 - Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) / 500)) : 0
          const v = 0.6 * pts[i].rel - 0.4 * red; if (v > bv) { bv = v; best = i }
        }
        picked.push(best); left.splice(left.indexOf(best), 1)
      }
      pts.forEach(q => dot(g, q.x, q.y, 6 + q.rel * 14, C.strong, seg(p, 0, 0.15)))
      picked.forEach((i, k) => {
        const t = seg(p, 0.2 + k * 0.13, 0.3 + k * 0.13)
        dot(g, pts[i].x, pts[i].y, (6 + pts[i].rel * 14) + 6, C.accent, t)
        text(g, String(k + 1), pts[i].x, pts[i].y + 8, { size: 20, color: '#fff', weight: 700, align: 'center', alpha: t })
      })
      text(g, 'MMR = λ · pertinence − (1 − λ) · redondance', 1180, 630, { size: 24, font: 'mono', color: C.muted, align: 'right', alpha: seg(p, 0.85, 0.95) })
      text(g, 'taille = pertinence', 1180, 140, { size: 22, color: C.muted, align: 'right' })
    },
  },
  {
    id: 'hybride', title: 'Score hybride', caption: 'On mélange pertinence et popularité avec un poids α.',
    draw(g, p) {
      const alpha = 0.2 + 0.6 * (0.5 - 0.5 * Math.cos(seg(p, 0.15, 0.85) * Math.PI * 2)) * 0.9 + (p >= 0.85 ? 0 : 0)
      const a = p >= 0.85 ? 0.7 : alpha
      const rows = [['Flexbox', 0.92, 0.4], ['Grille CSS', 0.7, 0.55], ['Bases de JavaScript', 0.15, 1.0], ['Accessibilité', 0.6, 0.3]]
      text(g, `α = ${a.toFixed(2)}`, 110, 140, { size: 34, font: 'mono', color: C.accent, weight: 600 })
      hbar(g, 330, 118, 400, 14, a)
      text(g, 'cosinus', 520, 210, { size: 20, color: C.muted }); text(g, 'popularité', 720, 210, { size: 20, color: C.muted }); text(g, 'score', 950, 210, { size: 20, color: C.muted })
      rows.forEach(([n, cos, pop], i) => {
        const y = 240 + i * 100, s = a * cos + (1 - a) * pop
        text(g, n, 110, y + 32, { size: 26 })
        hbar(g, 520, y + 14, 160, 22, cos, C.ink); hbar(g, 720, y + 14, 160, 22, pop, C.muted)
        hbar(g, 950, y + 14, 200, 22, s, C.accent)
      })
      text(g, 'score = α · cos + (1 − α) · pop', 110, 640, { size: 24, font: 'mono', color: C.muted })
    },
  },
  {
    id: 'demarrage-froid', title: 'Démarrage à froid', caption: 'Sans historique, on montre les leçons populaires ; deux avis suffisent pour personnaliser.',
    draw(g, p) {
      const phase = p < 0.5 ? 0 : 1
      rr(g, 110, 140, 300, 420, 18, C.surface, C.line)
      text(g, 'Nouveau compte', 260, 200, { size: 26, weight: 600, align: 'center' })
      dot(g, 260, 290, 50, phase ? C.accent : C.sunk)
      text(g, phase ? '2 leçons aimées' : 'aucun avis', 260, 400, { size: 24, color: phase ? C.accent : C.muted, align: 'center' })
      ;[0, 1].forEach(i => dot(g, 220 + i * 80, 470, 18, C.accent, seg(p, 0.45 + i * 0.05, 0.5 + i * 0.05)))
      text(g, phase ? 'Recommandations personnalisées' : 'Repli : les plus populaires', 520, 170, { size: 28, weight: 700, color: phase ? C.accent : C.ink })
      const list = phase ? ['Mise en page Flexbox', 'Grille CSS', 'Accessibilité', 'Formulaires HTML'] : ['Bases de JavaScript', 'Formulaires HTML', 'Mise en page Flexbox', 'API et fetch']
      const t = phase ? seg(p, 0.55, 0.75) : seg(p, 0.05, 0.25)
      list.forEach((n, i) => { rr(g, 520, 210 + i * 86, 620, 66, 12, C.surface, C.line, seg(t, i * 0.15, i * 0.15 + 0.4)); text(g, `${i + 1}. ${n}`, 546, 252 + i * 86, { size: 24, alpha: seg(t, i * 0.15, i * 0.15 + 0.4) }) })
    },
  },
  {
    id: 'retours', title: 'Retours explicites', caption: '« Utile » renforce les leçons proches ; « Pas utile » les fait descendre.',
    draw(g, p) {
      const base = [0.7, 0.62, 0.55, 0.5, 0.42], delta = [0.18, 0.12, -0.3, 0.05, -0.2]
      const names = ['Grille CSS', 'Flexbox avancé', 'Animations CSS', 'Accessibilité', 'Transitions']
      const t = ease(seg(p, 0.35, 0.75))
      const vals = base.map((b, i) => b + delta[i] * t)
      const order = vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a]), st = ease(seg(p, 0.75, 0.95))
      text(g, 'Utile', 230, 200, { size: 28, weight: 700, color: C.accent, align: 'center', alpha: seg(p, 0.05, 0.15) })
      chip(g, 'Flexbox', 160, 220, { on: true, alpha: seg(p, 0.05, 0.15) })
      text(g, 'Pas utile', 230, 400, { size: 28, weight: 700, align: 'center', alpha: seg(p, 0.15, 0.25) })
      chip(g, 'Animations', 150, 420, { alpha: seg(p, 0.15, 0.25) })
      names.forEach((n, i) => {
        const y = 140 + lerp(i, order.indexOf(i), st) * 96
        text(g, n, 470, y + 34, { size: 26 })
        hbar(g, 760, y + 16, 320, 24, vals[i], delta[i] > 0 && t > 0.5 ? C.accent : C.ink)
        if (t > 0.3) text(g, delta[i] > 0 ? '▲' : '▼', 1110, y + 36, { size: 22, color: delta[i] > 0 ? C.accent : C.muted, alpha: t })
      })
    },
  },
  {
    id: 'precision', title: 'Précision@5 et rappel', caption: 'On mesure combien des 5 premiers résultats sont vraiment pertinents.',
    draw(g, p) {
      const rel = [1, 1, 0, 1, 0, 0, 1, 0]
      rel.forEach((r, i) => {
        const y = 110 + i * 66, a = seg(p, i * 0.05, 0.1 + i * 0.05), inTop = i < 5
        rr(g, 110, y, 560, 54, 10, inTop && seg(p, 0.5, 0.6) > 0.5 ? C.soft : C.surface, C.line, a)
        text(g, `${i + 1}. Leçon ${String.fromCharCode(65 + i)}`, 134, y + 35, { size: 22, alpha: a })
        if (seg(p, 0.3 + i * 0.02, 0.4 + i * 0.02) > 0) text(g, r ? 'pertinente' : '—', 640, y + 35, { size: 20, color: r ? C.accent : C.muted, align: 'right', weight: r ? 600 : 400, alpha: seg(p, 0.3 + i * 0.02, 0.4 + i * 0.02) })
      })
      text(g, 'Précision@5 = 3 / 5 = 0,60', 760, 290, { size: 30, font: 'mono', weight: 600, color: C.accent, alpha: seg(p, 0.6, 0.7) })
      text(g, 'Rappel@5 = 3 / 4 = 0,75', 760, 370, { size: 30, font: 'mono', weight: 600, alpha: seg(p, 0.75, 0.85) })
      text(g, '4 leçons pertinentes au total', 760, 430, { size: 22, color: C.muted, alpha: seg(p, 0.75, 0.85) })
    },
  },
  {
    id: 'bulle', title: 'Bulle de filtre', caption: 'Sans diversité, tout se ressemble ; avec MMR, les thèmes se mélangent.',
    draw(g, p) {
      const col = [C.ink, C.accent, C.muted, '#8a867c']
      const before = [0, 0, 0, 0, 0, 0, 0, 0], after = [0, 1, 0, 2, 3, 0, 1, 2]
      const t = ease(seg(p, 0.5, 0.75))
      text(g, 'Sans diversité', 320, 150, { size: 28, weight: 600, align: 'center' })
      text(g, 'Avec MMR', 960, 150, { size: 28, weight: 600, align: 'center', alpha: seg(p, 0.45, 0.55) })
      before.forEach((c, i) => rr(g, 140 + (i % 4) * 92, 200 + Math.floor(i / 4) * 120, 76, 96, 12, col[c], null, seg(p, i * 0.03, 0.1 + i * 0.03)))
      after.forEach((c, i) => rr(g, 780 + (i % 4) * 92, 200 + Math.floor(i / 4) * 120, 76, 96, 12, col[c], null, t))
      arrow(g, 560, 320, 740, 320, C.ink, 3, 1, ease(seg(p, 0.35, 0.5)))
      text(g, '1 thème', 320, 500, { size: 24, color: C.muted, align: 'center', alpha: seg(p, 0.25, 0.35) })
      text(g, '4 thèmes', 960, 500, { size: 24, color: C.accent, weight: 600, align: 'center', alpha: seg(p, 0.8, 0.9) })
    },
  },
  {
    id: 'carte', title: 'Carte des leçons', caption: 'Réduire les vecteurs TF-IDF en 2D ou 3D fait apparaître des familles de leçons.',
    draw(g, p) {
      const R = rng(11), groups = [['Web réactif', 360, 280], ['JavaScript', 840, 260], ['Python', 620, 520]]
      const t = ease(seg(p, 0.1, 0.7))
      for (let i = 0; i < 90; i++) {
        const gi = i % 3, [, cx, cy] = groups[gi], a = R() * Math.PI * 2, r = Math.sqrt(R()) * 120
        const sx = 140 + R() * 1000, sy = 120 + R() * 500
        dot(g, lerp(sx, cx + Math.cos(a) * r * 1.3, t), lerp(sy, cy + Math.sin(a) * r * 0.8, t), 7, gi === 0 ? C.accent : gi === 1 ? C.ink : '#8a867c', seg(p, 0, 0.1))
      }
      groups.forEach(([n, x, y], i) => text(g, n, x, y - 140, { size: 26, weight: 700, align: 'center', color: i === 0 ? C.accent : C.ink, alpha: seg(p, 0.75 + i * 0.05, 0.85 + i * 0.05) }))
    },
  },
]

/** Cadre commun : fond, titre, légende et numéro. */
export function frame(g, scene, p, { still = false, n = 0 } = {}) {
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H)
  text(g, scene.title, 64, 76, { size: 34, font: 'display', weight: 600 })
  text(g, `Recsys Lab · ${String(n + 1).padStart(2, '0')}/15`, W - 64, 74, { size: 20, color: C.muted, align: 'right' })
  line(g, 64, 98, W - 64, 98, C.line, 2)
  g.save(); scene.draw(g, p); g.restore()
  if (still) {
    rr(g, 0, H - 64, W, 64, 0, C.ink)
    text(g, scene.caption, 64, H - 24, { size: 24, color: C.paper })
  }
}
