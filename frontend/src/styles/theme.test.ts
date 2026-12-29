import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { STAGES } from '../lib/stages'
import { contrast, type Rgb } from '../test/contrast'

type Theme = Record<string, string>
type Pair = [text: string, background: string]

const SRC = join(import.meta.dirname, '..')

const COLOR =
  /#[\da-f]{3,8}(?![\w-])|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color-mix)a?\(|(?<![\w.-])(?:white|black|gray|grey|red|green|blue|yellow|orange|purple|pink|silver)(?![\w-])/gi

function read(file: string) {
  const comments = /\/\*.*?\*\/|\/\/.*?$/gms
  return readFileSync(join(SRC, file), 'utf8').replace(comments, '')
}

function variables(selector: string): Theme {
  const [, block = ''] = read('styles/theme.css').split(`${selector} {`)
  const [values] = block.split('}')
  return Object.fromEntries([...values.matchAll(/(--[\w-]+): ([^;]+);/g)].map(([, name, value]) => [name, value]))
}

const light = variables(':root')
const dark = { ...light, ...variables(":root[data-theme='dark']") }

function tooWeak(theme: Theme, pairs: Pair[]) {
  const rgb = (name: string) => theme[name].match(/[\da-f]{2}/g)!.map((part) => parseInt(part, 16)) as Rgb
  return pairs
    .map(([text, background]) => ({ text, background, contrast: contrast(rgb(text), rgb(background)) }))
    .filter((pair) => pair.contrast < 4.5)
}

it('has every color, with none written in any other style or component', () => {
  const others = globSync('**/*.{css,ts,tsx}', { cwd: SRC }).filter(
    (file) => file !== join('styles', 'theme.css') && !file.includes('.test.') && !file.startsWith('test'),
  )
  expect(others).toContain(join('styles', 'global.css'))
  expect(others.flatMap((file) => (read(file).match(COLOR) ?? []).map((color) => `${file}: ${color}`))).toEqual([])
})

it.each([
  ['light', light],
  ['dark', dark],
])('has text shades that can be read on the panel, the page and their own tint in %s mode', (_mode, theme) => {
  const shades = ['sea', 'marigold', 'coral', 'cerulean', 'raspberry', 'lost'].map((color) => [
    `--${color}-ink`,
    `--${color}-tint`,
  ])
  const pairs = [...shades, ['--ink', '--won-tint']].flatMap(([shade, tint]) =>
    ['--panel', '--page', tint].map((background): Pair => [shade, background]),
  )
  expect(tooWeak(theme, pairs)).toEqual([])
})

it('has text, secondary text and field hints that can be read on every dark surface', () => {
  const pairs = ['--ink', '--muted', '--placeholder'].flatMap((text) =>
    ['--panel', '--page', '--hover'].map((surface): Pair => [text, surface]),
  )
  expect(tooWeak(dark, pairs)).toEqual([])
})

it('has labels that can be read on every solid color in dark mode', () => {
  const variable = (value: string) => value.replace(/^var\((.+)\)$/, '$1')
  const stages = STAGES.map((stage): Pair => [variable(stage.on), variable(stage.color)])
  const mainButton: Pair = ['--midnight', '--sea']
  const deleteButton: Pair = ['--white', '--danger']
  const messages: Pair[] = [
    ['--on-inverse', '--inverse'],
    ['--inverse-quiet', '--inverse'],
  ]
  const pipelineHeader: Pair[] = [
    ['--white', '--midnight'],
    ['--mist', '--midnight'],
  ]
  expect(tooWeak(dark, [...stages, mainButton, deleteButton, ...messages, ...pipelineHeader])).toEqual([])
})
