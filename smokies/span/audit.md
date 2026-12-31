# C · Grade and footprint audit

**The revised concept stays below 5% on the 385 measured intervals between 19+840 and 20+225.** Its deck, a continuous protection allowance and two wider bearing aprons fit inside one Blount County assessment polygon in the December 2026 mapping. The smallest modeled allowance to a parcel line is about 1.60 m near 20+151. That gap could be consumed by survey discrepancies or by work outside the modeled envelope. The assessment polygon cannot establish the right to build.

## What changed

The previous comparison began at 19+945 and ended at 20+176. The new west ramp starts 105 station metres earlier, meeting the previously adjusted Walland Gap deck at 292.7622 m. The east ramp continues 49 station metres farther and meets the prior study surface at 291.394 m. The truss follows the original C chord between 20+021 and 20+057. Its actual horizontal length is 34.88 m. Its modeled walking surface rises from the earlier 295.45 m to 297.72 m.

| Line along the revised deck | Steepest uphill toward Townsend | Steepest downhill toward Townsend |
|---|---:|---:|
| Center | 3.17% | 4.02% |
| Wheelchair center, 0.45 m toward US 321 | 3.19% | 4.09% |
| Landward edge, 2.20 m from center | 3.25% | 4.37% |
| Riverward edge, 2.20 m from center | 3.28% | 4.13% |

The starting and ending elevations and tangent grades come from neighboring model sections. The profile uses parabolic transitions over 20 m and 12 m on the west ramp and 10 m at both ends of the east ramp. Their lengths are measured horizontally along the new axis. The middle span is level. The west ramp has a shallow low point near 19+850 and the east ramp near 20+223. Check drainage, ponding and ice at both.

The [section register](profile.csv) gives the signed grade from each row to the next. Grade is 100 times elevation change divided by horizontal distance. Projected horizontal length is 385.49 m. A one-metre increase in original station can represent a different distance along a shifted or curved section. The 385 grade checks use the actual distance of each segment. For each segment the script also minimizes the squared horizontal step over the full range of constant lateral offsets from −2.20 to +2.20 m. That checks the maximum grade between the sample lines, including locations inside the deck. The maximum is 4.3735% on the landward edge from 20+151 to 20+152.

This is a check of modeled longitudinal slopes for the study reach only. Cross slope, joints, clear widths, passing areas, running surfaces, approach connections, edge protection, fatigue, maintenance and legal accessibility need separate evaluation. The rendered wheelchair motion cannot demonstrate real travel effort.

## Plan checks

| Swept envelope | Width | Nearest assessment line | Nearest road centerline | Nearest mapped structure |
|---|---:|---:|---:|---:|
| Deck | 4.40 m | 2.61 m | 14.65 m | 86.88 m |
| Protection along the reach, including round ends | 6.40 m nominal | 1.60 m | 13.64 m | 85.87 m |
| West bearing apron at 20+021 | 8 m by 12 m | 7.55 m | 12.90 m | 125.20 m |
| East bearing apron at 20+057 | 8 m by 12 m | 7.01 m | 12.94 m | 152.20 m |
| Combined | Varies | 1.60 m | 12.90 m | 85.87 m |

Projected coordinates are NAD83 / UTM zone 17N (EPSG:26917). Heights are NAVD88 metres. The [viewer alignment](plan.json) records original station, easting minus 245000, height, and 3954700 minus northing. The script uses the same central-difference normals as the viewer with one-sided end normals. The 3.20 m continuous protection allowance on each side is tested both with swept sections and a round-ended 3.21 m buffer. The extra centimetre conservatively covers the polygonal approximation of curved arcs. At the truss bearings the test includes rectangular aprons oriented to both the adjacent deck and the truss, plus a swept protection strip between stations six metres either side. These dimensions define screening envelopes for the model. A design engineer must establish actual foundation, filter, armor and tie-in requirements.

The combined shape is contained in the assessment polygon covering the original C starting point. It has no intersection with any other polygon returned by the query. Unsimplified county rings including holes are used. Road centerlines do not locate shoulder or highway property limits. Confirm recorded right-of-way, survey control, title, easements, temporary access, utilities, trees, channel boundaries, off-site disturbance and construction limits. The check excludes work outside the stated allowances, equipment routes, staging and post-failure debris.

## Ground and flood evidence

* The archived 2015 USGS 3DEP raster gives about 288.13 m at the west connection, 290.70 m at the west bearing and 290.99 m at the east bearing. The west connection meets another elevated segment.
* Near the east end, preserving the prior surface requires a cut. Bare earth exceeds the proposed surface between 20+206 and 20+225 by as much as 0.66 m at 20+224. The screen samples ground every 0.2 m across each width. Investigate cover, drainage and support and verify elevations in the field.
* The revised line meets [FEMA flood elevation line 47009C_2274](https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/16) at 20+036.465. The modeled surface is 3.89 m above the 293.8272 m reference at that point. A comparison at one point gives no clearance to the underside, no hydraulic certification and no assurance that the approaches remain dry. Flood simulations and scour resistance in this viewer are hypothetical.

