/** Shared scale and world-space bounds calculations for responsive scene features. */
import {
  PANEL_ART_SCALE,
  PANEL_HEIGHT,
  PANEL_WIDTH,
} from './constants'

/** World-space rectangle used by game layout and interaction checks. */
export type Bounds = {
  /** Leftmost world-space edge. */
  left: number
  /** Rightmost world-space edge. */
  right: number
  /** Upper world-space edge. */
  top: number
  /** Lower world-space edge. */
  bottom: number
}

/** Fits the panel to the smaller viewport dimension without enlarging it past its design size. */
export const getPanelScale = (width: number, height: number) =>
  // Fit against both dimensions and reserve a small margin around the panel.
  Math.min(
    1,
    (width - 32) / (PANEL_WIDTH * PANEL_ART_SCALE),
    (height - 32) / (PANEL_HEIGHT * PANEL_ART_SCALE),
  )

/** Returns the panel artwork's outer bounds at the current viewport size. */
export const getPanelBounds = (width: number, height: number): Bounds => {
  const panelScale = getPanelScale(width, height)
  const panelWidth = PANEL_WIDTH * PANEL_ART_SCALE * panelScale
  const panelHeight = PANEL_HEIGHT * PANEL_ART_SCALE * panelScale

  return {
    // Center the scaled panel on the viewport.
    left: width / 2 - panelWidth / 2,
    right: width / 2 + panelWidth / 2,
    top: height / 2 - panelHeight / 2,
    bottom: height / 2 + panelHeight / 2,
  }
}

/** Returns the playable interior where tokens are assembled into an equation. */
export const getConstructionZoneBounds = (width: number, height: number): Bounds => {
  const panelContentScale = PANEL_ART_SCALE * getPanelScale(width, height)

  // These offsets follow the equation area in the panel artwork, excluding the result panel.
  return {
    left: width / 2 - 448 * panelContentScale,
    right: width / 2 + 20 * panelContentScale,
    top: height / 2 - 58 * panelContentScale,
    bottom: height / 2 + 58 * panelContentScale,
  }
}
