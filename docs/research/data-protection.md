# Data protection: what Hours of Light must do in Nigeria

This is a developer's summary, not legal advice.

Written 2027-01-01. Every link was read on 2027-01-01 unless a line says "search result only".

Short names used below:

- **Act**: Nigeria Data Protection Act 2023, signed 12 June 2023, gazetted 1 July 2023 ([official copy][act]).
- **GAID**: General Application and Implementation Directive, issued 20 March 2025 ([official copy][gaid]), in force since 19 September 2025 ([NDPC Annual Report 2025][report], published 2026).
- **Notice**: NDPC Guidance Notice on registration, NDPC/HQ/GN/VOL.03/B/24, 19 December 2024 ([copy][notice]). It is also Schedule 7 of the GAID.
- **NDPC**: Nigeria Data Protection Commission.

If the GAID and the Act disagree, the Act wins ([GAID art. 3(2)][gaid], 2025-03-20, read 2027-01-01). The GAID replaced the NDPR 2019 ([art. 3(3)][gaid], 2025-03-20, read 2027-01-01).

## The short version

1. The law applies. It covers any controller in Nigeria, or outside Nigeria handling data of people in Nigeria ([Act s.2][act], 2023-06-12, read 2027-01-01). A single person can be a data controller ([s.65][act], same). The household exemption is only for personal or household use ([s.3(1)][act], same), so a public app is not covered by it.
2. A **data protection impact assessment** looks compulsory before real sign-ups open, filed with the NDPC and signed by an NDPC-accredited officer ([GAID art. 28][gaid], 2025-03-20, read 2027-01-01).
3. Above **200 users in six months** the operator must register with the NDPC as a "data controller of major importance" and appoint a data protection officer ([Notice para 1(1)(a)][notice], 2024-12-19; [Act ss.32, 44][act], 2023-06-12, both read 2027-01-01).
4. Hosting in Frankfurt is a **cross-border transfer**. It needs a legal basis, written down. The GAID says to get consent where the NDPC has made no adequacy decision ([Act ss.41-43][act], 2023-06-12; [GAID art. 18(1)(e)][gaid], 2025-03-20, both read 2027-01-01).
5. Breaches go to the NDPC within **72 hours** ([Act s.40(2)][act], 2023-06-12, read 2027-01-01).

## What counts as personal data here

The Act's test: any information about a person who can be identified, directly or indirectly, including by name, number, location data or online identifier, or by economic or social identity ([s.65][act], 2023-06-12, read 2027-01-01).

Applying that test to this app is **my reading**, not a ruling:

| Data | Personal? | Why |
|---|---|---|
| Email, password hash, account id | Yes | Identifies the person |
| IP address, push subscription, session cookie | Yes | Online identifiers |
| Meter id, meter key | Yes, once tied to an account | Number tied to a person |
| One household's readings and outage times | Yes | About one identifiable home; can show when it is empty |
| Chosen area, estate, any coordinates | Yes, when tied to an account | Location data |
| Area figure built from many homes | No, **only if** nobody can be picked out | The Act defines pseudonymisation, not anonymisation |
| Area figure built from one or two meters | Treat as yes | A neighbour can work out whose it is |
| The demo's made-up house | No | Not about a real person |

None of these falls in the listed sensitive classes (genetic and biometric, race, religion, health, sex life, politics, trade union) ([s.65][act], 2023-06-12, read 2027-01-01).

## Principles that shape the design

[Act s.24][act] (2023-06-12, read 2027-01-01):

- Fair, lawful, transparent; for stated purposes only.
- Only the minimum needed.
- Kept no longer than needed. Accurate. Secure.
- The controller must be able to show it does all this.
- Later use for statistics or research counts as compatible with the first purpose (s.24(4)(b)).

Retention: where no law sets a time, GAID art. 49(3) ends storage six months after the purpose is done; art. 49(4) allows longer to defend legal claims ([GAID][gaid], 2025-03-20, read 2027-01-01).

## Lawful bases and consent

