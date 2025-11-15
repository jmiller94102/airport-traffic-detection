# Aviation Safety Monitor - Frontend Dashboard

Real-time aviation communication analysis dashboard with catastrophic pattern detection visualization.

## Features

### 🎯 Core Components

- **Real-time Runway Visualization** - Canvas-based dynamic runway diagram with aircraft positions
- **WebSocket Integration** - Live connection to FastAPI backend for real-time updates
- **Alert System** - Multi-level alert display (INFO, WARNING, CRITICAL, CATASTROPHIC) with audio notifications
- **Risk Meter** - Visual gauge showing airspace risk level (0-100)
- **Communication Monitor** - Live transmission log with quality indicators (clear/garbled/blocked)
- **Pattern Detection Display** - Shows detected catastrophic patterns
- **Timeline Visualization** - Historical risk progression over time

### 🚨 Alert Severity Levels

- **INFO (0-39)** - Minor irregularities, monitor situation
- **WARNING (40-69)** - Developing dangerous situation, heightened attention
- **CRITICAL (70-89)** - High collision risk, immediate action required
- **CATASTROPHIC (90-100)** - Immediate collision risk, emergency intervention

### ✈️ Demo Scenarios

Built-in demo scenarios recreating real aviation incidents:

1. **SFO 2017 Near-Miss** - Taxiway confusion with multiple aircraft
2. **Tenerife 1977** - Expectation bias communication chain
3. **CTAF Opposite Runways** - Non-towered airport opposite runway operations
4. **Expectation Bias Chain** - Compound communication failures
5. **Similar Callsign Confusion** - Phonetically similar callsigns on same frequency

## Quick Start

### Running Locally

The frontend is pure HTML/CSS/JavaScript - no build process required!

```bash
# Navigate to frontend directory
cd frontend

# Option 1: Python HTTP Server (recommended)
python -m http.server 8080

# Option 2: Node.js HTTP Server
npx http-server -p 8080

# Option 3: PHP Built-in Server
php -S localhost:8080
```

Then open your browser to: `http://localhost:8080`

### Connecting to Backend

1. Start your FastAPI backend server on `localhost:8000`
2. In the dashboard, click **"CONNECT TO BACKEND"**
3. The WebSocket will automatically connect to `ws://localhost:8000/ws/KBOS`

### Running Demo Scenarios

1. Select a demo scenario from the dropdown
2. Click **"RUN SCENARIO"**
3. Watch the system detect patterns in real-time
4. Observe alerts, risk scores, and visualizations

## File Structure

```
frontend/
├── index.html              # Main dashboard page
├── css/
│   └── styles.css         # All styling (dark theme, animations)
├── js/
│   ├── websocket.js       # WebSocket client for backend communication
│   ├── runway_view.js     # Canvas-based runway visualization
│   ├── alert_handler.js   # Alert management and display
│   └── dashboard.js       # Main controller and demo scenarios
└── assets/
    ├── alert.mp3          # Alert sound (add your own)
    └── icons/             # Icons (optional)
```

## WebSocket API

The frontend expects the following WebSocket message types from the backend:

### Server → Client

**Alert Message:**
```json
{
  "type": "alert",
  "alert": {
    "id": "uuid",
    "timestamp": "ISO-8601",
    "severity": "CATASTROPHIC",
    "message": "Alert message",
    "affected_aircraft": ["AC759", "UAL1"],
    "recommended_actions": ["GO AROUND IMMEDIATELY"],
    "pattern_type": "RUNWAY_INCURSION",
    "risk_score": 95,
    "confidence": 0.92
  }
}
```

**State Update:**
```json
{
  "type": "state_update",
  "state": {
    "aircraft": {
      "AC759": {
        "position": { "distance": 5, "direction": "north" },
        "intentions": { "runway": "28R", "action": "landing" }
      }
    },
    "risk_score": 45
  }
}
```

**Transmission Processed:**
```json
{
  "type": "transmission_processed",
  "transmission_id": "uuid",
  "risk_score": 45
}
```

### Client → Server

**Subscribe to Airport:**
```json
{
  "type": "subscribe_airport",
  "airport_code": "KBOS"
}
```

