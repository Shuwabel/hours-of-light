# How Hours of Light looks

Louvre glass on a green-painted wall: amber for the time that had light. One thing decides the size of everything: a picture may only be as large as what it tells.

**Source of truth:** `app/globals.css`; the windows are `components/window.tsx`, the day under one clock `components/day-chart.tsx`, the small copies `components/raster.tsx`, the map of glass `app/map.svg/route.ts` and `components/explorer.tsx`

- **World:** a Nigerian sitting room: louvre glass, aluminium frame, two-tone oil paint on the wall
- **Character:** plain, homely, exact
- **Star:** the window of the last 14 days, a pane for each day, midnight to midnight across. Lit, dark, grey (unknown). It shows a habit; a single day is never given a window of its own
- **One day:** a low strip of glass, 24 hours across, with power and voltage under the same clock. The line under the finger says what was measured. Hours still to come show the usual share of light in a duller amber
- **Board:** left the state of the light and the outages; right, across the rest, the day; under it the 14 days, and beside them this home against its area and its band
- **Map:** the country is the same window with a pane for each local government, in an aluminium frame with lead between the panes. It fills the right two thirds of the first screen; search, key figure and bands stand beside it
- **Glass shades:** six steps of one amber, dark to bright, in the steps of the bands: under 4, 4, 8, 12, 16, 20 hours. A pane without a figure is empty and shows the wall
- **Place page:** the board again. Left the hours and the bands, in the middle the usual day (24 panes side by side, each lit as high as that hour had light) with the year under it, or the map of a state; right light now, outages and company; lists below, across the whole width
- **Bands:** a letter in a green tile, an amber bar, and a black mark where the promise is
- **Signature:** the glass comes back small: a strip for each outage row, the usual day for each place in a list and side by side on the comparison
- **Colour:** amber = light on, deep green = light out, near-black = pressed or chosen, brick red = something wrong. Ground pale green, blocks near white
- **Type:** Figtree, 400 to 550; key figure 60, figures 34, text 15
- **Shape and space:** 4 px grid, gap 16, corners 20 outside and 12 inside
- **Motion:** once on opening, panes fill from the left or from below, bars rise and the map lights up, under 900 ms; `cubic-bezier(.2,.7,.2,1)`. Nothing loops, except the small ring while a search runs. On the way to the next page one pane fills across the top
- **Terms:** Light, Light now (On, Partly on, Out), Promise kept, Outages, Bands, Feeders, Certainty, Usual day, Evening (18:00 to 23:00), Power, Energy, Voltage, Tariff. A band's promise is Kept, "3 h short" or Unclear
- **Always there in the demo:** "Generated hours, real places and bands" in the top bar, because real companies stand next to the hours
- **Words:** "light" as people at home say it, never "grid supply" or "uptime"
