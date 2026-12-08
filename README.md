# TrueFare

A daily dashboard for Uber and 99 drivers to see their real take-home pay: how much is actually left at the end of the day.

**Live app:** https://true-fare.pages.dev

Built with **TypeScript** and **Vite**, no UI framework. The business logic is pure functions covered by unit tests with **Vitest**.

## Screenshots

| Today | Month | Compare | Summary |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/today.png" alt="Today tab" width="200"> | <img src="docs/screenshots/month.png" alt="Month tab" width="200"> | <img src="docs/screenshots/compare.png" alt="Compare tab" width="200"> | <img src="docs/screenshots/summary.png" alt="Summary tab" width="200"> |

_Sample data. The app is in Brazilian Portuguese._

## Features

- Pick your car from a list of the models most used by ride-hailing drivers (fuel economy comes pre-filled).
- **Today** tab: earnings, km and hours for each app, fuel type (regular or premium), price per liter, km/L, maintenance and extras. A day without rides can be saved with costs only. Net earnings update as you type.
- Optional promotion earnings per app, kept separate from ride earnings.
- **Month** tab: total net, daily average, net per hour and the list of saved days, with arrows to browse past months.
- Edit or delete any saved day. Changing cars doesn't alter the net of past days.
- Download a backup file and restore it on another phone.
- **Compare** tab: Uber vs 99 by net earnings per hour and per km, for the day or the month.
- **Summary** tab: tells you in plain words which weekdays tend to pay more, promotions by app, where the money went and your best day.
- Mobile-first. Saved days stay on the device (localStorage).

## How it's calculated

```
fuel = km driven ÷ km/L × price per liter
net  = rides + promotions − fuel − maintenance − extras
```

Fuel cost is split between apps by the km driven on each. Maintenance and extras are split by each app's earnings.

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests
npm run build      # production build in dist/
npm run preview    # serve the build
```

## Project structure

```
index.html              page shell (top bar, car picker, main view)
src/
  main.ts               entry point: app state, events, startup
  core/                 pure logic, no DOM (fully unit tested)
    calc.ts             daily net, monthly summary, Uber vs 99 comparison
    fuel.ts             fuel types, default prices, km/L lookup
    cars.ts             car list and accent-insensitive search
    insights.ts         weekday averages, promotions and cost totals
    pin.ts              keeps each past day's km/L when the car changes
    sync.ts             keeps days that have not reached the cloud yet
    backup.ts           backup file: write, validate, read
    dates.ts            date keys and labels (pt-BR)
    format.ts           currency/number formatting, HTML escaping
    number.ts           parsing of user-typed numbers ("1.234,56")
    types.ts            shared types
  storage/
    types.ts            Store interface
    local.ts            localStorage implementation (works in any browser)
    claude.ts           optional sync when running as a Claude artifact
  ui/
    state.ts            app state and the day being edited
    tabs.ts             Today / Month / Compare screens
    summary.ts          Summary screen
    fields.ts           form field builders
    carPicker.ts        car search list
    dom.ts              small DOM helpers
  styles/main.css       dark burgundy theme
tests/                  Vitest unit tests
```

## Design decisions

- **Logic separated from the screens.** Everything in `src/core` is a pure function that receives data and returns numbers, so it can be tested without a browser.
- **Storage behind an interface.** The app always saves to `localStorage`. When it runs inside Claude as an artifact it also syncs to the artifact database, using the same `Store` interface. Storage keys are unchanged from the first version, so existing saved days keep working.
- **No framework.** The UI is four small screens; plain TypeScript and template strings keep the bundle around 10 KB of gzipped JavaScript.
