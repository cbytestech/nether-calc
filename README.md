# Minecraft Toolkit

Small pixel-themed desktop app: Nether calc, circle/sphere planner, material calculator, waypoint book,
anvil planner, brewing chart, redstone tick converter. One tab per tool. Runs in a Chromium app window.

- Launch: `./nether-calc.sh` or "Minecraft Toolkit" in the app menu (`~/.local/share/applications/nether-calc.desktop`).
- Fullscreen: `FS` button, `F` key, or F11. The layout scales up to fill the screen.
- Test one tab headless: open `index.html#tab=<id>` (ids below).
- Window class `nether-calc` (taskbar icon match), profile dir `~/snap/chromium/common/nether-calc` (holds saved data).
- Remake the icon: `python3 make-icon.py`.

## Status: Blueprints tab is still being debugged
The built-in designs in the Blueprints tab (hopper clock, mob farms, dripstone farm and so on) do not all line up with how the builds actually go together yet. Some are marked CONFIDENT; anything marked TEST FIRST is read from videos or written from memory and has not been built and checked in the game. Treat the plans as a starting point, check them in Creative before relying on them, and expect the layer grids, block counts and step lists to change as they are tested. The farm layouts (tower, spawner cage, dripstone) were read from short videos plus Norm's own changes; none of them have been verified in-game.

## Packaged app and updates
- Releases: pushing a tag like `v1.1.3` makes GitHub Actions build the Windows installer and a Linux AppImage and attach them, with `latest.yml` / `latest-linux.yml`, to a GitHub Release (repo is public).
- The packaged app checks GitHub Releases on launch and every 6 hours. If a newer version exists, a green banner appears at the top (Update now, then Restart and install). The check only runs in an installed build, not from `npm start` or the Chromium launcher.
- Banner demo without a real release: `MCT_FAKE_UPDATE=1 npm start`.
- Linux AppImage lives at `~/Applications/Minecraft-Toolkit.AppImage` and the "Minecraft Toolkit" menu entry launches it. The old Chromium launcher is saved at `~/Applications/nether-calc.desktop.chromium-backup`.
- Seed Map biomes: cubiomes compiled to WebAssembly (`biomes.js` Java, `biomes-bedrock.js` Bedrock from the community cubiomes-bedrock fork). Rebuild with `wasm/build.sh` (needs Docker). Bedrock biomes are a community re-creation and not yet checked against a real Bedrock world.

## Windows
- Double-click `Minecraft Toolkit.vbs`. It opens the app in Edge's app mode (Chrome if Edge is missing), 380x700, saved data in `%LOCALAPPDATA%\MinecraftToolkit`. Needs no install.
- Shortcut with icon: right-click `windows\Install-Shortcut.ps1` > Run with PowerShell (Desktop and Start menu).
- Zip it for a friend: `./make-windows-zip.sh` makes `minecraft-toolkit-windows.zip` (not committed). Unzip anywhere (spaces in the path are fine).
- Real installer (shows in appwiz.cpl / Apps & features, Start menu + Desktop shortcut, uninstaller): built by GitHub Actions, not on this laptop (Linux needs Wine for NSIS). Repo > Actions > "Build Windows installer" > Run workflow, then download `Minecraft-Toolkit-Setup` from the run's Artifacts. Source: `package.json` (electron-builder `build` block), `desktop/main.js`. Fallback: `sudo apt install wine64` and `npm run dist:win` locally.
- Written 2026-12-31 on Linux, NOT yet tested on a real Windows PC. Saved data is separate from the Linux profile, so the two don't share autosave.

## Files
| File | What |
|---|---|
| index.html / style.css | shell, all tab markup, theme |
| core.js | state + autosave, tabs, fullscreen scaling, background art |
| slime-algo.js | pure slime chunk math (Java Random + Bedrock MT19937), testable in node |
| seedmap.js | Seed Map tab: pan/zoom chunk map, slime and biome layers, biome finder, AFK spot finder |
| biomes.js / biomes-bedrock.js | generated WebAssembly biome generators (see `wasm/`), do not edit by hand |
| update-banner.js, desktop/preload.js | in-app update banner and its bridge to `desktop/main.js` |
| blueprints.js | Blueprints tab: layer-by-layer 2D builds, built-in designs, editor |
| nether.js, circle.js, materials.js, waypoints.js, enchant.js, potions.js, redstone.js | one tool each (register with `TOOLS.push`) |

## Autosave
Everything lives in `localStorage["mct.v1"]`:
- `ST.f[elementId]`: any input/select/checkbox marked `data-s`, saved on every change and restored at launch.
- `ST.x.wp`: `{world, worlds:{name:[{n,d,x,y,z}]}}` (d = "O" or "N").
- `ST.x.books`: `[{e: enchant index, l: level}]`.
- `ST.tab`: last open tab.
Old `nethercalc.spots` (v1 chest) is imported once into the "Main" world.

## Tab ids and element prefixes
nether `n_` · circle `c_` · mats `m_` · wp `w_` · ench `e_` · potion `p_` · redstone `r_` · map `s_` · bp `b_`

- `ST.x.bps`: your own blueprints `[{id,name,cat,layers:[{n,rows:[[token]]}],steps,notes}]`. Token = `CODE` or `CODE:<dir><extra>` (dir e/w/n/s/u/d).
- Map view saved in `s_cx s_cz s_cs` (chunk centre + pixels per chunk).

## Rules baked in (Java edition)
- Nether: x/8, z/8 floored, Y unchanged.
- Anvil: step cost = book value (level x book multiplier) + (2^uses - 1) for each side; 40+ is "Too Expensive". Solver minimizes total levels.
- Potions: Awkward base from Nether Wart; derived potions via Fermented Spider Eye; splash x0.75, lingering x0.25 duration.
