# The Long Rise

[Watch the 2 min 21 s film](../../rise.mp4) · [Full map](../../ride.html?view=map&play&speed=32) · [Seated rider](../../ride.html?mode=chair&play) · [20+039](../../clear-span.html) · [Flood](../../clear-span.html?flood&play)

The map chapters follow all 23,893.902 station metres in order, except for 19+840 to 20+225 where two flying shots and the seated ride take over. Local portraits are editorial cuts, including a look back at 9+670 and the final tie-in at Townsend. The 3D player runs the whole line without cuts. The film accelerates and condenses the flood after the dry ride.

## How to read the ride

Choose Map in the camera menu. Tap the line or profile to jump. Select Rider, Follow, Above or Look back for 3D. Use chair and Use bike change the current traveler. Drag the view and double-tap to face forward. During the C.2 section, the C.2 link keeps the station when opening the manual chair and flood study. The dedicated study has its own event clock and scenery.

The model uses the [regional TPO line and GIS layers](../../gis/), the Walland Gap shift and the [C.2 station register](../../span/audit.md). Axes are easting minus 240000 m, NAVD88 height and 3960000 m minus northing in NAD83 / UTM zone 17N. The local model is translated 5000 m east and 5300 m south in scene space. Original route reporting miles follow the source geodesic total. The station string, grid distance, sloped wheel travel and geodesic distance differ.

* **Grade** follows the displaced wheel line between station marks. Only C.2 has been regraded to the stated target. C.2 has a maximum modeled running grade of 4.09% on this line and 4.37% at the steeper deck edge. In the regional model the chair line drops about 36% locally near 18+058. That is a terrain and alignment review flag. It is inappropriate to infer an accessible route or existing physical slope from these playback values.
* **Footprints** are described in the [structure register](buildings.md). Orange review outlines preserve conflicts, including an intersection at 9+670. Passing through a flagged area is a camera inspection. No demolition, new access rights or approved path through that area is implied.
* **Traffic** is deterministic and illustrative. The assisted chair follows the same reservation rules as the cyclist with a shorter passing window, 1.48 m/s nominal station speed and 2.46 m/s passing speed. It can follow one slower group for a long time. It keeps the audited line on C.2. The animation uses cumulative 3D distance at the nominal offset. Lateral pass distance, individual strength, crossfall, impact and braking mechanics are unresolved. The C.2 player separately includes propulsion, hill resistance and braking.
* **Flood** uses the scenario clock and loss indices in the [C.2 audit](../../span/audit.md). Both aprons assume 50% loss reduction in the film. Under identical peak water levels, the east seat releases at 36.15 scenario seconds with a jam. When debris passes, no support releases. At peak, 285.45 horizontal metres of the route flood in both cases. The gold dashes mark the initial bed on the cutaway. Inspect sensitivity by changing the assumed protection in the player. No flood probability, structural capacity or hydraulic validation follows from the animation.

## Evidence and visual choices

The [Maryville mobility plan](https://maps.knoxplanning.org/assets/mobility/projects/resources/Maryville.pdf) and [Maryville–Townsend plan](https://knoxblounttrail.org/wp-content/uploads/2017/05/MTT-greenway-plan-for-web.pdf) provide planning context. Geometry is drawn from the project GIS kit, not eye-traced from film. The regional ground is adapted near roads, water and the proposal. Only the detailed study has its local terrain, protection and event model. Forest and built-cover cues derive from NAIP brightness, texture and greenness. Mapzen [terrain tiles](https://registry.opendata.aws/terrain-tiles/) provide the three angular horizon bands and relief outside the orthoimagery. Horizon angles are sampled at 120 m intervals, with no parallax for close hills. TDOT and Census linework constrain highway and hydrography. Signs, roadside finishes, channel width, vegetation, light, people, vehicles and weather are illustrative. [USA Structures by ORNL and FEMA Geospatial Response Office](buildings.md) is adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Sampled muted storyboard frames served as visual references. The [Maryville drive](https://youtu.be/iCyU4twmuB8?t=135) shows open setbacks and broad grass at the highway. The [gorge](https://youtu.be/AteJ2UfJyGI?t=90) and [bend](https://youtu.be/y02DkgqFklU?t=500) show ridge enclosure and intermittent barriers. [Flood footage](https://youtu.be/K2UeTY8wmE4?t=22) and [Peery Mill](https://youtu.be/Td_LFYKFNLg?t=50) informed silt, lodged branches and stream contrast. The film contains original procedural scenes, map renderings and synthetic sound effects.

## Rebuild

Serve the repository root with a static HTTP server. Use a browser with WebGL 2. To regenerate the film, start in a fresh scratch directory with Python 3, Playwright Chromium, Pillow, NumPy, SciPy, GDAL bindings, curl, unzip and FFmpeg with libx264. Set B to the absolute repository root. CHROME may point to an installed Chromium headless shell. Set LPTHREAD to control Mesa software-renderer threads. The app already includes the derived horizon, cover and building snapshots.

```sh
P="$B/smokies/ride/production"
cat "$B"/smokies/gis/Smokies-GIS.zip.* > study.zip
unzip -qo study.zip -d geo
python "$P/capture.py" road
python "$P/capture.py" chair
python "$P/capture.py" flood
python "$P/horizon.py" ridge geo
python "$P/relief.py" ridge geo
python "$P/foley.py"
python "$P/picture.py" The-Long-Rise.mp4
node "$P/through.cjs"
node "$P/../test.cjs"
node "$P/../../span/test.cjs"
```

The terrain script downloads the source tiles if missing and regenerates the two landscape textures in the repository. The relief script writes the web basemap. For a quick preview use the extra argument test on the three capture commands and proof on picture.py. Captures are 1152 × 576 at 20 frames per second. Titles and maps use the 1600 × 800 master canvas. The web copy uses a smaller 864 × 432 encode. Fonts are bundled. Codec, hardware, browser and external data revisions can change pixel results.

## Checks

The full traffic test reached Townsend on both 0.1 s runs with no stationary interval. A bicycle passed 72 times and yielded 35 times. The assisted chair passed twice, yielded once and was overtaken 44 times. The longest interval below its nominal pace by over 0.12 m/s was nearly 2.5 simulated hours. The clearance test uses longitudinal separation and nominal lane offsets. It cannot establish mesh clearance, field safety or accessibility.

A fresh reviewer inspected the first draft including consecutive frames, the seat, map labels and the flood edit. Revisions moved the camera clear of foliage at the crest, restored water and visible moving debris to the replay, marked the original bed, feathered aerial coverage, moved labels away from the titles and clarified the traveler toggle. The regional viewer was exercised with touch emulation in Chromium in portrait and landscape. No field inspection or physical-phone benchmark was performed.
