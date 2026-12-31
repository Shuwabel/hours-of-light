# How Up NEPA looks

A louvre window on a green-painted wall: every hour is a pane of glass, amber for the minutes that had light.

**Source of truth:** `app/globals.css`; the window is `components/window.tsx`, its small copies `components/raster.tsx`

- **World:** a Nigerian sitting room: louvre glass, aluminium frame, two-tone oil paint on the wall
- **Character:** plain, homely, exact
- **Star:** the louvre window, 24 slats, midnight at the top, 60 minutes across. Lit, dark, grey (unknown); hours to come stand open
- **Board:** three columns. Status, last 7 days, outages; the window at full height; power, energy, voltage
- **Signature:** the window comes back small for each day and on each outage row
- **Colour:** amber = light on, deep green = light out, near-black = pressed or chosen, brick red = something wrong. Ground pale green, blocks near white
- **Type:** Figtree, 400 to 550; key figure 60, figures 34, text 15
- **Shape and space:** 4 px grid, gap 16, corners 20 outside and 12 inside
- **Motion:** once on opening, slats fill from the left and bars rise, under 900 ms; `cubic-bezier(.2,.7,.2,1)`. Nothing loops
- **Terms:** Light, Outages, Power, Energy, Voltage, Tariff
- **Words:** "light" as people at home say it, never "grid supply" or "uptime"
