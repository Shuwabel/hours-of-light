# How much electricity Nigerian homes get

Research for the Hours of Light generator. All links read 2027-01-01. The date after each link is the date of the source. Numbers marked **computed** were worked out here from published figures. The machine-readable values are in `data/calibration.json`.

## Short answer

- There is no current, national, measured figure for hours of supply per home. Surveys run from about 5 to about 14 hours a day, depending on the survey and the question.
- The only delivered hours by band found are for Lagos. Band A feeders averaged about 21 hours, and 57% of them met the promise in a given month (from 17% to 84% by month and company).
- Bands B and C averaged below their promise, D about at it and E above it, yet in all four most feeders were counted as not compliant. The regulator does not say how it decides that.
- 2026 had no grid collapse from April to September. It had two in January, one disturbance in October and two collapses on 16 and 17 December.

## 1. Hours of grid supply a day

| Figure | Who it covers | Source | Source date |
|---|---|---|---|
| 6.7 blackouts a week, 12.0 hours each, 67.2 hours out in 7 days | Households with electricity, 2023/24 | [NBS GHS-Panel Wave 5](https://www.nigerianstat.gov.ng/pdfuploads/GHS-Panel%20Wave%205%20-%20Survey%20Report.pdf) | 2024 |
| 6.61 hours a day on average; 86.6% of connected homes had any supply in the last 30 days | Grid-connected homes in 9 states only | [NBS Residential Energy Demand-Side Survey 2024](https://www.nigerianstat.gov.ng/pdfuploads/NIGERIA_RESIDENTIAL_ENERGY_DEMAND_SIDE_SURVEY_2024.pdf) | 2024-08 |
| 75% of people in homes connected to the grid (urban 96%, rural 60%). Only 18% of the connected say it works most or all of the time | National sample of 1,600 adults, March 2022 | [Afrobarometer AD814](https://www.afrobarometer.org/wp-content/uploads/2024/06/AD814-Nigerians-lack-reliable-electricity-Afrobarometer-19june24.pdf) | 2024-06-19 |
| Monthly average from 4.7 hours (February and April 2024) to 8.9 hours (November 2023) | Monthly poll, June 2023 to May 2024; method not described on the page | [NOIPolls](https://www.noi-polls.com/post/yearlong-trend-analysis-shows-power-supply-to-nigerians-still-inadequate) | 2024-07-29 |
| 6.6 hours on a typical day; in every zone studied about half got under 8 hours | Rural and peri-urban grid homes in three zones, 2021 | [PeopleSuN survey paper](https://arxiv.org/pdf/2302.08800) | 2023-04 |

By zone and sector, from the GHS-Panel Wave 5 report above (2024):

| Area | Blackouts a week | Hours per blackout | Hours out in 7 days | Hours on a day (**computed** as 24 minus total/7) |
|---|---:|---:|---:|---:|
| Nigeria | 6.7 | 12.0 | 67.2 | 14.4 |
| Urban | 6.4 | 12.0 | 64.0 | 14.9 |
| Rural | 6.9 | 12.1 | 70.4 | 13.9 |
| North Central | 7.1 | 10.5 | 69.6 | 14.1 |
| North East | 6.7 | 7.9 | 50.4 | 16.8 |
| North West | 9.1 | 8.7 | 61.9 | 15.2 |
| South East | 6.1 | 14.5 | 73.0 | 13.6 |
| South South | 4.7 | 14.6 | 69.5 | 14.1 |
| South West | 6.9 | 12.7 | 68.0 | 14.3 |

These "hours on" figures are much higher than the other surveys. The report's own number of blackouts times hours per blackout does not equal its total, so treat the table as a guide to differences between zones, not as a level.

No source gave current hours of supply for each state.

## 2. Bands: the promise and what was delivered

Minimum hours a day promised: A 20, B 16, C 12, D 8, E 4 ([NERC Annual Report 2025](https://nerc.gov.ng/wp-content/uploads/2026/08/2025-Annual-Report_Pub.pdf), 2026-08).

### Delivered hours, Lagos, 2026

Average hours a day over all feeders in the band, Eko / Ikeja (IE Energy). From the monthly factsheets of the Lagos regulator, [LASERC](https://laserc.com.ng/).

| Month | A | B | C | D | E | Published |
|---|---|---|---|---|---|---|
| [May](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1784907354637-fd3c8a10-5764-4b9d-8f94-8fb3a66b9c8e.jpeg) | 20.8 / 21.9 | 14.2 / 14.1 | 11.9 / 11.3 | 15.3 / 7.5 | 11.8 / 4.5 | 2026-07-24 |
| [June](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1784910123895-2f1f93d4-03a4-43e7-aea4-c7240b2e0f22.jpeg) | 20.9 / 20.2 | 14.1 / 13.3 | 10.9 / 10.4 | 8.6 / 7.7 | 7.5 / 3.5 | 2026-07-24 |
| [July](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1788255602164-6.jpeg) | 20.6 / see note | 15.5 / 15.3 | 12.3 / 12.3 | 8.5 / 9.0 | 7.8 / 6.5 | 2026-08-27 |
| [August](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1793790394338-WhatsApp-Image-2026-11-04-at-12.04.41-PM--1-.jpeg) | 21.9 / 21.3 | 16.2 / 15.3 | 12.6 / 12.3 | 10.1 / 9.2 | 8.3 / 7.8 | 2026-10-07 |
| [September](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1793789450245-WhatsApp-Image-2026-11-04-at-11.41.01-AM--4-.jpeg) | 22.2 / 20.7 | 16.4 / 14.8 | 13.2 / 12.0 | 10.4 / 8.5 | 7.8 / 6.0 | 2026-11-04 |
| [October](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1796714011416-1.PNG) | 20.5 / 19.5 | 13.1 / 11.6 | 9.8 / 8.8 | 7.2 / 6.2 | 6.8 / 5.8 | 2026-12-03 |
| [November](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1798529775436-2.PNG) | 20.9 / 17.8 | 12.4 / 9.5 | 8.9 / 6.3 | 6.7 / 4.7 | 5.6 / 5.6 | 2026-12-29 |

The links open the Eko page; the Ikeja page for the same month is in the same release. Note: the July Ikeja sheet prints 24.7 hours for Band A, which cannot be right, so it is left out.

Spread inside Band A is wide. In November 2026 Eko's ten best Band A feeders averaged 23.8 hours and its ten worst 8.5; Ikeja's were 23.2 and 10.7. Some Band A feeders had zero supply for the whole month (same factsheets, 2026-12-29).

### Share of Lagos feeders that met the promise

Compliant feeders / all feeders in the band, from the compliance pages of the same factsheets (published 2026-10-07 to 2026-12-29).

| Month, company | A | B | C | D | E |
|---|---|---|---|---|---|
| Aug, Eko | 201/247 | 36/100 | 13/42 | 6/16 | 5/16 |
| Aug, Ikeja | 113/165 | 26/79 | 20/73 | 19/39 | 2/6 |
| Sep, Eko | 212/251 | 29/96 | 14/42 | 6/16 | 3/16 |
| Sep, Ikeja | 88/165 | 16/79 | 16/73 | 9/39 | 2/6 |
| Oct, Eko | 104/251 | 19/96 | 8/42 | 3/16 | 5/16 |
| Oct, Ikeja | 43/165 | 4/79 | 8/73 | 5/39 | 2/6 |
| Nov, Eko | 161/260 | 15/90 | 7/42 | 2/16 | 3/15 |
| Nov, Ikeja | 28/165 | 2/81 | 4/71 | 3/39 | 1/6 |
| **Pooled share (computed)** | **57%** | **21%** | **20%** | **24%** | **26%** |

April to July used a third class, "marginally compliant", so they are kept apart. Band A compliant / marginal / not compliant: Eko April 106/63/65, May 124/53/57, June 121/61/53, July 118/47/70; Ikeja April 55/43/67, May 72/42/51, June 55/61/49, July 102/33/30. Sources: [April, Eko](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1778750078929-Excel-Feeder-Performance_page-0001--1-.jpg.jpeg), [April, Ikeja](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1778750079116-IEEL-Feeder-Performancee_page-0001.jpg.jpeg) (2026-05-14) and the May to July factsheets. The sheets do not define "compliant".

### Rules, downgrades and energy

- May 2025: NERC ordered 18 Band A feeders downgraded across eight companies and compensation on 213 feeders ([Daily Trust](https://dailytrust.com/nerc-orders-downgrade-of-18-band-a-electricity-feeders/), 2025-05-28).
- February and March 2026: gas shortages cut Band A supply. NERC ordered extra compensation for Band A feeders under 18 hours and did not downgrade them ([ThisDay](https://www.thisdaylive.com/2026/06/05/nerc-orders-discos-to-compensate-band-a-customers-impacted-by-gas-shortage-vandalism/), 2026-06-05).
- July 2024 was the biggest re-banding on record: 755 feeders changed band, 445 up and 310 down ([naija-grid analysis](https://github.com/Godzilla-lab/naija-grid), a third-party dataset built from NERC orders, 2026).
- The share of energy directed to Band A rose again in the third quarter of 2026: 45% to 50% for Abuja, 50% to 55% for Eko and Ikeja ([NERC Q3 2026](https://nerc.gov.ng/wp-content/uploads/2026/12/2026_Q3_Report_vf.pdf), 2026-12).

## 3. Companies: customers, bands and feeders

Active registered customers on 30 September 2026 and metered share ([NERC Q3 2026](https://nerc.gov.ng/wp-content/uploads/2026/12/2026_Q3_Report_vf.pdf), 2026-12). Aba is from September 2025 ([NERC Annual Report 2025](https://nerc.gov.ng/wp-content/uploads/2026/08/2025-Annual-Report_Pub.pdf), 2026-08).

| Company | Customers | Metered | Feeders A | B | C | D | E | Band A share of feeders (computed) | Feeder basis |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Abuja (aedc) | 1,438,497 | 83.16% | 327 | 168 | 78 | 62 | 0 | 51.5% | FCT and Nasarawa only |
| Benin (bedc) | 1,189,510 | 65.31% | 17 | 35 | 76 | 59 | 56 | 7.0% | Delta and Edo only |
| Eko | 691,501 | 91.25% | 260 | 90 | 42 | 16 | 15 | 61.5% | Lagos, all feeders |
| Enugu | 1,701,260 | 52.63% | 41 | 19 | 12 | 14 | 1 | 47.1% | Enugu and Ebonyi; 3 more have no band |
| Ibadan | 2,591,344 | 60.62% | 82 | 100 | 82 | 134 | 111 | 16.1% | Kwara, Ogun, Osun, Oyo |
| Ikeja | 1,357,468 | 88.00% | 165 | 81 | 71 | 39 | 6 | 45.6% | Lagos, all feeders |
| Jos | 831,164 | 39.23% | 28 | 31 | 17 | 16 | 6 | 28.6% | Bauchi, Benue, Gombe |
| Kaduna | 561,659 | 43.78% | 58 | 6 | 23 | 52 | 60 | 29.1% | All four states |
| Kano | 821,910 | 43.02% | 16 | 42 | 59 | 34 | 7 | 10.1% | All three states |
| Port Harcourt (phed) | 1,129,185 | 71.88% | 74 | 31 | 57 | 57 | 17 | 31.4% | Rivers, Akwa Ibom, Cross River |
| Yola | 514,291 | 40.03% | 26 | 39 | 58 | 26 | 0 | 17.4% | All four states |
| Aba | 175,586 | not taken | 14 | 8 | 13 | 1 | 0 | 38.9% | January 2026 order |

Feeder sources:
- Eko and Ikeja: LASERC November 2026, [Eko page](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1798529775249-4.PNG) and [Ikeja page](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1798529775359-3.PNG) (2026-12-29).
- All others: [naija-grid](https://github.com/Godzilla-lab/naija-grid), which tabulates NERC's monthly energy cap orders (November 2026; Aba January 2026). Those orders list only feeders with unmetered customers, and leave out states that now have their own regulator. For Enugu State the table uses the state regulator's files, which print no bands, so each feeder keeps its last NERC band. Two companies were checked against NERC's own files and matched exactly: [Kano](https://nerc.gov.ng/wp-content/uploads/2026/11/Kano-Electricity-Distribution-Plc.-Monthly-Energy-Cap-November-2026.pdf) and [Benin](https://nerc.gov.ng/wp-content/uploads/2026/11/Benin-Electricity-Distribution-Plc.-Monthly-Energy-Cap-November-2026.pdf) (2026-11).
- The sources do not split these counts into 11 kV and 33 kV feeders.

### Customers by band

Nationally, Band A was about 15% of about 12 million customers when the Band A tariff rose ([The Eagle Online](https://theeagleonline.com.ng/nerc-increases-electricity-tariff-for-band-a-customers-by-300/), quoting NERC's vice chairman, 2024-04-03). No later national split was found.

Lagos, November 2026 ([LASERC metering page](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1798529818853-5.PNG), 2026-12-29). Shares are computed.

| Company | Total | A | B | C | D | E | Metered |
|---|---:|---:|---:|---:|---:|---:|---:|
| Eko | 852,149 | 242,978 (28.5%) | 253,185 (29.7%) | 126,459 (14.8%) | 190,915 (22.4%) | 38,612 (4.5%) | 72% |
| Ikeja | 1,132,066 | 320,398 (28.3%) | 339,566 (30.0%) | 272,421 (24.1%) | 199,436 (17.6%) | 245 (0.0%) | 86% |

LASERC's totals and metering rates differ from NERC's for the same companies (NERC: Eko 691,501, Ikeja 1,357,468 including customers outside Lagos). They count different things.

## 4. Reliability and outages

- No official SAIDI or SAIFI series per company was found. None was found in the NERC reports searched. Academic figures cover single feeders and do not agree, so `saifi` and `saidi` are null.
- Firms (not homes): 32.8 outages in a typical month and 11.6 hours per outage in 2014 (World Bank Enterprise Surveys data: [count](https://api.worldbank.org/v2/sources/13/series/IC.FRM.INFRA.IN2/country/NGA?format=json), [duration](https://api.worldbank.org/v2/sources/13/series/IC.FRM.INFRA.IN3_C/country/NGA?format=json), 2014). The 2025 survey is reported as 10.9 outages a month; only a [secondary page](https://www.crelligent.com/insights/nigerian-firms-what-they-control) was seen (2026).
- Homes: 6.7 blackouts a week of 12 hours, see section 1.
- Lagos monthly counts, November 2026 ([LASERC technical page](https://laserc-storage.lon1.digitaloceanspaces.com/mediaCenterImage/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1798529824006-6.PNG), 2026-12-29):

| | Eko | Ikeja |
|---|---:|---:|
| Planned outages | 685 | 37 |
| Unplanned outages | 1,629 | 54 |
| Transmission related | 37 | 3,118 |
| Load shedding | 6,624 | 1,257 |

The two companies clearly count differently, and the counts swing widely from month to month.

- One logger on a Band A line in Akure recorded 4 h 57 min, 16 h 13 min and 11 h 39 min of supply on three days ([Ubochi, FUTA](https://jeet.futa.edu.ng/index.php/jeet/article/view/557/283), 2024).

## 5. Grid collapses and disturbances, 2024 to 2026

Hours to restore is **computed** from the start and full-restoration times.

| Date | Start | Kind | Hours to full restore | Source (date) |
|---|---|---|---:|---|
| 2024-02-04 | not given | partial | | [NERC Q1 2024](https://nerc.gov.ng/wp-content/uploads/2024/07/2024_Q1-Report_final.pdf) (2024-07) |
| 2024-03-28 | about 16:27 | total | | same |
| 2024-04-15 | 02:41 | partial | | [NERC Q2 2024](https://nerc.gov.ng/wp-content/uploads/2024/10/NERC_2024_Q2_Report.pdf) (2024-10) |
| 2024-07-06 | not given | partial | | [NERC Q3 2024](https://nerc.gov.ng/wp-content/uploads/2024/12/2024_Q3-Report.pdf) (2024-12) |
| 2024-10-14 | 18:48 | partial | 21.4 | [NERC Q4 2024](https://nerc.gov.ng/wp-content/uploads/2025/03/2024_Q4-Report.pdf) (2025-03) |
| 2024-10-19 | 08:15 | total | 9.7 | same |
| 2024-11-05 | 13:52 | partial | 9.8 | same |
| 2024-11-07 | 11:29 | total | 23.5 | same |
| 2024-12-11 | 13:32 | total | 6.6 | same |
| 2025-09-10 | 11:20 | total | 0.5 | [NERC Annual Report 2025](https://nerc.gov.ng/wp-content/uploads/2026/08/2025-Annual-Report_Pub.pdf) (2026-08) |
| 2025-12-29 | 14:01 | partial | 0.5 | same |
| **2026-01-23** | 12:40 | total | | [NERC Q1 2026](https://nerc.gov.ng/wp-content/uploads/2026/07/2026_Q1-Report.pdf) (2026-07) |
| **2026-01-27** | 10:48 | partial | | same. NISO said restoration began 11:11 ([report](https://worldswiftnews.com/2026/01/27/national-grid-fully-restored-as-power-supply-returns-to-normal-niso/), 2026-01-27) |
| **2026-10-19** | 12:40 | partial | | [ThisDay](https://www.thisdaylive.com/2026/10/20/power-generation-crashes-leaves-many-parts-of-nigeria-in-blackout/) (2026-10-20): generation about 3,840 MW to about 477 MW; NISO said only a section was hit; 2,745 MW shared out again by 14:37 |
| **2026-12-16** | 13:05 | total | | [Heyday](https://heyday.news/articles/nigeria-national-grid-collapse-zero-generation-third-2026-8f2d8a13) (2026-12): about 520 MW shared out by 20:53 |
| **2026-12-17** | 13:26 | total | | [AllAfrica](https://allafrica.com/stories/202612180116.html) (2026-12-18) |

- NERC reports no system disturbance from April to June 2026 ([Q2 2026](https://nerc.gov.ng/wp-content/uploads/2026/09/2026_Q2_Report.pdf), 2026-09) or July to September 2026 ([Q3 2026](https://nerc.gov.ng/wp-content/uploads/2026/12/2026_Q3_Report_vf.pdf), 2026-12).
- On 22 August 2026 generation fell to about 1,132 MW and the press called it a partial collapse ([AllAfrica](https://allafrica.com/stories/202608240731.html), 2026-08-23). NERC does not count it, so it is not in the table.
- The 19 October and December events are from the press. NERC's fourth quarter report is not out. "Total" for December follows press reports of zero generation.
- Typical recovery: NERC wrote that restoration is usually complete within six hours ([Q1 2024](https://nerc.gov.ng/wp-content/uploads/2024/07/2024_Q1-Report_final.pdf), 2024-07). The measured cases above run from half an hour to nearly a day. The half-hour figures for 2025 are as NERC printed them.
- NERC's annual report gives 2024 as 5 partial and 4 total in one table and 6 partial and 3 total in an appendix.

## 6. Season

Average hourly generation on the grid, 2026. Index is **computed**: month divided by the mean of the 11 months (4,047 MWh/h).

| Month | MWh/h | Index | Source (date) |
|---|---:|---:|---|
| January | 4,421 | 1.092 | [NERC Q2 2026](https://nerc.gov.ng/wp-content/uploads/2026/09/2026_Q2_Report.pdf) (2026-09) |
| February | 4,102 | 1.014 | same |
| March | 3,815 | 0.943 | same |
| April | 4,048 | 1.000 | same |
| May | 4,128 | 1.020 | same |
| June | 3,892 | 0.962 | same |
| July | 4,003 | 0.989 | [NERC Q3 2026](https://nerc.gov.ng/wp-content/uploads/2026/12/2026_Q3_Report_vf.pdf) (2026-12) |
| August | 4,130 | 1.021 | same (the August factsheet first said 4,102) |
| September | 4,089 | 1.010 | same |
| October | 4,047 | 1.000 | [NERC factsheet](https://nerc.gov.ng/wp-content/uploads/2026/11/Operational_Factsheet_Oct-2026-scaled.png) (2026-11) |
| November | 3,842 | 0.949 | [NERC factsheet](https://nerc.gov.ng/wp-content/uploads/2026/12/Operational_Factsheet_Nov-2026-updated-scaled.png) (2026-12) |
| December | not published | | |

Generation is not the same as hours in a home. Energy taken by the distribution companies was 3,309 MWh/h in Q1, 3,197 in Q2 and 3,317 in Q3 ([Q2](https://nerc.gov.ng/wp-content/uploads/2026/09/2026_Q2_Report.pdf), [Q3](https://nerc.gov.ng/wp-content/uploads/2026/12/2026_Q3_Report_vf.pdf)).

Causes given by sources:
- Dry season: hydro capacity fell 28.8% in Q1 2026 against Q4 2025 because of low water and maintenance ([NERC Q1 2026](https://nerc.gov.ng/wp-content/uploads/2026/07/2026_Q1-Report.pdf), 2026-07).
- End of the rains: hydro capacity rose 26.14% in Q3 2026 against Q2; flood season usually starts in July ([NERC Q3 2026](https://nerc.gov.ng/wp-content/uploads/2026/12/2026_Q3_Report_vf.pdf), 2026-12).
- Rainy season: more distribution network faults, and less demand because it is cooler ([NERC Q2 2026](https://nerc.gov.ng/wp-content/uploads/2026/09/2026_Q2_Report.pdf), 2026-09).
- Gas: NISO blamed low supply on gas delivery and low water inflows on 5 November 2026 ([Within Nigeria](https://www.withinnigeria.com/2026/11/07/niso-explains-nigerias-power-supply-decline-gas-shortage-low-water-levels/), 2026-11-07).
- Lagos 2025: energy use was lowest in July to September (Ikeja 11.3% below January to March) and in September about 21 to 23% below January ([LASERC market report](https://laserc-storage.lon1.digitaloceanspaces.com/presentations/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1778679291616-LASERC-Market-Report-Summary-ACTUAL-REPORT.pdf), 2026-05).
- Lagos 2026: hours by band were best in August and September and worst in October and November (section 2).

## 7. Time of day

No measured source was found on which hours homes lose supply.

- A demand model for West Africa finds two weekday demand peaks, early morning and evening ([Adeoye and Spataru, UCL](https://discovery.ucl.ac.uk/id/eprint/10069826/8/Adeoye_Modelling%20and%20forecasting%20hourly%20electricity%20demand%20in%20West%20African%20countries_AAM.pdf), 2019). It is modelled demand, not supply.
- On one day, 18 November 2026, grid generation was 3,743 MW at midnight, 3,179 MW at 06:00 and 3,180 MW at 18:00 ([Techeconomy](https://techeconomy.ng/power-generation-drops-to-3180mw), 2026-11-19). One day is not a pattern.

## 8. Voltage

Nominal home voltage is 230 V, with +/- 6% (216.2 to 243.8 V) as stated in the Ilaro paper below. The grid code itself was not checked.

| Finding | Source (date) |
|---|---|
| Residential part of one network in Ilaro, Ogun: average 181.2 V, minimum 179 V, maximum 183.4 V | [Ogunyemi et al., IJPREMS](https://www.ijprems.com/uploadedfiles/paper/issue_7_july_2024/35471/final/fin_ijprems1754504308.pdf) (2024-07) |
| Values around 90 V logged for some periods in part of a monitored residential network | [Gamiya and Thomas preprint](https://easychair.org/publications/preprint/PdCL) (2021-05-20) |
| Akure log extract shows about 210 V and about 225 V | [Ubochi](https://jeet.futa.edu.ng/index.php/jeet/article/view/557/283) (2024) |
| 1,387 of 138,055 complaints to companies in Q3 2026 were about voltage (1.0%, computed); Lagos companies are not in the table | [NERC Q3 2026](https://nerc.gov.ng/wp-content/uploads/2026/12/2026_Q3_Report_vf.pdf) (2026-12) |
| Transmission (330 kV) daily voltage averaged 303.14 kV low and 350.44 kV high in Q3 2026, both outside 313.5 to 346.5 kV. This is not home voltage | same |

These are small studies. None says how common low voltage is.

## 9 and 10. Homes with electricity and population, by state

Electricity: share of households with electricity from any source. Latest is the [NDHS 2025-26](https://www.dhsprogram.com/pubs/pdf/FR404/FR404.pdf) (published 2026-11-15, 25,641 households, values from the [DHS data API](https://api.dhsprogram.com/rest/dhs/data?countryIds=NG&indicatorIds=HC_ELEC_H_ELC&breakdown=subnational&surveyIds=NG2025DHS&f=json)). The older, larger NDHS 2023-24 (published 2025-10, 40,047 households, [same API](https://api.dhsprogram.com/rest/dhs/data?countryIds=NG&indicatorIds=HC_ELEC_H_ELC&breakdown=subnational&surveyIds=NG2024DHS&f=json)) is shown for comparison. National: 54.6% in 2025-26, 55.2% in 2023-24.

Population: National Population Commission projection for 2023, national total 221,250,127, from the [NBS Demographic Bulletin 2023](https://microdata.nigerianstat.gov.ng/index.php/catalog/182/download/1392) (catalog entry 2026-04).

| State | Population 2023 | Electricity 2025-26 (%) | Electricity 2023-24 (%) |
|---|---:|---:|---:|
| Abia | 4,232,255 | 71.9 | 77.3 |
| Adamawa | 5,017,720 | 52.6 | 29.1 |
| Akwa Ibom | 5,044,286 | 66.7 | 60.3 |
| Anambra | 6,061,011 | 92.6 | 86.3 |
| Bauchi | 8,529,872 | 20.2 | 34.4 |
| Bayelsa | 2,583,352 | 47.5 | 64.1 |
| Benue | 6,259,867 | 45.4 | 37.8 |
| Borno | 6,207,654 | 23.6 | 23.8 |
| Cross River | 4,490,963 | 34.6 | 39.1 |
| Delta | 5,737,314 | 88.0 | 73.8 |
| Ebonyi | 3,315,180 | 21.5 | 35.9 |
| Edo | 4,874,613 | 78.4 | 88.4 |
| Ekiti | 3,667,047 | 78.0 | 75.1 |
| Enugu | 4,768,489 | 84.1 | 80.8 |
| Federal Capital Territory | 3,171,148 | 92.2 | 86.4 |
| Gombe | 4,058,199 | 37.4 | 44.4 |
| Imo | 5,548,808 | 82.6 | 63.3 |
| Jigawa | 7,687,056 | 9.9 | 15.9 |
| Kaduna | 9,249,537 | 49.1 | 42.9 |
| Kano | 15,671,491 | 40.5 | 42.9 |
| Katsina | 10,661,373 | 33.1 | 45.6 |
| Kebbi | 5,711,801 | 43.3 | 18.8 |
| Kogi | 4,557,686 | 54.9 | 45.9 |
| Kwara | 3,626,882 | 64.8 | 74.3 |
| Lagos | 13,710,862 | 93.7 | 94.8 |
| Nasarawa | 2,948,849 | 49.4 | 65.2 |
| Niger | 6,965,970 | 55.1 | 41.2 |
| Ogun | 6,512,195 | 62.1 | 80.9 |
| Ondo | 5,422,399 | 69.3 | 69.7 |
| Osun | 4,494,970 | 80.6 | 90.6 |
| Oyo | 8,127,483 | 77.4 | 78.0 |
| Plateau | 4,807,502 | 36.8 | 27.0 |
| Rivers | 7,616,859 | 81.3 | 86.3 |
| Sokoto | 6,501,265 | 11.4 | 21.8 |
| Taraba | 3,689,513 | 22.2 | 23.1 |
| Yobe | 3,728,525 | 41.9 | 42.0 |
| Zamfara | 5,990,131 | 17.8 | 27.0 |

To turn people into households: average household size was 4.6 in the NDHS 2025-26, and in the [GHS-Panel Wave 5](https://www.nigerianstat.gov.ng/pdfuploads/GHS-Panel%20Wave%205%20-%20Survey%20Report.pdf) (2024) it was 5.6 (North Central 5.9, North East 7.9, North West 7.9, South East 4.1, South South 4.4, South West 3.6). The same GHS report says 88.2% of homes with electricity get it from the national grid (North Central 99.0, North East 99.7, North West 95.0, South East 91.7, South South 75.8, South West 83.6).

## What the generator takes from this

| What | Value | Where from |
|---|---|---|
| Hours promised | A 20, B 16, C 12, D 8, E 4 | section 2 |
| Typical delivered hours (computed, Lagos May to November 2026) | A 20.7, B 14.0, C 10.9, D 8.5, E 6.8 | `bandHours` |
| Share of feeders meeting the promise (computed, Lagos August to November 2026) | A 0.57, B 0.21, C 0.20, D 0.24, E 0.26 | `bandHours` |
| Spread inside Band A | from 0 hours to 24; ten best about 23 to 24, ten worst about 7 to 21 | section 2 |
| Feeder mix by company | section 3 table | `companies` |
| Customers by company | section 3 table | `companies` |
| Customer mix by band, Lagos | about A 28%, B 30%, C 15 to 24%, D 18 to 22%, E 0 to 5% | section 3 |
| Customer share in Band A, national | about 15% (April 2024) | section 3 |
| Month factor | index 0.94 to 1.09, December unknown | `months` |
| Collapses to inject in 2026 | 23 Jan 12:40 total, 27 Jan 10:48 partial, 19 Oct 12:40 partial, 16 Dec 13:05 total, 17 Dec 13:26 total | `collapses` |
| Homes per state | population / household size x share with electricity x grid share | sections 9 and 10 |
| Low voltage | real cases near 180 V; 90 V seen briefly | section 8 |

Advice, not a measured fact:
- A Lagos check value: weighting the monthly band hours by Lagos customer shares gives about 10 to 16 hours a day for the average customer, May to November 2026 (computed).
- Lagos is probably better served than most places, so use the Lagos band hours as an upper reference elsewhere.
- Collapse restore times for 2026 were not published. If the generator needs one, the 2024 measured range of 6.6 to 23.5 hours is the nearest guide for total collapses, and should be labelled as an assumption.

## Not settled

1. National hours of supply. Surveys disagree from about 5 to about 14 hours a day.
2. Hours of supply by state: nothing current found. `gridHoursPerDay` is null for all 37.
3. Delivered hours and compliance outside Lagos. NERC does not publish them in the reports read.
4. What "compliant" means in the LASERC sheets, and why their feeder totals move from month to month. Several sheet figures look wrong (July Ikeja Band A 24.7 hours).
5. Feeder counts for companies other than Eko and Ikeja cover only feeders with unmetered customers, and miss states with their own regulator.
6. SAIDI and SAIFI per company: none official.
7. Time of day of load shedding: no measured source.
8. How common low or high voltage is.
9. Restore times for all 2026 events, and NERC's classification of the October and December events.
10. Generation for December 2026.
11. NDHS 2025-26 and 2023-24 differ a lot for some states (Kebbi 43.3 against 18.8, Adamawa 52.6 against 29.1). The newer survey is smaller. `calibration.json` uses the newer one.
12. Population is a projection for 2023 from the 2006 census, not for 2026.

## How the numbers were taken

PDF text was read with `pdftotext`. Charts and factsheets that are pictures were read by eye from the images, so a single digit could be misread. Fields named `note` and `averageMWhPerHour` in `calibration.json` are extra, to show how a value was built.
