# The High Water Line

[Open BR10](https://hartswf0.github.io/bluefoot/smokies/20039.html) · [Film](https://hartswf0.github.io/bluefoot/smokies/highwater.mp4) · [Footprint audit](check.md) · [Study sections](sections.csv)

The field register places proposed bridge BR10 at 20+038.395 in a low spot. The design envelope runs from 19+945 through 20+176 along the Maryville to Townsend proposal. The three new alignments tie into the previous study at both ends. This is a visual scenario for comparing vulnerabilities. It cannot identify a maximum flood, predict when a structure will fail, establish access or support construction.

## A field review in five minutes

1. Ride [A](https://hartswf0.github.io/bluefoot/smokies/20039.html?path=A&ride=1), [B](https://hartswf0.github.io/bluefoot/smokies/20039.html?path=B&ride=1) or [C](https://hartswf0.github.io/bluefoot/smokies/20039.html?path=C&ride=1). At 17 seconds pause and switch designs. View from the saddle, follow the cyclist or look down. Ride time advances along the source station axis at 5.5 grid m/s.
2. Select Flood. Use Storm to compare the same moment with and without timber, and with the reference crest or two larger crests. Select Bank to see continuous water. The film hides the water during the cutaway. The water is still rising or receding in the model.
3. Check the low crossing seats at 20+033 and 20+045, the trestle support at 20+038 and the clear span east support at 20+057. The model leaves a gap where the original proposal mapped a crossing. Test the drainage and debris route on site. The rendered snag is assumed.
4. Inspect ramps. Maximum absolute change over a one-metre station step divided by horizontal distance is 3.0% for A, 5.4% for B and 7.2% for C. Check the high western ramps before pursuing either elevated alignment. B and C move the tightest plan margin toward 20+150.
5. Reconcile ground, drainage, ownership, right-of-way, access, buried utilities, highway fill and channel limits with the owner agencies and a field survey. Establish foundation materials, present bed, flood histories, hydraulic response, afflux, debris routes and structural details before assessing the options. No ADA or safety performance is implied.

## Evidence and assumptions

The map, 46 cap allowances, unsimplified county polygon test, nearby road and building distances and data credits are in [check.md](check.md). Coordinates in the CSV are EPSG:26917 metres. The scene uses X = E − 245000, Y = elevation NAVD88, Z = 3954700 − N. A local 1 m crop of the 2015 USGS 3DEP raster blends to the wider scene. Surface preparation, road section and heights outside the crop, rails, heights of supports, trees and signs are illustrative. See [source list](../Sources.json).

FEMA 47009C_2274 is one cross section at 293.8272 m NAVD88. Its intersection with each option differs slightly. The three intact surfaces are 2.96 m below, 0.77 m above and 1.62 m above that reference respectively. This comparison does not address the underside or the lower approaches. Read the [NFHL layer](https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/16) and [FHWA HEC-23](https://www.fhwa.dot.gov/engineering/hydraulics/pubs/09111/09111.pdf) for context on the evidence and scour mechanisms.

The deliberately extreme default adds 3 m to that reference. The other test adds 1.5 m. Neither is a designated return period or a bound on water levels. A local inclined sheet with 0.00425 slope rises from 287.07 m at the study point, peaking from film seconds 26 to 32. The 3.5 m/s texture and drift motion, 8.2 m trunk, snag, impingement and jam are authored. No floodplain connectivity, conservation, blockage hydraulics, channel migration or soil transport is solved.

In model.js the assumed loss index integrates normalized stage excess over 289.4 m times current, a wood factor and a per-option coefficient every 0.05 screen seconds. The wood factor ranges from 0.64 to 1.54. X and A assume a snag. B assumes a rack on a pile. C assumes an unobstructed pass on the river side. Release begins at the selected loss threshold. Soil is displaced with a localized mask and the affected pieces rotate around retained ends. Only the selected mechanisms can occur. The index is an animation control. The differing jam, coefficient and threshold assumptions can change the outcome and are not evidence of comparative reliability.

## Reproduce

Serve the repo root with Python's HTTP server on port 8000. The study uses local assets only. From smokies/surge run `node test.cjs` for all 24 simulations and `node sections.cjs` to regenerate all 928 station rows. See check.md to reproduce the offsets and assessment test. Run `python3 map.py ../ride` to rebuild the map, and `python3 ground.py /path/to/3DEP_corridor_6.tif` to rebuild br10.json from R01.

For the edited film run capture.py, soundtrack.py and grade.py in that order from this directory with Python 3, Playwright Chromium, NumPy, SciPy, and FFmpeg with drawtext, curves and libx264. Use a fresh rushes directory when changing geometry. edl.json lists design, in and out times and output duration in seconds. The edited film uses the default crest, sound effects and time compression. A subsequent viewer refinement closes the end posts on bridge rails. Fresh renders include those posts.
