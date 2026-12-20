import type { EngineInterface, Register, ThemeMessageRule, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'

// Panels in the tower's dusty blue-lavender, so the sidebar frames the painting.
// Monet's sun-orange is the accent. Text is 8:1 or better on every panel, and
// `contrast: 'more'` asks for strong borders, so the look holds with the app's
// higher-contrast setting on: a mod is not told whether it is.
const { theme, problems } = makeColors({
  label: 'Monet fog',
  only: 'light',
  contrast: 'more',
  roles: { accent: '#c4562a', danger: '#b3392f', success: '#4e7d3a', warning: '#a86f14', pro: '#6d4f94' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#d0d0eb',
        'surface-1': '#dddcf2',
        'surface-2': '#eae9f8',
        'text-primary': '#1b1830',
        'text-secondary': '#2e2a48',
        'text-muted': '#36324f',
      },
    },
  },
})

// No blur: the pixels stay crisp. The words sit on their own solid cards instead.
const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'monet-fog', glass: { blur: 0, tint: '#e9e6f2', opacity: 0.2 } },
}

const card: ThemeMessageRule = { color: '#1b1830', radius: 10, padding: 14, shadow: { y: 2, blur: 10, color: '#3a33602e' } }

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: { ...card, backgroundColor: '#fbefe7' }, // warm, like the sun on the water
    AssistantMessage: { ...card, backgroundColor: '#f3f1f8' }, // cool, like the fog
    ToolUse: { color: '#1b1830', backgroundColor: '#eeecf5', radius: 6, paddingX: 8 },
  },
}

// Diagnostics: one line per attempt, kept in diag.log in the mod's folder.
const diag: string[] = []

async function note($: EngineInterface, line: string): Promise<void> {
  diag.push(`${new Date().toISOString()} ${line}`)

  try {
    await $.fs.write(`${$.plugin.root}/diag.log`, `${diag.slice(-60).join('\n')}\n`)
  } catch (error) {
    $.ui.log(`monet-fog: diag not written: ${String(error)}`)
  }
}

let isSet = false
let tries = 0

// Sets the look. Desktop sessions can start before the app's window can draw a
// theme, so this is tried at start, on a timer, when a window attaches and when
// a prompt is sent, until the app says the theme is drawn.
async function applyLook($: EngineInterface, why: string): Promise<void> {
  if (isSet) {
    return
  }
  tries += 1
  let surfaces = 'unknown'

  try {
    surfaces = (await $.session.surfaces()).join(',') || 'none'
  } catch (error) {
    surfaces = `error ${String(error)}`
  }

  try {
    const set = await $.theme.set(LOOK)
    isSet = set.isDrawn

    await note($, `${why} #${tries} surfaces=${surfaces} isDrawn=${set.isDrawn}${set.isDrawn ? '' : ` reason=${set.reason}`}`)
  } catch (error) {
    await note($, `${why} #${tries} surfaces=${surfaces} threw ${String(error)}`)

    try {
      // A build that refuses `style` still gets the backdrop and colours.
      const set = await $.theme.set(BASE)
      isSet = set.isDrawn

      await note($, `${why} #${tries} base isDrawn=${set.isDrawn}`)
    } catch (again) {
      await note($, `${why} #${tries} base threw ${String(again)}`)
    }
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($, 'start')

    // Keep trying for a minute in case the app's window joins later.
    const timer = $.clock.every(1500, () => {
      if (isSet || tries >= 40) {
        timer.cancel()

        return
      }
      void applyLook($, 'timer')
    })

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($, `attach:${e.surface}`)

    return result
  })

  on('prompt.submit', async ($, e, next) => {
    await applyLook($, 'prompt')

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        source={SCENE}
        alt="Pixel-art Monet: the Houses of Parliament in pink and lavender fog, the sun glowing above the Thames"
      />
    )
  })
}
