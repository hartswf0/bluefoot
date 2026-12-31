# Walland Gap · Map fit review

**The adjusted deck, all 43 anchor caps and the two study approaches fall within the same county assessment polygon. Public right-of-way remains unverified.** This review tests the placement of conceptual geometry against the mapped polygon. It cannot establish a boundary on the ground.

At grid station 19+757.316, the original center falls about 1.9 m inside an adjoining assessment polygon. The 7.4 m plan shift places the adjusted center about 5.5 m inside the polygon that also contains the two approaches. At that section, the modeled deck edge toward the river has about 3.7 m of map separation. The narrowest separation along the crossing occurs elsewhere.

| Element tested | Grid stations | Minimum plan separation from mapped boundary | Approximate location |
|---|---|---:|---|
| Paved approach from Maryville | 19+320 to 19+606 | 4.3 m | 19+320 |
| 3.52 m wide deck surface | 19+606 to 19+942 | 2.1 m | 19+737 |
| 43 landward saddle caps | Every 8 m over the deck span | 6.2 m | 19+734 |
| Paved approach toward Townsend | 19+942 to 20+100 | 1.7 m | 20+038 |

Distances are differences in the digital model. The decimal place describes the calculation. Survey and mapping uncertainties could materially change these results.

## Method

On 30 December 2026, the review used the original polygon rings from [Blount County assessment mapping](https://www.arcgis.com/home/item.html?id=10c32044f30448429f04e54c1f9c1441), before line clipping and simplification. Only geometry was used. The source query covered longitude −83.824 to −83.810 and latitude 35.699 to 35.708. Rings were evaluated in NAD83 UTM zone 17N, with holes retained. The scene uses east offset from 245000 and south offset from northing 3954700.

An independent calculation reconstructed the plan shifts in variant.json on the one-metre station sequence in gap.json. The test connected both modeled edges at each integer station into continuous polygons, with a 1.72 m half-width for paved approaches and 1.76 m for the elevated surface. Containment and nearest-boundary distances were computed on the resulting polygons using GDAL/GEOS. Elevation changes do not change these horizontal tests.

The calculation repeated the bank search in cantilever.js using the scene terrain and modeled water reference. All 43 bents took the initial 2.6 m landward setback. The plan test used 2.07 m by 1.03 m saddle cap rectangles. It excludes buried works, projecting hardware, rail details, construction access and any temporary disturbance.

## Independent coverage check

The older [Tennessee county parcel layer for Blount](https://services.arcgis.com/rD2ylXRs80UroD90/arcgis/rest/services/TN_County_Parcel_Map/FeatureServer/79), last edited in November 2023, returned no intersecting assessment polygon for the adjusted deck, approaches or caps in the same query window. The two sources differ in coverage. A blank area on that layer cannot be interpreted as public land or proof of a right-of-way. The table uses the newer local county layer only.

## Limits

County assessment mapping does not establish ownership, the limits of a public highway estate, easements, riparian rights or permission to build. The tested separation has no regulatory or engineering status. Obtain recorded right-of-way plans, deeds and easements, confirm parcel and channel boundaries with a surveyor, and review temporary as well as permanent use with the responsible agencies and rights holders. This horizontal comparison does not assess ground capacity, flood elevations, hydraulic impacts, scour or structural adequacy.

## Revision checked

- gap.json · 5a2fd1eafcb747ce92847b2a0859c6d43b1b3f8d406b9c2993a5ccf4ed0600ea
- variant.json · 778cc6328a0494e428c427e643889f30ff4a3ab177e380c6666e20253f7c68de
- cantilever.js · e694aa3fcd8a1555d6df98a8e1e3783d95edc30b604b39a5289f2166d3e1d256
