/**
 * Livrées des écuries de F1 (grille 2026), tirées au sort à chaque course.
 *
 * Les logos sont redessinés au canvas, à la main : ce sont des évocations des
 * marques, qui restent la propriété de leurs détenteurs. Chaque toile est vue
 * de dessus, l'avant de la voiture vers la droite.
 */

type Dessin = (ctx: CanvasRenderingContext2D, largeur: number, hauteur: number) => void

export interface Ecurie {
  readonly nom: string
  /** Couleur de l'écurie dans le classement et sur le casque. */
  readonly couleur: string
  readonly carrosserie: string
  readonly nez: string
  readonly derives: string
  readonly aileronArriere: string
  readonly numero: string
  readonly embleme: Dessin
  readonly bande: Dessin
  readonly avant: Dessin
}

function texte(ctx: CanvasRenderingContext2D, mot: string, x: number, y: number, taille: number, couleur: string,
  style = '800 italic'): void {
  ctx.fillStyle = couleur
  ctx.font = `${style} ${taille}px "Helvetica Neue", Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(mot, x, y)
}

function bandeBiseautee(ctx: CanvasRenderingContext2D, l: number, h: number, couleur: string, marge: number): void {
  ctx.fillStyle = couleur
  ctx.beginPath()
  ctx.moveTo(0, h * (0.5 - marge * 0.8))
  ctx.lineTo(l, h * (0.5 - marge))
  ctx.lineTo(l, h * (0.5 + marge))
  ctx.lineTo(0, h * (0.5 + marge * 0.8))
  ctx.closePath()
  ctx.fill()
}

/** Flèche qui s'affine vers le bout du nez, centrée sur l'axe de la voiture. */
function fleche(ctx: CanvasRenderingContext2D, l: number, h: number, couleur: string, epaisseur: number, debut = 0): void {
  ctx.fillStyle = couleur
  ctx.beginPath()
  ctx.moveTo(l * debut, h * (0.5 - epaisseur))
  ctx.lineTo(l, h * 0.5 - h * epaisseur * 0.25)
  ctx.lineTo(l, h * 0.5 + h * epaisseur * 0.25)
  ctx.lineTo(l * debut, h * (0.5 + epaisseur))
  ctx.closePath()
  ctx.fill()
}

function chevrons(ctx: CanvasRenderingContext2D, l: number, h: number, couleur: string, nombre: number): void {
  ctx.strokeStyle = couleur
  ctx.lineWidth = h * 0.07
  for (let i = 0; i < nombre; i++) {
    const x = l * (0.55 + i * 0.12)
    ctx.beginPath()
    ctx.moveTo(x, h * 0.22)
    ctx.lineTo(x + h * 0.22, h * 0.5)
    ctx.lineTo(x, h * 0.78)
    ctx.stroke()
  }
}

function taureau(ctx: CanvasRenderingContext2D, x: number, y: number, sens: 1 | -1, taille: number, couleur: string): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sens * taille, taille)
  ctx.fillStyle = couleur
  ctx.beginPath()
  ctx.moveTo(-1, -0.1)
  ctx.quadraticCurveTo(-0.95, -0.45, -0.55, -0.5)
  ctx.quadraticCurveTo(-0.1, -0.62, 0.3, -0.45)
  ctx.lineTo(0.55, -0.8)
  ctx.quadraticCurveTo(0.7, -0.95, 0.95, -0.9)
  ctx.quadraticCurveTo(0.75, -0.8, 0.68, -0.55)
  ctx.lineTo(0.95, -0.2)
  ctx.lineTo(1, 0.05)
  ctx.lineTo(0.78, 0.08)
  ctx.lineTo(0.6, 0.25)
  ctx.lineTo(0.75, 0.75)
  ctx.lineTo(0.55, 0.75)
  ctx.lineTo(0.35, 0.3)
  ctx.lineTo(-0.2, 0.32)
  ctx.lineTo(-0.45, 0.75)
  ctx.lineTo(-0.65, 0.75)
  ctx.lineTo(-0.6, 0.3)
  ctx.quadraticCurveTo(-0.85, 0.2, -0.9, 0.05)
  ctx.lineTo(-1.15, 0.35)
  ctx.lineTo(-1.05, 0)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

const ROUGE_RB = '#d8102a'
const JAUNE_RB = '#ffc906'
const BLEU_NUIT_RB = '#1b2246'

const redBull: Ecurie = {
  nom: 'Red Bull Racing',
  couleur: '#3671c6',
  carrosserie: BLEU_NUIT_RB,
  nez: JAUNE_RB,
  derives: ROUGE_RB,
  aileronArriere: BLEU_NUIT_RB,
  numero: '#ffffff',
  embleme: (ctx, l, h) => {
    ctx.fillStyle = JAUNE_RB
    ctx.beginPath()
    ctx.arc(l / 2, h * 0.4, h * 0.24, 0, Math.PI * 2)
    ctx.fill()
    taureau(ctx, l / 2 - h * 0.5, h * 0.42, 1, h * 0.3, ROUGE_RB)
    taureau(ctx, l / 2 + h * 0.5, h * 0.42, -1, h * 0.3, ROUGE_RB)
    texte(ctx, 'Red Bull', l / 2, h * 0.86, h * 0.2, ROUGE_RB, '900 italic')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, JAUNE_RB, 0.45)
    bandeBiseautee(ctx, l, h, ROUGE_RB, 0.33)
    texte(ctx, 'Red Bull', l / 2, h / 2, h * 0.5, JAUNE_RB, '900 italic')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, JAUNE_RB, 0.2, 0.35)
    fleche(ctx, l, h, ROUGE_RB, 0.13, 0.38)
  },
}

const PAPAYE = '#ff8000'
const ANTHRACITE = '#1e1f23'
const BLEU_MCLAREN = '#47c7fc'

const mclaren: Ecurie = {
  nom: 'McLaren',
  couleur: '#ff8000',
  carrosserie: PAPAYE,
  nez: PAPAYE,
  derives: ANTHRACITE,
  aileronArriere: ANTHRACITE,
  numero: ANTHRACITE,
  embleme: (ctx, l, h) => {
    ctx.fillStyle = ANTHRACITE
    ctx.beginPath()
    ctx.roundRect(l * 0.08, h * 0.18, l * 0.84, h * 0.64, h * 0.12)
    ctx.fill()
    texte(ctx, 'McLaren', l * 0.44, h / 2, h * 0.36, '#ffffff', '800')
    ctx.fillStyle = PAPAYE
    ctx.beginPath()
    ctx.moveTo(l * 0.7, h * 0.62)
    ctx.quadraticCurveTo(l * 0.8, h * 0.18, l * 0.88, h * 0.3)
    ctx.quadraticCurveTo(l * 0.81, h * 0.34, l * 0.74, h * 0.62)
    ctx.closePath()
    ctx.fill()
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, BLEU_MCLAREN, 0.44)
    bandeBiseautee(ctx, l, h, ANTHRACITE, 0.36)
    texte(ctx, 'McLaren', l / 2, h / 2, h * 0.48, PAPAYE, '800')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, ANTHRACITE, 0.16, 0.4)
    fleche(ctx, l, h, BLEU_MCLAREN, 0.035, 0.42)
  },
}

const ARGENT = '#c9ced4'
const NOIR_MERCEDES = '#141517'
const TURQUOISE = '#00d2be'

function etoile(ctx: CanvasRenderingContext2D, x: number, y: number, rayon: number, couleur: string): void {
  ctx.strokeStyle = couleur
  ctx.lineWidth = rayon * 0.1
  ctx.beginPath()
  ctx.arc(x, y, rayon, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = couleur
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3
    const g = a - Math.PI / 2
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(a) * rayon * 0.95, y + Math.sin(a) * rayon * 0.95)
    ctx.lineTo(x + Math.cos(g) * rayon * 0.12, y + Math.sin(g) * rayon * 0.12)
    ctx.lineTo(x, y)
    ctx.lineTo(x - Math.cos(g) * rayon * 0.12, y - Math.sin(g) * rayon * 0.12)
    ctx.closePath()
    ctx.fill()
  }
}

const mercedes: Ecurie = {
  nom: 'Mercedes-AMG',
  couleur: '#27f4d2',
  carrosserie: NOIR_MERCEDES,
  nez: ARGENT,
  derives: TURQUOISE,
  aileronArriere: NOIR_MERCEDES,
  numero: '#ffffff',
  embleme: (ctx, l, h) => {
    etoile(ctx, l * 0.28, h / 2, h * 0.36, ARGENT)
    texte(ctx, 'AMG', l * 0.66, h * 0.42, h * 0.34, ARGENT, '900 italic')
    texte(ctx, 'PETRONAS', l * 0.66, h * 0.76, h * 0.15, TURQUOISE, '800')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, TURQUOISE, 0.4)
    texte(ctx, 'MERCEDES', l / 2, h / 2, h * 0.46, NOIR_MERCEDES, '800')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, ARGENT, 0.2, 0.45)
    fleche(ctx, l, h, TURQUOISE, 0.04, 0.3)
    etoile(ctx, l * 0.62, h / 2, h * 0.13, NOIR_MERCEDES)
  },
}

const VERT_ASTON = '#00594f'
const LIME = '#cedc00'

function aile(ctx: CanvasRenderingContext2D, x: number, y: number, sens: 1 | -1, l: number, h: number): void {
  ctx.fillStyle = LIME
  for (let i = 0; i < 5; i++) {
    const longueur = l * (1 - i * 0.17)
    ctx.beginPath()
    ctx.moveTo(x, y - h * 0.5 + i * h * 0.2)
    ctx.lineTo(x + sens * longueur, y - h * 0.62 + i * h * 0.24)
    ctx.lineTo(x + sens * longueur * 0.92, y - h * 0.5 + i * h * 0.24)
    ctx.lineTo(x, y - h * 0.36 + i * h * 0.2)
    ctx.closePath()
    ctx.fill()
  }
}

const astonMartin: Ecurie = {
  nom: 'Aston Martin',
  couleur: '#229971',
  carrosserie: VERT_ASTON,
  nez: VERT_ASTON,
  derives: LIME,
  aileronArriere: VERT_ASTON,
  numero: LIME,
  embleme: (ctx, l, h) => {
    aile(ctx, l / 2 - l * 0.19, h * 0.46, -1, l * 0.28, h * 0.7)
    aile(ctx, l / 2 + l * 0.19, h * 0.46, 1, l * 0.28, h * 0.7)
    ctx.fillStyle = LIME
    ctx.fillRect(l / 2 - l * 0.19, h * 0.3, l * 0.38, h * 0.32)
    texte(ctx, 'ASTON MARTIN', l / 2, h * 0.46, h * 0.13, VERT_ASTON, '800')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, LIME, 0.42)
    texte(ctx, 'ASTON MARTIN', l / 2, h / 2, h * 0.42, VERT_ASTON, '800')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, LIME, 0.05, 0.38)
    chevrons(ctx, l, h, LIME, 3)
  },
}

const ROUGE_FERRARI = '#dc0000'
const JAUNE_FERRARI = '#ffd200'

/** Cheval cabré tourné vers la gauche, posé sur les postérieurs, la queue relevée. */
function chevalCabre(ctx: CanvasRenderingContext2D, x: number, y: number, taille: number): void {
  const contour: readonly (readonly [number, number])[] = [
    [0.28, 0.95], [0.22, 0.6], [0.32, 0.3], [0.36, 0.02], [0.62, -0.22], [0.55, -0.55], [0.6, -0.28],
    [0.3, -0.12], [0.08, -0.32], [0.02, -0.62], [0, -0.9], [-0.08, -0.72], [-0.2, -0.78], [-0.4, -0.56],
    [-0.33, -0.48], [-0.18, -0.55], [-0.17, -0.38], [-0.25, -0.3], [-0.48, -0.38], [-0.62, -0.22],
    [-0.56, -0.08], [-0.5, -0.18], [-0.42, -0.26], [-0.28, -0.18], [-0.42, -0.05], [-0.48, 0.12],
    [-0.4, 0.14], [-0.24, -0.02], [-0.05, 0.12], [0, 0.5], [-0.06, 0.95], [0.06, 0.95], [0.1, 0.55],
    [0.16, 0.42], [0.18, 0.95],
  ]
  ctx.fillStyle = '#111111'
  ctx.beginPath()
  for (const [px, py] of contour) ctx.lineTo(x + px * taille, y + py * taille)
  ctx.closePath()
  ctx.fill()
}

const ferrari: Ecurie = {
  nom: 'Scuderia Ferrari',
  couleur: '#e8002d',
  carrosserie: ROUGE_FERRARI,
  nez: ROUGE_FERRARI,
  derives: '#ffffff',
  aileronArriere: ROUGE_FERRARI,
  numero: '#ffffff',
  embleme: (ctx, l, h) => {
    const x = l * 0.3
    const largeur = h * 0.56
    ctx.fillStyle = JAUNE_FERRARI
    ctx.beginPath()
    ctx.moveTo(x - largeur / 2, h * 0.1)
    ctx.lineTo(x + largeur / 2, h * 0.1)
    ctx.lineTo(x + largeur / 2, h * 0.62)
    ctx.quadraticCurveTo(x + largeur / 2, h * 0.85, x, h * 0.95)
    ctx.quadraticCurveTo(x - largeur / 2, h * 0.85, x - largeur / 2, h * 0.62)
    ctx.closePath()
    ctx.fill()
    for (const [i, couleur] of ['#009246', '#ffffff', '#ce2b37'].entries()) {
      ctx.fillStyle = couleur
      ctx.fillRect(x - largeur / 2 + (i * largeur) / 3, h * 0.1, largeur / 3, h * 0.08)
    }
    chevalCabre(ctx, x, h * 0.54, h * 0.34)
    texte(ctx, 'Ferrari', l * 0.68, h * 0.5, h * 0.36, JAUNE_FERRARI, '700 italic')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, '#ffffff', 0.4)
    texte(ctx, 'Scuderia Ferrari', l / 2, h / 2, h * 0.4, ROUGE_FERRARI, '800 italic')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, '#ffffff', 0.12, 0.45)
    for (const [i, couleur] of ['#009246', '#ffffff', '#ce2b37'].entries()) {
      ctx.fillStyle = couleur
      ctx.fillRect(l * 0.36, h * (0.38 + i * 0.08), l * 0.06, h * 0.08)
    }
  },
}

const BLEU_ALPINE = '#0067ad'
const ROSE_ALPINE = '#ff87bc'

const alpine: Ecurie = {
  nom: 'Alpine',
  couleur: '#0093cc',
  carrosserie: BLEU_ALPINE,
  nez: ROSE_ALPINE,
  derives: ROSE_ALPINE,
  aileronArriere: '#101418',
  numero: '#ffffff',
  embleme: (ctx, l, h) => {
    const x = l * 0.26
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = h * 0.09
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x - h * 0.3, h * 0.82)
    ctx.lineTo(x, h * 0.18)
    ctx.lineTo(x + h * 0.3, h * 0.82)
    ctx.stroke()
    ctx.strokeStyle = ROSE_ALPINE
    ctx.beginPath()
    ctx.moveTo(x - h * 0.38, h * 0.62)
    ctx.quadraticCurveTo(x, h * 0.42, x + h * 0.42, h * 0.56)
    ctx.stroke()
    texte(ctx, 'ALPINE', l * 0.64, h / 2, h * 0.34, '#ffffff', '800')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, ROSE_ALPINE, 0.4)
    texte(ctx, 'ALPINE', l / 2, h / 2, h * 0.46, BLEU_ALPINE, '800')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, ROSE_ALPINE, 0.14, 0.4)
    fleche(ctx, l, h, '#101418', 0.04, 0.42)
  },
}

const BLEU_WILLIAMS = '#041e42'
const CIEL_WILLIAMS = '#00a3e0'

const williams: Ecurie = {
  nom: 'Williams',
  couleur: '#64c4ff',
  carrosserie: BLEU_WILLIAMS,
  nez: CIEL_WILLIAMS,
  derives: CIEL_WILLIAMS,
  aileronArriere: BLEU_WILLIAMS,
  numero: '#ffffff',
  embleme: (ctx, l, h) => {
    const x = l * 0.24
    const traits: readonly (readonly [number, string])[] = [[-0.36, '#ffffff'], [-0.12, CIEL_WILLIAMS], [0.12, '#ffffff'], [0.36, CIEL_WILLIAMS]]
    ctx.lineWidth = h * 0.1
    traits.forEach(([decalage, couleur], i) => {
      ctx.strokeStyle = couleur
      ctx.beginPath()
      ctx.moveTo(x + decalage * h - h * 0.08, h * 0.2)
      ctx.lineTo(x + decalage * h + (i % 2 ? -1 : 1) * h * 0.08, h * 0.8)
      ctx.stroke()
    })
    texte(ctx, 'WILLIAMS', l * 0.66, h / 2, h * 0.3, '#ffffff', '800')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, CIEL_WILLIAMS, 0.4)
    texte(ctx, 'WILLIAMS', l / 2, h / 2, h * 0.46, BLEU_WILLIAMS, '800')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, CIEL_WILLIAMS, 0.18, 0.4)
    fleche(ctx, l, h, '#ffffff', 0.05, 0.42)
  },
}

const BLEU_RB = '#1634cb'
const ROUGE_VCARB = '#e10600'

const racingBulls: Ecurie = {
  nom: 'Racing Bulls',
  couleur: '#6692ff',
  carrosserie: '#f4f5f7',
  nez: BLEU_RB,
  derives: ROUGE_VCARB,
  aileronArriere: BLEU_RB,
  numero: BLEU_RB,
  embleme: (ctx, l, h) => {
    taureau(ctx, l * 0.18, h * 0.45, 1, h * 0.22, ROUGE_VCARB)
    taureau(ctx, l * 0.36, h * 0.45, -1, h * 0.22, ROUGE_VCARB)
    texte(ctx, 'RACING', l * 0.7, h * 0.34, h * 0.26, BLEU_RB, '900 italic')
    texte(ctx, 'BULLS', l * 0.7, h * 0.66, h * 0.26, BLEU_RB, '900 italic')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, BLEU_RB, 0.42)
    texte(ctx, 'RACING BULLS', l / 2, h / 2, h * 0.42, '#ffffff', '900 italic')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, BLEU_RB, 0.2, 0.3)
    fleche(ctx, l, h, ROUGE_VCARB, 0.05, 0.35)
  },
}

const ROUGE_HAAS = '#e6002d'
const NOIR_HAAS = '#1a1a1a'

const haas: Ecurie = {
  nom: 'Haas',
  couleur: '#b6babd',
  carrosserie: '#f2f2f2',
  nez: NOIR_HAAS,
  derives: ROUGE_HAAS,
  aileronArriere: NOIR_HAAS,
  numero: ROUGE_HAAS,
  embleme: (ctx, l, h) => {
    texte(ctx, 'HAAS', l / 2, h * 0.42, h * 0.5, NOIR_HAAS, '900')
    ctx.fillStyle = ROUGE_HAAS
    ctx.fillRect(l * 0.25, h * 0.74, l * 0.5, h * 0.08)
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, ROUGE_HAAS, 0.45)
    bandeBiseautee(ctx, l, h, NOIR_HAAS, 0.37)
    texte(ctx, 'HAAS F1 TEAM', l / 2, h / 2, h * 0.38, '#ffffff', '900')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, NOIR_HAAS, 0.16, 0.42)
    fleche(ctx, l, h, ROUGE_HAAS, 0.035, 0.3)
  },
}

const TITANE = '#b9bec2'
const NOIR_AUDI = '#111214'
const ROUGE_LAVE = '#f2310a'

function anneaux(ctx: CanvasRenderingContext2D, x: number, y: number, rayon: number, couleur: string): void {
  ctx.strokeStyle = couleur
  ctx.lineWidth = rayon * 0.2
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    ctx.arc(x + (i - 1.5) * rayon * 1.45, y, rayon, 0, Math.PI * 2)
    ctx.stroke()
  }
}

const audi: Ecurie = {
  nom: 'Audi',
  couleur: '#f2310a',
  carrosserie: TITANE,
  nez: NOIR_AUDI,
  derives: ROUGE_LAVE,
  aileronArriere: NOIR_AUDI,
  numero: NOIR_AUDI,
  embleme: (ctx, l, h) => {
    anneaux(ctx, l / 2, h * 0.4, h * 0.2, NOIR_AUDI)
    texte(ctx, 'AUDI F1', l / 2, h * 0.82, h * 0.17, ROUGE_LAVE, '800')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, ROUGE_LAVE, 0.45)
    bandeBiseautee(ctx, l, h, NOIR_AUDI, 0.37)
    texte(ctx, 'AUDI', l / 2, h / 2, h * 0.44, '#ffffff', '800')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, NOIR_AUDI, 0.18, 0.4)
    fleche(ctx, l, h, ROUGE_LAVE, 0.04, 0.42)
  },
}

const NOIR_CADILLAC = '#0e0e10'

function blason(ctx: CanvasRenderingContext2D, x: number, y: number, taille: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(taille, taille)
  ctx.beginPath()
  ctx.moveTo(-0.6, -0.9)
  ctx.lineTo(0.6, -0.9)
  ctx.lineTo(0.5, 0.3)
  ctx.lineTo(0, 0.95)
  ctx.lineTo(-0.5, 0.3)
  ctx.closePath()
  ctx.save()
  ctx.clip()
  const cases = 4
  for (let i = 0; i < cases; i++) {
    for (let j = 0; j < cases; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#ffffff' : '#6b6f76'
      ctx.fillRect(-0.6 + (i * 1.2) / cases, -0.9 + (j * 1.85) / cases, 1.2 / cases, 1.85 / cases)
    }
  }
  ctx.restore()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 0.08
  ctx.stroke()
  ctx.restore()
}

const cadillac: Ecurie = {
  nom: 'Cadillac',
  couleur: '#e9e9e9',
  carrosserie: NOIR_CADILLAC,
  nez: '#ffffff',
  derives: '#ffffff',
  aileronArriere: NOIR_CADILLAC,
  numero: '#ffffff',
  embleme: (ctx, l, h) => {
    blason(ctx, l * 0.22, h / 2, h * 0.4)
    texte(ctx, 'CADILLAC', l * 0.64, h / 2, h * 0.26, '#ffffff', '600')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, '#ffffff', 0.4)
    texte(ctx, 'CADILLAC', l / 2, h / 2, h * 0.42, NOIR_CADILLAC, '700')
  },
  avant: (ctx, l, h) => {
    fleche(ctx, l, h, '#ffffff', 0.08, 0.4)
    fleche(ctx, l, h, '#ffffff', 0.02, 0.2)
  },
}

export const ECURIES: readonly Ecurie[] = [
  mclaren, ferrari, redBull, mercedes, astonMartin, alpine, williams, racingBulls, haas, audi, cadillac,
]

/** Tire `nombre` écuries au hasard, toutes différentes tant que la grille suffit. */
export function tirerEcuries(nombre: number): Ecurie[] {
  const melange = [...ECURIES]
  for (let i = melange.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[melange[i], melange[j]] = [melange[j]!, melange[i]!]
  }
  return Array.from({ length: nombre }, (_, n) => melange[n % melange.length]!)
}
