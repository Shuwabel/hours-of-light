# Up NEPA

Is there light at home, since when, how much of the day did we have it, and what did it cost? A web app that answers this for one house, and sends an alert to your phone about 20 seconds after the light goes.

"Up NEPA!" is what people in Nigeria shout when the power comes back.

![The home screen: a louvre window with 24 slats, one for each hour, lit for the minutes that had light](docs/images/today.png)

**Live demo: [up-nepa-kappa.vercel.app](https://up-nepa-kappa.vercel.app).** This repository runs as a demo. The house and its readings are made up, there is no login, and what you change stays in your own browser. Press **Cut the light** to see an outage.

```bash
npm install
npm run dev
```

## Reading the window

The home screen is a louvre window. Each slat is an hour of the day, midnight at the top, and it is lit for exactly the minutes that had light. Hours still to come stand open.

## How an outage is told from a dead internet connection

A meter without power cannot say goodbye, so all the app sees is silence. Silence can also mean that the internet dropped.

1. The meter keeps a record of every minute it has power, and checks in every 10 seconds.
2. After 25 seconds of silence the app says "Light is out", and marks it as not confirmed.
3. When the meter returns it sends the minutes the app has missed. **Missing minutes, or a restart, mean a real outage**, with exact times. If every minute is there, only the internet was down: the outage is removed and the app says so.

A server that was itself switched off does not raise a false alarm: silence is counted from when it started looking again.

The rules are in [`lib/checkin.ts`](lib/checkin.ts), the tests in [`tests/checkin.test.ts`](tests/checkin.test.ts), and the message format in [`docs/meter-format.md`](docs/meter-format.md).

## Built with

Next.js 16, React 19, TypeScript, Postgres (or PGlite, a Postgres that runs inside the app), Web Push. The charts and the window are plain HTML, CSS and SVG.

- **The demo** computes its house from a formula, so the same minute always gives the same reading and no database is needed ([`lib/demo.ts`](lib/demo.ts)).
- **The real thing** keeps its readings in Postgres. On a host that sleeps between requests, the database itself looks for a silent meter every 5 seconds and wakes the app only when it finds one ([`lib/hosting.ts`](lib/hosting.ts)).

## Using it for a real house

```bash
npm run setup     # writes .env.local with fresh keys; the login password is in it
npm run dev
npm run sim       # in a second window: a simulated meter
```

`npm run sim -- light off` and `npm run sim -- internet off` try the two cases above. `npm run hosted` prepares a Supabase database for a copy on Vercel, step by step.

The message format was written with the Shelly EM Gen3 in mind. It has been tested with the simulated meter, not yet with a real one.

## Tests

```bash
npm test
```

## Licence

[MIT](LICENSE)
