/**
 * SkyLanes Aircraft Definitions
 * Realistic aircraft models for the simulation
 */

export const AIRCRAFT_TYPES = {
  '737-800': {
    name: 'Boeing 737-800',
    type: 'narrowbody',
    range: 5436,           // km
    cruiseSpeed: 842,       // km/h
    maxPassengers: 189,
    maxCargo: 28600,        // kg
    fuelCapacity: 26035,    // liters
    fuelBurnPerHour: 2600,  // kg/hour
    mtow: 79010,            // kg (max takeoff weight)
    emptyWeight: 41413,     // kg
    purchasePrice: 96000000, // $96M
    maintenanceInterval: 500, // flight hours between checks
    crewRequired: 2,
    fuelType: 'Jet-A',
  },
  'A320neo': {
    name: 'Airbus A320neo',
    type: 'narrowbody',
    range: 6300,
    cruiseSpeed: 829,
    maxPassengers: 195,
    maxCargo: 27700,
    fuelCapacity: 26730,
    fuelBurnPerHour: 2400,
    mtow: 79000,
    emptyWeight: 42100,
    purchasePrice: 110000000,
    maintenanceInterval: 600,
    crewRequired: 2,
    fuelType: 'Jet-A',
  },
  '787-9': {
    name: 'Boeing 787-9 Dreamliner',
    type: 'widebody',
    range: 14140,
    cruiseSpeed: 903,
    maxPassengers: 296,
    maxCargo: 52400,
    fuelCapacity: 126370,
    fuelBurnPerHour: 5500,
    mtow: 254000,
    emptyWeight: 128850,
    purchasePrice: 292500000,
    maintenanceInterval: 800,
    crewRequired: 2,
    fuelType: 'Jet-A',
  },
  'A350-900': {
    name: 'Airbus A350-900',
    type: 'widebody',
    range: 15000,
    cruiseSpeed: 903,
    maxPassengers: 350,
    maxCargo: 57700,
    fuelCapacity: 141000,
    fuelBurnPerHour: 5800,
    mtow: 280000,
    emptyWeight: 142400,
    purchasePrice: 317400000,
    maintenanceInterval: 800,
    crewRequired: 2,
    fuelType: 'Jet-A',
  },
  'ATR-72': {
    name: 'ATR 72-600',
    type: 'regional',
    range: 1528,
    cruiseSpeed: 510,
    maxPassengers: 78,
    maxCargo: 7500,
    fuelCapacity: 6400,
    fuelBurnPerHour: 700,
    mtow: 23000,
    emptyWeight: 13500,
    purchasePrice: 26500000,
    maintenanceInterval: 400,
    crewRequired: 2,
    fuelType: 'Jet-A',
  },
  'E190': {
    name: 'Embraer E190',
    type: 'regional',
    range: 4500,
    cruiseSpeed: 829,
    maxPassengers: 114,
    maxCargo: 13200,
    fuelCapacity: 13000,
    fuelBurnPerHour: 1500,
    mtow: 51800,
    emptyWeight: 28200,
    purchasePrice: 52000000,
    maintenanceInterval: 500,
    crewRequired: 2,
    fuelType: 'Jet-A',
  },
};

/**
 * Currency formatting helper
 */
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyPrecise(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
