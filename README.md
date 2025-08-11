# 🌤️ Weather Pro

Weather Pro is a modern, interactive weather application that delivers **real‑time weather data** with a sleek, responsive UI.  
It features automatic location detection, global city search, and detailed daily/hourly forecasts.

---

## 📌 Features

- **Automatic Location Detection** — Displays your **current location’s weather** on the home page using HTML5 Geolocation.
  - If location access is **denied or unavailable**, a preset default city or manual city selection is used.
- **City Search** — Search weather for any city worldwide.
- **Current Weather** — Temperature, humidity, wind speed, pressure, visibility, and condition icons.
- **Hourly Forecast** — 24‑hour detailed temperature trend.
- **Daily Forecast** — 7‑day weather outlook with highs and lows.
- **Unit Toggle** — Celsius ⇆ Fahrenheit.
- **Dynamic Icons** — Icons change based on live weather conditions.
- **Responsive Design** — Works seamlessly on desktop, tablet, and mobile.

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3 (Glassmorphism & animations), JavaScript (ES6+)
- **APIs:**
  - [Open‑Meteo API](https://open‑meteo.com) — Weather data (no API key needed)
  - [OpenStreetMap Geocoding](https://nominatim.org) — Location & city search
- **Geolocation:** HTML5 Geolocation API

---



---

## 🚀 Getting Started

### 1️⃣ Clone This Repository

### 2️⃣ Open the App
Simply open `index.html` in your browser.

> 💡 For best results, serve over a local server (like VS Code Live Server) — required for geolocation to work correctly in some browsers.

---



---

## ⚙️ How It Works

1. **On page load**, the app requests permission to access your current location.
2. If allowed → Fetches weather data for that location.
3. If denied/unavailable → Displays weather for a default location or prompts for manual city search.
4. Weather data & forecasts are updated dynamically without reloading the page.

---

## 📌 Future Enhancements
- Dark mode toggle
- Save favorite cities
- Offline mode support
- Air quality index display

---

## 📜 License
This project is licensed under the **MIT License** — free to use and modify.

---

💡 *Made with love using open data APIs*
