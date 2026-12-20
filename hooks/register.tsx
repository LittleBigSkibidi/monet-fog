import type { Register, ThemeMessageRule, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'

// Panels in the tower's dusty blue-lavender, so the sidebar frames the painting.
// Monet's sun-orange is the accent.
const { theme, problems } = makeColors({
  label: 'Monet fog',
  only: 'light',
  roles: { accent: '#c4562a', danger: '#b3392f', success: '#4e7d3a', warning: '#a86f14', pro: '#6d4f94' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#d0d0eb',
        'surface-1': '#dddcf2',
        'surface-2': '#eae9f8',
        'text-primary': '#232038',
        'text-secondary': '#3f3b58',
        'text-muted': '#4f4b69',
      },
    },
  },
})

// No blur: the pixels stay crisp. The words sit on their own cards instead.
const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'monet-fog', glass: { blur: 0, tint: '#e9e6f2', opacity: 0.2 } },
}

const card: ThemeMessageRule = { color: '#232038', radius: 10, padding: 14, shadow: { y: 2, blur: 10, color: '#3a33602e' } }

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: { ...card, backgroundColor: '#fbefe7f2' }, // warm, like the sun on the water
    AssistantMessage: { ...card, backgroundColor: '#f3f1f8f2' }, // cool, like the fog
    ToolUse: { color: '#2b2744', backgroundColor: '#eeecf5e6', radius: 6, paddingX: 8 },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    let set

    try {
      set = await $.theme.set(LOOK)
    } catch (error) {
      // A build that refuses `style` still gets the backdrop and colours.
      $.ui.log(String(error))
      set = await $.theme.set(BASE)
    }

    if (!set.isDrawn) {
      $.ui.status(set.reason)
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
