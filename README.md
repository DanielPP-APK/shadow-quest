# Shadow Quest

A pixel-art online role-playing game that runs in the browser. Pick a class, take quests in Hollowbrook, fight through seven areas and face the Rotten King and the Shadow Emperor, alone or with other players. The original two-level platformer is still here under "Classic levels".

Built with HTML5 Canvas, plain JavaScript and Vite, without a game engine. Solo play needs no server and saves in the browser. The online world is a small Cloudflare Worker with one Durable Object. All art and audio is drawn in code, with the heroes, townspeople and monsters traced from the project's own character sheets (`src/render/*Art.js`); the two fonts (Jacquard 24, Pixelify Sans) are open source under the SIL Open Font License and are bundled with the build.

## Run it locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev        # development server with live reload
npm test           # physics, gameplay and level tests
npm run build      # production build, written to dist/
npm run preview    # serve dist/ locally to check it
npm run online     # build, then run the game with its online world on port 8787
```

To work on the online part with live reload, keep `npm run online` running and open `npm run dev` beside it.

Open the address Vite prints. Opening `index.html` straight from disk does not work, because browsers block JavaScript modules on `file://`.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or Left / Right | Round joystick |
| Jump (hold to go higher) | Space, W or Up | Jump button |
| Attack (hold to repeat) | J, 1 or left mouse button | Big round button in the corner |
| Skills (hold to repeat) | 2, 3, 4 | Round buttons around it |
| Health / mana potion | R / F | Potion buttons |
| Talk, use a portal | E | Button that appears |
| Bag, hero, quests, social, map | B, C, Q, P, M | Buttons |
| Chat | Enter (`/w name message` whispers) | Chat button |
| Menu | Esc | Menu button |

On a phone the game is played sideways. Held upright, it shows a message to turn the phone, and solo play waits. **Full screen** in the menu hides the browser's bars (Android and computers; iPhones do not allow it).

## Online game

- Classes: warrior, mage and healer, each with four skills. The highest level is 30.
- 21 quests, 12 bosses, 13 other monsters and 56 items, 27 of them weapons. Areas open at levels 1, 4, 8, 12, 16, 20 and 24.
- Online only: chat, parties of up to four, trading, guilds of up to 30, and cursed hoard events.
- There are no passwords. Each online hero has a secret key, kept in the browser that made it. Copy it under Online world > "Move or delete a hero" to play elsewhere. A lost key cannot be recovered.
- The server decides fights, loot, gold and trades, and rejects impossible movement. It stores the hero, its guild and a hash of the key.
- Chat has rate limits and a personal block list, but no word filter or reporting. Someone should look after a public world.

## Classic rules

- You have 3 hearts per level. Rotlings, spikes and pits each cost one, and you are briefly invincible after a hit.
- After a pit you return to the last lantern you lit.
- Coin: 10. Rotling: 50. Shade: 80. Finishing a level: 200, plus 100 per heart left.
- After Game Over you restart the current level with the score you had when you entered it.

## Deploy

`npm run build` produces a static site in `dist/`. Asset paths are relative, so it works at a domain root or in a sub-folder.

If this folder sits inside a larger repository, set the host's root directory to `shadow-quest`.

### Online world (Cloudflare Workers)

```bash
npx wrangler login
npm run deploy:online
```

This publishes the game and its world together as the Worker `shadow-quest-online` (settings in `server/wrangler.jsonc`). The static hosts below only offer solo play, unless you build with `VITE_REALM_URL` set to the Worker's address and add the site to `ALLOWED_ORIGINS`.

A world only uses the plan while somebody is playing. When a free plan's daily limit is reached, the online world stops until 00:00 UTC; solo play is not affected.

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
├── index.html            online game
├── classic.html          original two levels
├── server/               Cloudflare Worker and Durable Object for the online world
├── public/assets/        favicon, plus a place for your own images or audio
├── src/
│   ├── main.js           online game entry point
│   ├── classic.js        classic game entry point
│   ├── mmo/              data (classes, items, quests, zones), sim (all rules, used
│   │                     by solo play and the server), net, client (screen and input)
│   ├── core/             Game (flow and loop), World (simulation), Physics,
│   │                     Camera, Input, Audio, Storage
│   ├── audio/            every sound, instrument and piece of music, made by code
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

- Classic levels do not save progress within a run; only settings and the best score are kept.
- There is no gamepad support.
- Browsers block sound until the first click, tap or key press, so the menu is silent until then.
- On iPhones, the ring/silent switch may mute the game.
- Phones held upright show less of the level ahead than phones held sideways.
