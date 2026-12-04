import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Shape, SphereGeometry, Sprite,
  SpriteMaterial, TorusGeometry, Vector2,
} from 'three'
import type { BufferGeometry, Material, Texture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Ecurie } from './livrees.ts'

type Contour = readonly (readonly [number, number])[]

const RAYON_ROUE = 0.055
const ROUES: Contour = [[0.19, 0.13], [0.19, -0.13], [-0.19, 0.13], [-0.19, -0.13]]
const COQUE: Contour = [[0.29, 0.018], [0.2, 0.035], [0.08, 0.06], [-0.2, 0.06], [-0.27, 0.04], [-0.27, -0.04], [-0.2, -0.06], [0.08, -0.06], [0.2, -0.035], [0.29, -0.018]]
const NEZ: Contour = [[0.293, 0.019], [0.245, 0.03], [0.245, -0.03], [0.293, -0.019]]
const PONTONS: Contour = [[0.06, 0.1], [-0.12, 0.105], [-0.2, 0.07], [-0.2, -0.07], [-0.12, -0.105], [0.06, -0.1], [0.09, -0.06], [0.09, 0.06]]
const CAPOT: Contour = [[0, 0.04], [-0.07, 0.045], [-0.24, 0.02], [-0.24, -0.02], [-0.07, -0.045], [0, -0.04]]
const FOND_PLAT: Contour = [[0.12, 0.11], [-0.24, 0.12], [-0.24, -0.12], [0.12, -0.11]]
const TAILLE_ETIQUETTE = [0.1, 0.025] as const
const ASSOMBRI_SI_SORTIE = 0.25
const DESSUS_CAPOT = 0.1325
const DESSUS_PONTONS = 0.0755
const TOILE_CAPOT = [512, 180] as const
const TOILE_PONTON = [512, 72] as const
const TOILE_AVANT = [496, 160] as const
const DESSUS_COQUE = 0.0925
const DESSUS_AILERON_AVANT = 0.0345

function profil(contour: Contour, epaisseur: number, arrondi: number, altitude: number): BufferGeometry {
  const forme = new Shape(contour.map(([x, y]) => new Vector2(x, y)))
  return new ExtrudeGeometry(forme, {
    depth: epaisseur, bevelEnabled: true, bevelThickness: arrondi, bevelSize: arrondi, bevelSegments: 2,
  }).rotateX(-Math.PI / 2).translate(0, altitude, 0)
}

const boite = (l: number, h: number, p: number, x: number, y: number, z = 0): BufferGeometry =>
  new BoxGeometry(l, h, p).translate(x, y, z)

const aplat = (l: number, p: number, x: number, y: number, z = 0): BufferGeometry =>
  new PlaneGeometry(l, p).rotateX(-Math.PI / 2).translate(x, y, z)

function fusion(geometries: BufferGeometry[]): BufferGeometry {
  const fusionnee = mergeGeometries(geometries.map((g) => (g.index ? g.toNonIndexed() : g)))
  for (const g of geometries) g.dispose()
  return fusionnee
}

interface Pieces {
  readonly carrosserie: BufferGeometry
  readonly nez: BufferGeometry
  readonly derives: BufferGeometry
  readonly aileronArriere: BufferGeometry
  readonly decorCapot: BufferGeometry
  readonly decorPontons: BufferGeometry
  readonly decorAvant: BufferGeometry
  readonly bandeAileronAvant: BufferGeometry
  readonly carbone: BufferGeometry
  readonly casque: BufferGeometry
  readonly pneu: BufferGeometry
  readonly jante: BufferGeometry
  readonly materiauCarbone: Material
  readonly materiauPneu: Material
  readonly materiauJante: Material
}

let piecesCommunes: Pieces | undefined