- Bases: consent; contract; legal obligation; vital interest; public interest; legitimate interests ([Act s.25(1)][act], 2023-06-12, read 2027-01-01).
- Legitimate interests fails if it overrides the person's rights or they would not expect the use (s.25(2), same). The GAID asks for a written Legitimate Interest Assessment, template in Schedule 8 ([art. 26][gaid], 2025-03-20, read 2027-01-01).
- Consent must be freely given and affirmative, never a pre-ticked box; silence is not consent; the request is in plain language; the person is told first that they can withdraw; the controller must prove it ([Act s.26][act], 2023-06-12, read 2027-01-01).
- Do not make the service depend on consent to data it does not need (s.26(2), same).
- Consent is required for direct marketing, sensitive data, a new incompatible purpose, a child's data, transfer to a country with no adequacy decision, and solely automated decisions with significant effects ([GAID art. 18(1)][gaid], 2025-03-20, read 2027-01-01).
- Keep a record of each consent ([art. 17(6)][gaid], same).
- Showing the privacy notice is not asking for consent ([art. 27(4)][gaid], same).

Suggested split (my view): contract for the account and the person's own tracking; consent, asked separately, for feeding readings into public area figures and for storage in Germany.

## Privacy notice

Before collecting, tell the person ([Act s.27(1)][act], 2023-06-12, read 2027-01-01):

- who the controller is and how to reach them
- the lawful basis and purposes
- who receives the data
- their rights under the Act
- how long data is kept
- that they may complain to the NDPC
- any automated decision-making or profiling

It goes in a privacy policy that is clear, short and easy to find (s.27(3), same). The GAID adds: types of data collected, means of processing, third-party access and why, and an internal contact for fixing problems ([art. 27(3)][gaid], 2025-03-20, read 2027-01-01).

For software that tracks people or opens a channel to them, art. 31(2) also wants a policy inside the software, and a privacy statement before installation listing data types, purpose, safeguards, the DPIA result, a support link, a way to disable or remove, and where to complain ([GAID][gaid], 2025-03-20, read 2027-01-01).

## Rights and deadlines

Sources for the table: [Act][act] (2023-06-12) and [GAID][gaid] (2025-03-20), both read 2027-01-01. I found **no fixed number of days** in either for access, erasure or export requests.

| Right | Section | Time |
|---|---|---|
| Know what is held, why, for whom, how long | Act s.34(1)(a) | Without constraint or unreasonable delay |
| Copy in a common electronic format | Act s.34(1)(b) | Same |
| Correct, or delete if wrong | Act s.34(1)(c); GAID art. 36 | Same |
| Erasure | Act s.34(1)(d), s.34(2); GAID art. 38 | Without undue delay |
| Restrict processing | Act s.34(1)(e) | Same as above |
| Withdraw consent, as easily as it was given | Act s.35 | Any time |
| Object; always for direct marketing | Act s.36 | Any time |
| No solely automated decision with significant effect | Act s.37 | - |
| Export in a machine-readable format, to take elsewhere | Act s.38; GAID art. 37 (consent or contract data) | Without undue delay |
| Complain to the NDPC | Act s.46(1) | Any time |

Two deadlines that do have numbers:

- A person may send a Standard Notice to Address Grievance (SNAG). The form asks for action immediately or within 30 days, whichever is sooner, and the controller reports its decision to the NDPC ([GAID art. 40 and Schedule 9][gaid], 2025-03-20, read 2027-01-01).
- Under NDPC investigation, the controller replies within 21 days ([GAID art. 39(8)][gaid], same).

Erasure also reaches anyone the data was shared with ([GAID art. 38(3)][gaid], same).

## Breaches

All from [Act s.40][act] (2023-06-12, read 2027-01-01):

- A processor (the host, the database provider) tells the controller when it learns of a breach (s.40(1)).
- The controller tells the NDPC within 72 hours if people's rights are likely at risk (s.40(2)).
- If the risk is high, tell the affected people immediately, in plain words, with what they can do. A public announcement is allowed if direct contact is not practical (s.40(3)).
- Each notice gives a contact, likely effects and steps taken (s.40(4)).
- Keep a record of every breach (s.40(8)). Details may follow in stages (s.40(9)).

The GAID lists what the NDPC notice contains: circumstances, dates, data involved, risk, number at high risk, steps taken, contact ([art. 33(5)][gaid], 2025-03-20, read 2027-01-01).

