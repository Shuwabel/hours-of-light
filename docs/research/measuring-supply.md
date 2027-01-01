# Measuring supply: what others do, and what Hours of Light should do

Written 2027-01-01. "read" means the day the page or file was opened. "No date" means the page shows none.
"Search summary" means the page was not opened; only a search tool's summary of it was seen. Treat those as unchecked.
Recommendations marked "our choice" rest on judgement, not on a source.

## 1. Reliability indices (IEEE 1366) and Europe

The current edition is IEEE 1366-2022 ([Lawrence Berkeley Lab slides](https://eta-publications.lbl.gov/sites/default/files/2026-12/mn_reliability_ta_workshop_1.pdf), Dec 2026, read 2027-01-01). The standard is paid and its text was **not** read. The definitions below come from a Berkeley Lab appendix that quotes the **2003** edition ([LBNL report](https://www.osti.gov/servlets/purl/941540), Oct 2008, read 2027-01-01).

| Index | Definition | Source |
|---|---|---|
| SAIDI | all customer interruption durations / all customers served | [LBNL](https://www.osti.gov/servlets/purl/941540), 2008, read 2027-01-01 |
| SAIFI | all customers interrupted / all customers served | same, 2008, read 2027-01-01 |
| CAIDI | SAIDI / SAIFI | same, 2008, read 2027-01-01 |
| MAIFI | all customer momentary interruptions / all customers served | same, 2008, read 2027-01-01 |
| ASAI | customer-hours of service available / customer-hours demanded | [US patent 6549880](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6549880), search summary, date not checked, read 2027-01-01 |

- A sustained interruption lasts more than 5 minutes. A momentary one lasts 5 minutes or less ([LBNL](https://www.osti.gov/servlets/purl/941540), 2008, read 2027-01-01).
- Major Event Days (2.5 beta): take the natural log of each day's SAIDI over 5 years, find the mean (alpha) and standard deviation (beta). A day above `exp(alpha + 2.5 beta)` is a Major Event Day. Days with no interruption are left out of the sum ([LBNL](https://www.osti.gov/servlets/purl/941540), 2008, read 2027-01-01). This expects about 2.3 such days a year ([LBNL slides](https://eta-publications.lbl.gov/sites/default/files/2026-12/mn_reliability_ta_workshop_1.pdf), Dec 2026, read 2027-01-01).

### What this leaves out where supply is rationed (our reading of the formulas)

- No index knows how many hours were promised. Nigeria's bands are promises of hours.
- No index knows the time of day. Two hours lost at 3 a.m. counts as two hours lost at 8 p.m.
- SAIFI counts cuts, SAIDI adds minutes. Neither says how long a usual day has light.
- Momentary cuts are kept apart, and voltage is not covered at all.
- Dropping Major Event Days would hide real darkness. Keep them and label them.
- The denominator is the utility's customer list. A volunteer network does not have it. The Accra team therefore defined "subsampled" SAIDI and SAIFI, averaged over their sensors only ([Klugman et al., IPSN](https://web.eecs.umich.edu/~prabal/pubs/papers/klugman21watching.pdf), May 2021, read 2027-01-01).
- Rationing is a large share of Nigerian outages: about 60% load shedding and over 30% forced faults on 37 feeders in one south-western city; planned work is rare ([Energy for Growth Hub memo](https://energyforgrowth.org/wp-content/uploads/2025/02/160-Days-in-the-Dark-Understanding-Electricity-Unreliability-in-Nigeria-1.pdf), Feb 2025, read 2027-01-01).

### Europe, for comparison

Unplanned long interruptions, exceptional events excluded, 2018, minutes per customer a year ([CEER-ECRB 7th Benchmarking Report, table A3](https://ceer.eu/wp-content/uploads/2024/04/7th-Benchmarking-Report-2022.pdf), 2022, read 2027-01-01):

| Germany | Switzerland | Austria | Great Britain | Italy | France | Ukraine |
|---|---|---|---|---|---|---|
| 13.91 | 14.00 | 25.21 | 39.64 | 50.30 | 50.78 | 692.87 |

The whole range in that report is 9 to 4,982 minutes. Most countries count an interruption as long when it passes **3** minutes, not 5 (same report, 2022, read 2027-01-01). So a good European year is under one hour without light. In the Nigerian feeder memo above, feeders averaged about 640 outages and 160 days' worth of blackout a year, ranging from 30 to 300 days (Feb 2025, read 2027-01-01).

## 2. World Bank / ESMAP Multi-Tier Framework

Household electricity ([ESMAP, Beyond Connections, table ES.1](https://www.worldbank.org/content/dam/Worldbank/Topics/Energy%20and%20Extract/Beyond_Connections_Energy_Access_Redefined_Exec_ESMAP_2015.pdf), June 2015, read 2027-01-01):

| Attribute | Tier 1 | Tier 2 | Tier 3 | Tier 4 | Tier 5 |
|---|---|---|---|---|---|
| Hours a day, at least | 4 | 4 | 8 | 16 | 23 |
| Evening hours, at least | 1 | 2 | 3 | 4 | 4 |
| Disruptions a week, at most | not set | not set | not set | 14 | 3, under 2 hours in total |
| Voltage | not set | not set | not set | problems do not stop use of wanted appliances | same |

The voltage test is about appliances working. It gives no volt figure. The summary table does not define which clock hours are "evening".

## 3. Sensor, crowd and satellite projects

### Prayas ESMI, "Watch Your Power" (India)
- Plug-in monitor, voltage every minute, sent over mobile data, stored on the device when offline. No supply means 0 V or 130 V and below. Normal is 205 to 270 V ([Prayas](https://energy.prayaspune.org/how-does-esmi-work), no date, read 2027-01-01).
- About 400 locations by its own site ([search summary](https://watchyourpower.org/index.php), no date, read 2027-01-01); 200 in 17 states in an older article ([WRI](https://www.wri.org/index%2Ephp/insights/how-open-data-can-help-electrify-india-and-world), search summary, date not checked, read 2027-01-01).
- Volunteer hosts. Where one town had several monitors they were put on **different feeders or transformers**. Only the village or area name is published ([Prayas](https://energy.prayaspune.org/how-does-esmi-work), no date, read 2027-01-01). No random sampling method is described.
- What went wrong: monitoring has stopped after nearly ten years, over upkeep of software and devices and changes in rules and mobile technology ([Watch Your Power](https://watchyourpower.org/the_initiative.php), no date, read 2027-01-01). Devices were also lost to mobile provider changes, supply damage and fading volunteer support ([Prayas](https://energy.prayaspune.org/how-does-esmi-work), no date, read 2027-01-01).
- Open data: minute data is offered for download; no licence was found on the pages read ([site](https://watchyourpower.org/the_initiative.php), no date, read 2027-01-01).

### PowerWatch, GridWatch and DumsorWatch (Accra, Ghana)
- 462 plug-in sensors in homes and firms for over a year. 3 sensors at each site, aimed at one transformer. An outage is counted only when **2 or more** sensors report it within **100 seconds** and about **2.4 km**; a lone report is thrown away. Sensors check every 2 minutes and have a battery and accelerometer ([Klugman et al., IPSN](https://web.eecs.umich.edu/~prabal/pubs/papers/klugman21watching.pdf), May 2021, read 2027-01-01).
- Dead sensor or outage: average uptime was 73.6%. Seen unplugs took 2.3% of the time, switched-off sockets 5.2%, unknown causes 18.9%, mostly thought to be participants. Prepaid credit running out and generators also add noise (same paper, May 2021, read 2027-01-01).
- Sampling limit: with 25 sensors under one transformer, about 40% of outages touched only part of it (a single phase or less). So 3 sensors catch many low-voltage outages, not all (same paper, May 2021, read 2027-01-01).
- Found nearly twice as many outages as the utility recorded (same paper, May 2021, read 2027-01-01).
- Earlier paper: 457 sensors across 151 transformers; 3 PowerWatch and 20 DumsorWatch phone app installs per site; participants paid monthly in airtime; many removed the app or unplugged the sensor. DumsorWatch guessed outages from phone charging and other phone sensors ([Klugman et al., COMPASS](https://lab11.eecs.berkeley.edu/content/pubs/klugman19scale.pdf), 2019, read 2027-01-01).
- Open data: Accra, July 2018 to July 2023, 1,300+ GridWatch devices, 2-minute readings, by API key, licence **CC BY-NC 4.0** ([nLine](https://www.nline.io/public-data/gridwatch), updated Nov 2026, read 2027-01-01). Non-commercial terms: do not copy it into an MIT repository.

### Nigeria
- UNDP and the Energy Commission metered 210 homes for a month each and 20 for a year, March 2012 to March 2013, across six zones, every 10 minutes. Daily supply ran from 2 to 24 hours between homes, average 13 ([UNDP end-use study](https://www.undp.org/sites/g/files/zskgke326/files/migration/ng/UNDP_NG_sustaindev_Metering_Campaign.pdf), Sept 2013, read 2027-01-01).
- PeopleSuN surveyed homes in 225 areas of three zones in 2021 (answers, not sensors). Average grid-connected household: 6.6 hours on a typical day. Data files are published with area IDs ([Pelz et al.](https://arxiv.org/pdf/2302.08800), 2023, read 2027-01-01).
- The feeder memo above used 37 feeders' data from one city and left the city unnamed ([memo](https://energyforgrowth.org/wp-content/uploads/2025/02/160-Days-in-the-Dark-Understanding-Electricity-Unreliability-in-Nigeria-1.pdf), Feb 2025, read 2027-01-01).
- A2EI put 500 smart meters on **generators**, not on the grid supply ([A2EI and ZE-Gen report](https://a2ei.org/downloads/publications/A2EI_ZE-Gen_Fossil_Fuel_Generator_Insights_for_Nigeria_2026.pdf), Jan 2026, read 2027-01-01).
- No live, open, crowd-metered grid supply map for Nigeria turned up in these searches. That is not proof there is none.

### Satellites (HREA, VIIRS)
- HREA gives yearly values per settlement for 89 countries. "Reliability" is the share of nights a settlement is clearly brighter than matched empty land. Data covers 2012 to 2019 in this copy, CC BY 4.0 ([Planetary Computer catalogue](https://planetarycomputer.microsoft.com/api/stac/v1/collections/hrea), no date, read 2027-01-01). It is not hours a day.
- Daily night light jumps with viewing angle, which makes outages hard to pick out ([IEEE JSTARS abstract](https://doaj.org/api/articles/79fc3362a6f14727acce89b3d9ed8fc2), 2025, read 2027-01-01).
- A satellite sees one moment at night, so it cannot check a daily total (our reading).

### Electricity Maps
Shows national grid mix and carbon figures, not home supply. It marks estimated values with an `isEstimated` flag and names the method ([docs](https://app.electricitymaps.com/docs/concepts/estimations), search summary; the page refused to load, no date, read 2027-01-01). The idea to copy: never show an estimate as a measurement.

### EskomSePush (South Africa)
People tap to report a service off or on; official notices are shown with who issued them. The page does not say how reports are checked or how many are needed ([ESP](https://esp.info/), no date, read 2027-01-01). About 10 million users at the height of load shedding ([EWN](https://www.ewn.co.za/2026/07/22/eskomsepush-founders-reimagine-app-to-track-power-water-and-internet-outages), July 2026, search summary, read 2027-01-01). No sensor count and no open report data were found.

### SvitloBot (Ukraine)
- Each home uses a charging old phone, a router the server pings, or any device that calls an API once a minute. No signal for **5 minutes** means no light ([SvitloBot](https://svitlobot.in.ua/), no date, read 2027-01-01).
- What goes wrong: phones stop background apps, a dead internet link or a changed address looks like a cut, a router on a battery looks like light ([FAQ](https://svitlobot.in.ua/faq), no date, read 2027-01-01).
- Fakes: false status, false address and bot use are banned; moderators can check, hide or block. Up to 2 devices and 1 call a minute per channel ([rules](https://svitlobot.in.ua/rules) and [FAQ](https://svitlobot.in.ua/faq), no date, read 2027-01-01).
- Homes are points on a public map, without flat numbers. Raw data is not open; scraping is banned ([rules](https://svitlobot.in.ua/rules), no date, read 2027-01-01). The live channel count did not load.

## 4. How many meters

### Published choices
- Accra: 3 sensors per transformer site, 2 needed to agree ([Klugman et al.](https://web.eecs.umich.edu/~prabal/pubs/papers/klugman21watching.pdf), May 2021, read 2027-01-01).
- India: spread monitors across feeders rather than stack them ([Prayas](https://energy.prayaspune.org/how-does-esmi-work), no date, read 2027-01-01).
- Utility load research in Florida aims for plus or minus 10% at 90% confidence ([Fla. Admin. Code 25-6.0437](https://www.law.cornell.edu/regulations/florida/Fla-Admin-Code-Ann-R-25-6-0437), last amended Jan 2004, read 2027-01-01).
- Surveys usually use 95% confidence ([UN household sample handbook](https://unstats.un.org/unsd/demographic/sources/surveys/Series_F98en.pdf), 2008, read 2027-01-01).

### The formula
- Meters needed if independent: `n0 = (z * s / E)^2`, with `z` = 1.96 for 95%, `s` = spread (standard deviation) of hours a day between homes, `E` = margin wanted in hours. This is the textbook formula, stated from general knowledge.
- Meters in groups: multiply by the design effect `deff = 1 + rho * (m - 1)`, where `m` = meters per group and `rho` = how alike two meters of one group are, from 0 to 1 ([UN handbook, eq. 3.10](https://unstats.un.org/unsd/demographic/sources/surveys/Series_F98en.pdf), 2008, read 2027-01-01).

Meters on one feeder are not independent: the feeder is switched off for all of them at once. An Indian household study found hours of supply barely differed between homes in one village, and tied supply to the rural feeder ([Dugoua, Liu and Urpelainen, Energy Policy](https://eugeniedugoua.com/papers/electrification.pdf), 2017, read 2027-01-01). A Somaliland study found 95% of the difference in having 24-hour supply lay between communities (rho 0.951; a different measure, in a small journal) ([Elmi](https://www.ijsrp.org/research-paper-0126/ijsrp-p16924.pdf), Jan 2026, read 2027-01-01). **No rho for hours of light per Nigerian feeder was found.**

### Worked example
Assume `s = 5` hours (our assumption; the UNDP range of 2 to 24 hours between homes makes a large spread likely), `E = 2` hours, 95%.
- `n0 = (1.96 * 5 / 2)^2` = about 24.
- 3 meters per feeder, `rho = 0.8`: `deff = 2.6`, so about 63 meters on 21 feeders.
- 1 meter per feeder: `deff = 1`, so 24 meters on 24 feeders.

**New feeders help far more than more meters on the same feeder.**

Margin at 95% when each line is one measurement, `t(L-1) * s / sqrt(L)` (our arithmetic; t because L is small):

| Lines (L) | 3 | 5 | 8 | 10 | 20 | 30 |
|---|---|---|---|---|---|---|
| lines differ a lot, s = 5 h | 12.4 | 6.2 | 4.2 | 3.6 | 2.3 | 1.9 |
| lines differ a little, s = 2 h | 5.0 | 2.5 | 1.7 | 1.4 | 0.9 | 0.7 |

## 5. Keeping fakes and faults out

| Method | Numbers | Source |
|---|---|---|
| Two channels in one PurpleAir unit must agree | drop a 24-hour average if the two differ by more than 5 ug/m3 and 61% | [Barkjohn et al.](https://amt.copernicus.org/articles/14/4617/2021/amt-14-4617-2021.pdf), June 2021, read 2027-01-01 |
| Buddy check (titanlib) | flag when distance from neighbours' mean, in standard deviations, passes a threshold; minimum number of buddies; a floor on the spread | [titanlib wiki](https://github.com/metno/titanlib/wiki/Buddy-check), no date, read 2027-01-01 |
| CrowdQC+ for citizen weather stations | buddies within 3 km, at least 5, median and a robust spread; a station with more than 20% of values flagged by the first value check is dropped; 80% valid data needed per day (optional step); identical coordinates flagged | [Fenner et al.](https://www.frontiersin.org/journals/environmental-science/articles/10.3389/fenvs.2021.720747/full), Dec 2021, read 2027-01-01 |
| Modified z-score (median and MAD) | `0.6745 (x - median) / MAD`; above 3.5 is a possible outlier | [NIST handbook](https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm), no date, read 2027-01-01 |
| Hampel identifier | outside median plus or minus 3 times 1.4826 MAD | [SAS blog](https://blogs.sas.com/content/iml/2021/06/01/hampel-filter-robust-outliers.html), June 2021, search summary, read 2027-01-01 |
| Weather Underground gold star | passed its checks 5 days in a row (forum post, not the company) | [Rachio forum](https://community.rachio.com/t/which-weather-station/12289), May 2018, read 2027-01-01 |

- Sensor.Community's neighbour rule was not found.
- **Sybil attacks** (one person, many fake meters): without a central body that checks identity they are always possible, short of unrealistic assumptions ([Douceur, IPTPS](https://www.comp.nus.edu.sg/~bleong/p2pft/related/douceur02sybil.pdf), 2002, read 2027-01-01). So checks can only raise the cost.
- No source gives a tested waiting period for new electricity meters.
- A buddy check assumes neighbours share conditions. Homes share outages only when they share a line. **Comparing hours across different feeders would delete real bad service.**

## 6. Privacy

### What a home's trace shows
- Electricity use shows whether people are home. In two homes, simple statistics on meter data guessed occupancy right about 78% to 91% of the time ([Chen et al., BuildSys](https://lass.cs.umass.edu/papers/pdf/buildsys13-Dchen.pdf), 2013, read 2027-01-01).
- Adding homes together is not enough for detailed use data: at 15-minute readings an attacker still beat random guessing by 50% in groups of 20 homes, and single appliances could be found in groups of up to 10 ([Büscher et al., PoPETs](https://crysp.petsymposium.org/popets/2017/popets-2017-0045.pdf), 2017, read 2027-01-01).
- Hours of Light would publish hours of light, not watts. Hours of light are mostly shared by a whole line, so they tell far less. A single home's gaps can still show an unplugged meter or an empty prepaid meter (our reading).

### Minimum group sizes used elsewhere (these are for consumption data)

| Where | Rule | Source |
|---|---|---|
| Great Britain, network companies | at least 5 smart meters or premises per feeder group | [Northern Powergrid plan](https://www.ofgem.gov.uk/sites/default/files/docs/2021/01/npg_data_privacy_plan_-_approved_november_2020_final.pdf), Nov 2020; [Electricity North West plan](https://enwl.co.uk/globalassets/innovation/enwl-dpp-2024-v5.1-redacted.pdf), 2024; both read 2027-01-01 |
| Netherlands, Liander open data | at least 10 connections per postcode group, else merged with the next | [Liander](https://www.liander.nl/-/media/files/open-data/kleinverbruikdata/toelichting-verbruiksbestand-kleine-aansluitingen-vanaf-2025.pdf), 2025, read 2027-01-01 |
| California, "15/15" | at least 15 customers, none above 15% of the total (since 1997) | [CPUC D.14-05-016](https://docs.cpuc.ca.gov/PublishedDocs/Published/G000/M090/K845/90845985.PDF), May 2014, read 2027-01-01 |
| California, published monthly zip data | at least 100 homes; businesses 15 with the 15% cap | same decision, May 2014, read 2027-01-01 |

### Differencing
If two published areas overlap without nesting, subtracting one from the other can isolate a few homes. Nested areas plus hiding small cells mostly prevents it ([US Census Bureau note](https://www.census.gov/content/dam/Census/programs-surveys/international-programs/stic/geospatial-disclosure.pdf), March 2022, read 2027-01-01). The same applies to breakdowns: a total plus one shown part reveals the hidden rest.

Nigeria's data protection law is covered in [data-protection.md](data-protection.md), not here.

## 7. Public ratings when the data is thin

| Rating | What it does | Source |
|---|---|---|
| AirNow NowCast | no value unless 2 of the last 3 hours are valid | [AirNow forum](https://forum.airnowtech.org/t/the-nowcast-for-pm2-5-and-pm10/172), date not checked, read 2027-01-01 |
| US daily PM2.5 | a day is valid with 75% of hours (18 of 24), with an exception when it is already over the limit | [40 CFR 50 App. N](https://www.law.cornell.edu/cfr/text/40/appendix-N_to_part_50), no date, read 2027-01-01 |
| England school Progress 8 | "above" or "below average" only if the whole confidence interval is on that side; otherwise "average". Dropping intervals has been proposed | [FFT Education Datalab](https://ffteducationdatalab.org.uk/2026/02/are-dfe-right-to-ditch-confidence-intervals/), Feb 2026, read 2027-01-01 |
| UK broadband speed estimate | a range (20th to 80th percentile), not one number; where a line has no data, similar lines are used | [BT on Ofcom's code](https://www.bt.com/help/broadband/learn-about-broadband/ofcom-s-voluntary-code-of-practice-on-broadband-speeds--how-we-t), no date, read 2027-01-01 |
| UK Energy Performance Certificate | defaults are used where facts are missing; people asked to be shown which values were measured and which assumed | [government consultation summary](https://www.gov.uk/government/consultations/home-energy-model-energy-performance-certificates/public-feedback/home-energy-model-energy-performance-certificates-consultation-summary-of-responses), Dec 2026, read 2027-01-01 |

## What this means for Hours of Light

### What to publish
- **Hours of light a day** first, then evening hours and cuts a week (the MTF measures). Show the band's promise beside it. Do not call it SAIDI. If cuts are counted the IEEE way, count those over 5 minutes, and show shorter ones apart.
- Say how many homes **and how many lines** stand behind a figure. Lines matter more.

### Minimum to publish an area: 5 homes
Rests on the British 5-premises rule, applied here to less sensitive data. One meter per home. Below 5, show the next larger area and name it. Never one home's trace, position or watts. (Liander's 10 is the stricter choice.)

### Weak, fair, good (our choice, built on the margin table)

| Label | Needs all of | Words on screen |
|---|---|---|
| Not shown | under 5 homes | "Not enough meters yet" |
| Weak | 5 or more homes | "About 9 hours, few meters" |
| Fair | 10 homes, 3 lines, margin 4 h or less, 30 days | "About 9 hours, give or take 4" |
| Good | 20 homes, 8 lines, margin 2 h or less, 30 days | "About 9 hours, give or take 2" |

- The margins are one band step (4 h) and half a step (2 h), taking bands as 20, 16, 12, 8 and 4 hours (from the project brief, not checked here).
- One line only: never above Weak, no margin, and say "all from one line".
- Margin: 95%, worked from the spread **between lines** with `t` for (lines - 1). Never use a spread under 1.5 h, so a lucky small sample cannot claim near certainty.
- Say "keeps Band X" or "falls short" only when the whole margin is on that side. Otherwise "too close to say" (as Progress 8 does).
- Never fill a thin area with a guess. Show the parent area, labelled as the parent.

### Combining meters on different lines
1. Per meter, per day: `light minutes / known minutes * 24`. Count a day with 80% or more known (75% and 80% are the precedents above). Average over the window.
2. Group meters into lines: they go off and come back together. Use off and on times within about 2 minutes (Accra used 100 s), or a user-given feeder name checked against the times.
3. Per line: the median of its meters.
4. Area: the plain mean of the line values, so a crowded line does not dominate. With 10 or more lines, trim 10% at each end.
5. Show a spread between homes only from 20 homes, so that its ends are not one home.
6. Where bands differ inside an area, also show each band, subject to the privacy rule below.

### Excluding a meter against its neighbours (same line only)
- Dark hour, while at least 3 other meters on the line report and 75% or more of them have light: the home's own fault (switch off, no credit). Drop that hour from the area figure, keep it in the owner's own record.
- Light hour while 75% or more of at least 3 others are dark: generator or inverter. Drop it the same way.
- More than **20%** of a meter's compared hours dropped in 30 days: leave the meter out and tell the owner (the CrowdQC+ limit, borrowed).
- With fewer than 3 others, drop nothing; two meters that disagree cannot say who is wrong.
- For numbers such as voltage, with 5 or more meters on a line, check values with a modified z-score above 3.5.
- Never drop a meter only because its hours differ from another line's.
- A silent meter is "unknown", not "no light", until its records or a restart say which. This keeps the current rule in `lib/checkin.ts`.

### Waiting period and fakes
- A new meter counts after **14 days**, each at least 80% known (our choice: two of every weekday; no tested figure exists).
- One meter per account and per home; a key for each meter.
- Hold for review: several new accounts from one network in one place, traces identical to the second, or a line made only of accounts opened together. Agreement between such accounts is not proof.

### Privacy
- Publish only fixed, nested areas. No drawn shapes, no radius search.
- Show a band breakdown only if the homes left over are also 5 or more, or are zero.
- Update once a day over 30 or 90 days. No live status for a single home.
- Publish meter counts as "5 to 9" below 10.

### Rounding
- Area hours and margin: **whole hours** (margin rounded up). Half hours suggest more than the data has.
- Cuts: whole number a week. Low voltage: nearest 5%.

### Differences from `lib/figure.ts` as it stood at commit 184a3b8
Read after the research, for the author to weigh. Nothing was changed.
1. `margin()` with one line uses the spread inside that line, which is near zero. 30 meters on one feeder can be rated "good". This is the most serious gap.
2. The "backup" rule compares a never-dark meter with the whole area, so a truly good line among poor ones can be removed.
3. The area figure is a trimmed mean over meters, so a crowded line dominates. Above: over lines.
4. A band breakdown can leave 1 to 4 homes that can be worked out by subtraction.
5. Waiting period 7 days (here 14), known share 0.9 (here 0.8), half-hour rounding (here whole), spread from 10 homes (here 20), grades 10 and 30 meters with no line minimum.
6. No limit that removes a meter after many dropped hours.

## Not settled
- How alike Nigerian meters on one feeder are (rho), and how much feeders in one area differ (s). Measure both from real data, then redo section 4. PeopleSuN's files could give a first estimate for survey areas; its download site refused (too many requests) on 2027-01-01.
- The IEEE 1366-2022 wording itself. The 5-minute and 2.5 beta rules were read from a quote of the 2003 edition.
- How to tell a home with a silent inverter from a line that truly never fails when no neighbour shares its line. Ask at set-up where the meter sits (it should be on the utility side).
- Homes that share a transformer but not a phase can differ, so "one line" is only approximate.
- The 14-day wait, the 75% neighbour share and the grade limits are untested choices.
- Meters that only report while there is internet, and hosts who tend to have backup power or more money, bias the sample. No weighting for that is proposed.
- Nigeria's legal voltage limits were not researched here.
