/**
 * SkyLanes Weather API Integration
 * Fetches real-time weather data from OpenWeatherMap (free tier)
 */

const API_BASE = 'https://api.openweathermap.org/data/2.5';
const API_KEY_STORAGE_KEY = 'skylanes_weather_api_key';

// Default free-tier API key (users can override in settings)
const DEFAULT_API_KEY = ''; // Users must register their own free key

export function getStoredApiKey() {
  return localStorage.getItem(API_KEY_STORAGE_KEY) || DEFAULT_API_KEY;
}

export function storeApiKey(key) {
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
}

/**
 * Get current weather at a location
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {string} apiKey - OpenWeatherMap API key
 * @returns {Promise<object>} Weather data
 */
export async function getCurrentWeather(lat, lon, apiKey) {
  if (!apiKey) {
    return generateSimulatedWeather(lat, lon);
  }

  try {
    const url = `${API_BASE}/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return parseWeatherData(data);
  } catch (err) {
    console.warn('Weather API failed, using simulated data:', err.message);
    return generateSimulatedWeather(lat, lon);
  }
}

/**
 * Get 5-day / 3-hour forecast
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {string} apiKey - OpenWeatherMap API key
 * @returns {Promise<Array>} Forecast data
 */
export async function getWeatherForecast(lat, lon, apiKey) {
  if (!apiKey) {
    return generateSimulatedForecast(lat, lon);
  }

  try {
    const url = `${API_BASE}/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return data.list.map(parseForecastItem);
  } catch (err) {
    console.warn('Weather forecast API failed, using simulated data:', err.message);
    return generateSimulatedForecast(lat, lon);
  }
}

/**
 * Get air pollution data at a location
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {string} apiKey - OpenWeatherMap API key
 * @returns {Promise<object>} Air pollution data
 */
export async function getAirPollution(lat, lon, apiKey) {
  if (!apiKey) {
    return { aqi: 2, components: {} };
  }

  try {
    const url = `${API_BASE}/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return data.list[0];
  } catch (err) {
    console.warn('Air pollution API failed:', err.message);
    return { aqi: 1, components: {} };
  }
}

// --- Parsing ---

function parseWeatherData(data) {
  return {
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    humidity: data.main.humidity,
    pressure: data.main.pressure,
    windSpeed: Math.round(data.wind.speed * 3.6), // m/s to km/h
    windDirection: data.wind.deg,
    conditions: data.weather[0].main,
    description: data.weather[0].description,
    icon: data.weather[0].icon,
    visibility: data.visibility,
    clouds: data.clouds.all,
  };
}

function parseForecastItem(item) {
  return {
    timestamp: item.dt,
    temperature: Math.round(item.main.temp),
    humidity: item.main.humidity,
    windSpeed: Math.round(item.wind.speed * 3.6),
    conditions: item.weather[0].main,
    pop: item.pop, // probability of precipitation
  };
}

// --- Simulated weather (fallback when no API key) ---

function generateSimulatedWeather(lat, lon) {
  const baseTemp = 15 - Math.abs(lat) * 0.4 + (Math.random() - 0.5) * 10;
  const conditions = ['Clear', 'Clouds', 'Rain', 'Mist', 'Snow'][Math.floor(Math.random() * 4)];
  
  return {
    temperature: Math.round(baseTemp),
    feelsLike: Math.round(baseTemp - 2 + Math.random() * 4),
    humidity: Math.round(40 + Math.random() * 40),
    pressure: Math.round(1010 + Math.random() * 20),
    windSpeed: Math.round(5 + Math.random() * 40),
    windDirection: Math.round(Math.random() * 360),
    conditions,
    description: conditions.toLowerCase(),
    icon: `${['01', '02', '03', '04', '09', '10'][Math.floor(Math.random() * 6)]}d`,
    visibility: Math.round(5000 + Math.random() * 10000),
    clouds: Math.round(Math.random() * 100),
    _simulated: true,
  };
}

function generateSimulatedForecast(lat, lon) {
  const forecasts = [];
  for (let i = 0; i < 8; i++) {
    const baseTemp = 15 - Math.abs(lat) * 0.4 + (Math.random() - 0.5) * 12;
    forecasts.push({
      timestamp: Math.floor(Date.now() / 1000) + i * 10800,
      temperature: Math.round(baseTemp),
      humidity: Math.round(40 + Math.random() * 40),
      windSpeed: Math.round(5 + Math.random() * 35),
      conditions: ['Clear', 'Clouds', 'Rain', 'Mist'][Math.floor(Math.random() * 4)],
      pop: Math.round(Math.random() * 100) / 100,
      _simulated: true,
    });
  }
  return forecasts;
}

/**
 * Calculate weather impact on flight operations
 * @param {object} weather - Weather data object
 * @returns {object} Impact scores
 */
export function calculateWeatherImpact(weather) {
  let delayRisk = 0;
  let fuelBurnModifier = 1.0;
  let safetyRisk = 0;

  // Wind impact
  if (weather.windSpeed > 60) {
    delayRisk += 0.4;
    fuelBurnModifier += 0.15;
    safetyRisk += 0.3;
  } else if (weather.windSpeed > 40) {
    delayRisk += 0.2;
    fuelBurnModifier += 0.08;
    safetyRisk += 0.1;
  } else if (weather.windSpeed > 25) {
    delayRisk += 0.1;
    fuelBurnModifier += 0.03;
  }

  // Visibility impact
  if (weather.visibility < 1000) {
    delayRisk += 0.3;
    safetyRisk += 0.2;
  } else if (weather.visibility < 3000) {
    delayRisk += 0.15;
  }

  // Precipitation impact
  if (weather.conditions === 'Rain' || weather.conditions === 'Drizzle') {
    delayRisk += 0.15;
    fuelBurnModifier += 0.05;
  } else if (weather.conditions === 'Thunderstorm') {
    delayRisk += 0.5;
    fuelBurnModifier += 0.1;
    safetyRisk += 0.4;
  } else if (weather.conditions === 'Snow') {
    delayRisk += 0.4;
    fuelBurnModifier += 0.12;
    safetyRisk += 0.3;
  }

  // Clouds impact
  if (weather.clouds > 80) {
    delayRisk += 0.05;
  }

  return {
    delayRisk: Math.min(1, delayRisk),
    fuelBurnModifier,
    safetyRisk: Math.min(1, safetyRisk),
    severity: delayRisk > 0.4 ? 'high' : delayRisk > 0.2 ? 'medium' : 'low',
  };
}
