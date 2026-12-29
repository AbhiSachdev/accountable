import type { Locator } from '@playwright/test'
import { contrast, type Rgb } from '../frontend/src/test/contrast'
import { expect } from './fixtures'

const FAINT_ON_PURPOSE = {
  tickedFollowUpFadingAway: 'li:has(> [role="checkbox"][aria-checked="true"])',
  pickedUpCardsCopy: '[aria-roledescription="deal card"][aria-pressed="true"]',
  disabledButton: 'button:disabled',
}

type PaintedText = { text: string; color: Rgb; background: Rgb }

// All the text showing in an area, with the colors it's painted in once anything see-through or faded is worked out.
function paintedText(area: Locator): Promise<PaintedText[]> {
  return area.evaluate((root, skipped) => {
    // Red, green and blue are already multiplied by the alpha, which keeps the sums short.
    type Paint = [red: number, green: number, blue: number, alpha: number]

    const fade = (paint: Paint, opacity: number) => paint.map((part) => part * opacity) as Paint
    const over = (top: Paint, bottom: Paint) => top.map((part, i) => part + bottom[i] * (1 - top[3])) as Paint
    const rgb = ([red, green, blue]: Paint): [number, number, number] => [red, green, blue]

    function paint(css: string): Paint {
      const [red, green, blue, alpha = 1] = css.match(/[\d.]+/g)!.map(Number)
      return fade([red, green, blue, 1], alpha)
    }

    function painted(element: Element, css: string) {
      let color = paint(css)
      let background: Paint = [0, 0, 0, 0]
      for (let layer: Element | null = element; layer; layer = layer.parentElement) {
        const { backgroundColor, opacity } = getComputedStyle(layer)
        color = fade(over(color, paint(backgroundColor)), Number(opacity))
        background = fade(over(background, paint(backgroundColor)), Number(opacity))
      }
      return { color: rgb(color), background: rgb(background) }
    }

    const shows = (element: Element) =>
      element.checkVisibility({ visibilityProperty: true }) && !element.closest(skipped)

    function writtenText() {
      const found = []
      const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      while (nodes.nextNode()) {
        const text = nodes.currentNode.textContent!.trim()
        const element = nodes.currentNode.parentElement!
        if (!text || !shows(element)) continue
        const { color, fill } = getComputedStyle(element)
        found.push({ text, ...painted(element, element instanceof SVGElement ? fill : color) })
      }
      return found
    }

    function fieldText() {
      const fields = [...root.querySelectorAll<HTMLInputElement>('input:not([type="radio"]), select, textarea')]
      return fields.filter(shows).map((field) => {
        const part = field.matches(':placeholder-shown') ? '::placeholder' : null
        return {
          text: field.value || field.placeholder || field.type,
          ...painted(field, getComputedStyle(field, part).color),
        }
      })
    }

    return [...writtenText(), ...fieldText()]
  }, Object.values(FAINT_ON_PURPOSE).join())
}

// The sample is some of the text that should be there, to show that the right thing was measured.
export async function expectReadable(area: Locator, sample: string | RegExp) {
  const texts = await paintedText(area)
  expect(texts.map(({ text }) => text).join('\n')).toMatch(sample)
  const tooWeak = texts
    .map(({ text, color, background }) => ({ text, contrast: contrast(color, background) }))
    .filter((text) => text.contrast < 4.5)
  expect(tooWeak).toEqual([])
}
