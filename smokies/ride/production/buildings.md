# Structures along the regional ride

The orange lines trace mapped footprints within six metres of the proposed
centerline. Raised flags indicate the same review sites. The camera can pass
through a flagged site so a reviewer can see where the lines conflict.
**Check 9+666 to 9+674 first.** The proposal intersects a mapped footprint
there. Resolve the footprint and its use on site before relying on that line.
The six-metre screen is a visualization choice. Property rights, regulatory
setbacks, occupied status, elevations and access remain unverified.

## Review intervals

Stations are metres along the regional proposal, sampled at two metres. Each
interval spans the segments within one metre of the closest plan distance to
that footprint. Values show numerical model distances only. The source and
concept line have much larger uncertainties than the displayed precision.

| From | Through | Minimum centerline distance (m) |
|---:|---:|---:|
| 0+130 | 0+158 | 3.59 |
| 0+166 | 0+178 | 2.26 |
| 0+318 | 0+328 | 1.16 |
| 1+582 | 1+594 | 2.42 |
| 3+708 | 3+730 | 5.86 |
| 3+918 | 3+936 | 1.81 |
| 5+512 | 5+550 | 4.35 |
| 6+152 | 6+160 | 4.36 |
| 8+368 | 8+388 | 2.17 |
| 9+666 | 9+674 | 0.00 |
| 13+102 | 13+110 | 0.46 |
| 15+962 | 15+986 | 5.79 |

## Source and changes

[USA Structures](https://www.arcgis.com/home/item.html?id=0ec8512ad21e4bb987d7e848d14e7e24)
by Oak Ridge National Laboratory and the FEMA Geospatial Response Office,
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The modified footprint layer in buildings.json retains this attribution.
The [query service](https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0)
returned 3,459 records across 24 overlapping windows, counting repeats.
The generator removed duplicate geometries and attributes, requested NAD83
UTM 17N (EPSG 26917), stored X = easting − 240000 and Z = 3960000 − northing
in metres, rounded coordinates to centimetres, normalized solid winding and
removed closing vertices. This is a selective dataset. It screens first-ring
vertices within 197 m of route samples and drops 16 complex, invalid or
out-of-size records plus two overlaps above 0.5 m². None of the 16 first
rings approached the regional line closer than 9.32 m. The modeled road
buffer removed zero additional records.

The 1,191 solid footprints are at least 7.03 m from the tested centerlines
including the shifted approach and C.2 line. The other 12 are shown as
review outlines. Roof pitches, one or two floors, wall finishes, openings,
foundation depth and placement against the regional terrain are artistic
assumptions. Concealed services, overhangs, driveways, fences and unrecorded
structures may change the available space. Use the layer for reconnaissance.

## Regeneration

With Python 3, GDAL Python bindings, NumPy, SciPy and curl installed, run
`python3 production/buildings.py /tmp/bluefoot-structures` from the ride
directory. Keep ground.json, variant.json and ../span/plan.json together.
Use a new cache directory to refresh the live source. The service can change.
The shipped buildings.json is the reproducible snapshot. Its SHA-256 is
`97d3cf3383922a04b89bc737132dc855062196baabd42f8b4aab45467c498b90`.

A Node geometry pass with the regional DEM generated all 1,203 rings across
590 tile buckets. Buffer positions and normals were finite, index references
were in bounds and every ring vertex fell within a tree exclusion box.
These checks cover the rendered representation only.