**Submit Transmission:**
```json
{
  "type": "submit_transmission",
  "transmission": {
    "timestamp": "ISO-8601",
    "airport_code": "KBOS",
    "transcript": "Cessna 123, runway 09, cleared to land",
    "speaker_type": "ATC",
    "quality": "CLEAR"
  }
}
```

## Customization

### Changing Runways

Edit `runway_view.js` line 14-17:

```javascript
this.runways = [
    { id: '09', opposite: '27', angle: 90, length: 600 },
    { id: '16', opposite: '34', angle: 160, length: 500 }
];
```

### Adding New Demo Scenarios

In `dashboard.js`, add your scenario function:

```javascript
async _runMyScenario() {
    this.clearState();

    // Add transmissions
    this.addTransmission({
        timestamp: new Date().toISOString(),
        callsign: 'Tower',
        transcript: 'Your message here',
        quality: 'clear',
        isDanger: false
    });

    // Update risk
    this.updateRiskScore(45);

    // Add alerts
    alertHandler.addAlert({
        severity: 'WARNING',
        message: 'Your alert message'
    });
}
```

Then register it in the scenarios object (line 540):

```javascript
const scenarios = {
    my_scenario: () => this._runMyScenario()
};
```

### Styling

All colors and styling are in `css/styles.css`. Key color variables:

```css
--color-safe: #10b981 (green)
--color-caution: #f59e0b (orange)
--color-danger: #ef4444 (red)
--color-critical: #dc2626 (dark red)
--color-bg: #0a0a0a (dark background)
```

## Browser Compatibility

- **Chrome/Edge**: Full support ✅
- **Firefox**: Full support ✅
- **Safari**: Full support (may need user interaction for audio) ⚠️
- **Mobile**: Responsive design, touch-friendly ✅

## Performance

- Renders 60fps animations on runway canvas
- Handles 100+ transmissions/minute
- WebSocket auto-reconnect with exponential backoff
- Efficient DOM updates with event delegation

## Known Limitations

1. **Audio Autoplay** - Some browsers block audio autoplay. User must interact with page first.
2. **WebSocket Reconnection** - Max 5 reconnection attempts, then manual reconnection required.
3. **Demo Mode** - Simulated data only, replace with backend integration for production.
4. **Coordinate Conversion** - Simplified position conversion, needs proper projection for real coordinates.

## Future Enhancements

- [ ] ADS-B integration for actual aircraft positions
- [ ] Voice recognition for audio input
- [ ] Multi-airport monitoring dashboard
- [ ] Historical playback from recorded data
- [ ] Mobile app version
- [ ] Weather overlay on runway diagram
- [ ] 3D visualization mode

## Integration with Backend

This frontend is designed to work with the FastAPI backend defined in the project requirements. Key integration points:

1. **WebSocket Endpoint**: `ws://localhost:8000/ws/{airport_code}`
2. **REST API**: Endpoints for state, alerts, history (currently uses WebSocket only)
3. **Data Models**: Matches Pydantic models from backend

## Troubleshooting

**WebSocket won't connect:**
- Ensure backend is running on port 8000
- Check browser console for errors
- Verify CORS settings in backend

**Alerts have no sound:**
- Add an `alert.mp3` file to `assets/` folder
- Click anywhere on page first (browser autoplay policy)
- Check browser audio permissions

**Canvas not rendering:**
- Check browser console for errors
- Ensure canvas element has proper dimensions
- Try different browser

**Demo scenarios don't work:**
- Check browser console for errors
- Ensure all JS files are loaded
- Clear browser cache

## Contributing

To add features or fix bugs:

1. All code uses vanilla JavaScript (ES6+)
2. Follow existing code style (4-space indentation)
3. Add JSDoc comments for functions
4. Test in multiple browsers
5. Keep performance in mind (60fps target)

## License

Part of the Aviation Safety Monitor hackathon project.

## Credits

Built for the 2025 Aviation Safety Hackathon. Based on real NTSB incident reports to prevent future disasters.

**Remember**: This is a safety-critical system. Every feature is designed to save lives.
