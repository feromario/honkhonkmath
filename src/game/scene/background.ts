import type { NumberScene } from '../NumberScene'

export function createBackground(scene: NumberScene) {
  const background = scene.add
    .image(scene.scale.width / 2, scene.scale.height / 2, 'game-background')
    .setDepth(-1)
  const backgroundWidth = background.width
  const backgroundHeight = background.height

  const resize = (width: number, height: number) => {
    background
      .setPosition(width / 2, height / 2)
      .setScale(Math.max(width / backgroundWidth, height / backgroundHeight))
  }

  resize(scene.scale.width, scene.scale.height)
  return resize
}