## Reproduce

From the directory containing [profile.py](profile.py), run the following command with Python 3, NumPy, GDAL/OGR with GEOS and curl. The script expects the original ride and surge folders to remain siblings. It writes plan.json and profile.csv next to the script. Omit the DEM option to reproduce the profile and plan checks alone.

```sh
python3 profile.py ../ride --dem /path/to/Full-route-R01/Context/3DEP_corridor_6.tif
```

For the exact parcel snapshot, use the optional `--county` argument with the raw [Blount County query](https://www.arcgis.com/home/item.html?id=10c32044f30448429f04e54c1f9c1441) response. The 46-feature response used here has SHA-256 `6b83033920b37175b4b54baa118fc3b04a7943771f1ff303e01a485baa314fec`. Live mapping may change. See the [prior footprint review](../surge/check.md) for source context and [regional inputs](../Sources.json) for terrain provenance. Road axes are from [Blount County](https://www.arcgis.com/home/item.html?id=48bad49a3b3e4315ae41cd6b9f729108). Cropped, reprojected and rounded [USA Structures](https://www.arcgis.com/home/item.html?id=0ec8512ad21e4bb987d7e848d14e7e24) footprints are from ORNL and the FEMA Geospatial Response Office under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

![Full reach, apron detail and minimum clearance](fit.svg)

## Storm and closure

The [extreme event](../clear-span.html?flood) is a 54 second scenario. The largest crest in this viewer is 296.8272 m at the BR10 origin, 3 m above the reference elevation. It has no assigned probability. The sloping water plane follows the channel tangent at 0.00425 m per metre, with 0.821 m minimum clearance to the **walking surface** along the truss at peak. The underside is lower. Profile intersections, interpolated between adjacent points, give 285.45 m of horizontal centerline under still water. That is 284.40 original station metres. Neither simulated wave crests nor subsequent deck movements are in this calculation.

The profile remains intact in the plot so the comparison stays fixed. The dotted line indicates the current focus or first failure. Time advances on a separate white rail. In the film, the crossing is evacuated before the flood. Assume closure and require inspection even if all four modeled supports hold.

Four checks stand in for west tie, west bearing, east bearing and east tie at stations 19+845, 20+021, 20+057 and 20+217. The film shows a turned-down filter and stone armor in the tested allowances. The west tie continues on bents. The paved east tie has a conceptual supporting slab on buried caps and shafts. The terrain hollows depict hypothetical erosion after installation. Their extents do not define an excavated work area. Only the planned footprint was screened for parcel fit. Filter and rock move with the hollow for illustration. The geometry does not predict stone mobility or structural response.

| Loss reduction assumed at both ends | Debris passes | East jam |
|---|---|---|
| None | East tie releases at 32.90 s | East bearing releases at 28.80 s |
| 50% | No release | East bearing releases at 36.15 s |
| 70% | No release | No release |

All six cases flood the approaches. With one side protected at 50%, at least one support releases in every case. With both sides protected, avoiding release in the jammed model requires more than about 56.71% reduction in the east bearing loss proxy. This break-even value is a sensitivity result. It does not specify a riprap design. No tested reduction is established at this site.

At 0.05 s intervals, the local loss increment is the product of step duration, 0.153, exposure, surge factor, jam factor and the fraction of unmitigated loss. Exposure is local stage above 289.4 m divided by 5.93, clamped between 0 and 1.6. Surge factor varies from 0.54 to 1. Jam factor starts at 0.64 and rises to 1.54 only at the snagged east bearing. At cumulative loss 2.10 the scene releases the support. Rates, durations, the displacement animation and the common cutoff are inherited or adapted narrative assumptions. Neither 36.15 seconds nor 2.10 should be used as a field warning threshold.

Before choosing a countermeasure, obtain a survey and subsurface data, model flow and debris with actual sections, evaluate contraction and local scour, and check lateral loads, uplift, foundations, transitions, filters, gradation, extent, drainage, inspection and repair access. Compare to [FHWA HEC-23 Volume 2](https://www.fhwa.dot.gov/engineering/hydraulics/pubs/09111/09112.pdf). This visualization cannot establish hydraulic survival, compliance or permission to build.

## Checks

Run `node test.cjs` here to check grades, station conversion, braking, elapsed ride time at four update frequencies, reversible flood histories and sensitivity. The ride uses 60 fixed integration steps per simulated second. Simulated travel at the assisted pace takes 264.6 seconds over 385.615 m. Accelerated playback changes presentation time. Manual propulsion includes hill hold and a speed cap. No rider-specific strength or fatigue calibration was made.

The rendered candidate was checked in Chromium phone emulation at 390 × 844 and 844 × 390. An independent frame review found floating armor, a time marker that looked like a location and a jump one station short of the peak grade. The revision ties the filter and rocks to the terrain displacement, separates the indicators and lands at 20+151.1. Browser testing is limited to emulation.
