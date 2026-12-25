import Phaser from 'phaser'
import type { EquationToken } from '../equation'
import type { NumberScene } from '../NumberScene'
import { getConstructionZoneBounds } from './layout'

export function updateTokenRotation(
  scene: NumberScene,
  tokens: EquationToken[],
  heldToken: EquationToken | null,
) {
  const bounds = getConstructionZoneBounds(scene.scale.width, scene.scale.height)
  const now = scene.time.now

  for (const token of tokens) {
    if (token === heldToken) continue

    const insideZone =
      token.object.x >= bounds.left &&
      token.object.x <= bounds.right &&
      token.object.y >= bounds.top &&
      token.object.y <= bounds.bottom

    if (!insideZone) {
      token.rotationToUpright = null
      continue
    }

    if (token.rotationToUpright === null) {
      const startAngle = Phaser.Math.Angle.Wrap(token.object.rotation)
      const rotationDelta = Phaser.Math.Angle.Wrap(-startAngle)
      if (Math.abs(rotationDelta) < 0.01) {
        scene.matter.setAngularVelocity(token.body, 0)
        continue
      }

      token.rotationToUpright = {
        startAngle,
        rotationDelta,
        startedAt: now,
        duration: Phaser.Math.Between(3000, 5000),
      }
    }

    const rotation = token.rotationToUpright
    const progress = Phaser.Math.Clamp((now - rotation.startedAt) / rotation.duration, 0, 1)
    const smoothProgress = progress * progress * (3 - 2 * progress)
    token.object.setRotation(rotation.startAngle + rotation.rotationDelta * smoothProgress)
    scene.matter.setAngularVelocity(token.body, 0)

    if (progress >= 1) {
      token.object.setRotation(0)
      token.rotationToUpright = null
    }
  }
}
