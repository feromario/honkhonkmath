import Phaser from 'phaser'
import type { EquationToken } from '../equation'
import type { NumberScene } from '../NumberScene'
import {
  DEBUG_MODE,
  TOKEN_SCALE_FACTOR,
  TRUCK_SCALE_FACTOR,
} from './constants'
import { getPanelBounds, getPanelScale } from './layout'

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

export function createTokenField(scene: NumberScene) {
  const panelScale = getPanelScale(scene.scale.width, scene.scale.height)
  const initialTokenScale = panelScale * TRUCK_SCALE_FACTOR * TOKEN_SCALE_FACTOR
  const bounds = getPanelBounds(scene.scale.width, scene.scale.height)
  const tokenDefinitions = tokenTypes.flatMap((token) => [token, { ...token }])
  const shuffledTokens = Phaser.Utils.Array.Shuffle(tokenDefinitions)
  const tokensPerRow = shuffledTokens.length / 2
  const rowSlots = [0, 0]
  const edgeMargin = 80 * initialTokenScale
  const randomGap = (availableSpace: number) =>
    Phaser.Math.Between(50, Math.max(50, Math.min(260, availableSpace)))
  const tokens: EquationToken[] = []

  const addToken = (value: string, kind: EquationToken['kind'], x: number, y: number) => {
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
    const row = index < tokensPerRow ? 0 : 1
    const slot = rowSlots[row]
    rowSlots[row] += 1
    const fraction = (slot + 1) / (tokensPerRow + 1)
    let x = row === 0
      ? bounds.left + (bounds.right - bounds.left) * fraction
      : bounds.right - (bounds.right - bounds.left) * fraction
    let y = row === 0
      ? bounds.top - randomGap(bounds.top - edgeMargin)
      : bounds.bottom + randomGap(scene.scale.height - bounds.bottom - edgeMargin)

    x = Phaser.Math.Clamp(x, edgeMargin, scene.scale.width - edgeMargin)
    y = Phaser.Math.Clamp(y, edgeMargin, scene.scale.height - edgeMargin)
    addToken(token.value, token.kind, x, y)
  })

  return {
    tokens,
    resize(nextTokenScale: number) {
      const scaleFactor = nextTokenScale / initialTokenScale
      for (const token of tokens) {
        token.object.setScale(scaleFactor)
      }
    },
  }
}
