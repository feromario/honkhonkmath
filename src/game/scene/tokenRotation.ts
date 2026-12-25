/**
 * Rotates dropped tokens upright after they settle inside the construction zone.
 * Animation state is stored on each token so motion can continue smoothly across frames.
 */
import Phaser from 'phaser'
import type { EquationToken } from '../equation'
import type { NumberScene } from '../NumberScene'
import { getConstructionZoneBounds } from './layout'

/**
 * Advances the upright-rotation animation for eligible tokens.
 *
 * Held tokens are left to the truck controller. Tokens outside the zone have any
 * in-progress animation cleared, so re-entering starts a fresh alignment.
 *
 * @param scene Provides the current responsive zone bounds, frame time, and physics API.
 * @param tokens All game tokens whose rotations may need updating.
 * @param heldToken The token attached to the truck, if any.
 */
export function updateTokenRotation(
  scene: NumberScene,
  tokens: EquationToken[],
  heldToken: EquationToken | null,
) {
  // Recalculate from the viewport so this remains correct after a resize.
  const bounds = getConstructionZoneBounds(scene.scale.width, scene.scale.height)
  // One timestamp per frame keeps every token's progress consistent.
  const now = scene.time.now

  // Each token owns its own start time and duration, allowing independent animations.
  for (const token of tokens) {
    // The truck sets a carried token's angle; don't compete with it here.
    if (token === heldToken) continue

    // Phaser positions are the centers of these token objects.
    const insideZone =
      token.object.x >= bounds.left &&
      token.object.x <= bounds.right &&
      token.object.y >= bounds.top &&
      token.object.y <= bounds.bottom

    if (!insideZone) {
      // Leaving the zone cancels the tween; a later entry begins from the new angle.
      token.rotationToUpright = null
      continue
    }

    if (token.rotationToUpright === null) {
      // Wrap both angles to select the shortest path to the upright angle (zero).
      const startAngle = Phaser.Math.Angle.Wrap(token.object.rotation)
      const rotationDelta = Phaser.Math.Angle.Wrap(-startAngle)
      if (Math.abs(rotationDelta) < 0.01) {
        // Avoid starting a nearly invisible animation, but stop lingering physics spin.
        scene.matter.setAngularVelocity(token.body, 0)
        continue
      }

      // Keep the start values fixed during the animation instead of recalculating them.
      token.rotationToUpright = {
        startAngle,
        rotationDelta,
        startedAt: now,
        // A small random duration prevents every token from snapping upright in sync.
        duration: Phaser.Math.Between(3000, 5000),
      }
    }

    const rotation = token.rotationToUpright
    // Normalize elapsed time and clamp it so delayed frames cannot overshoot the target.
    const progress = Phaser.Math.Clamp((now - rotation.startedAt) / rotation.duration, 0, 1)
    // Smoothstep eases the motion at both ends while keeping the overall duration unchanged.
    const smoothProgress = progress * progress * (3 - 2 * progress)
    // Interpolate along the wrapped angular difference toward exactly zero radians.
    token.object.setRotation(rotation.startAngle + rotation.rotationDelta * smoothProgress)
    // Physics must not add angular motion while the visual angle is being animated.
    scene.matter.setAngularVelocity(token.body, 0)

    if (progress >= 1) {
      // Remove accumulated floating-point error and mark this token ready for a future entry.
      token.object.setRotation(0)
      token.rotationToUpright = null
    }
  }
}
