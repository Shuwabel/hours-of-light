# How Up NEPA looks

A louvre window on a green-painted wall: every hour is a pane of glass, amber for the minutes that had light.

**Source of truth:** `app/globals.css`; the window is `components/window.tsx`, its small copies `components/raster.tsx`, the map of glass `app/map.svg/route.ts` and `components/explorer.tsx`

- **World:** a Nigerian sitting room: louvre glass, aluminium frame, two-tone oil paint on the wall
- **Character:** plain, homely, exact
- **Star:** the louvre window, 24 slats, midnight at the top, 60 minutes across. Lit, dark, grey (unknown); hours to come stand open
- **Board:** three columns. Status, last 7 days, outages; the window at full height; power, energy, voltage
- **Map:** the country is the same window with a pane for each local government, in an aluminium frame with lead between the panes. It fills the right two thirds of the first screen; search, key figure and bands stand beside it
- **Glass shades:** six steps of one amber, dark to bright, in the steps of the bands: under 4, 4, 8, 12, 16, 20 hours. A pane without a figure is empty and shows the wall
- **Place page:** the board again. Left the hours and the bands, in the middle the usual day (each slat lit as far across as that hour had light) or the map of a state, right the year, outages and company; lists below, across the whole width
- **Bands:** a letter in a green tile, an amber bar, and a black mark where the promise is
- **Signature:** the window comes back small for each day, each outage row and each place in a list; in frames side by side on the comparison
- **Colour:** amber = light on, deep green = light out, near-black = pressed or chosen, brick red = something wrong. Ground pale green, blocks near white
- **Type:** Figtree, 400 to 550; key figure 60, figures 34, text 15
- **Shape and space:** 4 px grid, gap 16, corners 20 outside and 12 inside
- **Motion:** once on opening, slats fill from the left, bars rise and the map lights up, under 900 ms; `cubic-bezier(.2,.7,.2,1)`. Nothing loops, except the small ring while a search runs. On the way to the next page one pane fills across the top
- **Terms:** Light, Outages, Bands, Feeders, Certainty, Usual day, Evening (18:00 to 23:00), Power, Energy, Voltage, Tariff. A band's promise is Kept, "3 h short" or Unclear
- **Always there in the demo:** "Generated hours, real places and bands" in the top bar, because real companies stand next to the hours
- **Words:** "light" as people at home say it, never "grid supply" or "uptime"
