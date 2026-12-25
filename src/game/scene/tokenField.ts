/** Token inventory, random placement, physics bodies, and responsive visual scaling. */
import Phaser from 'phaser'
import type { EquationToken } from '../equation'
import type { NumberScene } from '../NumberScene'
import {
  DEBUG_MODE,
  TOKEN_SCALE_FACTOR,
  TRUCK_SCALE_FACTOR,
} from './constants'
import { getPanelBounds, getPanelScale } from './layout'

// Each entry is duplicated below to provide two copies of every number and operator.
const tokenTypes: Array<Pick<EquationToken, 'value' | 'kind'>> = [
  { value: '1', kind: 'number' },
  { value: '2', kind: 'number' },
  { value: '3', kind: 'number' },
  { value: '4', kind: 'number' },
  { value: '5', kind: 'number' },
  { value: '6', kind: 'number' },
  { value: '7', kind: 'number' },
  { value: '8', kind: 'number' },
  { value: '9', kind: 'number' },
  { value: '−', kind: 'operator' },
  { value: '+', kind: 'operator' },
  { value: '×', kind: 'operator' },
]

/**
 * Creates the shuffled token inventory in rows above and below the panel.
 *
 * @returns The created tokens and a function for resizing them with the viewport.
 */
export function createTokenField(scene: NumberScene) {
  // Match token sizing to the panel, then independently apply truck/token reductions.
  const panelScale = getPanelScale(scene.scale.width, scene.scale.height)
  const initialTokenScale = panelScale * TRUCK_SCALE_FACTOR * TOKEN_SCALE_FACTOR
  const bounds = getPanelBounds(scene.scale.width, scene.scale.height)
  const tokenDefinitions = tokenTypes.flatMap((token) => [token, { ...token }])
  const shuffledTokens = Phaser.Utils.Array.Shuffle(tokenDefinitions)
  const tokensPerRow = shuffledTokens.length / 2
  const rowSlots = [0, 0]
  const edgeMargin = 80 * initialTokenScale
  // Keep tokens within available whitespace while limiting unusually wide gaps.
  const randomGap = (availableSpace: number) =>
    Phaser.Math.Between(50, Math.max(50, Math.min(260, availableSpace)))
  const tokens: EquationToken[] = []

  /** Creates one visible token and gives it a matching Matter collision body. */
  const addToken = (value: string, kind: EquationToken['kind'], x: number, y: number) => {
    // Operators keep their category colors; digits retain the dark default.
    const color = value === '+'
      ? '#86A65D'
      : value === '−'
        ? '#97453E'
        : value === '×'
          ? '#E38E00'
          : '#131110'
    const object = scene.add
      .text(x, y, value, {
        fontFamily: 'Ranchers',
        fontSize: `${Math.round(144 * initialTokenScale)}px`,
        color,
        stroke: kind === 'operator' ? '#000000' : '#131110',
        strokeThickness: kind === 'operator' ? Math.max(1, 10 * initialTokenScale) : 0,
      })
      .setOrigin(0.5)

    // Collision dimensions are tuned per glyph type instead of using one oversized box.
    const width = kind === 'number'
      ? Math.max(30 * initialTokenScale, Math.min(66 * initialTokenScale, object.width * 0.8))
      : value === '−'
        ? 76 * initialTokenScale
        : 72 * initialTokenScale
    const height = kind === 'number'
      ? 112 * initialTokenScale
      : value === '−'
        ? 28 * initialTokenScale
        : 72 * initialTokenScale

    scene.matter.add.gameObject(object, {
      isStatic: DEBUG_MODE,
      density: 0.02,
      // Low bounce and air friction let dropped pieces settle instead of skittering away.
      restitution: 0.05,
      friction: 0.1,
      frictionAir: 0.04,
      shape: { type: 'rectangle', width, height },
    })
    const body = scene.matter.getMatterBodies([object])[0]
    if (!body) throw new Error(`Could not create a physics body for token "${value}".`)

    tokens.push({ value, kind, object, body, rotationToUpright: null })
  }

  shuffledTokens.forEach((token, index) => {
    // Split the shuffled inventory evenly between top and bottom, then space each row.
    const row = index < tokensPerRow ? 0 : 1
    const slot = rowSlots[row]
    rowSlots[row] += 1
    const fraction = (slot + 1) / (tokensPerRow + 1)
    // Place the bottom row from right to left so its slot order mirrors the top row.
    let x = row === 0
      ? bounds.left + (bounds.right - bounds.left) * fraction
      : bounds.right - (bounds.right - bounds.left) * fraction
    let y = row === 0
      ? bounds.top - randomGap(bounds.top - edgeMargin)
      : bounds.bottom + randomGap(scene.scale.height - bounds.bottom - edgeMargin)

    // Keep token centers inside the screen when the panel nearly fills the viewport.
    x = Phaser.Math.Clamp(x, edgeMargin, scene.scale.width - edgeMargin)
    y = Phaser.Math.Clamp(y, edgeMargin, scene.scale.height - edgeMargin)
    addToken(token.value, token.kind, x, y)
  })

  return {
    tokens,
    /** Adjusts token size relative to its initial scale after viewport changes. */
    resize(nextTokenScale: number) {
      // The text starts at initialTokenScale; Phaser applies this ratio to visual and body size.
      const scaleFactor = nextTokenScale / initialTokenScale
      for (const token of tokens) {
        token.object.setScale(scaleFactor)
      }
    },
  }
}
