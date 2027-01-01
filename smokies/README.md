# Where the River Turns

**[Between the Banks · 2 min 27 s](https://hartswf0.github.io/bluefoot/smokies/banks.html)** · [Fly all 14.84 miles](https://hartswf0.github.io/bluefoot/smokies/ride.html?view=flight&speed=32&play) · [Film, sources and replay method](ride/production/second/README.md)

**[The Long Rise · 2 min 21 s](rise.mp4)** · [Map and profile](ride.html?view=map&speed=32&play) · [Full wheelchair ride](ride.html?mode=chair&play) · [Evidence, limits and build](ride/production/long-rise.md)

The full 3D ride now crosses C.2. The sub-5% grade target applies only to 19+840 through 20+225. Check the mapped building conflict at 9+670 and the abrupt terrain grade near 18+058 before interpreting the regional alignment.

[BR10 · The High Water Line](https://hartswf0.github.io/bluefoot/smokies/20039.html) compares three new designs at 20+039. [Read the scenario assumptions, footprint audit and reproduction instructions](surge/README.md).

[Open the Blue Foot Smokies report](https://hartswf0.github.io/bluefoot/smokies/) · [Route atlas](https://hartswf0.github.io/bluefoot/smokies/atlas.html) · [Terrain](https://hartswf0.github.io/bluefoot/smokies/terrain.html) · [Ride](https://hartswf0.github.io/bluefoot/smokies/ride.html)

The report connects the mapped 14.84-mile greenway proposal to a 780 m visualization at Walland Gap. Maryville, Walland and Townsend are the geographic connection to the [Volholla prototype](https://hartswf0.github.io/vol-air/). No lodging parcel or greenway access is assumed.

## Ride and inspect

- [The Shared Path](https://hartswf0.github.io/bluefoot/smokies/ride.html) runs from Maryville to Townsend. Choose a review stop in the report, select a place in the viewer or scrub the distance bar. The atlas uses miles in `?mile=12.34`. Terrain and the ride use UTM grid metres in `?station=15988`. Try `ride.html?station=19602&view=eyes`.
- Tap Ride for automatic travel. Drag to look, tap to hide controls and double-tap to reset the view. Speed advances the entire population up to 32×. Find lets you select a cruise pace, jump near a particular traveler or switch to a rider who is passing or yielding. Switching bikes resets your event counts. Seeking repositions nearby traffic if necessary. Replay resets the scene.
- [The Narrow Reach](https://hartswf0.github.io/bluefoot/smokies/gap.html) opens a 52-second directed sequence in the detailed 780 m model. Select another camera to leave the film and follow the rider. Select Film to restart. Sound starts only on request.
- [Site comparison](https://hartswf0.github.io/bluefoot/smokies/gap.html?site=1) shows the road, mapped buildings and assessment lines. Compare with the deck hidden or visible. Gold marks a mapped base flood elevation in the 3D reference view. Read [the footprint review](ride/Fit.md) and [the three section comparisons](ride/Sections.csv).
- The [earlier model](walland.html), 24 s movie, [crew book](Crew-Book.pdf), [route study](Smokies-Route-Study.pdf) and downloadable studio package preserve the earlier design. Their geometry predates the alternative. The current code and data are in [ride](ride/).

## Where to investigate first

At 20+039 on the Townsend approach, the surface sits 2.96 m below FEMA line 47009C_2274. The closest modeled approach to an assessment boundary lies near 20+038. Establish the surveyed boundary and highway rights, access and utility limits here first. Check temporary access as well as the permanent footprint. The Maryville approach at 19+362 is also 1.20 m below its local reference.

Between 19+606 and 19+942 the alternative shifts toward the bank by up to 7.4 m. At 19+757 its surface is 1.04 m above FEMA line 47009C_87, compared with 4.01 m below on the earlier concept. These are point comparisons against [NFHL linework](ride/flood.json), not freeboard, protection or failure estimates. No design flood was simulated. The concept assumes brackets at 8 m intervals and no new in-channel piers. Geotechnical investigation, structural design, survey, debris, scour, channel migration and hydraulic effects on the highway and adjoining land remain open. No construction or access rights are implied.

[The corridor study](https://knoxblounttrail.org/wp-content/uploads/2017/05/master_plan_sec4.pdf#page=23) and [historic estimates](https://knoxblounttrail.org/wp-content/uploads/2017/05/master_plan_app_abcd.pdf#page=11) inform the choice of reach. No segment-level cost or public opposition ranking is available here.

## Reproduce the study

Serve the repository root over HTTP. Playback uses bundled Three.js, WebGL 2 and browser decompression. Within `smokies/ride`, run `python3 make.py` after changing the page template. The bundled JSON is sufficient for playback. The two scenes use different resolutions and local origins. Station is the shared key. The high-detail film restages the opening group locally. Traffic state does not transfer between pages.

The model uses a seeded population of 365, two directions, a 100 ms decision step, following distances and overtaking reservations. Turning and passing rely on route distance and lateral position. Leg, hand and wheel animation uses distance traveled. This is a demonstration of behavior, not a demand forecast or safety model. The regional view simplifies the environment outside the detailed reach. Grade, road crossings, bridges, sign locations and wheelchair accessibility remain unresolved.

From `smokies/ride`, run `node test.cjs 6` to check the full journey. At 4.3, 6 and 7.6 m/s the simulation completed in 5545.1, 4225.8 and 3422.9 simulated seconds with 53/22, 72/35 and 86/41 completed passes/yield entries respectively. The test flags centers simultaneously closer than 2.45 m longitudinally and 0.96 m laterally. It does not test all mesh intersections. Mobile controls were exercised in Chromium touch emulation.

- Regenerate the variant with `python3 screen.py` then `python3 sections.py` using NumPy. Mapped inputs are snapshots. See the source notes in ground.py, parcels.py and flood.py for regeneration with GDAL, SciPy, curl and the R01 package. Building data is from ORNL and FEMA's [USA Structures](https://www.arcgis.com/home/item.html?id=0ec8512ad21e4bb987d7e848d14e7e24), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped, reprojected and rounded. Heights and roofs are illustrative.
- For offline rendering, start the server on port 8000. From `smokies/ride/production` in a clean checkout run `python3 render.py`, `python3 ../mix.py` and `python3 finish.py`. Install Python Playwright with Chromium, NumPy, SciPy, Node and FFmpeg with drawtext and libx264. Capture reuses existing frames and encoding reuses completed shots. Use fresh frames and encode directories after changes. Synthetic stereo ambience and foley use simulation timing. Interactive audio is simplified.

## Downloads

Use the Files section on the live page. Each ZIP is assembled on demand and checked against the SHA-256 value in [packages.json](packages.json). If working from a repository checkout, run the following in this directory with Python 3 to reconstruct both ZIPs offline.

```sh
python3 assemble.py
```

To test the site locally, run `python3 -m http.server 8000` at the repository root and open http://localhost:8000/smokies/. No build or external API key is required.

## Interpretation

The geographic line, 2015 ground, highway axis and river axis come from [source datasets](Sources.json). Relief in the overview uses USGS 1/3 arc-second elevation data resampled on a 10 m grid. The profile summarizes R01 GroundTrace at 960 positions. Stationing uses NAD83 / UTM 17N metres and heights use NAVD88. The model interprets Figure 68 from the corridor design study. [Drive references](Drives.md) inform the reconstruction.

The illustrated deck, roadway section, individual signs, trees and conditions are conceptual. This package supports planning and field scoping only. It establishes no right of entry or construction authority.
