# WeatherAI

WeatherAI is a responsive weather app for current conditions and a seven-day forecast, powered by the free Open-Meteo APIs.

## Live app

Once the GitHub Pages deployment finishes, visit:
https://patilpriya5885-alt.github.io/WeatherAI/

## Features

- Search worldwide locations with city geocoding
- Current conditions, humidity, wind, rainfall, pressure, sunrise, and sunset
- Seven-day forecast with Celsius/Fahrenheit toggle
- Helpful daily weather advice
- Download the current forecast as a CSV file
- Responsive layout for desktop and mobile

## Run locally

The web app is static and needs no build step. Open `index.html` in a browser, or serve this directory with any local web server. The app requests live data from Open-Meteo, so an internet connection is required.

The original notebook is also available:

```bash
pip install -r requirements.txt
jupyter notebook wheatherapp.ipynb
```

`weather_data.csv` is the sample forecast exported from the notebook. The web app creates a fresh CSV download for the selected city.
