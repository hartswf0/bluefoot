# Between the Banks

[Open the film](https://hartswf0.github.io/bluefoot/smokies/banks.html) · [Fly the line](https://hartswf0.github.io/bluefoot/smokies/ride.html?view=flight&speed=32&play) · [Earlier study and sources](../long-rise.md)

The 147-second edit moves between three clocks. Regional flights cover the full line outside C.2, interrupted by local portraits. Aerial tracking and four chair shots cover the 385 m study. After a cut back from Townsend, the flood runs at varying rates. The last seven seconds compare two stills taken at 41.02 simulation seconds with the same camera. Each scenario uses the same assumed 50% reduction in scour at both approaches.

## From a frame to a location

- The film chapter links seek through the same movie. The action beside the camera selector opens a live scene paused for inspection. Use the return link to resume at the film time. This restores the source location or event time. Traffic starts a fresh simulation and editorial camera moves do not transfer.
- The public player uses segmented HD where supported, with a smaller progressive MP4 on data saver or playback failure. The cut list drives the film and the transfer table. Bike station samples come from the 0.1 s population step. The flight cursor represents grid station, with distance labels converted against the 14.84 mi planning length.
- The longitudinal plot at the flood crest uses the local water surface and deck heights. Its horizontal axis is station and its vertical range is exaggerated for legibility. The readout integrates horizontal inundation on the intact line. The dashed guides in the next shot mark the original bed at two offsets. The percentage tracks the jammed east support's modeled loss relative to its trigger. The displayed 36.15 s is the model's first threshold crossing, not the physical time to failure on the actual river.

## Reference checks and constraints

The [Maryville plan](https://maps.knoxplanning.org/assets/mobility/projects/resources/Maryville.pdf) and [greenway plan](https://knoxblounttrail.org/wp-content/uploads/2017/05/MTT-greenway-plan-for-web.pdf) establish planning context. See [source inventory](../../../Sources.json), [drive observations](../../../Drives.md) and [footprint method](../buildings.md). Additional muted storyboard samples included [the road against the cut](https://www.youtube.com/watch?v=AteJ2UfJyGI), [the divided approach](https://www.youtube.com/watch?v=iCyU4twmuB8), [the river](https://www.youtube.com/watch?v=Td_LFYKFNLg) and [bridge context](https://www.youtube.com/watch?v=K2UeTY8wmE4). These small previews helped compare massing, tree density and road exposure. They cannot verify sign locations, individual plants, a structure inventory or hydraulic conditions. No video samples or audio from those sources appear in the movie.

The regional mesh uses USGS 3DEP and Mapzen Terrain Tiles with USDA NAIP imagery. Its local grid is sampled at 25 m and drawn at 50 m, with a second coarser surrounding grid. Station zero is the western end of the project line. Horizontal coordinates use EPSG 26917 offsets (X = easting − 240000, Z = 3960000 − northing). Only the flight scales relief by 1.65. The foreground route marking stays visible through hills as a map overlay. The wheel and flood scenes keep the original scale.

A building footprint intersects the proposed line at 9+670. The steep reach near 18+058 needs a field check. The 4.09% maximum on the modeled chair line applies only to the C.2 study. The local [assessment parcel screen](../../../span/fit.svg) cannot establish rights or working room. The flood and erosion relationships are illustrative. No survey, calibrated hydraulic or geotechnical model, accessibility certification or structural approval is implied. The [field book](../../../Crew-Book.pdf) and original downloadable model files are earlier work.

## Rebuild

Use an empty working directory, Node, Python 3 with NumPy, SciPy, Pillow and Playwright, Chromium with WebGL, and FFmpeg with libx264. Point D at this source directory. Set CHROME to a compatible Chromium executable for Linux software rendering if needed. The bundled flight assets and fonts are sufficient to render the film. Use the following sequence in Bash.

```sh
export D=/path/to/bluefoot/smokies/ride/production/second
export PYTHONDONTWRITEBYTECODE=1
for scene in air road chair flood; do python "$D/capture.py" "$scene" test; done
python "$D/picture.py" proof
for scene in air road chair flood; do python "$D/capture.py" "$scene"; done
python "$D/foley.py"
python "$D/guide.py"
python "$D/picture.py"
python "$D/picture.py" finish
bash "$D/web.sh"
cp frames/12-120.jpg "$D/../../../banks.jpg"
node "$D/../../../span/test.cjs"
node "$D/../../test.cjs"
node "$D/../through.cjs"
```

Optional terrain refresh uses GDAL Python bindings. Extract the GIS TIFFs into geo. Run ../horizon.py with arguments ridge and geo to populate local Terrarium tiles at zoom 11, then run relief.py. The wider NAIP background is fetched if bg.jpg is absent. Remote imagery can change. Preserve the committed flight.bin and flight.jpg to reproduce this version. Browser and GPU changes can affect pixels.

## Review record

A fresh reviewer inspected draft frames, the ground references, the wheelchair push cycle and adjacent frames of the flying and riverside shots. The second pass connected the return to mile 12.45, increased small caption sizes, added a live water profile, retained the cutaway label, changed its lighting and strengthened tire contact. In the live model the camera clears a tree near 19+642 and footprint markers sample the rendered ground. A pause and return test crosses both interfaces at 20+008. Only browser emulation was used for the phone layout.

Remaining limits include stylized people, procedural crowns, inferred façades and relatively sparse understory. River optics, debris and settlement are visual approximations. The sound is synthesized from movement, surface and event cues. No site recordings were used.
