# Service bands, tariffs, shortfall rules and feeder lists

Written 2027-01-01. Every source below was read on 2027-01-01. The tags like [O-AEDC] are links, and the date of each source is in the list at the end. Many NERC and state orders are scanned images; they were read with Windows OCR, and the tariff tables were then checked by eye.

## 1. Bands and promised hours

| Band | Promised hours of supply a day, at least |
|---|---|
| A | 20 |
| B | 16 |
| C | 12 |
| D | 8 |
| E | 4 |

Sources: Appendix 1 of the [December 2026 order for AEDC][O-AEDC] and page 3 of [NERC's 2020 order for AEDC][SBT2020].

### How the hours are averaged

The orders say **per day, averaged over one month**. Exact wording:

| Order | Wording |
|---|---|
| [NERC 2020][SBT2020] | "committed minimum average hours of supply per day over a period of one month" (the same sentence also names interruptions, voltage and other service measures) |
| [NERC April 2024, para 8][APR24] | "measured in average hours of supply per day over a period of one month" |
| [NERC December 2026, para 18][O-AEDC] | "measured by the average hours of supply per day over one month" |
| [Lagos (LASERC) November 2026][L-EKO] | "measured in average hours of supply per day over one month" |
| [Enugu (EERC) 2025, para 7][EERC25] | "measured in average hours of supply per day over one month" |

Shorter periods are used for checking Band A, not for the promise itself: a rolling 7-day average is published daily, 7 days in a row of failure triggers a downgrade, and the December 2026 orders judge feeders on 1 to 21 November.

### Do states use other bands?

Enugu and Lagos issue their own tariff orders. Both use bands A to E with the same hours ([EERC 2025][EERC25], [LASERC][L-EKO]). No other band scheme was seen. The other state regulators were not checked one by one. A third party list, [naija-grid's state regulator table][NG-STATES] (checked 2026-10-26), records no tariffs of their own for them.

## 2. Prices

Naira per kWh. Non-MD means homes and small businesses. MD1 and MD2 are maximum demand customers; their prices are in `data/tariffs.json`. There is also a lifeline class at 4.00 for use of not more than 50 kWh a month.

**The AEDC claim holds.** AEDC Band A Non-MD is 209.50 for December 2026 ([order NERC/2026/122, dated 30 November 2026][O-AEDC]). The order does not mention VAT; see "VAT" below.

| Company (id) | A | B | C | D | E | Order | Month |
|---|---|---|---|---|---|---|---|
| Abuja (aedc) | 209.50 | 63.35 | 51.79 | 33.95 | 32.88 | [NERC/2026/122][O-AEDC] | 2026-12 |
| Benin (bedc) | 209.50 | 68.56 | 56.91 | 41.20 | 41.21 | [NERC/2026/122][O-BEDC] (see Not settled) | 2026-12 |
| Eko (eko) | 209.50 | 61.00 | 48.53 | 32.48 | 32.44 | [NERC/2026/125][O-EKO] (Ogun), [LASERC/MKTR/018/2026][L-EKO] (Lagos) | 2026-12, Lagos 2026-11 |
| Enugu (eedc) | 209.50 | 66.47 | 53.78 | 36.49 | 36.20 | [NERC/2026/124][O-EEDC] | 2026-12 |
| Ibadan (ibedc) | 209.50 | 67.25 | 56.40 | 32.44 | 32.26 | [NERC/2026/126][O-IBEDC] | 2026-12 |
| Ikeja (ikeja) | 209.50 | 62.48 | 45.80 | 31.24 | 31.24 | [NERC/2026/127][O-IE] (Ogun), [LASERC/MKTR/016][L-IE] (Lagos) | 2026-12, Lagos 2026-10 |
| Jos (jed) | 209.50 | 63.26 | 52.83 | 40.12 | 39.90 | [NERC/2026/128][O-JED] | 2026-12 |
| Kaduna (kaedc) | 209.50 | 62.63 | 51.12 | 35.41 | 35.41 | [NERC/2026/129][O-KAEDC] | 2026-12 |
| Kano (kedco) | 209.50 | 65.29 | 47.57 | 32.02 | 31.88 | [NERC/2026/130][O-KEDCO] | 2026-12 |
| Port Harcourt (phed) | 209.50 | 68.96 | 56.38 | 39.67 | 39.44 | [NERC/2026/131][O-PHED] | 2026-12 |
| Yola (yedc) | 209.50 | 63.33 | 52.51 | 50.01 | none printed | [NERC/2026/132][O-YEDC] | 2026-12 |
| Aba Power (aba) | 219.44 | 210.22 | 180.56 | 145.70 | 145.70 | [NERC/2025/014][APLE] | 2025-02 |
| MainPower, Enugu State (mainpower) | 160.40 | 66.47 | 53.78 | 36.49 | 36.20 | [EERC/2025/003][EERC25] | from 2025-08 |

The NERC December 2026 prices apply only to the states each order names: AEDC: FCT and Nasarawa. BEDC: Edo and Delta. EEDC: Abia, Anambra and Ebonyi. IBEDC: Kwara, Ogun, Osun and Oyo. Eko and Ikeja: Ogun. JED: Bauchi, Benue, Gombe and Plateau. Kaduna: Kaduna, Kebbi, Sokoto and Zamfara. Kano: Jigawa, Kano and Katsina. PHED: Akwa Ibom, Bayelsa, Cross River and Rivers. Yola: Adamawa, Borno, Taraba and Yobe.

Earlier Band A Non-MD prices for AEDC: 68.20 for January to March 2024 and 225.00 from April 2024 ([April 2024 order][APR24]). The [December 2026 order][O-AEDC] prints 209.50 under a column headed July 2024 to December 2026, and its paragraph 17 says Band A is frozen at the July 2024 rate and bands B to E at the December 2022 rate.

Check against open data: the Non-MD prices for the 11 NERC companies, Enugu State and Lagos (69 values) are the same as [naija-grid's tariff table][NG-TARIFF] (NERC and LASERC September 2026, EERC 2025). The NERC values above were read from the December 2026 orders themselves.

### VAT

- The NERC December 2026 orders do not use the word VAT in the text read.
- VAT is 7.5% on taxable supplies (section 148, [Nigeria Tax Act 2025][NTA]). Generation and transmission of electricity are zero rated (section 187 j and k). Supply by a distribution company to a customer was not found in the exempt or zero rated lists.
- So the prices are **taken to be before VAT**. This is a reading of the Act, not a statement in any tariff order. `vatIncluded: false` in the data rests on it.

## 3. When a company falls short

### Band A feeders, NERC areas

From paragraphs 19 and 20 of the [December 2026 orders][O-AEDC]:

| When | What must happen |
|---|---|
| Every day | The company publishes on its website a rolling 7-day average of daily hours for each Band A feeder, by 10:00 the next day. (The [April 2024 order][APR24] said 09:00.) |
| 2 days in a row below the promise | By 10:00 the next day it publishes the reason and a date for restoring service. |
| 7 days in a row below the promise | "the feeder shall be automatically downgraded to the recorded level of supply" |
| Monthly review: average under 20 but more than 18 hours | Customers are compensated. The feeder stays Band A. |
| Monthly review: lower than that | The feeder is downgraded and customers are compensated (EEDC and JED lists in December 2026, for example [JED][O-JED]: 17.14 hours, "downgrade to Band B and compensation"). |
| Average of 20 hours reached (8 to 21 November 2026) | A company's request to upgrade a feeder to Band A is approved ([Eko][O-EKO], [PHED][O-PHED]). |

The [Aba Power order of February 2025][APLE] states the two thresholds in one place: compensate when supply is under an average of 20 but above 18 hours; downgrade and compensate when under 18.

NERC also takes hours for each Band A feeder straight from the company's metering head-end system ([December 2026, para 19a][O-AEDC]).

Lagos applies the same duties and thresholds ([LASERC November 2026, paras 10 and 11][L-EKO]).

### Bands B to E

The [April 2024 order, para 10b][APR24] says that where a company misses a committed service level measured over one month, Section 6 of the migration and compensation order applies. That order was not read. The daily publishing duty in the orders read is for Band A only.

### Special compensation for February and March 2026

Press reports only; the directive was not read. NERC directive NERC/2026/002 covers Band A feeders hit by gas shortage and vandalism. Feeders under 18 hours are not downgraded; customers get 20% of the February 2026 energy cap (non-MD) or of the average billed energy (MD), as token credit or bill credit, due by 31 May and 30 June 2026. Feeders at 18 to 20 hours stay under "Addendum No. NERC/2024/003" ([ThisDay, 5 June 2026][TD], [Nairametrics, 4 June 2026][NM]).

### Enugu State

- The [2025 tariff order, para 8][EERC25]: publish the 7-day average for each Band A feeder by 09:00 the next day; report to the Commission within 24 hours after 2 days of failure; automatic downgrade after 7 days.
- [Order EERC/2026/002, 30 July 2026][EERC-DG]: 60 feeders failed in February to April 2026. The order says the Enugu framework has no provision for compensation, but orders a one-off payment of 25% of the estimated billing caps, in energy units, to customers on those feeders, in place of the downgrade it had ordered in May 2026. It also fines MainPower 1,000,000 naira.

## 4. Public feeder lists

### In the regulator orders

Each [NERC December 2026 supplementary order](#sources) (PDF, dated 30 November 2026) has appendices listing feeders with location, streets served and the minimum hours, plus lists of Band A feeders that fell short with their average hours for 1 to 21 November. The AEDC commitment list is numbered to 359 and includes bands below A. Rows in the other orders were not counted.

NERC and the Lagos and Enugu regulators also publish monthly energy cap orders listing feeders with unmetered customers and their band. [naija-grid][NG] has turned them into tables (`feeders.csv`, `feeder_areas.csv`); the cap orders were not opened for this note.

Feeders in naija-grid last seen in September 2026 or later (Aba: January 2026), by band:

| Company | A | B | C | D | E | Total |
|---|---|---|---|---|---|---|
| aedc | 329 | 169 | 79 | 63 | 3 | 643 |
| bedc | 17 | 35 | 76 | 59 | 56 | 243 |
| eko (Lagos and Ogun) | 102 | 78 | 26 | 24 | 4 | 234 |
| eedc and mainpower | 41 | 19 | 12 | 14 | 1 | 90 (3 with no band) |
| ibedc | 83 | 100 | 84 | 135 | 112 | 514 |
| ikeja (Lagos and Ogun) | 112 | 69 | 106 | 46 | 3 | 336 |
| jed | 28 | 31 | 17 | 16 | 6 | 98 |
| kaedc | 58 | 6 | 23 | 52 | 60 | 199 |
| kedco | 16 | 42 | 59 | 34 | 7 | 158 |
| phed | 83 | 41 | 57 | 55 | 17 | 253 |
| yedc | 26 | 39 | 58 | 26 | 0 | 149 |
| aba | 14 | 8 | 13 | 1 | 0 | 36 |

These count only feeders that appear in cap orders, so a fully metered feeder can be missing.

### On the companies' own sites

All read 2027-01-01.

| Company | Link | Type and date | Rows | Copyright or terms seen |
|---|---|---|---|---|
| aedc | [Feeder workbook](https://www.abujaelectricity.com/wp-content/uploads/2025/07/AEDC-BAND-A-E-FEEDERS_28062025.xlsx), from its [compliance page](https://www.abujaelectricity.com/nerc-sbt-compliance/) | XLSX, weekly sheets to 28 June 2025, daily hours and streets | latest week: A 246, B 120, C 45, D 55, E 2 | "© 2027 Abuja Electricity Distribution Plc. All rights reserved." |
| bedc | [Band A feeders](https://beninelectric.com/file/BAND%20A%20FEEDERS.pdf) | PDF, file created 29 June 2026, no hours | Band A: 105 (sum of its region headings) | none seen |
| eko | [Feeder availability](https://ekedp.com/news/ekedp-feeder-availability-0821) | link to a SharePoint workbook, not downloaded | not counted | "Copyright © 2023 EKEDC. All rights reserved" |
| eedc | [Band A availability](https://www.enugudisco.com/index.php/feeder-compliance/band-a-feeder-availability), [band lookup](https://validatecustomer.eedc.online/customer-band-info) | page updated 22 December 2026, no list in the page HTML | 0 | "Copyright © 2027 Enugu Electricity Distribution Company" |
| ibedc | [Feeder lookup](https://www.ibedc.com/feeder-info), [downgraded feeders](https://www.ibedc.com/downgraded-feeders) | lookup by meter number; link to a SharePoint workbook, not downloaded | not counted | "© Copyright 2027 IBEDC. All Rights Reserved"; its terms page is a customer contract with no reuse clause found |
| ikeja | [Band A announcement](https://www.ikejaelectric.com/updated-band-a-feeders-under-ikeja-electric/) | post of 8 May 2024, list is an image, not downloaded | not counted | "Copyright 2022 Ikeja Electric, All Rights Reserved" |
| jed | [Feeders](https://www.jedplc.com/feeders.php?id=1) (id 1 to 4, one per state) | HTML, no date, band but no hours or streets | 190: A 41, B 30, C 23, D 39, E 53, no band 4 | "© 2027 JED Plc. All rights reserved."; terms link gives an error |
| kaedc | [Band tariff page](https://www.kadunaelectric.com/customer/band-tariff) | no feeder list found | 0 | "© 2027 Kaduna Electricity Distribution Company. All rights reserved." |
| kedco | [Compliance records](https://kedco.ng/feeder-compliance-records-2/) | HTML table with daily hours, as of 26 May 2024 (old) | Band A: 44 | "© 2027 KEDCO" |
| phed | [Feeder information](https://connect.phed.com.ng/FeederInformation) | redirects to a SharePoint workbook, not downloaded | not counted | none seen |
| yedc | [Service bands](https://yedc.com.ng/pages/customer-service-bands) | HTML, no date, areas by business unit (not feeders), its prices differ in places from the order | A 5, B 2, C 11, D 4 rows | "Copyright" line only |
| aba | [abapowerelectric.com](https://abapowerelectric.com/) | band lookup by account number; no list found. The [February 2025 order][APLE] appendix lists its feeders | not counted | has a terms PDF, not read |

Terms at the sources: NERC's home page shows "© 2027 Nigerian Electricity Regulatory Commission. All rights reserved." and links no terms of use. naija-grid's data is CC BY 4.0: credit "Olamilekan Busari, naija-grid, https://doi.org/10.5281/zenodo.23675284". That licence covers the compiled tables; it does not change any rights in the source orders.

## Not settled

- **VAT.** No tariff order read says whether the price includes VAT. "Before VAT" is a reading of the Tax Act.
- **BEDC order number.** The Benin December 2026 order prints NERC/2026/122, the same number as the Abuja one. Its file name ends in 123.
- **Migration order number.** [April 2024][APR24] and [Aba 2025][APLE] cite Order NERC/334/2022. The [December 2026 orders][O-AEDC] cite NERC/2023/003 for the same title. Neither was found in NERC's order listing.
- **Compensation amounts.** The formula in Addendum NERC/2024/003 was not seen. NERC/2026/002 is known from press only.
- **Transferred states.** December 2026 NERC orders still price Nasarawa, Edo, Oyo, Plateau, Gombe, Anambra, Abia, Bayelsa, Akwa Ibom and Ogun as not transitioned or without their own framework, although [naija-grid's table][NG-STATES] records transfer orders for them. Which price a customer there pays today was not confirmed.
- **States with no confirmed price:** Ekiti, Ondo, Kogi, Niger and Imo (transferred, not named in the December 2026 orders, no state tariff order read).
- **Enugu State.** EERC set Band A at 160.40 from August 2025. MainPower was billing 209.50 in [August 2025][EERC-NOTICE]. What it bills today was not confirmed.
- **Aba Power.** February 2025 is the latest order found in NERC's listing. Its prices are probably out of date.
- **Lagos Ikeja.** The regulator's "November 2026" entry for Ikeja holds the October 2026 order. No December 2026 Lagos order was listed.
- **Frozen since when.** Paragraph 17 says July 2024; the tariff table headings for Ibadan, Ikeja and Kano say August 2024.

## Sources

All read 2027-01-01.

| Tag | Source | Date |
|---|---|---|
| [O-AEDC] [O-BEDC] [O-EEDC] [O-EKO] [O-IBEDC] [O-IE] [O-JED] [O-KAEDC] [O-KEDCO] [O-PHED] [O-YEDC] | NERC December 2026 supplementary orders, one per company | 30 November 2026 |
| [APR24] | NERC/2024/027, April 2024 supplementary order, AEDC | 28 March 2024 |
| [SBT2020] | NERC/198/2020, MYTO 2020 order, AEDC | in force 1 September 2020 |
| [APLE] | NERC/2025/014, February 2025 order, Aba Power | 30 January 2025 |
| [EERC25] | EERC/2025/003, MainPower tariff order | 18 July 2025 |
| [EERC-DG] | EERC/2026/002, feeder downgrade review | 30 July 2026 |
| [EERC-NOTICE] | EERC public notice on Band A tariff | 15 August 2025 |
| [L-EKO] | LASERC November 2026 order, Eko | October 2026 |
| [L-IE] | LASERC October 2026 order, Ikeja | September 2026 |
| [NTA] | Nigeria Tax Act 2025 (copy on a state revenue service site) | 2025 |
| [TD] | ThisDay | 5 June 2026 |
| [NM] | Nairametrics | 4 June 2026 |
| [NG] [NG-TARIFF] [NG-STATES] | naija-grid (third party, not a primary source) | state table checked 26 October 2026 |

[O-AEDC]: https://nerc.gov.ng/wp-content/uploads/2026/12/AEDC_HOLDCO_YSS_December_2026_122.pdf
[O-BEDC]: https://nerc.gov.ng/wp-content/uploads/2026/12/BEDC_HOLDCO_YSS_December_2026_123.pdf
[O-EEDC]: https://nerc.gov.ng/wp-content/uploads/2026/12/EEDC_HOLDCO_YSS_December_2026_124.pdf
[O-EKO]: https://nerc.gov.ng/wp-content/uploads/2026/12/EKEDP_HOLDCO_YSS_December_2026_125.pdf
[O-IBEDC]: https://nerc.gov.ng/wp-content/uploads/2026/12/IBEDC_HOLDCO_YSS_December_2026_126-1.pdf
[O-IE]: https://nerc.gov.ng/wp-content/uploads/2026/12/IE_HOLDCO_YSS_December_2026_127.pdf
[O-JED]: https://nerc.gov.ng/wp-content/uploads/2026/12/JED_HOLDCO_YSS_December_2026_128.pdf
[O-KAEDC]: https://nerc.gov.ng/wp-content/uploads/2026/12/KAEDC_HOLDCO_YSS_December_2026_129.pdf
[O-KEDCO]: https://nerc.gov.ng/wp-content/uploads/2026/12/KEDCO_HOLDCO_YSS_December_2026_130.pdf
[O-PHED]: https://nerc.gov.ng/wp-content/uploads/2026/12/PHED_HOLDCO_YSS_December_2026_131.pdf
[O-YEDC]: https://nerc.gov.ng/wp-content/uploads/2026/12/YEDC_HOLDCO_YSS_December_2026_132.pdf
[APR24]: https://nerc.gov.ng/wp-content/uploads/2024/04/April-2024-Supplementary-Order-to-MYTO-AEDC.pdf
[SBT2020]: https://nerc.gov.ng/wp-content/uploads/2020/09/AEDC_MYTO2020.pdf
[APLE]: https://nerc.gov.ng/wp-content/uploads/2025/02/APLE-MYTO_-FEB-2025_014.pdf
[EERC25]: https://eerc.en.gov.ng/storage/regulatory-instruments/files/Mainpower-Edl-Final-Tariff-Order-5319c340-5e3f-41b0-bc05-e8d78245ace1.pdf
[EERC-DG]: https://eerc.en.gov.ng/storage/regulatory-instruments/files/Mainpower-Feeder-Downgrade-Review-Order-July-2026-Final-615ce71d-bcb1-46f7-a9a6-5ee361b317e8.pdf
[EERC-NOTICE]: https://eerc.en.gov.ng/news/public-notice-on-band-a-tariff-compliance
[L-EKO]: https://laserc-storage.lon1.digitaloceanspaces.com/upload/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1795618166292-newnewLASERC-EPL-November_2026-Supplementary-Order-Signed.pdf
[L-IE]: https://laserc-storage.lon1.digitaloceanspaces.com/upload/75725111-8b39-4f3e-8dcc-22ed21e9b5d8/1795449991178-ie-LASERC-IEEL-IKEJA_October_2026-1-.pdf
[NTA]: https://irs.gm.gov.ng/docs/national/NIGERIA_TAX_ACT_2025.pdf
[TD]: https://www.thisdaylive.com/2026/06/05/nerc-orders-discos-to-compensate-band-a-customers-impacted-by-gas-shortage-vandalism/
[NM]: https://nairametrics.com/2026/06/04/nerc-orders-compensation-for-band-a-customers-affected-by-power-supply-shortfalls/
[NG]: https://github.com/Godzilla-lab/naija-grid
[NG-TARIFF]: https://github.com/Godzilla-lab/naija-grid/blob/main/data/reference/tariffs_non_md.csv
[NG-STATES]: https://github.com/Godzilla-lab/naija-grid/blob/main/data/reference/state_regulators.csv
