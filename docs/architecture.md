# How it fits together

```mermaid
flowchart LR
  subgraph home[A home]
    meter[Meter or simulator]
  end
  meter -- "every 10 s" --> checkin["/api/checkin"]
  checkin --> readings[(readings, outages)]
  readings -- "hourly: closeDays" --> days[(meter_days)]
  days -- "hourly: makeFigures" --> figures[(figures)]
  generator["npm run data"] --> csv[data/figures.csv]
  figures -- "MODE=live" --> atlas["atlas()"]
  csv -- "demo" --> atlas
  atlas --> pages[Map, places, compare, companies]
  readings --> mine["/my pages, alerts"]
```

One app, two modes. Without settings it is the demo: figures from a file, and a visitor's own home worked out from their cookie. With `MODE=live` the same pages read from Postgres, with accounts. `lib/mode.ts` is the only place that decides.

## The parts

| Part | Files |
|---|---|
| Places and search | `lib/places.ts`, `lib/search.ts`, `lib/map.ts`; built by `scripts/places/` |
| Companies, prices, feeders | `lib/companies.ts`, `lib/tariffs.ts`, `lib/neighbourhood.ts` |
| From meters to a figure | `lib/figure.ts`: pure functions, used by the generator and the database alike. All limits stand in `RULES` |
| Light now | `lib/now.ts` (the rules, meters and reports), `lib/demo-now.ts` (the same for generated homes), `lib/now-source.ts` chooses |
| Complaint letter | `lib/complaint.ts` |
| Real readings | `lib/checkin.ts` (one check-in), `lib/rollup.ts` (days, figures, clean-up), `lib/tick.ts` (the clock) |
| Generated homes | `lib/grid.ts`, `lib/calibration.ts`, `scripts/data/`; the visitor's own home in `lib/demo.ts` |
| Accounts | `lib/auth.ts`, `lib/accounts.ts`, `lib/session.ts`, `lib/homes.ts`; every change goes through `app/actions.ts` |
| Pages | `app/`, `components/`; wording of figures in `lib/view.ts` |

## Choices

- **Lines, not homes.** Homes on one line share their outages. The rules find the lines from the times of the outages, so nobody has to know which feeder a house is on. Everything about certainty counts lines.
- **Neighbours are the homes of one local government.** That is the group meters are compared in.
- **Files for places, a database for people.** The place list changes a few times a year and belongs to the code. It is read into memory once, in about 0.2 seconds.
- **The map is one picture.** `/map.svg` holds all 774 panes and is kept ready. `/panes.json` comes after it and lets the browser find the pane under a finger. So the page is readable before any script runs.
- **Pages are kept.** A place page is made when it is first asked for and kept for ten minutes. Comparing, searching and everything about one home is made fresh. Light now is asked for by the browser, so a kept page never shows an old answer.
- **No packages beyond** Next.js, React, `pg`, PGlite and `web-push`. Maps and charts are SVG and CSS, passwords use Node's own scrypt.

## What keeps homes private

- Readings never leave `/my`. Public pages read only `figures`.
- A figure needs five homes; a band is held back when it, or the rest of the area without it, would be fewer.
- No two figures may be taken from each other to find a few homes: an area less its estates, a state less its local governments, a company less its places. `publish()` in `lib/rollup.ts` holds the smallest back.
- Hours are whole numbers, the usual day comes in steps of 5 or 10%, counts under ten read "5 to 9", and there are no outage times.
- Light now says on, partly on or out. With five homes it takes two of them to change the word. A share, in steps of 20%, needs 20 homes.
- Figures go up to the start of the week, so a single day never shows.
- Only homes whose owner agreed are summed up by the hour of the day at all. Taking it back deletes those sums, and the next hourly round leaves the home out.
- The position of a home is never asked. Its place is a name from the list. "Places around me" sends a rounded position in the body of a request; it is used once and not kept.

## Limits

- **Size.** When a home joined, left or caught up, and at the start of a week, the hourly round reads a year of days for every home that takes part. 2,000 homes with 200 days each take about 14 seconds on an ordinary computer, so a few thousand are fine. Beyond that, keep each home's summary and only work out the local governments where a day was closed.
- **The embedded database** allows one process. Use a hosted Postgres for more than one copy of the app.
- **Invented homes.** Accounts are not checked against a bill, so somebody with enough of them can bend a small area's figure: three meters that agree on the same invented outages count as a line. And whoever runs four of an area's five homes can learn, week by week and roughly, about the fifth. Opening sign-up by invitation is the answer while areas are small. `/method` says what is caught.
- **Sign-up tells whether an address has an account.** Without sending e-mail this cannot be hidden; ten sign-ups a day from one address is the brake.
- **Reports can be invented.** One browser counts once and one address may send 30 an hour, which slows a liar down and no more. That is why reports only speak where meters cannot, and never touch the hours.
- **Many addresses at once** can still keep an account's password sign-in busy. Whoever is signed in stays so, and the recovery code always works.
