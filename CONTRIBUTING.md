# Helping

Corrections are as welcome as code: a wrong company for a local government, a band that changed, a name nobody uses.

## Data

- **A missing town, area or estate:** add it to [OpenStreetMap](https://www.openstreetmap.org) with its name. It arrives here with the next `npm run places:fetch` and `npm run places:build`. Please do not edit `data/places.csv` by hand, and never add a place without a source.
- **Companies, regulators, prices:** edit `data/discos.json` or `data/tariffs.json` and put the link and date of an official source in the entry.
- **Facts in `docs/research/`** need a link and a date for each.
- **Generated figures** are never edited by hand. Change the model in `lib/calibration.ts`, run `npm run data` and `npm run data:check`, and say where the new number comes from in `docs/generated-data.md`.

No real household's readings go into this repository, not even your own.

## Code

```bash
npm install
npm run dev
npm test
npm run typecheck
```

- Rules for figures live in `lib/figure.ts` and need a test that shows what changes.
- No new packages without talking about it first.
- Words on the screen are short and plain: "light", not "grid supply". How it looks is written in [docs/design/look.md](docs/design/look.md).
- Both modes have to keep working: the demo without any setting, and the real app after `npm run setup`.

Open an issue before a large change. By contributing you agree that your code is under the MIT licence.

## Security

Found a hole? Please do not open a public issue. Use "Report a vulnerability" under the Security tab of the repository. If that button is not there, open an issue that says only that you found something.
