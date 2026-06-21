/**
 * SkyLanes Game State Manager
 * Manages the complete game state: fleet, routes, finances, and operations
 */

import { AIRCRAFT_TYPES } from '../data/aircraft.js';
import { AIRPORTS, getDistance } from '../data/airports.js';

export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = { day: 1, hour: 6, minute: 0 };
    
    // Starting fleet (1 aircraft)
    this.fleet = [
      {
        id: 'AC-001',
        registration: 'N737SL',
        model: '737-800',
        specs: { ...AIRCRAFT_TYPES['737-800'] },
        status: 'idle', // idle | in-flight | boarding | maintenance
        location: 'JFK',
        destination: null,
        hoursFlown: 0,
        hoursSinceMaintenance: 0,
        fuelLevel: 0.95, // % of capacity
        passengers: 0,
        cargo: 0,
        flightHistory: [],
        purchasedAt: 1,
        purchasePrice: AIRCRAFT_TYPES['737-800'].purchasePrice,
        depreciation: 0,
      },
    ];

    this.routes = [];
    this.flights = [];
    
    // Available airports
    this.airports = AIRPORTS.map((a) => ({
      ...a,
      unlocked: false,
      unlockCost: this._calculateUnlockCost(a.size),
      slotsAvailable: Math.floor(Math.random() * 5) + 3,
    }));
    // Home airport is unlocked by default
    const homeAirport = this.airports.find((a) => a.code === 'JFK');
    if (homeAirport) homeAirport.unlocked = true;

    this.finance = {
      balance: 10000000,
      revenue: 0,
      expenses: 0,
      fuelCosts: 0,
      maintenanceCosts: 0,
      crewCosts: 0,
      airportFees: 0,
      loanBalance: 0,
      loanPayment: 0,
      totalFlightsCompleted: 0,
      totalPassengersCarried: 0,
    };

    this.weatherCache = {};
    this.fuelPrices = {};
    this.aiOpponents = [];
    this.notifications = [];
    this.metrics = {
      ticksProcessed: 0,
      flightsCompleted: 0,
      totalRevenue: 0,
    };
  }

  getSnapshot() {
    return {
      time: { ...this.time },
      fleet: this.fleet.map((a) => ({ ...a, specs: { ...a.specs } })),
      routes: [...this.routes],
      flights: [...this.flights],
      airports: this.airports.map((a) => ({ ...a })),
      finance: { ...this.finance },
      fuelPrices: { ...this.fuelPrices },
      notifications: [...this.notifications],
      metrics: { ...this.metrics },
    };
  }

  processHour() {
    this._processActiveFlights();
    this._processMaintenance();
    this._calculateHourlyCosts();
    this._generateDemand();
  }

  processDay() {
    this._processDailyRevenue();
    this._processDailyExpenses();
    this._processLoanPayment();
    this._checkNotifications();
  }

  dispatchFlight(aircraftId, fromCode, toCode, passengers, cargo, ticketPrice) {
    const aircraft = this.fleet.find((a) => a.id === aircraftId);
    const from = this.airports.find((a) => a.code === fromCode);
    const to = this.airports.find((a) => a.code === toCode);

    if (!aircraft || !from || !to) return { success: false, error: 'Invalid aircraft or airport' };
    if (aircraft.status !== 'idle') return { success: false, error: 'Aircraft not available' };
    if (!to.unlocked) return { success: false, error: 'Destination airport not unlocked' };

    const distance = getDistance(fromCode, toCode);
    if (distance > aircraft.specs.range) {
      return { success: false, error: 'Route exceeds aircraft range' };
    }

    const flightHours = distance / aircraft.specs.cruiseSpeed;
    const fuelNeeded = (aircraft.specs.fuelBurnPerHour * flightHours) / aircraft.specs.fuelCapacity;
    if (fuelNeeded > aircraft.fuelLevel) {
      return { success: false, error: 'Insufficient fuel' };
    }

    const totalPayload = passengers * 100 + cargo;
    if (passengers > aircraft.specs.maxPassengers) {
      return { success: false, error: 'Exceeds passenger capacity' };
    }
    if (totalPayload > aircraft.specs.maxCargo) {
      return { success: false, error: 'Exceeds payload capacity' };
    }

    const flight = {
      id: `FL-${Date.now().toString(36).toUpperCase()}`,
      aircraftId,
      aircraftReg: aircraft.registration,
      from: fromCode,
      to: toCode,
      departureTime: { ...this.time },
      distance,
      flightHours,
      passengers,
      cargo,
      ticketPrice,
      status: 'scheduled',
      fuelBurned: 0,
      revenue: 0,
      completed: false,
    };

    aircraft.status = 'boarding';
    aircraft.destination = toCode;
    aircraft.passengers = passengers;
    aircraft.cargo = cargo;
    aircraft.fuelLevel -= fuelNeeded;

    this.flights.push(flight);
    
    return { success: true, flight };
  }

  refuelAircraft(aircraftId) {
    const aircraft = this.fleet.find((a) => a.id === aircraftId);
    if (!aircraft) return { success: false, error: 'Aircraft not found' };
    
    const fuelNeeded = 1 - aircraft.fuelLevel;
    const fuelCost = fuelNeeded * aircraft.specs.fuelCapacity * 0.01;
    
    if (this.finance.balance < fuelCost) {
      return { success: false, error: 'Insufficient funds' };
    }

    this.finance.balance -= fuelCost;
    this.finance.fuelCosts += fuelCost;
    this.finance.expenses += fuelCost;
    aircraft.fuelLevel = 1.0;
    
    return { success: true, cost: fuelCost };
  }

  purchaseAircraft(model, hubCode) {
    const specs = AIRCRAFT_TYPES[model];
    if (!specs) return { success: false, error: 'Unknown aircraft model' };
    
    if (this.finance.balance < specs.purchasePrice) {
      return { success: false, error: 'Insufficient funds' };
    }

    const count = this.fleet.length + 1;
    const aircraft = {
      id: `AC-${count.toString().padStart(3, '0')}`,
      registration: `N${count}${['SL','SK','SA','SN','SM'][count % 5]}L`,
      model,
      specs: { ...specs },
      status: 'idle',
      location: hubCode || 'JFK',
      destination: null,
      hoursFlown: 0,
      hoursSinceMaintenance: 0,
      fuelLevel: 1.0,
      passengers: 0,
      cargo: 0,
      flightHistory: [],
      purchasedAt: this.time.day,
      purchasePrice: specs.purchasePrice,
      depreciation: 0,
    };

    this.finance.balance -= specs.purchasePrice;
    this.fleet.push(aircraft);
    
    return { success: true, aircraft };
  }

  unlockAirport(code) {
    const airport = this.airports.find((a) => a.code === code);
    if (!airport) return { success: false, error: 'Airport not found' };
    if (airport.unlocked) return { success: false, error: 'Already unlocked' };
    
    if (this.finance.balance < airport.unlockCost) {
      return { success: false, error: 'Insufficient funds' };
    }

    this.finance.balance -= airport.unlockCost;
    this.finance.expenses += airport.unlockCost;
    airport.unlocked = true;
    
    return { success: true, cost: airport.unlockCost };
  }

  _processActiveFlights() {
    for (const flight of this.flights) {
      if (flight.completed || flight.status === 'scheduled') continue;
      
      const aircraft = this.fleet.find((a) => a.id === flight.aircraftId);
      if (!aircraft) continue;

      if (flight.status === 'boarding') {
        flight.status = 'in-flight';
        aircraft.status = 'in-flight';
        this._addNotification(`Flight ${flight.id} departed ${flight.from} → ${flight.to}`);
        continue;
      }

      if (flight.status === 'in-flight') {
        flight.fuelBurned += aircraft.specs.fuelBurnPerHour;
        aircraft.hoursFlown += 1;
        aircraft.hoursSinceMaintenance += 1;

        if (aircraft.hoursFlown >= flight.flightHours) {
          flight.status = 'completed';
          flight.completed = true;
          aircraft.status = 'idle';
          aircraft.location = flight.to;
          aircraft.passengers = 0;
          aircraft.cargo = 0;
          
          const passengerRevenue = flight.passengers * flight.ticketPrice;
          const cargoRevenue = flight.cargo * 0.5;
          flight.revenue = passengerRevenue + cargoRevenue;
          
          this.finance.totalFlightsCompleted++;
          this.finance.totalPassengersCarried += flight.passengers;
          this.metrics.flightsCompleted++;
          this.metrics.totalRevenue += flight.revenue;

          this._addNotification(
            `Flight ${flight.id} arrived at ${flight.to} | Revenue: $${Math.round(flight.revenue).toLocaleString()}`
          );
        }
      }
    }
  }

  _processMaintenance() {
    for (const aircraft of this.fleet) {
      if (aircraft.hoursSinceMaintenance >= aircraft.specs.maintenanceInterval) {
        aircraft.status = 'maintenance';
        this._addNotification(`${aircraft.registration} requires maintenance!`);
      }
    }
  }

  _calculateHourlyCosts() {
    for (const aircraft of this.fleet) {
      if (aircraft.status === 'in-flight') {
        const crewCost = aircraft.specs.crewRequired * 250;
        this.finance.crewCosts += crewCost;
        this.finance.expenses += crewCost;
        this.finance.balance -= crewCost;
      }

      if (aircraft.status === 'idle') {
        const parkingFee = 50;
        this.finance.airportFees += parkingFee;
        this.finance.expenses += parkingFee;
        this.finance.balance -= parkingFee;
      }
    }
  }

  _generateDemand() {}

  _processDailyRevenue() {
    const todayRevenue = this.flights
      .filter((f) => f.completed)
      .reduce((sum, f) => sum + f.revenue, 0);
    this.finance.revenue = todayRevenue;
  }

  _processDailyExpenses() {
    for (const aircraft of this.fleet) {
      const dailyDepreciation = aircraft.purchasePrice * 0.0001;
      aircraft.depreciation += dailyDepreciation;
    }
  }

  _processLoanPayment() {
    if (this.finance.loanBalance > 0) {
      const payment = Math.min(this.finance.loanPayment, this.finance.loanBalance);
      this.finance.balance -= payment;
      this.finance.loanBalance -= payment;
    }
  }

  _checkNotifications() {}

  _addNotification(msg) {
    this.notifications.push({
      id: `N-${Date.now().toString(36)}`,
      message: msg,
      time: { ...this.time },
      read: false,
    });
    if (this.notifications.length > 20) {
      this.notifications.shift();
    }
  }

  _calculateUnlockCost(size) {
    switch (size) {
      case 'major': return 500000;
      case 'medium': return 250000;
      case 'small': return 100000;
      default: return 250000;
    }
  }
}