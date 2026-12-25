/** Phaser scene coordinator; feature-specific behavior lives in scene modules. */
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

/** Owns the scene lifecycle and connects its independently implemented systems. */
export class NumberScene extends Phaser.Scene {
  // Shared by UI validation, truck interaction, and token animation.
  private tokens: EquationToken[] = []
  // The controller owns truck physics and input; the scene only advances it per frame.
  private truckController: TruckController | null = null

  /** Registers the scene key referenced by the Phaser game configuration. */
  constructor() {
    super('NumberScene')
  }

  /** Queues game images before the scene creates objects that use them. */
  preload() {
    preloadGameAssets(this)
  }

  /** Builds the world, feature modules, and responsive resize wiring. */
  create() {
    // Matter bounds must match the current canvas so tokens cannot travel off-screen.
    this.matter.world.setBounds(0, 0, this.scale.width, this.scale.height)

    // Construct shared scene features before the truck, which needs tokens and the button.
    const resizeBackground = createBackground(this)
    // The callback lets the panel read the final token list when the player evaluates.
    const panel = createPanel(this, () => this.tokens)
    const tokenField = createTokenField(this)
    this.tokens = tokenField.tokens
    this.truckController = new TruckController(this, this.tokens, panel.equalsButton)

    this.scale.on(Phaser.Scale.Events.RESIZE, (gameSize: Phaser.Structs.Size) => {
      // Keep the physics world and visual background synchronized with the resized canvas.
      this.matter.world.setBounds(0, 0, gameSize.width, gameSize.height)
      resizeBackground(gameSize.width, gameSize.height)

      const nextPanelScale = getPanelScale(gameSize.width, gameSize.height)
      panel.container
        .setPosition(gameSize.width / 2, gameSize.height / 2)
        .setScale(nextPanelScale)

      // Keep the two object groups scaled against their matching base scales.
      tokenField.resize(nextPanelScale * TRUCK_SCALE_FACTOR * TOKEN_SCALE_FACTOR)
      this.truckController?.resize(gameSize.width, gameSize.height)
    })
  }

  /** Advances token alignment and truck movement once per Phaser frame. */
  update() {
    // Exclude the carried token from alignment before updating its truck attachment.
    updateTokenRotation(this, this.tokens, this.truckController?.heldToken ?? null)
    this.truckController?.update()
  }
}
