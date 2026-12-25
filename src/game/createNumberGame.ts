import Phaser from 'phaser'
import { NumberScene } from './NumberScene'
import { DEBUG_MODE } from './scene/constants'

export const createNumberGame = (parent: HTMLElement): Phaser.Game =>
  new Phaser.Game({
    type: Phaser.AUTO,
    width: 1600,
    height: 1200,
    backgroundColor: '#ffffff',
    parent,
    scale: { mode: Phaser.Scale.RESIZE },
    physics: {
      default: 'matter',
      matter: { gravity: { x: 0, y: 0 }, debug: DEBUG_MODE },
    },
    scene: NumberScene,
  })
