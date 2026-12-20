# monet-fog: rules for this repo

A Claude Code mod: a theme whose backdrop is a pixel-art Monet with drifting fog. `README.md` says what it is and how it is made.

- Change the scene in `tools/monet_gen.py`, never by hand in `hooks/scene.ts`. Regenerate, then paste `tools/monet-fog.svg` into `scene.ts` as the `SCENE` string.
- Keep the scene under about 55,000 characters, pure vector, CSS-animated, with no `<image>`, `href`, `url()` or embedded fonts. The desktop app refuses or leaves blank anything past that.
- Leave `hooks/make-colors.*` as copied from Claude Code's plugin-authoring skill; copy them again after a Claude Code update.
- Before a commit: `claude plugin validate .` passes, and a TypeScript check of `hooks/` is clean. Look at the scene moving in a browser before you say it is done.
- The repo is public. Never commit a key, a token or a personal path. Push only when the owner asks; never force a push.
