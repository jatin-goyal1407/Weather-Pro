class WeatherApp {
    constructor() {
        this.apiBase = 'https://api.open-meteo.com/v1/forecast';
        this.geocodingApi = 'https://nominatim.openstreetmap.org/search';
        this.isCelsius = true;
        this.currentWeatherData = null;
        this.currentLocation = null;
        this.searchTimeout = null;
        
        // Weather code mappings
        this.weatherCodes = {
            0: { description: "Clear sky", icon: "☀️" },
            1: { description: "Mainly clear", icon: "🌤️" },
            2: { description: "Partly cloudy", icon: "⛅" },
            3: { description: "Overcast", icon: "☁️" },
            45: { description: "Fog", icon: "🌫️" },
            48: { description: "Depositing rime fog", icon: "🌫️" },
            51: { description: "Light drizzle", icon: "🌦️" },
            53: { description: "Moderate drizzle", icon: "🌦️" },
            55: { description: "Dense drizzle", icon: "🌧️" },
            56: { description: "Freezing drizzle", icon: "🌨️" },
            57: { description: "Dense freezing drizzle", icon: "🌨️" },
            61: { description: "Slight rain", icon: "🌧️" },
            63: { description: "Moderate rain", icon: "🌧️" },
            65: { description: "Heavy rain", icon: "⛈️" },
            66: { description: "Freezing rain", icon: "🌨️" },
            67: { description: "Heavy freezing rain", icon: "🌨️" },
            71: { description: "Slight snow", icon: "🌨️" },
            73: { description: "Moderate snow", icon: "❄️" },
            75: { description: "Heavy snow", icon: "❄️" },
            77: { description: "Snow grains", icon: "🌨️" },
            80: { description: "Light rain showers", icon: "🌦️" },
            81: { description: "Moderate rain showers", icon: "🌧️" },
            82: { description: "Violent rain showers", icon: "⛈️" },
            85: { description: "Snow showers", icon: "🌨️" },
            86: { description: "Heavy snow showers", icon: "❄️" },
            95: { description: "Thunderstorm", icon: "⛈️" },
            96: { description: "Thunderstorm with hail", icon: "⛈️" },
            99: { description: "Thunderstorm with heavy hail", icon: "⛈️" }
        };

        this.initializeApp();
    }

    async initializeApp() {
        this.bindEvents();
        this.loadPreferences();
        this.updateTemperatureToggle();
        await this.getCurrentLocation();
    }

    bindEvents() {
        // Search functionality
        const searchBtn = document.getElementById('search-btn');
        const searchInput = document.getElementById('search-input');
        
        if (searchBtn) {
            searchBtn.addEventListener('click', () => this.handleSearch());
        }
        
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.handleSearch();
                }
            });
            
            searchInput.addEventListener('input', (e) => {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => {
                    this.handleSearchInput(e);
                }, 300);
            });
        }

        // Location detection
        const locationBtn = document.getElementById('location-btn');
        if (locationBtn) {
            locationBtn.addEventListener('click', () => this.getCurrentLocation());
        }

        // Temperature toggle
        const tempToggle = document.getElementById('temp-toggle');
        if (tempToggle) {
            tempToggle.addEventListener('click', () => this.toggleTemperatureUnit());
        }

        // Refresh button
        const refreshBtn = document.getElementById('refresh-btn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refreshWeather());
        }

        // Retry button
        const retryBtn = document.getElementById('retry-btn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => this.retryWeatherFetch());
        }

        // Close suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-container')) {
                this.hideSuggestions();
            }
        });
    }

    loadPreferences() {
        const savedUnit = localStorage.getItem('weatherApp_temperatureUnit');
        if (savedUnit) {
            this.isCelsius = savedUnit === 'celsius';
        }
    }

    savePreferences() {
        localStorage.setItem('weatherApp_temperatureUnit', this.isCelsius ? 'celsius' : 'fahrenheit');
    }

    async getCurrentLocation() {
        this.showLoading();

        if (!navigator.geolocation) {
            console.log('Geolocation not supported, loading default location');
            this.loadDefaultLocation();
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                console.log('Got geolocation:', lat, lon);
                await this.getLocationName(lat, lon);
                await this.getWeatherData(lat, lon);
            },
            (error) => {
                console.log('Geolocation error:', error.message);
                this.loadDefaultLocation();
            },
            { timeout: 15000, enableHighAccuracy: true }
        );
    }

    async loadDefaultLocation() {
        console.log('Loading default location: London');
        const defaultLat = 51.5074;
        const defaultLon = -0.1278;
        this.currentLocation = { name: 'London, UK', lat: defaultLat, lon: defaultLon };
        await this.getWeatherData(defaultLat, defaultLon);
    }

    async getLocationName(lat, lon) {
        try {
            const response = await fetch(
                `${this.geocodingApi}?lat=${lat}&lon=${lon}&format=json&limit=1`
            );
            const data = await response.json();
            
            if (data && data.length > 0) {
                const location = data[0];
                const parts = location.display_name.split(',');
                const city = parts[0].trim();
                const country = parts[parts.length - 1].trim();
                this.currentLocation = { 
                    name: `${city}, ${country}`, 
                    lat, 
                    lon 
                };
                console.log('Location name resolved:', this.currentLocation.name);
            } else {
                this.currentLocation = { name: 'Unknown Location', lat, lon };
            }
        } catch (error) {
            console.error('Error getting location name:', error);
            this.currentLocation = { name: 'Unknown Location', lat, lon };
        }
    }

    async handleSearch() {
        const searchInput = document.getElementById('search-input');
        const query = searchInput ? searchInput.value.trim() : '';
        
        if (!query) {
            console.log('Empty search query');
            return;
        }

        console.log('Searching for:', query);
        this.showLoading();
        this.hideSuggestions();

        try {
            const locations = await this.searchLocations(query);
            console.log('Search results:', locations);
            
            if (locations.length > 0) {
                const location = locations[0];
                const parts = location.display_name.split(',');
                const cityName = parts[0].trim();
                const countryName = parts[parts.length - 1].trim();
                
                this.currentLocation = {
                    name: `${cityName}, ${countryName}`,
                    lat: parseFloat(location.lat),
                    lon: parseFloat(location.lon)
                };
                
                console.log('Selected location:', this.currentLocation);
                await this.getWeatherData(this.currentLocation.lat, this.currentLocation.lon);
                
                // Clear search input
                if (searchInput) {
                    searchInput.value = '';
                }
            } else {
                this.showError('Location not found. Please try a different search term.');
            }
        } catch (error) {
            console.error('Search error:', error);
            this.showError('Error searching for location. Please try again.');
        }
    }

    async handleSearchInput(e) {
        const query = e.target.value.trim();
        if (query.length < 2) {
            this.hideSuggestions();
            return;
        }

        try {
            const locations = await this.searchLocations(query, 5);
            this.showSuggestions(locations);
        } catch (error) {
            console.error('Suggestion search error:', error);
            this.hideSuggestions();
        }
    }

    async searchLocations(query, limit = 1) {
        const url = `${this.geocodingApi}?q=${encodeURIComponent(query)}&format=json&limit=${limit}&addressdetails=1`;
        console.log('Search URL:', url);
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Search failed: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Raw search data:', data);
        return data || [];
    }

    showSuggestions(locations) {
        const container = document.getElementById('search-suggestions');
        if (!container) return;
        
        container.innerHTML = '';

        if (locations.length === 0) {
            container.classList.add('hidden');
            return;
        }

        locations.forEach(location => {
            const parts = location.display_name.split(',');
            const cityName = parts[0].trim();
            const countryName = parts[parts.length - 1].trim();
            const displayName = `${cityName}, ${countryName}`;
            
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.textContent = displayName;
            item.addEventListener('click', async () => {
                const searchInput = document.getElementById('search-input');
                if (searchInput) {
                    searchInput.value = displayName;
                }
                
                this.currentLocation = {
                    name: displayName,
                    lat: parseFloat(location.lat),
                    lon: parseFloat(location.lon)
                };
                
                this.hideSuggestions();
                this.showLoading();
                await this.getWeatherData(this.currentLocation.lat, this.currentLocation.lon);
                
                if (searchInput) {
                    searchInput.value = '';
                }
            });
            container.appendChild(item);
        });

        container.classList.remove('hidden');
    }

    hideSuggestions() {
        const container = document.getElementById('search-suggestions');
        if (container) {
            container.classList.add('hidden');
        }
    }

    async getWeatherData(lat, lon) {
        try {
            console.log('Fetching weather data for:', lat, lon);
            
            const params = new URLSearchParams({
                latitude: lat,
                longitude: lon,
                current: [
                    'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
                    'precipitation', 'weather_code', 'pressure_msl', 'wind_speed_10m',
                    'wind_direction_10m', 'visibility'
                ].join(','),
                hourly: [
                    'temperature_2m', 'weather_code', 'relative_humidity_2m'
                ].join(','),
                daily: [
                    'weather_code', 'temperature_2m_max', 'temperature_2m_min',
                    'sunrise', 'sunset', 'uv_index_max'
                ].join(','),
                timezone: 'auto'
            });

            const url = `${this.apiBase}?${params}`;
            console.log('Weather API URL:', url);

            const response = await fetch(url);
            const data = await response.json();

            if (response.ok) {
                console.log('Weather data received:', data);
                this.currentWeatherData = data;
                this.displayWeatherData();
                this.hideLoading();
                this.hideError();
            } else {
                throw new Error(data.reason || 'Failed to fetch weather data');
            }
        } catch (error) {
            console.error('Weather API error:', error);
            this.showError('Unable to fetch weather data. Please check your connection and try again.');
        }
    }

    displayWeatherData() {
        if (!this.currentWeatherData || !this.currentLocation) {
            console.log('Missing data for display:', { 
                weatherData: !!this.currentWeatherData, 
                location: !!this.currentLocation 
            });
            return;
        }

        console.log('Displaying weather data');
        const { current, hourly, daily } = this.currentWeatherData;

        // Update current weather
        const locationEl = document.getElementById('current-location');
        if (locationEl) locationEl.textContent = this.currentLocation.name;
        
        const dateEl = document.getElementById('current-date');
        if (dateEl) dateEl.textContent = this.formatDate(new Date());
        
        const currentTemp = this.convertTemperature(current.temperature_2m);
        const currentTempEl = document.getElementById('current-temp');
        if (currentTempEl) currentTempEl.textContent = `${currentTemp}°`;
        
        const feelsLikeTemp = this.convertTemperature(current.apparent_temperature);
        const feelsLikeTempEl = document.getElementById('feels-like-temp');
        if (feelsLikeTempEl) feelsLikeTempEl.textContent = `${feelsLikeTemp}°`;

        const weatherInfo = this.weatherCodes[current.weather_code] || { description: 'Unknown', icon: '❓' };
        const weatherIconEl = document.getElementById('current-weather-icon');
        if (weatherIconEl) weatherIconEl.textContent = weatherInfo.icon;
        
        const descriptionEl = document.getElementById('current-description');
        if (descriptionEl) descriptionEl.textContent = weatherInfo.description;

        // Update weather details
        const humidityEl = document.getElementById('humidity');
        if (humidityEl) humidityEl.textContent = `${Math.round(current.relative_humidity_2m)}%`;
        
        const windSpeedEl = document.getElementById('wind-speed');
        if (windSpeedEl) windSpeedEl.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
        
        const visibilityEl = document.getElementById('visibility');
        if (visibilityEl) visibilityEl.textContent = `${Math.round(current.visibility / 1000)} km`;
        
        const pressureEl = document.getElementById('pressure');
        if (pressureEl) pressureEl.textContent = `${Math.round(current.pressure_msl)} hPa`;

        // Update sunrise/sunset if available
        if (daily.sunrise && daily.sunrise[0]) {
            const sunriseTime = this.formatTime(daily.sunrise[0]);
            const sunriseEl = document.getElementById('sunrise');
            if (sunriseEl) sunriseEl.textContent = sunriseTime;
        }
        
        if (daily.sunset && daily.sunset[0]) {
            const sunsetTime = this.formatTime(daily.sunset[0]);
            const sunsetEl = document.getElementById('sunset');
            if (sunsetEl) sunsetEl.textContent = sunsetTime;
        }

        // Update hourly forecast
        this.displayHourlyForecast(hourly);

        // Update daily forecast
        this.displayDailyForecast(daily);

        const weatherContent = document.getElementById('weather-content');
        if (weatherContent) weatherContent.classList.remove('hidden');
    }

    displayHourlyForecast(hourly) {
        const container = document.getElementById('hourly-forecast-container');
        if (!container) return;
        
        container.innerHTML = '';

        // Show next 24 hours
        const hoursToShow = Math.min(24, hourly.time.length);
        for (let i = 0; i < hoursToShow; i++) {
            const time = new Date(hourly.time[i]);
            const temp = this.convertTemperature(hourly.temperature_2m[i]);
            const weatherInfo = this.weatherCodes[hourly.weather_code[i]] || { icon: '❓' };

            const hourlyItem = document.createElement('div');
            hourlyItem.className = 'hourly-item';
            hourlyItem.innerHTML = `
                <div class="hourly-time">${this.formatHourTime(time)}</div>
                <div class="hourly-icon">${weatherInfo.icon}</div>
                <div class="hourly-temp">${temp}°</div>
            `;
            container.appendChild(hourlyItem);
        }
    }

    displayDailyForecast(daily) {
        const container = document.getElementById('daily-forecast-container');
        if (!container) return;
        
        container.innerHTML = '';

        const daysToShow = Math.min(7, daily.time.length);
        for (let i = 0; i < daysToShow; i++) {
            const date = new Date(daily.time[i]);
            const maxTemp = this.convertTemperature(daily.temperature_2m_max[i]);
            const minTemp = this.convertTemperature(daily.temperature_2m_min[i]);
            const weatherInfo = this.weatherCodes[daily.weather_code[i]] || { description: 'Unknown', icon: '❓' };

            const dailyItem = document.createElement('div');
            dailyItem.className = 'daily-item';
            dailyItem.innerHTML = `
                <div class="daily-date">${this.formatDayName(date, i)}</div>
                <div class="daily-weather">
                    <div class="daily-icon">${weatherInfo.icon}</div>
                    <div class="daily-description">${weatherInfo.description}</div>
                </div>
                <div class="daily-temps">
                    <span class="daily-high">${maxTemp}°</span>
                    <span class="daily-low">${minTemp}°</span>
                </div>
            `;
            container.appendChild(dailyItem);
        }
    }

    toggleTemperatureUnit() {
        console.log('Toggling temperature unit from', this.isCelsius ? 'C' : 'F');
        this.isCelsius = !this.isCelsius;
        this.updateTemperatureToggle();
        this.savePreferences();
        
        if (this.currentWeatherData) {
            this.displayWeatherData();
        }
    }

    updateTemperatureToggle() {
        const toggleBtn = document.getElementById('temp-toggle');
        if (toggleBtn) {
            toggleBtn.textContent = this.isCelsius ? '°C' : '°F';
            toggleBtn.title = `Switch to ${this.isCelsius ? 'Fahrenheit' : 'Celsius'}`;
        }
    }

    convertTemperature(celsius) {
        if (this.isCelsius) {
            return Math.round(celsius);
        } else {
            return Math.round((celsius * 9/5) + 32);
        }
    }

    async refreshWeather() {
        console.log('Refreshing weather data');
        if (this.currentLocation) {
            this.showLoading();
            await this.getWeatherData(this.currentLocation.lat, this.currentLocation.lon);
        } else {
            await this.getCurrentLocation();
        }
    }

    async retryWeatherFetch() {
        this.hideError();
        if (this.currentLocation) {
            await this.getWeatherData(this.currentLocation.lat, this.currentLocation.lon);
        } else {
            await this.getCurrentLocation();
        }
    }

    showLoading() {
        const loading = document.getElementById('loading');
        const weatherContent = document.getElementById('weather-content');
        const errorState = document.getElementById('error-state');
        
        if (loading) loading.classList.remove('hidden');
        if (weatherContent) weatherContent.classList.add('hidden');
        if (errorState) errorState.classList.add('hidden');
    }

    hideLoading() {
        const loading = document.getElementById('loading');
        if (loading) loading.classList.add('hidden');
    }

    showError(message) {
        console.error('Showing error:', message);
        
        const errorMessage = document.getElementById('error-message');
        const errorState = document.getElementById('error-state');
        const loading = document.getElementById('loading');
        const weatherContent = document.getElementById('weather-content');
        
        if (errorMessage) errorMessage.textContent = message;
        if (errorState) errorState.classList.remove('hidden');
        if (loading) loading.classList.add('hidden');
        if (weatherContent) weatherContent.classList.add('hidden');
    }

    hideError() {
        const errorState = document.getElementById('error-state');
        if (errorState) errorState.classList.add('hidden');
    }

    formatDate(date) {
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    formatTime(timeString) {
        const date = new Date(timeString);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    }

    formatHourTime(date) {
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            hour12: true
        });
    }

    formatDayName(date, index) {
        if (index === 0) return 'Today';
        if (index === 1) return 'Tomorrow';
        
        return date.toLocaleDateString('en-US', {
            weekday: 'long'
        });
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing WeatherApp');
    new WeatherApp();
});