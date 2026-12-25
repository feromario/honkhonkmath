/** Phaser engine configuration kept separate from the scene implementation. */
import Phaser from 'phaser'
import { NumberScene } from './NumberScene'
import { DEBUG_MODE } from './scene/constants'

/** Creates the configured Phaser game inside the React-owned container. */
export const createNumberGame = (parent: HTMLElement): Phaser.Game =>
  new Phaser.Game({
    type: Phaser.AUTO,
    // Start with a generous logical canvas; RESIZE then fits it to its host container.
    width: 1600,
    height: 1200,
    backgroundColor: '#ffffff',
    parent,
    scale: { mode: Phaser.Scale.RESIZE },
    physics: {
      default: 'matter',
      // Zero gravity lets tokens stay where the player places them.
      matter: { gravity: { x: 0, y: 0 }, debug: DEBUG_MODE },
    },
    scene: NumberScene,
  })
