# How the homes are generated

The demo shows 157,000 homes that do not exist. They hang on lines that fail the way real ones are reported to, for the whole of 2026. This page says what the model does, and which of its numbers are published and which are ours.

`npm run data` makes everything again: same names and dates, same result. The code is `lib/grid.ts` (lines and homes), `lib/neighbourhood.ts` (which ones stand where), `lib/calibration.ts` (the numbers) and `scripts/data/build.ts`.

## From a place to a home

1. **Lines.** A place gets the feeders the regulator lists for it, with their real bands. Where that is fewer than usual for its kind, the rest are drawn from the bands of the feeders around it. The real name of a feeder is never tied to a generated line.
2. **Level.** Each line gets its usual hours of light from its band, its region, its local government and luck. Some lines fall far short of their band.
3. **A day.** The level moves with the month and from day to day. On a good day there are a few cuts, most of them in the evening. On a poor day it is dark with one to three turns of light, and the turns rotate between lines.
4. **Breakdowns.** A burnt transformer takes a line out for up to eight days, more often in the rains.
5. **The national grid.** It fails on the five days it failed in 2026, for nearly everybody at once.
6. **Homes.** Each home shows the outages of its line, and its own troubles: a tripped switch, an empty prepaid meter, hours that were lost while the internet was down. Some joined during the year. A few have a generator or an inverter, and a few send invented hours.

The hours then go through the same rules that serve real meters (`lib/figure.ts`). Nothing in the figures is typed in.

## The numbers

| What | Set to | Where from |
|---|---|---|
| Promise of each band | A 20, B 16, C 12, D 8, E 4 hours | [NERC](research/bands-and-tariffs.md) |
| Hours of an ordinary line | A 21.9, B 15.2, C 11.8, D 9.2, E 7.4 | set so that the lines that fall short pull the averages down to those of the Lagos regulator for May to November 2026: A 20.7, B 14.0, C 10.9, D 8.5, E 6.8 ([source](research/supply-in-nigeria.md#2-bands-the-promise-and-what-was-delivered)) |
| Lines far below their band | 14% of Band A to 20% of Band E, at 15 to 60% of the promise | ours, after the ten worst Band A feeders of each Lagos company |
| Outside Lagos | 0.92 of the Lagos level | **ours.** No hours are published there; the research only says Lagos is likely better served |
| Months | 0.94 to 1.09 | energy on the grid, January to November 2026, NERC. December is set to 1, **ours** |
| Grid failures | 23 and 27 January, 19 October, 16 and 17 December 2026 | NERC and the press ([source](research/supply-in-nigeria.md#5-grid-collapses-and-disturbances-2024-to-2026)) |
| Hours until the light was back | 9 after a total failure, 4 after a partial one, half to 1.4 times that per line | **ours**; not published for 2026, and 6.6 to 23.5 hours in 2024 |
| Cuts cluster in the evening | twice as often at 18:00 to 21:00 as at night | **ours.** No measured source |
| Breakdowns | 3 to 13% of lines in a month, 10 to 190 hours | **ours** |
| Homes per state | by the number of people with electricity | national surveys and population projections |
| Generator, inverter, invented | 2%, 1.2%, 0.8% of homes | **ours**, so that the rules have something to catch |

## How good the rules are on it

For generated homes the truth is known. `npm run data:check` takes every ninth local government and compares:

- averaging all meters as they come is 0.42 hours a day too high on average, up to 1.7;
- after the rules the error is usually 0.04 hours, and 0.9 at worst;
- of 15,727 homes, all 145 invented meters, 199 of 200 inverters and 253 of 313 generators were caught, and 192 of 15,069 honest homes were left out by mistake.

This shows that the rules do what they should on this model. It does not show that real homes behave like the model. They will be messier: lines switched over to another feeder, half a street on one phase, people who unplug the meter at night.

## Why every page says so

Real companies and real places stand next to these hours. A screenshot without that line could be taken for a measurement of a named company. So the line stays on every page of the demo, and search engines are asked not to list its place and company pages.
