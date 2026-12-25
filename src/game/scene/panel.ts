import type { NumberScene } from '../NumberScene'
import { evaluateEquation, type EquationToken } from '../equation'
import { PANEL_ART_SCALE, PANEL_WIDTH } from './constants'
import { getConstructionZoneBounds, getPanelScale } from './layout'

export function createPanel(
  scene: NumberScene,
  getTokens: () => EquationToken[],
) {
  const panel = scene.add.container(scene.scale.width / 2, scene.scale.height / 2)
    .setScale(getPanelScale(scene.scale.width, scene.scale.height))

  const panelArt = scene.add.image(0, 0, 'construction-panels')
  panelArt.setDisplaySize(
    PANEL_WIDTH * PANEL_ART_SCALE,
    PANEL_WIDTH * PANEL_ART_SCALE * panelArt.height / panelArt.width,
  )
  panel.add(panelArt)

  const constructionLabel = scene.add.text(
    -215 * PANEL_ART_SCALE,
    -84 * PANEL_ART_SCALE,
    'CONSTRUCTION ZONE',
    {
      fontFamily: 'Ranchers',
      fontSize: `${16 * PANEL_ART_SCALE}px`,
      color: '#FFF3D6',
      stroke: '#000000',
      strokeThickness: 8 * PANEL_ART_SCALE,
    },
  ).setOrigin(0.5)
  panel.add(constructionLabel)

  const equalsButton = scene.add.rectangle(
    131 * PANEL_ART_SCALE,
    0,
    140 * PANEL_ART_SCALE,
    138 * PANEL_ART_SCALE,
    0xffffff,
    0,
  ).setInteractive({ useHandCursor: true })
  panel.add(equalsButton)

  const resultLabel = scene.add.text(
    350 * PANEL_ART_SCALE,
    -84 * PANEL_ART_SCALE,
    'RESULT',
    {
      fontFamily: 'Ranchers',
      fontSize: `${16 * PANEL_ART_SCALE}px`,
      color: '#FFF3D6',
      stroke: '#000000',
      strokeThickness: 8 * PANEL_ART_SCALE,
    },
  ).setOrigin(0.5)
  panel.add(resultLabel)

  const resultText = scene.add.text(350 * PANEL_ART_SCALE, 0, '?', {
    fontFamily: 'Ranchers',
    fontSize: `${42 * PANEL_ART_SCALE}px`,
    color: '#131110',
  }).setOrigin(0.5)
  panel.add(resultText)

  equalsButton.on('pointerdown', () => {
    const bounds = getConstructionZoneBounds(scene.scale.width, scene.scale.height)
    const arrangedTokens = getTokens()
      .filter(({ object }) =>
        object.x >= bounds.left &&
        object.x <= bounds.right &&
        object.y >= bounds.top &&
        object.y <= bounds.bottom,
      )
      .sort((first, second) => first.object.x - second.object.x)

    const evaluation = evaluateEquation(arrangedTokens)
    if (evaluation.valid) {
      resultText
        .setFontSize(`${42 * PANEL_ART_SCALE}px`)
        .setColor('#131110')
        .setText(String(evaluation.value))
    } else {
      resultText
        .setFontSize(`${16 * PANEL_ART_SCALE}px`)
        .setColor('#b91c1c')
        .setText(evaluation.message)
    }
  })

  return { container: panel, equalsButton }
}