## Children

- A child or a person without legal capacity needs a parent or guardian's consent, and the controller needs a suitable way to check age and consent ([Act s.31(1)-(2)][act], 2023-06-12, read 2027-01-01). Government ID is one accepted way (s.31(3), same).
- "Child" takes its meaning from the Child's Right Act ([s.65][act], same): under 18 ([Child's Right Act 2003 s.277][cra], page dated 2024-09-26, read 2027-01-01).
- Rules for children aged 13 and up using online services are left to NDPC regulations (s.31(5), same as above). I did not find any such regulation.
- Simplest design (my view): adults only, stated and ticked at sign-up.

## Cookies and tracking

[GAID art. 19][gaid] (2025-03-20, read 2027-01-01):

- Cookies and similar tools need consent, except necessary ones: security, network stability, accessibility.
- Other cookies need a clear accept or reject choice.
- The notice is visible without scrolling, names who is responsible, says the purpose and how to withdraw.

Art. 7(l) adds privacy and cookie notices on the home page, and says a strip at the bottom that is easy to miss is not transparent. Art. 17(8)(b) lets closing a central notice count as implied consent for basic site functions only ([GAID][gaid], 2025-03-20, read 2027-01-01).

For Hours of Light: use only a login cookie and no analytics or trackers. Then no consent tick should be needed, but show a short notice. See "Not settled".

## Security

- Suitable technical and organisational measures, scaled to the data, harm and size ([Act s.39(1)][act], 2023-06-12, read 2027-01-01). Examples given: pseudonymisation, encryption, restoring access after an incident, regular testing and updates (s.39(2), same).
- Keep a schedule for monitoring and maintaining security: updates, database vulnerability tests, login checks, encryption review. The GAID says a certified information security officer signs off the schedule ([art. 29][gaid], 2025-03-20, read 2027-01-01).
- Design for privacy by default ([GAID art. 28(11) and Schedule 1][gaid], same).

## Processors and hosting in Frankfurt

The repo's `vercel.json` runs the app in `fra1` (Frankfurt).

- Each processor needs a written agreement ([Act s.29][act], 2023-06-12, read 2027-01-01). The GAID lists its contents, including where processing happens ([art. 34(2)][gaid], 2025-03-20, read 2027-01-01).
- Transfer out of Nigeria is allowed only if the recipient is bound by a law, contract clauses, company rules, code or certification giving adequate protection, or a s.43 condition applies ([Act s.41(1)][act], 2023-06-12, read 2027-01-01).
- Write down the basis and why protection is adequate (s.41(2), same).
- s.43 conditions include consent given after being told the risks, and need for a contract with the person (s.43(1)(a)-(b), same).
- GAID art. 18(1)(e) requires consent before transfer to a country with no NDPC adequacy decision. Schedule 5 says transfer instruments such as standard contract clauses need NDPC approval ([GAID][gaid], 2025-03-20, read 2027-01-01).
- I found no NDPC list of adequate countries in the GAID. A law firm note agrees it names none ([DLA Piper][dla], 2025-06-03, read 2027-01-01). So treat Germany as having no decision.
- The NDPC reported cases of controllers skipping approval for transfers ([Annual Report 2025][report], 2026, read 2027-01-01).

From memory, not checked: a host and its company can be in different countries, and web push passes through Google, Apple or Mozilla servers. Both would be further transfers to list.

## Registration: "data controller of major importance"

[Notice][notice] (2024-12-19, read 2027-01-01). A controller is of major importance if it keeps a filing system and meets **any one** of:

- processes data of more than 200 people in six months
- runs commercial ICT services on other people's devices
- operates or provides services in a listed sector, which includes **Electric Power** (and Communication)

| Tier | Size in six months | Registration fee |
|---|---|---|
| Ordinary high level | over 200, under 1,000 | ₦10,000 |
| Extra high level | over 1,000, under 5,000 | ₦100,000 |
| Ultra high level | over 5,000 | ₦250,000 |

