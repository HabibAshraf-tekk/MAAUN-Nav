# MAAUN Wayfinder

A web-based campus navigation system for Maryam Abacha American University of Nigeria (Hotoro, Kano). Pick where you are and where you want to go, and it shows the route on an interactive 2D/3D campus map with step-by-step directions.

## Features

- Interactive map with a 3D view and a flat 2D view, plus pan, pinch/scroll zoom and rotate
- Shortest route between any two places (Dijkstra's algorithm), drawn on the map
- Step-by-step directions with left/right turns, distances and walking time
- Tap a building or a label on the map to set it as the destination
- Quick-pick chips for popular places, a swap button, and tap-a-step to highlight that part of the route
- Automatic framing of the route, light and dark mode, keyboard-friendly controls, reduced-motion support
- Shareable routes: the address ends in `#start-destination` (for example `#gate-lib`)

## New in this version

- **More detailed directions:** every step shows the turn, distance, minutes, landmarks passing on your left or right, and how far is left
- **Step mode:** press Start, then Back and Next; the map zooms to each step. Numbered markers show where each step begins
- **Listen:** reads the directions aloud (browser speech)
- **Share:** shares or copies a link to the route
- **Search, saved places and recent routes:** type a place name, save favourites with the star, and reopen your last 3 routes (kept on your device)
- **Settings (gear button):** walking pace, building labels on or off, trees on or off, light or dark theme
- **Smart labels:** labels no longer overlap. Each one tries a few positions and is hidden if there is no room, so zoom in to reveal more. The start and destination labels always show. A colour legend is in Settings
- **Graphics:** building windows and rooftops, teardrop A/B pins with a pulsing destination ring, dashed road markings, and coloured label pills with a category dot

## Performance and smoothness

- Dragging, pinching and the mouse wheel move the map with a single SVG transform. The map is redrawn once when the gesture ends, instead of on every touch event.
- Redraws are limited to one per animation frame, and the map size is cached so the page does not re-measure the layout on every frame.
- Roads are merged into three shapes instead of about 100, labels and pins use simple shadow shapes instead of CSS filters, and animations pause while the map is being moved. The map has about 30 percent fewer elements than before.
- The directions sheet opens with a smooth animation and can be swiped up or down. The map does not redraw while the sheet moves.
- Fonts are pre-connected, and the page text cannot be selected by accident while dragging.

## How to run

It is a plain static site with no build step and no dependencies: `index.html`, `css/styles.css`, `js/data.js` and `js/app.js`. Keep the folder structure as it is.

1. **Open it:** double-click `index.html` inside the folder. It works in any modern browser. (The font loads from Google Fonts when online and falls back to the system font offline.)
2. **Or serve it locally** (recommended for testing on a phone on the same Wi-Fi):
   ```
   cd wayfinder
   python3 -m http.server 8000
   ```
   Then open `http://localhost:8000`, or `http://<your-computer-ip>:8000` on a phone.

## How to deploy (free)

- **Netlify:** drag the whole `maaun-wayfinder` folder onto app.netlify.com/drop.
- **GitHub Pages:** push the folder contents to a repository, then Settings > Pages > deploy from the main branch.

## Project structure

```
maaun-wayfinder/
  index.html        page structure
  css/styles.css    all styling, including light and dark themes
  js/data.js        campus data: places, paths, buildings (the file you normally edit)
  js/app.js         routing, directions, renderer, interaction and UI
  README.md
```

`js/app.js` has numbered sections:

| Section | What it does |
|---|---|
| 2. GRAPH | Builds the network, runs Dijkstra, and checks the data on load (see the browser console) |
| 3. DIRECTIONS | Detects turns and merges steps into readable instructions |
| 4. RENDERER | One projection that draws both the 2D and 3D view, with depth sorting, shadows, smart labels and route framing |
| 5. INTERACTION | Pan, pinch, wheel zoom, tap-to-select |
| 6. UI | Search card, chips, bottom sheet and step list |
| 7. EXTRAS | Detailed steps, step mode, voice, share, saved places, settings |

## How the data works

- `N` lists every node as `id: [name, x, y, selectable]`. Coordinates are pixels on the reference satellite screenshot. Places have `selectable = 1`; junctions have `0`.
- `E` lists the paths as pairs of node ids. Paths work in both directions.
- `B` lists building footprints (centre, width, depth in pixels), height in metres and a colour hue. `F` lists flat areas such as the parking lot, and `LM` lists landmark labels such as the roundabout.

### Add a new place

1. Add a node to `N`, for example `hostel:['Hostel',600,1000,1]`.
2. Add one or more paths in `E` that connect it to an existing node, for example `['hostel','rb']`.
3. Add a footprint in `B` (or `F` for a flat area) so it appears on the map.
4. Optionally add a chip in the `QUICK` list.

Open the browser console after editing. A warning appears if a node cannot be reached or an edge uses an unknown id.

### Calibrate distances

Distances come from `M`, the metres-per-pixel estimate (`0.2`). To calibrate it, walk a known route (for example Main Gate to Library), note the real distance in metres, and set `M = M * realDistance / distanceShownByApp`.

## Testing checklist

- Every place can be reached from every other place (the console warns if not)
- Walk 3 or 4 routes and confirm the turns match the real campus
- Check the app on Android, iPhone and a laptop
- Check light and dark mode, and 2D and 3D view
- Ask 5 to 10 people to find a place with it and note any confusion

## Known limitations

- Paths and building shapes were traced by eye from satellite screenshots, so some may be off. Fix them in `js/data.js` after a walk.
- Heights are estimates and only for appearance.
- Navigation is outdoors only. There is no live GPS position yet.
- Directions use left and right turns because the screenshot's north direction is not known.

## Ideas for future work

- Real GPS coordinates and a blue "you are here" dot
- Surveyed accessibility information (step-free routes)
- Offline mode as an installable app (PWA)
- An admin page to edit places and paths without touching code
