/**
 * SkyLanes Simulation Engine
 * Core heartbeat loop orchestrating the GameState, APIs, and AI
 */

import { GameState } from './GameState.js';
import { getCurrentWeather, getWeatherForecast, calculateWeatherImpact, getStoredApiKey } from '../api/weatherApi.js';
import { getStoredEiaKey, getRegionalFuelPrice } from '../api/fuelApi.js';

export class SimulationEngine {
  constructor() {
    this.state = new GameState();
    this.running = false;
    this.speed = 1;
    this.tickInterval = null;
    this.listeners = [];
    this.lastRealTime = Date.now();

    // Time configuration
    this.SECONDS_PER_GAME_HOUR = 10;
    this.TICK_INTERVAL_MS = 100;
  }

  start(speed = 1) {
    if (this.running) return this;
    this.running = true;
    this.speed = speed;
    this.lastRealTime = Date.now();
    this.tickInterval = setInterval(() => this._tick(), this.TICK_INTERVAL_MS);
    this._emit('started', { speed: this.speed });
    return this;
  }

  stop() {
    this.running = false;
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    this._emit('stopped', {});
    return this;
  }

  togglePause() {
    return this.running ? this.stop() : this.start(this.speed);
  }

  setSpeed(speed) {
    this.speed = Math.max(0.5, Math.min(10, speed));
    if (this.running) {
      this.stop();
      this.start(this.speed);
    }
    this._emit('speedChanged', { speed: this.speed });
    return this;
  }

  on(event, callback) {
    this.listeners.push({ event, callback });
    return this;
  }

  off(event, callback) {
    this.listeners = this.listeners.filter(
      (l) => !(l.event === event && l.callback === callback)
    );
    return this;
  }

  getSnapshot() {
    return this.state.getSnapshot();
  }

  // Delegate game actions
  dispatchFlight(...args) { return this.state.dispatchFlight(...args); }
  refuelAircraft(...args) { return this.state.refuelAircraft(...args); }
  purchaseAircraft(...args) { return this.state.purchaseAircraft(...args); }
  unlockAirport(...args) { return this.state.unlockAirport(...args); }

  /**
   * Check weather at an airport (caches results)
   */
  async checkWeather(airportCode) {
    if (this.state.weatherCache[airportCode]) {
      return this.state.weatherCache[airportCode];
    }

    const airport = this.state.airports.find((a) => a.code === airportCode);
    if (!airport) return null;

    const apiKey = getStoredApiKey();
    const weather = await getCurrentWeather(airport.lat, airport.lon, apiKey);
    const impact = calculateWeatherImpact(weather);
    
    this.state.weatherCache[airportCode] = { weather, impact };
    return { weather, impact };
  }

  /**
   * Check fuel price at an airport's region
   */
  checkFuelPrice(airportCode) {
    const airport = this.state.airports.find((a) => a.code === airportCode);
    if (!airport) return null;
    
    if (!this.state.fuelPrices[airport.region]) {
      this.state.fuelPrices[airport.region] = getRegionalFuelPrice(airport.region);
    }
    return this.state.fuelPrices[airport.region];
  }

  // --- Private ---

  _tick() {
    if (!this.running) return;

    const now = Date.now();
    const deltaMs = now - this.lastRealTime;
    this.lastRealTime = now;

    // Advance game time
    const gameMinutesPerMs = (60 / this.SECONDS_PER_GAME_HOUR / 1000) * this.speed;
    const minutesAdvanced = deltaMs * gameMinutesPerMs;
    this._advanceTime(minutesAdvanced);

    // Process game logic
    this.state.processHour();

    // Check for day transition
    if (this._checkDayTransition()) {
      this.state.processDay();
      this._emit('newDay', { day: this.state.time.day });
    }

    // Track metrics and emit
    this.state.metrics.ticksProcessed++;
    this._emit('tick', this.getSnapshot());
  }

  _advanceTime(minutes) {
    this.state.time.minute += minutes;
    
    while (this.state.time.minute >= 60) {
      this.state.time.minute -= 60;
      this.state.time.hour++;
      
      if (this.state.time.hour >= 24) {
        this.state.time.hour = 0;
        this.state.time.day++;
      }
      
      this._emit('newHour', { hour: this.state.time.hour });
    }
  }

  _checkDayTransition() {
    return this.state.time.hour === 0 && this.state.time.minute < 5;
  }

  _emit(event, data) {
    for (const listener of this.listeners) {
      if (listener.event === event) {
        try { listener.callback(data); } catch (err) {
          console.error(`SimulationEngine listener [${event}]:`, err);
        }
      }
    }
  }
}

// Singleton
let instance = null;
export function getEngine() {
  if (!instance) {
    instance = new SimulationEngine();
  }
  return instance;
}

export default SimulationEngine;