# BR10 · The 20+039 property pinch

**All three modeled footprints fit within the same mapped Blount County assessment polygon between 19+945 and 20+176.** That result includes the tie-ins. It does not establish the extent of the highway estate, public access, or permission to build.

Moving inland gives room at BR10 but brings the crossing closer to the road. For B and C, the smallest margin on the reach moves to the common approach near 20+150. Include that approach in any survey.

| Plan envelope | Width | Boundary at 20+039 | Minimum along reach | Nearest road axis | Nearest building |
|---|---:|---:|---:|---:|---:|
| A · Low path | 3.44 m | 1.70 m | 1.70 m near 20+038 | 19.87 m | 93.67 m |
| B · Trestle | 3.60 m | 5.12 m | 3.01 m near 20+150 | 17.21 m | 93.59 m |
| C · Through truss | 4.40 m | 9.48 m | 2.61 m near 20+150 | 14.65 m | 93.20 m |

These are calculated horizontal differences. Decimal places aid replication. Mapping error or changed conditions could consume these margins. A road centerline does not locate the pavement edge, shoulder, ditch or right-of-way line. Structures here are mapped footprints.

## The section that changes the interpretation

The 2015 bare-earth grid shows a depression at the proposed BR10 crossing. At the original registered station 20+038.395 the field register reports 288.564 m. The original modeled pavement was about 290.87 m there. Treating the adapted terrain under the virtual path as the original bed would disguise that elevation difference. The grid alone cannot establish present bed levels, a drainage connection, cover, bearing material or scour depth.

All three axes intersect [FEMA base flood elevation line 47009C_2274](https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/16), 964 ft or 293.8272 m NAVD88. The line crosses each alternative at a different station. Use the local deck level at that crossing. A base flood elevation alone cannot establish a maximum event, water velocity, debris load or failure mode.

| Path | Crossing station | Easting | Northing | Bare-earth range under centerline, 20+021 to 20+057 |
|---|---:|---:|---:|---:|
| A | 20+039.110 | 245344.26 | 3954581.08 | 288.51–290.75 m |
| B | 20+038.195 | 245342.00 | 3954578.30 | 288.63–290.92 m |
| C | 20+036.465 | 245338.89 | 3954574.50 | 288.95–291.12 m |

Coordinates use NAD83 / UTM zone 17N metres. Heights use NAVD88. Bare-earth ranges sample the R01 2015 USGS 3DEP raster at metre stations by bilinear interpolation. Station labels refer to the original alignment. The C chord from 20+021 to 20+057 measures 34.88 m in plan.

## How the check works

The offsets in study.json follow the original one-metre alignment from 19+945 through 20+176. Negative is toward the highway. All options start with zero offset and return to zero by 20+100. A retains the original line. B shifts up to 3.50 m. C moves 7 m at each truss bearing. Intersecting the original perpendicular sections with the straight truss axis gives a maximum inland shift of 8.27 m.

The check connects both edges into continuous polygons and unions the envelopes from the model's three-step normals and central differences. It includes 46 full-width cap boxes, each 2 m long, at the supports modeled in works.js. A has caps at 20+033 and 20+045. B uses 9 m stations from 19+975 to 20+155, then a final support at 20+157. C uses 8 m stations from 19+957 to 20+021, crosses to 20+057, continues every 9 m through 20+156, then ends at 20+157. The last two boxes on C overlap because the final bay is only 1 m long. These boxes conservatively screen the horizontal envelope. The short closing bays need design review. The cap boxes test a plan allowance, not foundation details. The containment check uses the full unsimplified county polygon rings, retaining holes. It tests for intersections against every other polygon returned. No ownership attributes enter the comparison.

The check excludes cuts, fill slopes, buried works, abutment wings outside the stated envelopes, utility relocation, temporary works, laydown areas, access, tree removal and post-failure debris. Verify survey limits and highway rights before evaluating an actual construction footprint. Confirm longitudinal grades, drainage, hydraulic effects, channel change, accessibility, support design and inspection access separately.

## Reproduce

With Python 3, NumPy, GDAL/OGR with GEOS and curl, run the following from the directory containing study.py. Use the actual path to the ride data directory and the extracted R01 raster. Omit the DEM argument to reproduce plan checks alone.

```sh
python3 study.py ../ride --dem /path/to/Full-route-R01/Context/3DEP_corridor_6.tif
```

The script reads gap.json, parcels.json and flood.json. It retrieves geometry from the [county parcel layer](https://www.arcgis.com/home/item.html?id=10c32044f30448429f04e54c1f9c1441). A saved raw query response can be supplied with the --county option. The December 2026 response contained 46 features. Its SHA-256 was `6b83033920b37175b4b54baa118fc3b04a7943771f1ff303e01a485baa314fec`. Live geometry may change. The older statewide assessment layer leaves a coverage gap here. See the original Fit.md for details.

Other inputs include [county road centerlines](https://www.arcgis.com/home/item.html?id=48bad49a3b3e4315ae41cd6b9f729108) and [USA Structures](https://www.arcgis.com/home/item.html?id=0ec8512ad21e4bb987d7e848d14e7e24) by ORNL and FEMA Geospatial Response Office, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The latter were cropped, reprojected, rounded and stripped of attributes in the original viewer.
