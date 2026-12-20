import type { Register, ThemeMessageRule, ThemeSetArgs } from 'claude-code'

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

// Sets the look once, at session start. With no app window attached yet the
// theme still stands, and the app draws it when a window that draws themes
// joins. A session with no screen at all (`claude -p`) has no `$.theme`:
// the call throws there, and the catch keeps the session going.
export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    try {
      await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(`monet-fog: ${String(error)}`)

      try {
        // A build that refuses `style` still gets the backdrop and colours.
        await $.theme.set(BASE)
      } catch (again) {
        $.ui.log(`monet-fog: ${String(again)}`)
      }
    }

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
