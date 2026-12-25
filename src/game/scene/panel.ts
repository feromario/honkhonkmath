/** Construction panel visuals and the equation-result interaction. */
import type { NumberScene } from '../NumberScene'
import { evaluateEquation, type EquationToken } from '../equation'
import { PANEL_ART_SCALE, PANEL_WIDTH } from './constants'
import { getConstructionZoneBounds, getPanelScale } from './layout'

/**
 * Builds the panel UI and evaluates the current left-to-right token arrangement on click.
 *
 * @returns The panel container for resizing and the transparent equals-button hit area.
 */
export function createPanel(
  scene: NumberScene,
  getTokens: () => EquationToken[],
) {
  // Panel children use artwork coordinates; the container owns viewport scaling.
  const panel = scene.add.container(scene.scale.width / 2, scene.scale.height / 2)
    .setScale(getPanelScale(scene.scale.width, scene.scale.height))

  const panelArt = scene.add.image(0, 0, 'construction-panels')
  // Preserve the source artwork's aspect ratio while enlarging it to the design scale.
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

  // This transparent hit area overlays the painted equals sign in the panel artwork.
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

  // Resolve tokens on click because the scene creates the token field after the panel.
  equalsButton.on('pointerdown', () => {
    const bounds = getConstructionZoneBounds(scene.scale.width, scene.scale.height)
    const arrangedTokens = getTokens()
      // Require the token's center to be inside the build area before including it.
      .filter(({ object }) =>
        object.x >= bounds.left &&
        object.x <= bounds.right &&
        object.y >= bounds.top &&
        object.y <= bounds.bottom,
      )
      // The visible horizontal order defines the expression the player entered.
      .sort((first, second) => first.object.x - second.object.x)

    const evaluation = evaluateEquation(arrangedTokens)
    if (evaluation.valid) {
      // Restore the larger success style in case an earlier error used the smaller font.
      resultText
        .setFontSize(`${42 * PANEL_ART_SCALE}px`)
        .setColor('#131110')
        .setText(String(evaluation.value))
    } else {
      // Use a compact red message so invalid input fits within the result panel.
      resultText
        .setFontSize(`${16 * PANEL_ART_SCALE}px`)
        .setColor('#b91c1c')
        .setText(evaluation.message)
    }
  })

  return { container: panel, equalsButton }
}