- Register within six months of the Act or of becoming one ([Act s.44(1)][act], 2023-06-12, read 2027-01-01).
- The registration names the DPO, data types, number of people, purposes, recipients, processors, destination countries and safeguards (s.44(2), same).
- Report significant changes within 60 days (s.44(3), same).
- The ordinary tier renews every year; the higher tiers register once ([GAID art. 9(2)-(3)][gaid], 2025-03-20, read 2027-01-01).
- The register is public ([portal list][register], undated, linked from ndpc.gov.ng, read 2027-01-01). 38,661 were registered in 2025 ([Annual Report 2025][report], 2026, read 2027-01-01).
- Press reports say the Federal High Court in Lagos upheld the NDPC's power to designate small operators this way, in 2026 (FHC/L/CS/1116/2024) ([ThisDay][court], 2026-08-06, search result only).

## Officer, audits and reports

- A controller of major importance appoints a Data Protection Officer, an employee or a contractor ([Act s.32][act], 2023-06-12, read 2027-01-01). Publish the contact and send it to the NDPC ([GAID art. 11(2)][gaid], 2025-03-20, read 2027-01-01).

The rest is from [GAID][gaid] (2025-03-20, read 2027-01-01):

- Every controller does a compliance audit within 15 months of starting, then yearly (art. 7(b)).
- Controllers of major importance file Compliance Audit Returns yearly; new ones within 15 months (art. 10(6), (8)). The higher two tiers file by 31 March through a licensed compliance firm (arts. 7(c), 10(14)). Art. 9(3) says the ordinary tier renews registration instead of filing.
- The DPO writes a report to management every six months (art. 13).
- Keep a record of processing activities (art. 13(2)-(3) and Schedule 1).
- Train staff within six months of starting, then yearly (art. 7(v)).
- Filing fees: from ₦100,000 (extra high) and ₦500,000 (ultra high); 50% extra if late (art. 10(9), Schedule 10).

## Data protection impact assessment (DPIA)

- Needed before processing that is likely to be high risk; consult the NDPC if the risk stays high ([Act s.28][act], 2023-06-12, read 2027-01-01).

From [GAID art. 28][gaid] (2025-03-20, read 2027-01-01):

- Art. 28(3) makes a DPIA compulsory, and filed with the NDPC, for a list that includes **systematic monitoring**, **software for communicating with people** and **cross-border transfer**. Hours of Light with real users does all three (my reading).
- A certified, NDPC-accredited DPO vets and signs it (art. 28(4), (12)).
- File it before processing starts (art. 28(9)). Template: Schedule 4.
- Art. 31(2)(a) also requires one before releasing software that tracks people.

## Penalties

From [Act][act] (2023-06-12, read 2027-01-01):

- Of major importance: up to the greater of ₦10,000,000 or 2% of yearly gross revenue (s.48(3)-(4)).
- Others: up to the greater of ₦2,000,000 or 2% (s.48(5)).
- Ignoring a compliance order is an offence: fine, up to one year in prison, or both (s.49).
- People harmed can sue for damages (s.51).
- Officers of a company can be personally liable (s.53).

The NDPC says its approach so far is to restore more than to punish, and that it is now moving to full enforcement of the GAID ([Annual Report 2025][report], 2026, read 2027-01-01). It lists weak privacy notices, unneeded cookies, and apps that do not disclose or minimise data among its common findings (same).

## Law firm notes

- [DLA Piper][dla] (2025-06-03, read 2027-01-01): six-month lead-in to 19 September 2025; only controllers of major importance file returns; the ordinary tier need not use a compliance firm.
- [IAPP, Jackson, Etti and Edu][iapp] (2026-02-23, read 2027-01-01, free part only): the law follows people in Nigeria wherever the controller sits.
- Notes on cross-border transfer disagree on how far consent or contract can carry routine cloud hosting ([Mondaq guide][mondaq], 2026, search result only).

## What the app must do

