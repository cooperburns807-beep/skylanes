/**
 * SkyLanes Airport Database
 * Major global airports for the simulation
 */

export const AIRPORTS = [
  {
    code: 'JFK',
    name: 'John F. Kennedy International',
    city: 'New York',
    country: 'USA',
    lat: 40.6413,
    lon: -73.7781,
    region: 'US-NY',
    timezone: 'America/New_York',
    size: 'major',
    runways: 4,
    annualPassengers: 62600000,
  },
  {
    code: 'LHR',
    name: 'London Heathrow',
    city: 'London',
    country: 'UK',
    lat: 51.4700,
    lon: -0.4543,
    region: 'EUROPE',
    timezone: 'Europe/London',
    size: 'major',
    runways: 2,
    annualPassengers: 80600000,
  },
  {
    code: 'DXB',
    name: 'Dubai International',
    city: 'Dubai',
    country: 'UAE',
    lat: 25.2532,
    lon: 55.3657,
    region: 'MIDEAST',
    timezone: 'Asia/Dubai',
    size: 'major',
    runways: 2,
    annualPassengers: 89100000,
  },
  {
    code: 'HND',
    name: 'Tokyo Haneda',
    city: 'Tokyo',
    country: 'Japan',
    lat: 35.5494,
    lon: 139.7798,
    region: 'ASIA',
    timezone: 'Asia/Tokyo',
    size: 'major',
    runways: 3,
    annualPassengers: 87200000,
  },
  {
    code: 'CDG',
    name: 'Charles de Gaulle',
    city: 'Paris',
    country: 'France',
    lat: 49.0097,
    lon: 2.5479,
    region: 'EUROPE',
    timezone: 'Europe/Paris',
    size: 'major',
    runways: 4,
    annualPassengers: 76200000,
  },
  {
    code: 'LAX',
    name: 'Los Angeles International',
    city: 'Los Angeles',
    country: 'USA',
    lat: 33.9416,
    lon: -118.4085,
    region: 'US-LA',
    timezone: 'America/Los_Angeles',
    size: 'major',
    runways: 4,
    annualPassengers: 48400000,
  },
  {
    code: 'SIN',
    name: 'Singapore Changi',
    city: 'Singapore',
    country: 'Singapore',
    lat: 1.3644,
    lon: 103.9915,
    region: 'ASIA',
    timezone: 'Asia/Singapore',
    size: 'major',
    runways: 3,
    annualPassengers: 68600000,
  },
  {
    code: 'FRA',
    name: 'Frankfurt Airport',
    city: 'Frankfurt',
    country: 'Germany',
    lat: 50.0379,
    lon: 8.5622,
    region: 'EUROPE',
    timezone: 'Europe/Berlin',
    size: 'major',
    runways: 3,
    annualPassengers: 61000000,
  },
  {
    code: 'AMS',
    name: 'Amsterdam Schiphol',
    city: 'Amsterdam',
    country: 'Netherlands',
    lat: 52.3105,
    lon: 4.7683,
    region: 'EUROPE',
    timezone: 'Europe/Amsterdam',
    size: 'major',
    runways: 5,
    annualPassengers: 71700000,
  },
  {
    code: 'ORD',
    name: "O'Hare International",
    city: 'Chicago',
    country: 'USA',
    lat: 41.9742,
    lon: -87.9073,
    region: 'US-GULF',
    timezone: 'America/Chicago',
    size: 'major',
    runways: 7,
    annualPassengers: 40300000,
  },
  {
    code: 'IST',
    name: 'Istanbul Airport',
    city: 'Istanbul',
    country: 'Turkey',
    lat: 41.2753,
    lon: 28.7519,
    region: 'MIDEAST',
    timezone: 'Europe/Istanbul',
    size: 'major',
    runways: 3,
    annualPassengers: 76000000,
  },
  {
    code: 'SYD',
    name: 'Sydney Kingsford Smith',
    city: 'Sydney',
    country: 'Australia',
    lat: -33.9399,
    lon: 151.1753,
    region: 'ASIA',
    timezone: 'Australia/Sydney',
    size: 'major',
    runways: 3,
    annualPassengers: 44300000,
  },
];

/**
 * Get airport by IATA code
 * @param {string} code - IATA airport code
 * @returns {object|undefined} Airport data
 */
export function getAirport(code) {
  return AIRPORTS.find((a) => a.code === code);
}

/**
 * Calculate great-circle distance between two airports
 * @param {string} code1 - Departure airport code
 * @param {string} code2 - Arrival airport code
 * @returns {number} Distance in km
 */
export function getDistance(code1, code2) {
  const a1 = getAirport(code1);
  const a2 = getAirport(code2);
  if (!a1 || !a2) return 0;

  const R = 6371; // Earth's radius in km
  const dLat = toRad(a2.lat - a1.lat);
  const dLon = toRad(a2.lon - a1.lon);
  const lat1 = toRad(a1.lat);
  const lat2 = toRad(a2.lat);

  const a = Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}
