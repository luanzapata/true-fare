# TrueFare

A daily dashboard for Uber and 99 drivers to see their real take-home pay: how much is actually left at the end of the day.

## Features

- Pick your car from a list of the models most used by ride-hailing drivers (fuel economy comes pre-filled).
- **Today** tab: earnings, km and hours for each app, fuel type (regular or premium), price per liter, km/L, maintenance and extras. Net earnings update as you type.
- **Month** tab: total net for the month, daily average, net per hour and the list of saved days.
- **Compare** tab: Uber vs 99 by net earnings per hour and per km, for the day or the month.

## How it's calculated

```
fuel = km driven ÷ km/L × price per liter
net  = earnings − fuel − maintenance − extras
```

Fuel cost is split between apps by the km driven on each. Maintenance and extras are split by each app's earnings.

## How to use

It's a single file, `index.html`. Open it in a browser on your computer or phone. Outside Claude, your saved days are stored in that browser.
