import Phaser from 'phaser'
import { preloadGameAssets } from './scene/assets'
import { createBackground } from './scene/background'
import { TOKEN_SCALE_FACTOR, TRUCK_SCALE_FACTOR } from './scene/constants'
import { getPanelScale } from './scene/layout'
import { createPanel } from './scene/panel'
import { createTokenField } from './scene/tokenField'
import { TruckController } from './scene/TruckController'
import { updateTokenRotation } from './scene/tokenRotation'
import type { EquationToken } from './equation'

export class NumberScene extends Phaser.Scene {
  private tokens: EquationToken[] = []
  private truckController: TruckController | null = null

  constructor() {
    super('NumberScene')
  }

  preload() {
    preloadGameAssets(this)
  }

  create() {
    this.matter.world.setBounds(0, 0, this.scale.width, this.scale.height)

    const resizeBackground = createBackground(this)
    const panel = createPanel(this, () => this.tokens)
    const tokenField = createTokenField(this)
    this.tokens = tokenField.tokens
    this.truckController = new TruckController(this, this.tokens, panel.equalsButton)

    this.scale.on(Phaser.Scale.Events.RESIZE, (gameSize: Phaser.Structs.Size) => {
      this.matter.world.setBounds(0, 0, gameSize.width, gameSize.height)
      resizeBackground(gameSize.width, gameSize.height)

      const nextPanelScale = getPanelScale(gameSize.width, gameSize.height)
      panel.container
        .setPosition(gameSize.width / 2, gameSize.height / 2)
        .setScale(nextPanelScale)

      tokenField.resize(nextPanelScale * TRUCK_SCALE_FACTOR * TOKEN_SCALE_FACTOR)
      this.truckController?.resize(gameSize.width, gameSize.height)
    })
  }

  update() {
    updateTokenRotation(this, this.tokens, this.truckController?.heldToken ?? null)
    this.truckController?.update()
  }
}