1. Keep the demo free of real personal data. Keep public sign-up **off** behind a setting until the operator steps below are done.
2. Collect only email, password, chosen area, meter key and readings. No name, phone, street address or GPS unless there is a stated need.
3. Show a privacy policy with every item in "Privacy notice", linked from the home page and the sign-up form.
4. At sign-up: 18 or over; privacy notice; separate unticked boxes for sharing into area figures and for storage outside Nigeria. Store the wording, version and time of each.
5. Let people withdraw each consent in one step, as easily as they gave it. Withdrawal stops their readings feeding area figures.
6. Let people see, correct, download (CSV or JSON) and delete their account and readings from settings. Deletion also covers push subscriptions and processors.
7. Publish only area figures built from a minimum number of homes. Never one home's readings, watts or position. Roll small estates up.
8. Set retention times and delete on schedule: raw readings, IP and login logs, push subscriptions, closed accounts.
9. Hash passwords, use one key per meter, encrypt in transit and at rest, limit login attempts, keep tables closed to the public door, keep backups.
10. Log security events so a breach can be found, sized and reported within 72 hours. Have a way to email all users.
11. Only necessary cookies. No analytics or ad trackers without an accept or reject choice.
12. Give a contact for requests and complaints, and name the NDPC as the place to complain.

## What the person running it must do

Before opening sign-up:

1. Decide who the controller is (a person or a registered company).
2. Engage a certified DPO or a licensed compliance firm. Ask them the questions in "Not settled" first.
3. Write the DPIA (Schedule 4), have the DPO sign it, file it with the NDPC.
4. Write the legitimate interest assessment if that basis is used, and the record of processing.
5. Accept the hosts' data processing agreements and check them against GAID art. 34(2). Record the transfer basis.
6. Publish the privacy policy and the DPO or contact details.
7. Write a breach plan and a security schedule.

When it grows:

8. Register with the NDPC before passing 200 users in six months (or at once if the Electric Power sector rule applies). Renew yearly in the ordinary tier.
9. Audit within 15 months of starting, then yearly. File returns as the tier requires.
10. Six-monthly DPO report; yearly training for anyone with access.
11. Tell the NDPC of changes within 60 days.

## Not settled

- Does a free meter app count as the **Electric Power** sector? If yes, registration is due with the first user.
- Must a small, unregistered, one-person app still file a DPIA signed by an accredited DPO? Art. 28 speaks of any controller. Cost and time not found.
- Frankfurt: the Act allows consent **or** contract need (s.43) and also "adequate protection" by contract (s.41). GAID art. 18(1)(e) says consent, and Schedule 5 says transfer clauses need NDPC approval. Which covers a normal host agreement?
- No NDPC adequacy list found. I did not check the NDPC's own announcements after the GAID for one.
- Audit returns for the ordinary tier: art. 10(6) says all controllers of major importance file; art. 9(3) says this tier need not when it renews.
- Cookies: art. 19(5) needs no tick for necessary cookies; art. 7(l) says the home page notice gives accept or decline.
- Is a ticked "I am 18 or over" a suitable age check under s.31(2)?
- Whether area figures count as anonymous, and what minimum number of homes is enough. No Nigerian rule or ruling found on household electricity readings.
- An older notice (VOL.02/24, [14 February 2024][oldnotice], read 2027-01-01) differs on sectors and factors. I took the December 2024 one as current. I found no later change, but did not prove there is none.
- I did not read the Child's Right Act itself, the court judgment, or GAID Schedules 2 to 4 in full.

[act]: https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf
[gaid]: https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf
[notice]: https://ndpc.gov.ng/wp-content/uploads/2025/07/Updated-Guidance-Notice-on-Registtration-2024.pdf
[oldnotice]: https://ndpc.gov.ng/wp-content/uploads/2024/03/registration.pdf
[report]: https://ndpc.gov.ng/wp-content/uploads/2026/06/NDPC-Annual-Report-2025-1.pdf
[register]: https://services.ndpc.gov.ng/repo/?flp=dcmi
[dla]: https://privacymatters.dlapiper.com/2025/06/nigeria-ndpc-issues-gaid-key-compliance-insights/
[iapp]: https://iapp.org/news/a/from-principles-to-practice-operationalizing-nigerias-data-protection-act-through-the-gaid
[mondaq]: https://www.mondaq.com/nigeria/privacy-protection/1793876/cross-border-data-transfers-under-nigerias-ndpa-a-compliance-guide
[court]: https://www.thisdaylive.com/2026/08/06/expert-court-ruling-on-data-protection-redraws-nigerias-digital-economy/
[cra]: https://www.lawglobalhub.com/?p=57101