function pieces(): Pieces {
  piecesCommunes ??= {
    carrosserie: fusion([
      profil(COQUE, 0.045, 0.012, 0.035),
      profil(PONTONS, 0.035, 0.01, 0.03),
      profil(CAPOT, 0.03, 0.012, 0.09),
    ]),
    nez: profil(NEZ, 0.047, 0.012, 0.034),
    derives: fusion([
      boite(0.012, 0.035, 0.008, 0.3, 0.045, 0.151),
      boite(0.012, 0.035, 0.008, 0.3, 0.045, -0.151),
    ]),
    aileronArriere: boite(0.055, 0.008, 0.27, -0.275, 0.2),
    decorCapot: aplat(0.15, 0.053, -0.137, DESSUS_CAPOT),
    decorPontons: fusion([
      aplat(0.2, 0.028, -0.06, DESSUS_PONTONS, 0.086),
      aplat(0.2, 0.028, -0.06, DESSUS_PONTONS, -0.086),
    ]),
    decorAvant: aplat(0.155, 0.05, 0.1675, DESSUS_COQUE),
    bandeAileronAvant: aplat(0.018, 0.29, 0.314, DESSUS_AILERON_AVANT),
    carbone: fusion([
      profil(FOND_PLAT, 0.006, 0.002, 0.018),
      new TorusGeometry(0.045, 0.006, 6, 16, Math.PI).rotateY(Math.PI / 2).translate(-0.02, 0.105, 0),
      boite(0.05, 0.008, 0.31, 0.3, 0.03),
      boite(0.04, 0.008, 0.27, -0.27, 0.165),
      boite(0.05, 0.11, 0.008, -0.272, 0.15, 0.135),
      boite(0.05, 0.11, 0.008, -0.272, 0.15, -0.135),
      boite(0.012, 0.012, 0.27, 0.19, 0.055),
      boite(0.012, 0.012, 0.27, -0.19, 0.055),
    ]),
    casque: new SphereGeometry(0.032, 16, 12).translate(-0.03, 0.125, 0),
    pneu: new CylinderGeometry(RAYON_ROUE, RAYON_ROUE, 0.055, 24).rotateX(Math.PI / 2),
    jante: new CylinderGeometry(RAYON_ROUE * 0.6, RAYON_ROUE * 0.6, 0.057, 10).rotateX(Math.PI / 2),
    materiauCarbone: new MeshStandardMaterial({ color: 0x15171c, metalness: 0.4, roughness: 0.45 }),
    materiauPneu: new MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.95 }),
    materiauJante: new MeshStandardMaterial({ color: 0xc8ccd4, metalness: 0.9, roughness: 0.25 }),
  }
  return piecesCommunes
}

function toile([largeur, hauteur]: readonly [number, number], ...dessins: Ecurie['embleme'][]): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = largeur
  canvas.height = hauteur
  for (const dessin of dessins) dessin(canvas.getContext('2d')!, largeur, hauteur)
  const image = new CanvasTexture(canvas)
  image.colorSpace = SRGBColorSpace
  image.anisotropy = 4
  return image
}

const imagesParEcurie = new Map<Ecurie, { readonly capot: Texture; readonly ponton: Texture }>()

function imagesDe(ecurie: Ecurie): { readonly capot: Texture; readonly ponton: Texture } {
  let images = imagesParEcurie.get(ecurie)
  if (!images) {
    images = { capot: toile(TOILE_CAPOT, ecurie.embleme), ponton: toile(TOILE_PONTON, ecurie.bande) }
    imagesParEcurie.set(ecurie, images)
  }
  return images
}

const peintureMate = (couleur: string): MeshPhysicalMaterial =>
  new MeshPhysicalMaterial({ color: couleur, metalness: 0.15, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.4 })

