/** Asset loading boundary for the Phaser scene. */
import backgroundImage from '../../assets/game-background.png'
import constructionPanelsImage from '../../assets/construction-panels.png'
import truckGrabbingImage from '../../assets/truck-grabbing.png'
import truckIdleImage from '../../assets/truck-idle.png'
import type { NumberScene } from '../NumberScene'

/** Queues the bundled images under the texture keys used by scene modules. */
export function preloadGameAssets(scene: NumberScene) {
  // Keep these keys aligned with the texture lookups in the panel, background, and truck.
  scene.load.image('game-background', backgroundImage)
  scene.load.image('construction-panels', constructionPanelsImage)
  scene.load.image('truck-idle', truckIdleImage)
  scene.load.image('truck-grabbing', truckGrabbingImage)
}
