import { useState, useEffect, useCallback, useRef } from 'react';
import { getEngine } from './engine/index.js';
import './App.css';

function App() {
  const [snapshot, setSnapshot] = useState(null);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const engineRef = useRef(null);

  useEffect(() => {
    const engine = getEngine();
    engineRef.current = engine;

    const handleTick = (snap) => setSnapshot(snap);
    engine.on('tick', handleTick);
    engine.on('started', () => setRunning(true));
    engine.on('stopped', () => setRunning(false));
    engine.on('speedChanged', (d) => setSpeed(d.speed));

    engine.start(1);

    return () => {
      engine.stop();
      engine.off('tick', handleTick);
    };
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleSetSpeed = useCallback((s) => {
    engineRef.current?.setSpeed(s);
  }, []);

  const handleDispatch = useCallback(async () => {
    const eng = engineRef.current;
    if (!eng) return;
    // Dispatch a test flight if an idle aircraft exists
    const snap = eng.getSnapshot();
    const idleAircraft = snap.fleet.find(a => a.status === 'idle');
    if (idleAircraft) {
      const dest = snap.airports.find(a => a.code !== idleAircraft.location && a.unlocked);
      if (dest) {
        const result = eng.dispatchFlight(idleAircraft.id, idleAircraft.location, dest.code, 100, 2000, 350);
        if (result.success) {
          // Check weather and fuel for the route
          await eng.checkWeather(dest.code);
          eng.checkFuelPrice(dest.code);
        }
      }
    }
  }, []);

  const formatTime = (t) => {
    if (!t) return '--:--';
    const h = Math.floor(t.hour).toString().padStart(2, '0');
    const m = Math.floor(t.minute).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  const s = snapshot;

  return (
    <div className="app">
      <header className="app-header">
        <h1>SKYLANES</h1>
        <p className="tagline">Airline Management Simulation</p>
      </header>

      <main>
        {/* Top Status Bar */}
        <div className="status-bar">
          <div className="status-item">
            <span className="status-label">Time</span>
            <span className="status-value accent">
              {s ? `Day ${s.time.day} ${formatTime(s.time)}` : 'Initializing...'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Balance</span>
            <span className="status-value green">
              {s ? `$${s.finance.balance.toLocaleString()}` : '...'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Fleet</span>
            <span className="status-value">{s ? `${s.fleet.filter(a => a.status === 'in-flight').length}/${s.fleet.length} Active` : '...'}</span>
          </div>
          <div className="status-item">
            <span className="status-label">Flights</span>
            <span className="status-value">{s ? s.metrics.flightsCompleted : '...'}</span>
          </div>
        </div>

        {/* Dashboard */}
        <div className="dashboard">
          {/* Fleet Card */}
          <div className="card">
            <h3>Fleet Roster</h3>
            <div className="fleet-list">
              {(s?.fleet || []).map((a) => (
                <div key={a.id} className={`aircraft-card status-${a.status}`}>
                  <div className="ac-header">
                    <span className="ac-reg">{a.registration}</span>
                    <span className={`badge ${a.status}`}>{a.status.toUpperCase()}</span>
                  </div>
                  <div className="ac-details">
                    <span>{a.model}</span>
                    <span>{a.location}{a.destination ? ` → ${a.destination}` : ''}</span>
                  </div>
                  <div className="ac-meta">
                    <span>Fuel: {Math.round(a.fuelLevel * 100)}%</span>
                    <span>Hrs: {a.hoursFlown.toFixed(0)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Finance Card */}
          <div className="card">
            <h3>Financial Overview</h3>
            {s ? (
              <div className="finance-details">
                <div className="fin-row">
                  <span>Revenue</span>
                  <span className="green">${s.finance.revenue.toLocaleString()}</span>
                </div>
                <div className="fin-row">
                  <span>Expenses</span>
                  <span className="red">${Math.round(s.finance.expenses).toLocaleString()}</span>
                </div>
                <div className="fin-row">
                  <span>Fuel Costs</span>
                  <span className="red">${Math.round(s.finance.fuelCosts).toLocaleString()}</span>
                </div>
                <div className="fin-row">
                  <span>Crew Costs</span>
                  <span className="red">${Math.round(s.finance.crewCosts).toLocaleString()}</span>
                </div>
                <div className="fin-row total">
                  <span>Balance</span>
                  <span className={s.finance.balance >= 0 ? 'green' : 'red'}>
                    ${s.finance.balance.toLocaleString()}
                  </span>
                </div>
                <div className="fin-row">
                  <span>Total Flights</span>
                  <span>{s.finance.totalFlightsCompleted}</span>
                </div>
                <div className="fin-row">
                  <span>Passengers</span>
                  <span>{s.finance.totalPassengersCarried.toLocaleString()}</span>
                </div>
              </div>
            ) : <p className="dim">Loading...</p>}
          </div>

          {/* Airports Card */}
          <div className="card">
            <h3>Airport Network</h3>
            <div className="airport-list">
              {(s?.airports || []).filter(a => a.unlocked).map((a) => (
                <div key={a.code} className="airport-item">
                  <span className="airport-code">{a.code}</span>
                  <span className="airport-name">{a.city}</span>
                  <span className="airport-slots">{a.slotsAvailable} slots</span>
                </div>
              ))}
              {s && s.airports.filter(a => !a.unlocked).length > 0 && (
                <div className="airport-locked">
                  <span className="dim">+{s.airports.filter(a => !a.unlocked).length} locked airports</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="controls-section">
          <div className="card controls-card">
            <div className="controls-row">
              <button className={`btn ${running ? 'btn-warning' : 'btn-success'}`} onClick={handleTogglePause}>
                {running ? '⏸ PAUSE' : '▶ PLAY'}
              </button>
              <div className="speed-group">
                <span className="speed-label">Speed</span>
                {[0.5, 1, 2, 5, 10].map((s) => (
                  <button key={s} className={`btn btn-speed ${speed === s ? 'active' : ''}`} onClick={() => handleSetSpeed(s)}>
                    {s}x
                  </button>
                ))}
              </div>
              <button className="btn btn-action" onClick={handleDispatch} disabled={!s?.fleet.some(a => a.status === 'idle')}>
                🛩 DISPATCH
              </button>
            </div>
            <div className="status-indicator-bar">
              <span className={`indicator ${running ? 'running' : 'paused'}`} />
              <span>{running ? 'Running' : 'Paused'}</span>
              {s && <span className="dim">Ticks: {s.metrics.ticksProcessed}</span>}
            </div>
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <p>SkyLanes v0.2.0</p>
        <p className="dim">Weather: OpenWeatherMap | Fuel: EIA | Multiplayer: Socket.IO</p>
      </footer>
    </div>
  );
}

export default App;