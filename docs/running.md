# Running it for other people

The demo needs nothing of this page. It is for whoever runs the real app, with accounts and readings of other people's homes.

## Before you open sign-up

`SIGNUPS` is closed unless you set it to `open`, on purpose. This is a developer's reading of Nigerian law, with sources in [research/data-protection.md](research/data-protection.md). Ask a lawyer or a licensed data protection organisation.

1. **Assess the risks first.** A data protection impact assessment looks compulsory for this kind of app, filed with the Nigeria Data Protection Commission (NDPC).
2. **Register.** With more than 200 users in six months you count as a data controller of major importance: registration and a data protection officer.
3. **Name yourself.** Set `OPERATOR_NAME` and `OPERATOR_CONTACT`. The privacy page shows them.
4. **Check the country.** The sign-up form asks for consent to keep data in Germany. If your database stands elsewhere, change `CONSENTS` and `WORDING` in `lib/accounts.ts` and the privacy page.
5. **Know what to do in a breach.** The NDPC wants to hear within 72 hours, and so do the people concerned when the risk is high.

## Settings

| Setting | |
|---|---|
| `MODE=live` | accounts and a database; without it the app is the demo |
| `SIGNUPS=open` | new accounts |
| `DATABASE_URL`, `DATABASE_CA` | a hosted Postgres and its certificate; empty: a database in `.data/`, for one process |
| `SITE_URL` | the public address, such as `https://example.org` |
| `OPERATOR_NAME`, `OPERATOR_CONTACT` | for the privacy page |
| `CRON_SECRET` | lets a scheduler call `/api/tick` |
| `VAPID_*` | phone alerts |

## On your own computer or server

```bash
npm run setup && npm run build && npm start
```

Put a proxy with HTTPS in front that adds the visitor's address to `X-Forwarded-For`, as the usual ones do. The app counts failed sign-ins by the last address in that header. Without a proxy a visitor can write anything there and dodge the count by address; the count by account holds either way. Two proxies in a row make everybody look like one visitor: then let the inner one pass the header on unchanged.

## On Vercel with Supabase

`npm run hosted` leads through it and says what is next: it writes the settings to `.env.hosted`, makes the tables, checks that none can be read from outside, and has the database look for silent meters every five seconds.

## Every day

- The clock (`/api/tick`, or the running app itself) notices silent meters and once an hour closes finished days, works out the figures and deletes what is past its time: readings after 400 days, sign-in attempts after one.
- A lost password is replaced with the recovery code. Without it the account cannot be opened, by you either: no e-mail is sent, and there is no back door.
- Deleting an account deletes its home and readings at once. Backups of your database provider keep them until they expire; say so if you are asked.
