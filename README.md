# monet-fog

A Claude Code mod that turns the Claude desktop app's backdrop into a moving pixel-art version of Claude Monet's *Houses of Parliament, Sunlight in the Fog* (1904, public domain).

- Three layers of fog drift across the Thames at different speeds, swelling and thinning as they go.
- The sun breathes behind the haze, and light glints on the water.
- The pixels stay crisp: the panels have no blur, and each message sits on its own soft card (warm for yours, cool for Claude's), so text stays readable over the painting.
- Panels, including the sidebar, take the tower's dusty blue-lavender; Monet's sun-orange is the accent.

The theme is light-only, made for the painting's pale haze. The backdrop draws in the desktop and mobile apps; the terminal and editors ignore it.

## Where it shows

- **Local Code sessions in the desktop app:** yes, in any folder, once it is installed at the user scope.
- **Cloud sessions:** no. They run in a container, and a mod installed on your computer does not run there.
- **The new-session screen and the Chat tab:** no. No Claude Code session runs there, so no mod does either.
- **With the app's higher contrast setting on:** your accessibility settings win, as they should. The app keeps the panel colours (this palette already holds text at 8:1 or better) but draws its own plain messages instead of the cards and covers the painting with solid panels.

## Install

At the prompt of a terminal session:

```
/plugin install monet-fog --marketplace LittleBigSkibidi/monet-fog
```

From a shell:

```
claude plugin install monet-fog --marketplace LittleBigSkibidi/monet-fog
```

Answer `y` to add the marketplace, then pick the user scope so the mod loads in every session.

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `LittleBigSkibidi/monet-fog`, then Add plugin.

## How it is made

- `hooks/register.tsx` sets the theme when a session starts and draws the scene.
- `hooks/scene.ts` holds the scene: one SVG, about 49,000 characters, animated with CSS alone.
- `tools/monet_gen.py` makes that SVG from `tools/source-painting.webp` (needs Python and Pillow): `python tools/monet_gen.py tools/source-painting.webp` writes `tools/monet-fog.svg`; paste it into `hooks/scene.ts` as the `SCENE` string.
- `hooks/make-colors.js` and `make-colors.d.ts` come from Claude Code's plugin-authoring skill, which says to copy them into a mod as they are.
