const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const weatherCodes = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"], 45: ["Fog", "🌫️"], 48: ["Depositing rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Moderate drizzle", "🌦️"], 55: ["Dense drizzle", "🌧️"],
  56: ["Light freezing drizzle", "🌧️"], 57: ["Dense freezing drizzle", "🌧️"],
  61: ["Slight rain", "🌦️"], 63: ["Moderate rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  66: ["Light freezing rain", "🌧️"], 67: ["Heavy freezing rain", "🌧️"],
  71: ["Slight snow", "🌨️"], 73: ["Moderate snow", "🌨️"], 75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "🌨️"], 80: ["Slight rain showers", "🌦️"],
  81: ["Moderate rain showers", "🌧️"], 82: ["Violent rain showers", "⛈️"],
  85: ["Slight snow showers", "🌨️"], 86: ["Heavy snow showers", "❄️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm with hail", "⛈️"],
  99: ["Thunderstorm with heavy hail", "⛈️"]
};

const form = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-input");
const message = document.querySelector("#search-message");
const content = document.querySelector("#weather-content");
let latestWeather = null;
let latestPlace = null;
let fahrenheit = false;

function describe(code) {
  return weatherCodes[code] || ["Unknown conditions", "🌡️"];
}

function formatTime(value, timezone) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone
  }).format(new Date(value));
}

function displayTemperature(value) {
  const temperature = fahrenheit ? (value * 9 / 5) + 32 : value;
  return `${Math.round(temperature)}°`;
}

function displayWind(value) {
  return fahrenheit ? `${Math.round(value * 0.621371)} mph` : `${Math.round(value)} km/h`;
}

function adviceFor(current, daily) {
  const temperature = current.temperature_2m;
  const rain = daily.precipitation_probability_max[0] ?? 0;
  if (temperature >= 35) return "It's a hot one — drink plenty of water and take breaks in the shade.";
  if (temperature <= 10) return "A chilly day ahead — a warm layer will keep you comfortable.";
  if (rain >= 60) return `Rain is likely today (${rain}% chance). A light umbrella is a good idea.`;
  if (current.wind_speed_10m >= 35) return "It's breezy out — secure loose items before heading outside.";
  return "Conditions look comfortable. Enjoy a little time outdoors today.";
}

