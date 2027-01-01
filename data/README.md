# Data

| File | What | Real or generated |
|---|---|---|
| `areas.json` | 37 states (the FCT among them) and 774 local governments: id, name, middle, size, other names | real |
| `places.csv` | 72,000 towns, areas, estates and villages | real |
| `borders.json` | borders of the local governments in two levels of detail | real |
| `discos.json` | 32 distribution companies, the states and local governments they serve, and the regulator of each state | real |
| `feeders.csv` | 3,953 feeders with the band the regulator lists them in, and the places they serve | real |
| `tariffs.json` | prices a kWh by company, band and customer class | real |
| `calibration.json` | published numbers the generator is set by | real |
| `figures.csv`, `figures.json` | the figure of every place and company, and totals | **generated** |
| `check.json` | how far the figures were off in the last `npm run data:check` | generated |

An id is a path: `lagos`, `lagos/eti-osa`, `lagos/eti-osa/ikoyi`.

## places.csv

`id, name, kind, lat, lng, parent, source`

- `kind`: city, town, area, estate or village. The sources call many neighbourhoods villages; inside a large city they are counted as areas.
- `parent`: for an estate, the last part of the id of the area it stands in, when that is known.
- `source`: `osm:` OpenStreetMap (n, w, r and the number), `gn:` GeoNames, `wd:` Wikidata, `nerc` named in a regulator's feeder list and placed near the area its feeder serves.

Names of single buildings and of families' homes are left out. No place was made up. Estates are thin: about 350, most of them in Lagos and Abuja.

## feeders.csv

`company, lga, name, band, month, places`

`lga` is a local government, or a state when it could not be told more closely. `places` lists the ids the feeder serves, by the names in the regulator's list.

## discos.json

`companies`, `states` (which companies and which regulator, since when), `splits` (local governments of the states with more than one company; `confirmed` has a source, `likely` follows from a neighbouring one), `shared` (local governments two companies serve).

## tariffs.json

`naira` a kWh before VAT, by `company`, `band` and `class` (`Non-MD`: homes and small shops; `MD1`, `MD2`: large users), with the order and the month it holds from. A company that came out of another and has no published prices of its own is missing here; the app then shows the other's and says so.

## figures.csv

`id, homes, lines, light, margin, sure, spread, cuts, longest, low, bands, months, profile`

- `light`: hours a day over the last 90 days of 2026. `margin`: how far that may be off, 95 times in 100.
- `spread`: between these hours lies the light of 80% of homes.
- `cuts`: outages a week. `longest`: minutes of the longest one on a usual day. `low`: percent of the time with light under 207 V.
- `bands`: `band:homes:hours:verdict`, separated by spaces. `months`: January to December. `profile`: percent of each hour of the day with light, in steps of 10 below 20 homes and of 5 above.
- A place is missing when fewer than five homes stand behind it, or when its figure and another one together would give away a few homes.
- Ids that begin with `company:` are companies; the empty id is the country.

`npm run data -- --homes 200` also writes single generated homes, hour by hour, to `.data/homes.csv`.

## Licences and credits

| Data | Source | Licence |
|---|---|---|
| borders, names of states and local governments | [geoBoundaries](https://www.geoboundaries.org) NGA ADM2, made from [GRID3 Nigeria](https://grid3.org) | CC BY 4.0 |
| towns, areas, estates, villages | © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors | ODbL 1.0 |
| villages and towns | [GeoNames](https://www.geonames.org) | CC BY 4.0 |
| towns and areas | [Wikidata](https://www.wikidata.org) | CC0 |
| feeders, bands | orders of NERC and the state regulators, collected in [naija-grid](https://doi.org/10.5281/zenodo.23675284) by Olamilekan Busari | CC BY 4.0 |
| prices, companies, regulators | orders and reports of the regulators, linked in each entry | facts, collected here |

`places.csv` is a database derived from OpenStreetMap. Whoever passes on a changed version has to offer it under the ODbL as well. The sources are not responsible for changes made here: names were corrected to the official spelling, double entries joined, and borders simplified.

The generated files are free to use without credit. Please do not present them as measurements.
