import {
  PANEL_ART_SCALE,
  PANEL_HEIGHT,
  PANEL_WIDTH,
} from './constants'

export type Bounds = {
  left: number
  right: number
  top: number
  bottom: number
}

export const getPanelScale = (width: number, height: number) =>
  Math.min(
    1,
    (width - 32) / (PANEL_WIDTH * PANEL_ART_SCALE),
    (height - 32) / (PANEL_HEIGHT * PANEL_ART_SCALE),
  )

export const getPanelBounds = (width: number, height: number): Bounds => {
  const panelScale = getPanelScale(width, height)
  const panelWidth = PANEL_WIDTH * PANEL_ART_SCALE * panelScale
  const panelHeight = PANEL_HEIGHT * PANEL_ART_SCALE * panelScale

  return {
    left: width / 2 - panelWidth / 2,
    right: width / 2 + panelWidth / 2,
    top: height / 2 - panelHeight / 2,
    bottom: height / 2 + panelHeight / 2,
  }
}

export const getConstructionZoneBounds = (width: number, height: number): Bounds => {
  const panelContentScale = PANEL_ART_SCALE * getPanelScale(width, height)

  return {
    left: width / 2 - 448 * panelContentScale,
    right: width / 2 + 20 * panelContentScale,
    top: height / 2 - 58 * panelContentScale,
    bottom: height / 2 + 58 * panelContentScale,
  }
}
