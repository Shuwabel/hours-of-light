# Hours of Light

How many hours of light does an area in Nigeria really get, and is that what its residents are billed for? Search a state, a local government, a town or an estate, and see its hours of light a day next to the band the electricity company charges for.

In Nigeria, "light" is what people call electricity.

![A map of Nigeria as a window with a pane of glass for each of the 774 local governments, lit by its hours of light](docs/images/map.png)

**[Try it live](https://hours-of-light.vercel.app).** This repository runs as a demo, without a login or a database.

**What is real and what is not.** Places, companies, regulators, feeders, bands, prices and the promised hours are real and sourced. The homes and their hours are generated: nobody publishes hours of supply for the whole country, and no real household is in this repository. So no figure here says anything about a real company or area. [How the homes are generated](docs/generated-data.md).

## What it does

- **Search** over 73,000 places: 36 states and the FCT, 774 local governments, towns, areas, estates and villages. It forgives spelling.
- **Map** of every local government, and of each state: hours a day, or who has light at this moment.
- **Light now**: from the meters of an area. Where there are too few, three people who report the same will do; reports never change the hours.
- **Places around me**, for somebody standing in the street they might move to.
- **A page for each place**: hours of light and how sure that is, each band against its promise, the usual day with its best and worst hours, the year by month, outages, the company, and the feeders the regulator lists there.
- **Compare** up to four places.
- **Companies**: all 32, by how much of the promised light they deliver, with their states, prices and phone numbers.
- **Your own home**: put it on the map, connect a meter, and see light, power and voltage of the day under one clock, two weeks at a glance, your history and what it cost, with an alert on your phone about 20 seconds after the light goes. Its hours then count towards the figure of its area, if you agree.
- **A complaint letter** to your company, written from your own record, when your band is not kept.
- **[The method](https://hours-of-light.vercel.app/method)** in plain words: why ten homes on one line count once, how few homes are too few, and how generators and invented meters are kept out.

![A place page: hours of light, bands against their promise, light now, and the usual day as a window with a pane for each hour](docs/images/place.png)

![Three places side by side, each with its usual day as a window](docs/images/compare.png)

![A home: light, power and voltage of today under one clock, the last 14 days as a window with a pane for each day, outages and cost](docs/images/today.png)

## Run it

Node 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. That is the demo; the home you add stays in your own browser.

With accounts and real readings, on your own computer:

```bash
npm run setup     # writes .env.local with fresh keys
npm run dev       # sign up, add a home; the app shows the meter's name and key
npm run sim -- connect <meter> <key>
npm run sim       # a simulated meter
```

`npm run sim -- light off` and `npm run sim -- internet off` show how an outage is told from a dead internet connection. Before opening sign-up to other people, read [docs/running.md](docs/running.md): Nigerian law asks for some work first.

## Commands

| Command | What it does |
|---|---|
| `npm test`, `npm run typecheck` | 89 tests, and the types |
| `npm run places:fetch`, `npm run places:build` | download the open place data and build `data/areas.json`, `places.csv`, `borders.json` and `feeders.csv` from it |
| `npm run data` | generate a year of homes and work out every figure, under a minute |
| `npm run data:check` | hold the figures against the known truth of the generated homes |
| `npm run hosted` | prepare a hosted Postgres, step by step |

## Find your way

| For | Read |
|---|---|
| how the parts fit together | [docs/architecture.md](docs/architecture.md) |
| the data files, their columns, sources and licences | [data/README.md](data/README.md) |
| how homes are generated | [docs/generated-data.md](docs/generated-data.md) |
| what was looked up, with a source for each fact | [docs/research](docs/research/README.md) |
| what a meter sends | [docs/meter-format.md](docs/meter-format.md) |
| running it for other people | [docs/running.md](docs/running.md) |
| the plan and what is left | [docs/plan.md](docs/plan.md) |
| helping | [CONTRIBUTING.md](CONTRIBUTING.md) |

Built with Next.js 16, React 19, TypeScript and Postgres (or PGlite, a Postgres that runs inside the app). Maps, windows and charts are plain SVG and CSS.

## Not done yet

- No real meter has been tried. The message format follows the documentation of the Shelly EM Gen3 and is tested with a simulated meter.
- Estates are thin: open sources name about 350 in the whole country.
- There is no official figure for hours of supply outside Lagos, so the generated level elsewhere is an estimate.

## Licence

The code is [MIT](LICENSE). The data files keep the licences of their sources: see [data/README.md](data/README.md). The place list comes partly from OpenStreetMap and is under the ODbL.