function render() {
  if (!latestWeather || !latestPlace) return;
  const { current, daily } = latestWeather;
  const timezone = latestWeather.timezone || "UTC";
  const [condition, icon] = describe(current.weather_code);
  const localNow = new Intl.DateTimeFormat(undefined, {
    weekday: "long", month: "short", day: "numeric", timeZone: timezone
  }).format(new Date(current.time));
  const humidity = current.relative_humidity_2m;
  const precipitation = current.precipitation;
  const pressure = current.pressure_msl;
  const days = daily.time.map((date, index) => {
    const [dayCondition, dayIcon] = describe(daily.weather_code[index]);
    const label = index === 0 ? "Today" : new Intl.DateTimeFormat(undefined, {
      weekday: "short", timeZone: "UTC"
    }).format(new Date(`${date}T12:00:00Z`));
    const rain = daily.precipitation_probability_max[index];
    return `<article class="forecast-day ${index === 0 ? "today" : ""}" aria-label="${label}: ${dayCondition}, high ${displayTemperature(daily.temperature_2m_max[index])}, low ${displayTemperature(daily.temperature_2m_min[index])}">
      <div class="day-name">${label}</div>
      <div class="day-icon" aria-hidden="true">${dayIcon}</div>
      <div class="day-high">${displayTemperature(daily.temperature_2m_max[index])}</div>
      <div class="day-low">${displayTemperature(daily.temperature_2m_min[index])}</div>
      <div class="rain-chance">${rain ? `💧 ${rain}%` : "&nbsp;"}</div>
    </article>`;
  }).join("");

  content.innerHTML = `
    <div class="weather-layout">
      <section class="current-card" aria-label="Current weather">
        <div class="location-row">
          <div><h2 class="location-name">${escapeHtml(latestPlace.name)}</h2><p class="location-country">${escapeHtml(latestPlace.admin1 ? `${latestPlace.admin1}, ` : "")}${escapeHtml(latestPlace.country || "")}</p></div>
          <span class="local-time">${localNow}</span>
        </div>
        <div class="current-summary">
          <span class="weather-emoji" aria-hidden="true">${icon}</span>
          <div><div class="temperature">${displayTemperature(current.temperature_2m)}<sup>${fahrenheit ? "F" : "C"}</sup></div>
            <p class="condition">${condition}</p>
            <p class="feels-like">Feels like ${displayTemperature(current.apparent_temperature)}${fahrenheit ? "F" : "C"}</p>
          </div>
        </div>
        <div class="metrics">
          <div class="metric"><div class="metric-label"><span aria-hidden="true">💧</span> Humidity</div><div class="metric-value">${humidity}%</div></div>
          <div class="metric"><div class="metric-label"><span aria-hidden="true">💨</span> Wind</div><div class="metric-value">${displayWind(current.wind_speed_10m)}</div></div>
          <div class="metric"><div class="metric-label"><span aria-hidden="true">🌧️</span> Rain</div><div class="metric-value">${precipitation} mm</div></div>
          <div class="metric"><div class="metric-label"><span aria-hidden="true">◉</span> Pressure</div><div class="metric-value">${Math.round(pressure)} hPa</div></div>
        </div>
      </section>
      <aside class="side-card">
        <h2 class="section-heading">Your daily outlook
          <span class="unit-switch" role="group" aria-label="Temperature units">
            <button class="unit-button ${fahrenheit ? "" : "active"}" type="button" data-unit="c" aria-pressed="${!fahrenheit}">°C</button>
            <button class="unit-button ${fahrenheit ? "active" : ""}" type="button" data-unit="f" aria-pressed="${fahrenheit}">°F</button>
          </span>
        </h2>
        <div class="sun-times">
          <div class="sun-time"><div class="sun-label"><span class="sun-icon" aria-hidden="true">🌅</span>Sunrise</div><div class="sun-value">${formatTime(daily.sunrise[0], timezone)}</div></div>
          <div class="sun-time"><div class="sun-label"><span class="sun-icon" aria-hidden="true">🌇</span>Sunset</div><div class="sun-value">${formatTime(daily.sunset[0], timezone)}</div></div>
        </div>
        <div class="advice"><span class="advice-icon" aria-hidden="true">✦</span><span>${adviceFor(current, daily)}</span></div>
      </aside>
    </div>
    <section class="forecast-card" aria-label="Seven-day forecast">
      <div class="forecast-heading"><div><h2 class="section-heading">The week ahead</h2><p>Seven days at a glance</p></div>
        <button class="download-button" id="download-forecast" type="button"><span aria-hidden="true">↓</span> Download CSV</button>
      </div>
      <div class="forecast-list">${days}</div>
    </section>`;

  content.querySelectorAll("[data-unit]").forEach(button => {
    button.addEventListener("click", () => {
      fahrenheit = button.dataset.unit === "f";
      render();
    });
  });
  content.querySelector("#download-forecast").addEventListener("click", downloadForecast);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function downloadForecast() {
  const { daily } = latestWeather;
  const rows = [
    ["Date", "Weather", "Maximum Temperature (°C)", "Minimum Temperature (°C)", "Rain Probability (%)", "Rainfall (mm)", "Maximum Wind Speed (km/h)"],
    ...daily.time.map((date, index) => [
      date,
      describe(daily.weather_code[index])[0],
      daily.temperature_2m_max[index],
      daily.temperature_2m_min[index],
      daily.precipitation_probability_max[index] ?? "",
      daily.precipitation_sum[index],
      daily.wind_speed_10m_max[index]
    ])
  ];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `${latestPlace.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-weather.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function loadWeather(city) {
  const geocodeUrl = new URL(GEOCODING_URL);
  geocodeUrl.search = new URLSearchParams({ name: city, count: "1", language: "en", format: "json" });
  const geocodeResponse = await fetch(geocodeUrl);
  if (!geocodeResponse.ok) throw new Error("City search is temporarily unavailable. Please try again.");
  const places = (await geocodeResponse.json()).results;
  if (!places?.length) throw new Error("We couldn't find that city. Check the spelling and try again.");
  const place = places[0];

  const weatherUrl = new URL(WEATHER_URL);
  weatherUrl.search = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,pressure_msl,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset",
    forecast_days: "7",
    timezone: "auto"
  });
  const weatherResponse = await fetch(weatherUrl);
  if (!weatherResponse.ok) throw new Error("Weather data is temporarily unavailable. Please try again.");
  latestWeather = await weatherResponse.json();
  latestPlace = place;
  render();
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;
  message.textContent = "";
  content.setAttribute("aria-busy", "true");
  content.innerHTML = '<div class="loading-card"><span class="spinner" aria-hidden="true"></span><span>Finding your forecast...</span></div>';
  try {
    await loadWeather(city);
  } catch (error) {
    content.innerHTML = `<div class="error-card"><strong>Couldn't load that forecast</strong>${escapeHtml(error.message)}</div>`;
  } finally {
    content.setAttribute("aria-busy", "false");
  }
});

form.requestSubmit();
