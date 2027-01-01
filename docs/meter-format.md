# What a meter sends

`POST /api/checkin` every 10 seconds and at once when it starts, with `Authorization: Bearer <key>`. The app shows the meter's name and its key when a home is added; the key is shown once and can be replaced in Settings. The simulator uses exactly this and nothing else.

```json
{
  "device": "home-3qicVFWeKNZt",
  "now": 1798746302,
  "uptime": 24780,
  "live": { "volts": 215.2, "amps": 5.6, "watts": 1121.4 },
  "from": 1798746240,
  "to": 1798746300,
  "records": [[1798746240, 18.6, 215.2, 212.9, 217.1, 5.6, 1190.3]]
}
```

- Times are unix seconds, UTC. `uptime` is seconds since the meter started.
- A record is one full minute: start, energy (Wh), volts average, lowest, highest, amps average, highest watts.
- `from` to `to` says: these are all the records I have for this span. **A minute missing inside it means the meter had no power.** That is how outages get their exact times.
- Between full minutes there is no new record: `from` and `to` are equal and `records` is empty. That is the heartbeat.
- At most 200 records at a time.

The answer is `{ "next": <unix seconds> }`, the minute to continue from. Status 409 carries the same: the meter skipped minutes and should go back to `next`. If it no longer has them, it sends `"lost": true`; that span then counts as unknown, not as an outage.

After a restart the meter sends no records with `from` and `to` set to its oldest record, and continues from the answer.

## Outages

- No check-in for 25 seconds: "Light is out", not confirmed. The check runs every 5 seconds.
- The meter returns having restarted since its last check-in: a real outage, however short (from 15 seconds).
- The meter returns with missing minutes: confirmed, with exact times.
- The meter returns with every minute: only the internet was down, and the outage is removed.
- Holes shorter than 2 minutes without a restart are ignored.

## Shelly EM Gen3, not tried on a real one

| Here | Shelly (documented) |
|---|---|
| `live` | `EM1.GetStatus` |
| `records` | `EM1Data.GetData`: `total_act_energy`, `avg_voltage`, `min_voltage`, `max_voltage`, `avg_current`, `max_act_power` |
| `now`, `uptime` | `Sys.GetStatus`: `unixtime`, `uptime` |
| sending | a script on the meter with `HTTP.Request` (headers allowed, 8192 bytes at most, so send about 80 records at a time) |

To check on the device: that minutes without power are absent rather than zero, and how the minute of a restart is recorded.

## Refused

| Status | Meaning |
|---|---|
| 400 | the message does not fit this format; `error` names the part |
| 401 | no such key |
| 403 | the key belongs to another meter than `device` |
| 409 | minutes were skipped; go back to `next` |
| 413 | larger than 64 kB |
| 429 | a message without new minutes less than 2 seconds after the last one |

Readings are taken up to 60 days back. A meter that was away for longer is told so by `next`; the time before stays unknown.