/** Numéro de course peint sur le nez : les chiffres du nom du pilote, s'il en a. */
function numeroDe(nom: string, couleur: string): Ecurie['embleme'] {
  const numero = /\d+/.exec(nom)?.[0] ?? ''
  return (ctx, l, h) => {
    ctx.fillStyle = couleur
    ctx.font = `900 italic ${h * 0.62}px "Helvetica Neue", Arial, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(numero, l * 0.2, h / 2)
  }
}

function decalque(image: Texture): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map: image, transparent: true, roughness: 0.55, side: DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
}

function etiquette(texte: string, couleur: string): Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'rgba(10,12,18,0.75)'
  ctx.beginPath()
  ctx.roundRect(0, 8, 256, 48, 12)
  ctx.fill()
  ctx.fillStyle = couleur
  ctx.fillRect(14, 22, 8, 20)
  ctx.fillStyle = '#fff'
  ctx.font = '700 30px system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(texte, 34, 33)
  const image = new CanvasTexture(canvas)
  image.colorSpace = SRGBColorSpace
  const sprite = new Sprite(new SpriteMaterial({ map: image, depthTest: false, sizeAttenuation: false }))
  sprite.position.y = 0.42
  sprite.renderOrder = 10
  return sprite
}

/**
 * Monoplace aux couleurs d'une écurie : carrosserie, nez et son numéro,
 * aileron avant, dérives, aileron arrière, logo sur le capot, bandes sur les
 * pontons. Le casque prend la couleur de l'écurie dans le classement.
 */
export class Voiture {
  readonly groupe = new Group()
  private readonly nomAffiche: Sprite
  private readonly livree: readonly { readonly materiau: MeshStandardMaterial; readonly teinte: Color }[]
  private readonly roues: Group[] = []
  private readonly pivotsAvant: Group[] = []
  private sortie = false

  constructor(nom: string, ecurie: Ecurie) {
    const p = pieces()
    const couleur = ecurie.couleur
    const images = imagesDe(ecurie)
    const carrosserie = peintureMate(ecurie.carrosserie)
    const nez = peintureMate(ecurie.nez)
    const derives = peintureMate(ecurie.derives)
    const aileron = peintureMate(ecurie.aileronArriere)
    const casque = new MeshPhysicalMaterial({ color: couleur, metalness: 0.3, roughness: 0.3, clearcoat: 1 })
    const capot = decalque(images.capot)
    const pontons = decalque(images.ponton)
    const avant = decalque(toile(TOILE_AVANT, ecurie.avant, numeroDe(nom, ecurie.numero)))
    const aileronAvant = peintureMate(ecurie.derives)
    this.livree = [carrosserie, nez, derives, aileron, casque, capot, pontons, avant, aileronAvant].map((materiau) => ({
      materiau, teinte: materiau.color.clone(),
    }))
    this.groupe.add(
      new Mesh(p.carrosserie, carrosserie),
      new Mesh(p.nez, nez),
      new Mesh(p.derives, derives),
      new Mesh(p.aileronArriere, aileron),
      new Mesh(p.casque, casque),
      new Mesh(p.carbone, p.materiauCarbone),
    )
    for (const [x, z] of ROUES) {
      const pivot = new Group()
      pivot.position.set(x, RAYON_ROUE, z)
      const roue = new Group()
      roue.add(new Mesh(p.pneu, p.materiauPneu), new Mesh(p.jante, p.materiauJante))
      pivot.add(roue)
      this.groupe.add(pivot)
      this.roues.push(roue)
      if (x > 0) this.pivotsAvant.push(pivot)
    }
    this.groupe.traverse((objet) => {
      objet.castShadow = objet instanceof Mesh
    })
    aileronAvant.polygonOffset = true
    aileronAvant.polygonOffsetFactor = -2
    aileronAvant.polygonOffsetUnits = -2
    this.groupe.add(
      new Mesh(p.decorCapot, capot), new Mesh(p.decorPontons, pontons),
      new Mesh(p.decorAvant, avant), new Mesh(p.bandeAileronAvant, aileronAvant),
    )
    this.nomAffiche = etiquette(nom, couleur)
    this.groupe.add(this.nomAffiche)
  }

  placer(x: number, y: number, cap: number, braquage: number, distanceParcourue: number): void {
    this.groupe.position.set(x, 0, -y)
    this.groupe.rotation.y = cap
    for (const pivot of this.pivotsAvant) pivot.rotation.y = braquage
    const tour = -distanceParcourue / RAYON_ROUE
    for (const roue of this.roues) roue.rotation.z = tour
  }

  montrer(visible: boolean, sortie: boolean): void {
    this.groupe.visible = visible
    if (sortie === this.sortie) return
    this.sortie = sortie
    for (const { materiau, teinte } of this.livree) {
      materiau.color.copy(teinte).multiplyScalar(sortie ? ASSOMBRI_SI_SORTIE : 1)
    }
  }

  etiqueter(visible: boolean, zoom: number): void {
    this.nomAffiche.visible = visible
    this.nomAffiche.scale.set(TAILLE_ETIQUETTE[0] * zoom, TAILLE_ETIQUETTE[1] * zoom, 1)
  }
}
