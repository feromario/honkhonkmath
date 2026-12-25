/** Creates and resizes the full-screen background independently from game objects. */
import type { NumberScene } from '../NumberScene'

/**
 * Adds a cover-scaled background and returns a handler for later viewport resizes.
 *
 * @returns A function that recenters and rescales the image for the supplied dimensions.
 */
export function createBackground(scene: NumberScene) {
  const background = scene.add
    .image(scene.scale.width / 2, scene.scale.height / 2, 'game-background')
    .setDepth(-1)
  const backgroundWidth = background.width
  const backgroundHeight = background.height

  // Cover the viewport without distorting the background's aspect ratio.
  // Choosing the larger ratio fills both dimensions and crops only the excess.
  const resize = (width: number, height: number) => {
    background
      .setPosition(width / 2, height / 2)
      .setScale(Math.max(width / backgroundWidth, height / backgroundHeight))
  }

  resize(scene.scale.width, scene.scale.height)
  return resize
}
