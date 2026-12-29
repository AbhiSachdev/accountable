export type Rgb = [red: number, green: number, blue: number]

// From WCAG 2: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
function luminance(color: Rgb) {
  const [red, green, blue] = color.map((value) => {
    const share = value / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

// From 1, for two colors that match, to 21, for black and white.
export function contrast(a: Rgb, b: Rgb) {
  const [darker, lighter] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (lighter + 0.05) / (darker + 0.05)
}
