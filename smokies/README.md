# Where the River Turns

[Open the Blue Foot Smokies report](https://hartswf0.github.io/bluefoot/smokies/) · [Route atlas](https://hartswf0.github.io/bluefoot/smokies/atlas.html) · [Terrain](https://hartswf0.github.io/bluefoot/smokies/terrain.html) · [Ride](https://hartswf0.github.io/bluefoot/smokies/ride.html)

The report connects the mapped 14.84-mile greenway proposal to a 780 m visualization at Walland Gap. Maryville, Walland and Townsend are the geographic connection to the [Volholla prototype](https://hartswf0.github.io/vol-air/). No lodging parcel or greenway access is assumed.

## Use

- Choose a review stop, then open the full route atlas or inspect the historical ground in Path Scope. G11 also links directly to the illustrative ride. Use the browser back button to return.
- The atlas takes miles along the mapped line in `?mile=12.34`. Terrain takes UTM grid metres in `?station=15988`. The ride accepts stations 19320 to 20100. Try `ride.html?station=19602&view=eyes`.
- The WebGL viewers need a current browser. The 24 s MP4 is a web encode with stereo sound effects. See [the crew book](Crew-Book.pdf) and [the route study](Smokies-Route-Study.pdf) for static alternatives.
- The original technical package includes 2015 terrain, the field register, 3D exchange formats, a Blender scene, the standalone terrain viewer and the procedural ride source. See HOW-TO.txt in the studio package. For page integration the atlas and terrain data are split into ordered scripts in data/. Keep these beside the HTML.

## Downloads

Use the Files section on the live page. Each ZIP is assembled on demand and checked against the SHA-256 value in [packages.json](packages.json). If working from a repository checkout, run the following in this directory with Python 3 to reconstruct both ZIPs offline.

```sh
python3 assemble.py
```

To test the site locally, run `python3 -m http.server 8000` at the repository root and open http://localhost:8000/smokies/. No build or external API key is required.

## Interpretation

The geographic line, 2015 ground, highway axis and river axis come from [source datasets](Sources.json). Relief in the overview uses USGS 1/3 arc-second elevation data resampled on a 10 m grid. The profile summarizes R01 GroundTrace at 960 positions. Stationing uses NAD83 / UTM 17N metres and heights use NAVD88. The model interprets Figure 68 from the corridor design study. [Drive references](Drives.md) inform the reconstruction.

The illustrated deck, roadway section, individual signs, trees and conditions are conceptual. This package supports planning and field scoping only. It establishes no right of entry or construction authority.
