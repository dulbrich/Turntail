# Turntail

Guide Nori, a little red panda with a striped tail, across six floating gardens. Each quarter turn changes which stones line up. Catch three stars and land at the glowing gate to restore a shrine.

![Nori in Blossom Rise, with three floating stars, a waterfall and a lantern gate](docs/blossom-rise.webp)

## Play on Meta Quest 3

1. Sign in to [Vercel](https://vercel.com/new) and import [dulbrich/Turntail](https://github.com/dulbrich/Turntail) from GitHub. Use the repository root and the `main` branch.
2. Select **Deploy**. The included configuration selects Vite, runs `npm run build`, and serves `dist`. No API keys or environment variables are needed.
3. Open the deployment’s HTTPS link in Meta Quest Browser. If the deployment requires authentication, use the production URL or sign in on the headset.
4. With both Touch controllers active, face the space where you want the diorama. Select **VR / AR** and choose **Enter VR** for the sky panorama or **Enter AR** for passthrough. Grant the browser’s immersive permission.
5. Press **Y** to recenter. Move the right stick vertically to set the board height. The garden stays in the same place when you move your head.

The AR board starts about 1.4 m ahead and 40 cm below eye level. Placement is relative to the viewer. It does not scan a table or save a room anchor. The headset menu checks each WebXR mode at runtime. A desktop or phone can play the flat version without a headset.

## How to play

Aim to see the dotted flight path and the landing marker. Nori stops safely at an edge. Jumping carries Nori across the depth of the diorama to the marked stone. Turn the garden to change the path. From Maple Crossing onward, land on a bell to raise a sunken stone. Ask for a hint at any time between moves.

| Action | Keyboard | Quest Touch |
| --- | --- | --- |
| Walk and aim | Left / Right or A / D | Left stick horizontally |
| Jump | Space, W or Up | A or either trigger |
| Turn a quarter | Q / E | Right stick horizontally |
| Hint | H | X |
| Pause | Esc or P | B |
| Restart island | R | B then X |
| Continue after a win | Enter or Next island | A or trigger |
| Recenter / adjust height | — | Y / right stick vertically |
| Exit immersive play | — | B then B while paused |

Touch the arrows and jump button, or tap a reachable stone directly. Swipe horizontally to turn. The lightbulb gives a hint. Use the sound button or **M** to mute music and effects. Turntail saves island unlocks, the selected island, and sound settings in local storage on each browser. Reloading starts the current island over.

## Soundtrack

[Nori’s Sky Garden](https://suno.com/song/b8a18b49-dffd-44c0-ba90-0aab6878ea41) is the instrumental theme generated with Suno for Turntail. Press a game key or tap to start the music. The 36-bar loop continues across islands, dips for important chimes, and plays more softly in menus. The speaker button or **M** mutes both the score and effects.

Vite serves the stereo MP3 from the game’s own assets. The portable build embeds it directly. Playback needs no Suno account, remote player or API key. If the download or audio decoding fails, the synthesized music box takes over.

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm test
npm run dev
```

For the production build, run `npm run build` and `npm run preview`. Run `npm run portable` to generate a self-contained `portable/Turntail.html` for flat offline play. Use an HTTPS deployment for the headset, since a plain HTTP address on a LAN cannot provide a secure WebXR context.

## Project notes

- `src/worlds.js` stores the six layouts. Each row gives coordinates, dimensions, a role, scenery, and the depth of the rock.
- `src/game.js` selects a landing by projecting the platforms onto the active horizontal axis. The same movement rules drive an on-demand breadth-first hint search.
- `src/garden.js`, `src/sky.js`, `src/sprites.js` and `src/effects.js` generate the voxel scenery, pixel art and animation locally. `src/audio.js` prepares the beat-aligned loop, mixes the soundtrack, and synthesizes the sound effects.
- `src/xr.js` handles the headset session, placement, world-space controls and VR sky. `src/input.js` handles keyboard mappings and controller edges.
- `npm test` covers every reachable puzzle state, route playback, scene framing, placement and controller inputs. To test on hardware, try both modes, move your head to verify parallax, adjust the board, rotate, jump, recenter, and return to the browser. Automated checks do not measure headset frame rate or comfort.

The build bundles Three.js, Jersey 10 and Silkscreen. See [third-party notices](public/third-party-notices.txt).
