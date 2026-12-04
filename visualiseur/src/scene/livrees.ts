/**
 * Livrées d'écuries de F1, une par voiture dans l'ordre de la course.
 *
 * Les logos sont redessinés au canvas, à la main : ce sont des évocations des
 * marques (Red Bull Racing, McLaren, Mercedes-AMG, Aston Martin), qui restent
 * la propriété de leurs détenteurs. Chaque toile est vue de dessus, l'avant de
 * la voiture vers la droite.
 */

type Dessin = (ctx: CanvasRenderingContext2D, largeur: number, hauteur: number) => void

export interface Ecurie {
  readonly nom: string
  readonly carrosserie: string
  readonly nez: string
  readonly derives: string
  readonly aileronArriere: string
  readonly embleme: Dessin
  readonly bande: Dessin
}

const ROUGE_RB = '#d8102a'
const JAUNE_RB = '#ffc906'
const PAPAYE = '#ff8000'
const BLEU_MCLAREN = '#47c7fc'
const ANTHRACITE = '#1e1f23'
const TURQUOISE = '#00d2be'
const ARGENT = '#c9ced4'
const NOIR_MERCEDES = '#141517'
const VERT_ASTON = '#00594f'
const LIME = '#cedc00'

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

function taureau(ctx: CanvasRenderingContext2D, x: number, y: number, sens: 1 | -1, taille: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sens * taille, taille)
  ctx.fillStyle = ROUGE_RB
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

const redBull: Ecurie = {
  nom: 'Red Bull Racing',
  carrosserie: '#1b2246',
  nez: JAUNE_RB,
  derives: ROUGE_RB,
  aileronArriere: '#1b2246',
  embleme: (ctx, l, h) => {
    ctx.fillStyle = JAUNE_RB
    ctx.beginPath()
    ctx.arc(l / 2, h * 0.4, h * 0.24, 0, Math.PI * 2)
    ctx.fill()
    taureau(ctx, l / 2 - h * 0.5, h * 0.42, 1, h * 0.3)
    taureau(ctx, l / 2 + h * 0.5, h * 0.42, -1, h * 0.3)
    texte(ctx, 'Red Bull', l / 2, h * 0.86, h * 0.2, ROUGE_RB, '900 italic')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, JAUNE_RB, 0.45)
    bandeBiseautee(ctx, l, h, ROUGE_RB, 0.33)
    texte(ctx, 'Red Bull', l / 2, h / 2, h * 0.5, JAUNE_RB, '900 italic')
  },
}

const mclaren: Ecurie = {
  nom: 'McLaren',
  carrosserie: PAPAYE,
  nez: PAPAYE,
  derives: ANTHRACITE,
  aileronArriere: ANTHRACITE,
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
}

function etoile(ctx: CanvasRenderingContext2D, x: number, y: number, rayon: number): void {
  ctx.strokeStyle = ARGENT
  ctx.lineWidth = rayon * 0.1
  ctx.beginPath()
  ctx.arc(x, y, rayon, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = ARGENT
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
  carrosserie: NOIR_MERCEDES,
  nez: ARGENT,
  derives: TURQUOISE,
  aileronArriere: NOIR_MERCEDES,
  embleme: (ctx, l, h) => {
    etoile(ctx, l * 0.28, h / 2, h * 0.36)
    texte(ctx, 'AMG', l * 0.66, h * 0.42, h * 0.34, ARGENT, '900 italic')
    texte(ctx, 'PETRONAS', l * 0.66, h * 0.76, h * 0.15, TURQUOISE, '800')
  },
  bande: (ctx, l, h) => {
    bandeBiseautee(ctx, l, h, TURQUOISE, 0.4)
    texte(ctx, 'MERCEDES', l / 2, h / 2, h * 0.46, NOIR_MERCEDES, '800')
  },
}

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
  carrosserie: VERT_ASTON,
  nez: VERT_ASTON,
  derives: LIME,
  aileronArriere: VERT_ASTON,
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
}

export const ECURIES: readonly Ecurie[] = [mclaren, mercedes, astonMartin, redBull]

export const ecurieDe = (n: number): Ecurie => ECURIES[n % ECURIES.length]!
