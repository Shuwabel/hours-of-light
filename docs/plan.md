# Plan

The goal: somebody about to move can search any area in Nigeria and see how many hours of light it really gets against the band it is billed for, backed by readings from residents.

| Milestone | State |
|---|---|
| 1. Research, every fact with a source and a date | done, [docs/research](research/README.md) |
| 2. Places: states, local governments, companies, towns, areas, estates, with search | done; estates are thin (about 350) |
| 3. Rules that turn meters into an area's hours, and say how sure they are | done, tested against generated homes whose truth is known |
| 4. Accounts, one home and meter per account, readings rolled up into figures | done, tested with a simulated meter |
| 5. A generated year of homes, set by published numbers | done, 157,000 homes |
| 6. Map, place pages, comparison, companies, method, privacy | done |
| 7. Checks: tests, speed, phone and computer, security, a fresh copy | done |
| 8. New name, one day under one clock, light now, reports, company ranking, complaint letter | done |

## Next

1. **Try a real meter.** A Shelly EM Gen3 in one house for two weeks: does it leave out minutes without power, and how does it record the minute of a restart? Everything about real readings rests on that.
2. **A small pilot** before opening sign-up: ten to twenty homes in one neighbourhood on at least three lines. Compare what the rules say with what the residents write down.
3. **The legal work** in [running.md](running.md), before the first stranger signs up.
4. **More estates.** OpenStreetMap is the place to add them; a drive among residents would help more than any import.
5. **Hours outside Lagos.** Ask the state regulators for theirs. Until then the generated level there is an estimate.
6. **Growing past a few thousand homes:** keep each home's summary, and work out again only the local governments where something changed.
7. **Invitations.** While areas are small, let people in by invitation: it is the one real brake on invented homes.
8. **A new recovery code in Settings.** Somebody whose connection broke while the account was made has never seen the first one.
9. **Yearly care.** Bands move every month, prices with each order, and states keep taking over their markets. `data/feeders.csv`, `tariffs.json` and `discos.json` carry their months.
