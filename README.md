# Minecraft Toolkit

Small pixel-themed desktop app: Nether calc, circle/sphere planner, material calculator, waypoint book,
anvil planner, brewing chart, redstone tick converter. One tab per tool. Runs in a Chromium app window.

- Launch: `./nether-calc.sh` or "Minecraft Toolkit" in the app menu (`~/.local/share/applications/nether-calc.desktop`).
- Fullscreen: `FS` button, `F` key, or F11. The layout scales up to fill the screen.
- Test one tab headless: open `index.html#tab=<id>` (ids below).
- Window class `nether-calc` (taskbar icon match), profile dir `~/snap/chromium/common/nether-calc` (holds saved data).
- Remake the icon: `python3 make-icon.py`.

## Files
| File | What |
|---|---|
| index.html / style.css | shell, all tab markup, theme |
| core.js | state + autosave, tabs, fullscreen scaling, background art |
| slime-algo.js | pure slime chunk math (Java Random + Bedrock MT19937), testable in node |
| seedmap.js | Seed Map tab: pan/zoom chunk map, layers, AFK spot finder |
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
