/**
 * SkyLanes Fuel Price API Integration
 * Fetches fuel price data from EIA (free) with simulated global fallback
 */

const EIA_API_BASE = 'https://api.eia.gov/v2/petroleum/pri/spt/data';
const EIA_API_KEY_STORAGE_KEY = 'skylanes_eia_api_key';

// Default fuel price regions with typical jet fuel prices ($/gallon)
const REGIONAL_BASE_PRICES = {
  'US-GULF': 2.45,   // U.S. Gulf Coast (primary benchmark)
  'US-NY': 2.55,     // New York Harbor
  'US-LA': 2.50,     // Los Angeles
  'EUROPE': 2.75,    // European average
  'ASIA': 2.65,      // Asia/Pacific
  'MIDEAST': 2.30,   // Middle East (cheaper due to production)
};

export function getStoredEiaKey() {
  return localStorage.getItem(EIA_API_KEY_STORAGE_KEY) || '';
}

export function storeEiaKey(key) {
  localStorage.setItem(EIA_API_KEY_STORAGE_KEY, key);
}

/**
 * Fetch current jet fuel price from EIA
 * @param {string} apiKey - EIA API key
 * @returns {Promise<number>} Price per gallon in USD
 */
export async function fetchJetFuelPrice(apiKey) {
  if (!apiKey) {
    return generateSimulatedFuelPrice('US-GULF');
  }

  try {
    // EIA series for kerosene-type jet fuel, U.S. Gulf Coast
    const url = `${EIA_API_BASE}/?api_key=${apiKey}&frequency=weekly&data[0]=value&facets[series][]=RER&sort[0][column]=period&sort[0][direction]=desc&length=1`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    
    if (data.response?.data?.length > 0) {
      return parseFloat(data.response.data[0].value);
    }
    throw new Error('No data returned');
  } catch (err) {
    console.warn('EIA API failed, using simulated prices:', err.message);
    return generateSimulatedFuelPrice('US-GULF');
  }
}

/**
 * Get fuel price for a specific region
 * @param {string} region - Region key
 * @param {number} basePrice - Base price to vary from
 * @returns {object} Fuel price data
 */
export function getRegionalFuelPrice(region) {
  const base = REGIONAL_BASE_PRICES[region] || 2.50;
  // Add realistic daily variation
  const dailyVariation = (Math.random() - 0.5) * 0.3;
  const price = Math.round((base + dailyVariation) * 100) / 100;

  return {
    region,
    price,
    currency: 'USD',
    unit: 'gallon',
    trend: dailyVariation > 0 ? 'up' : 'down',
    changePercent: Math.round((dailyVariation / base) * 100 * 100) / 100,
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Get fuel prices for all regions
 * @returns {object} Map of region -> fuel price data
 */
export function getAllRegionalPrices() {
  const prices = {};
  for (const region of Object.keys(REGIONAL_BASE_PRICES)) {
    prices[region] = getRegionalFuelPrice(region);
  }
  return prices;
}

/**
 * Generate a simulated fuel price with weekly trend
 * @param {string} region - Region key
 * @returns {number} Simulated price per gallon
 */
export function generateSimulatedFuelPrice(region = 'US-GULF') {
  const base = REGIONAL_BASE_PRICES[region] || 2.50;
  const variation = (Math.random() - 0.5) * 0.5;
  return Math.round((base + variation) * 100) / 100;
}

/**
 * Calculate fuel cost for a route
 * @param {number} distanceKm - Route distance in km
 * @param {number} fuelBurnPerHour - kg of fuel burned per hour
 * @param {number} cruiseSpeed - Cruise speed in km/h
 * @param {number} pricePerGallon - Fuel price per gallon
 * @returns {object} Fuel cost breakdown
 */
export function calculateRouteFuelCost(distanceKm, fuelBurnPerHour, cruiseSpeed, pricePerGallon) {
  const flightHours = distanceKm / cruiseSpeed;
  const fuelKg = fuelBurnPerHour * flightHours;
  const fuelGallons = fuelKg / 2.95; // Approx conversion: 1 gallon ≈ 2.95 kg jet fuel
  const totalCost = fuelGallons * pricePerGallon;

  return {
    flightHours: Math.round(flightHours * 100) / 100,
    fuelKg: Math.round(fuelKg),
    fuelGallons: Math.round(fuelGallons * 100) / 100,
    totalCost: Math.round(totalCost * 100) / 100,
  };
}

/**
 * Get fuel price history (simulated 7-day trend)
 * @param {string} region - Region key
 * @returns {Array} 7 days of price history
 */
export function getFuelPriceHistory(region = 'US-GULF') {
  const base = REGIONAL_BASE_PRICES[region] || 2.50;
  const history = [];
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const variation = (Math.random() - 0.5) * 0.6;
    history.push({
      date: date.toISOString().split('T')[0],
      price: Math.round((base + variation) * 100) / 100,
    });
  }
  
  return history;
}
