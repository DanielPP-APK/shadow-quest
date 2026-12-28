# Shadow Quest

A 2D pixel-art platformer that runs entirely in the browser. Cross two forest levels, collect coins, stomp slimes and reach the portal.

Built with HTML5 Canvas, plain JavaScript and Vite. There is no game engine, backend, database, API key or environment variable. All art and audio is original and generated in code; the two fonts (Jacquard 24, Pixelify Sans) are open source under the SIL Open Font License and are bundled with the build.

## Run it locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev        # development server with live reload
npm test           # physics, gameplay and level tests
npm run build      # production build, written to dist/
npm run preview    # serve dist/ locally to check it
```

Open the address Vite prints. Opening `index.html` straight from disk does not work, because browsers block JavaScript modules on `file://`.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or Left / Right | On-screen arrows |
| Jump (hold to go higher) | Space, W or Up | Jump button |
| Pause | Esc | Pause button |

Menus work with the mouse, touch, or arrow keys and Enter.

## Rules

- You have 3 hearts per level. Slimes, spikes and pits each cost one, and you are briefly invincible after a hit.
- After a pit you return to the last lantern you lit.
- Coin: 10. Slime: 50. Shade: 80. Finishing a level: 200, plus 100 per heart left.
- After Game Over you restart the current level with the score you had when you entered it.

## Deploy

`npm run build` produces a static site in `dist/`. Asset paths are relative, so it works at a domain root or in a sub-folder.

If this folder sits inside a larger repository, set the host's root directory to `shadow-quest`.

### Cloudflare Pages

From Git: in the Cloudflare dashboard, create a Pages project from your repository and set:

- Build command: `npm run build`
- Build output directory: `dist`

Or from your machine:

```bash
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name shadow-quest
```

`wrangler.toml` holds the project name and output folder.

### GitHub Pages

1. Push this folder as the root of a repository, with `main` as the branch.
2. In the repository, open Settings > Pages and set Source to "GitHub Actions".
3. Push again or run the workflow by hand. `.github/workflows/deploy.yml` tests, builds and publishes.

### Netlify and Vercel

Import the repository. `netlify.toml` and `vercel.json` already contain the settings. For Netlify you can also drag the `dist` folder onto the dashboard.

## Structure

```
shadow-quest/
├── index.html
├── public/assets/        favicon, plus a place for your own images or audio
├── src/
│   ├── main.js           entry point
│   ├── core/             Game (flow and loop), World (simulation), Physics,
│   │                     Camera, Input, Audio, Storage
│   ├── entities/         Player, Enemy, Coin, Platform
│   ├── levels/           Level (map parser), Level1, Level2, index
│   ├── render/           Renderer, Background, TileArt, Sprites, Particles, ...
│   ├── ui/               Menu, HUD
│   └── styles/style.css
└── tests/                run with Node's built-in test runner
```

`World` never touches the page, so the tests run the real game without a browser. One of them searches for a route through each level and fails if it cannot be finished with all three hearts.

### Add a level

Copy `src/levels/Level2.js`, edit the ASCII map (the legend is in `Level.js`) and add it to `src/levels/index.js`. Copy `tests/level2.test.js` too, to check that it can be finished.

## Known limitations

- Progress within a run is not saved; only settings and the best score are.
- There is no gamepad support.
- Browsers block sound until the first click, tap or key press, so the menu is silent until then.
- On iPhones, the ring/silent switch may mute the game.
- Phones held upright show less of the level ahead than phones held sideways.
