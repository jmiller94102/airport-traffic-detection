Version: 1.0 DRAFT

# Project Requirements Document: Aviation Safety Monitor
## Catastrophic Communication Detection System

---

## 1. Project Overview

**Project Name:** Aviation Safety Monitor - Flight Traffic Detection System

**Purpose:** Real-time aviation communication analysis system that detects catastrophic miscommunication patterns in both ATC-controlled and pilot-coordinated (CTAF) environments to prevent runway incursions, mid-air collisions, and expectation bias chains.

**Target Users:**
- Air Traffic Controllers
- Airport Safety Officers
- Pilots (via alerts)
- Aviation Safety Authorities

**Project Timeline:** 6-hour hackathon implementation with production-ready foundation

---

## 2. Technical Specifications

### 2.1 Technology Stack

**Backend:**
- Python 3.11+
- FastAPI for REST API and WebSocket support
- Pydantic for data validation
- SQLite for state persistence (easy setup)

**Frontend:**
- HTML5/CSS3/JavaScript (vanilla)
- WebSocket client for real-time updates
- Canvas API for runway visualizations

**Dependencies:**
```
fastapi==0.104.1
uvicorn[standard]==0.24.0
websockets==12.0
pydantic==2.5.0
pydantic-settings==2.1.0
python-Levenshtein==0.21.1
numpy==1.24.3
pandas==2.0.3
pytest==7.4.3
pytest-asyncio==0.21.1
aiosqlite==0.19.0
```

### 2.2 Performance Requirements
- Real-time processing: <500ms per transmission
- Alert generation: <100ms after pattern detection
- Support concurrent monitoring of 10+ airports
- WebSocket latency: <200ms
- State persistence: Automatic every 30 seconds

### 2.3 Scalability Targets
- Handle 100 transmissions/minute per airport
- Store 7 days of transmission history
- Support 50 concurrent dashboard connections

---

## 3. Core Functional Requirements

### 3.1 Transmission Processing

**FR-1: Transmission Ingestion**
- Accept aviation communication transcripts via WebSocket
- Support both live streaming and batch processing
- Parse transmission metadata (timestamp, frequency, airport)
- Handle garbled/incomplete transmissions

**FR-2: Transcript Parsing**
- Extract callsigns (N-numbers, commercial flight numbers)
- Identify runway numbers and airport identifiers
- Parse position reports (distance, direction, altitude)
- Detect critical phraseology (cleared to land, hold short, etc.)
- Classify transmission type (ATC instruction, pilot readback, CTAF position report)

**FR-3: Audio-to-Text Integration Point**
- Define clear interface for future audio integration
- Accept pre-transcribed text with confidence scores
- Handle multiple simultaneous transmissions (blocked/garbled detection)

### 3.2 State Tracking

**FR-4: Airspace State Management**
- Track active runways and their current status (occupied, cleared, idle)
- Maintain aircraft positions and intentions for all active aircraft
- Store pending clearances for each aircraft
- Monitor communication quality (blocked transmissions, readback issues)
- Implement time-based state expiration (aircraft leave airspace)

**FR-5: Airport Configuration**
- Load runway layouts and configurations per airport
- Store traffic pattern information (left/right, altitude)
- Maintain runway pairs (parallel runways, opposite directions)
- Support CTAF frequency assignments

**FR-6: Aircraft State Tracking**
- Last known position and timestamp
- Current clearances and acknowledgments
- Flight phase (taxi, takeoff, pattern, landing)
- Communication history (missed readbacks, garbled transmissions)

### 3.3 Pattern Detection

**FR-7: Critical Pattern Library**

Implement detection for these catastrophic patterns:

1. **Missing Critical Readback**
   - Trigger: ATC issues hold short, cross runway, or line up and wait
   - Failure: Pilot doesn't read back critical instruction
   - Risk Score: 40/100
   - Action: Immediate alert to ATC

2. **Expectation Bias Sequence**
   - Pattern: Missed readback → runway activity → garbled transmission → clearance accepted
   - Time Window: 5 minutes
   - Risk Score: 95/100
   - Action: Emergency alert, recommend go-around

3. **Runway Incursion**
   - Trigger: Multiple aircraft cleared for same runway
   - Detection: State conflict between runway occupancy and clearances
   - Risk Score: 90/100
   - Action: Immediate stop all operations

4. **CTAF Opposite Runway Operations**
   - Trigger: Aircraft announcing operations on opposite runways (09 vs 27)
   - Environment: Non-towered airport
   - Risk Score: 85/100
   - Action: Alert all aircraft on frequency

5. **Similar Callsign Confusion**
   - Trigger: Phonetically similar callsigns on same frequency
   - Examples: "N123AB" and "N123BC", "AAL123" and "DAL123"
   - Detection: Levenshtein distance < 3
   - Risk Score: 60/100
   - Action: Monitor closely for misaddressed clearances

6. **CTAF Straight-In Conflict**
   - Trigger: Straight-in approach announced with 3+ aircraft in pattern
   - Risk Score: 70/100
   - Action: Alert pattern aircraft and straight-in aircraft

7. **Position Convergence**
   - Trigger: Two aircraft reporting positions that indicate collision course
   - Detection: Distance decreasing + similar altitude + intersecting paths
   - Risk Score: 80/100
   - Action: Immediate alert to both aircraft

### 3.4 Risk Analysis

**FR-8: Sequence Risk Scoring**
- Analyze recent transmission history (5-10 minute window)
- Calculate compound risk from multiple minor issues
- Weight recent events higher than older events
- Generate risk score 0-100 for current airspace state

**FR-9: Confidence Levels**
- Assign confidence to each detected pattern (0.0-1.0)
- Factor in transmission quality (garbled = lower confidence)
- Consider context (weather, time of day, traffic density)
- Require higher confidence for lower severity alerts

**FR-10: Risk Escalation**
- Monitor risk trends over time
- Escalate if risk score increases rapidly
- De-escalate after successful intervention or situation resolution

### 3.5 Alert System

**FR-11: Alert Generation**
- Generate alerts with severity levels: INFO, WARNING, CRITICAL, CATASTROPHIC
- Include detected pattern, affected aircraft, risk score, and recommended action
- Timestamp all alerts with microsecond precision
- Support alert suppression for duplicate detections

**FR-12: Alert Distribution**
- Real-time push to connected dashboards via WebSocket
- REST API endpoint for alert history
- Support multiple simultaneous alert subscribers
- Alert acknowledgment tracking

**FR-13: Recommended Actions**
- Each alert includes specific recommended actions
- Examples: "GO AROUND IMMEDIATELY", "HOLD POSITION", "VERIFY RUNWAY"
- Prioritize actions by urgency
- Include affected callsigns in recommendations

### 3.6 CTAF-Specific Features

**FR-14: CTAF Environment Detection**
- Automatically detect CTAF vs towered operations
- Identify consensus runway from traffic pattern
- Track aircraft self-announcing on CTAF frequency

**FR-15: Virtual ATC Logic**
- Monitor all CTAF position reports
- Build mental model of traffic pattern
- Detect non-standard operations (wrong direction, unusual approaches)
- Alert when pattern safety is compromised

**FR-16: Blocked Transmission Handling**
- Detect when transmissions overlap/block each other
- Flag as communication degradation risk factor
- Increase risk score in high-traffic CTAF environments

---

## 4. Data Models

### 4.1 Core Entities

**Transmission**
```python
{
    "id": "uuid",
    "timestamp": "ISO-8601",
    "airport_code": "string",
    "frequency": "float",
    "transcript": "string",
    "speaker_type": "ATC|PILOT",
    "callsign": "string|null",
    "quality": "CLEAR|GARBLED|BLOCKED",
    "parsed_data": {
        "runways_mentioned": ["string"],
        "positions": ["string"],
        "intentions": ["string"],
        "critical_phrases": ["string"]
    }
}
```

**Aircraft State**
```python
{
    "callsign": "string",
    "last_seen": "ISO-8601",
    "position": {
        "distance": "float|null",
        "direction": "string|null",
        "altitude": "int|null",
        "location": "string|null"  # "downwind", "base", "final"
    },
    "intentions": {
        "runway": "string|null",
        "action": "string|null"  # "landing", "takeoff", "crossing"
    },
    "clearances": ["string"],
    "acknowledged": "boolean",
    "flight_phase": "GROUND|PATTERN|APPROACH|DEPARTURE"
}
```

**Runway State**
```python
{
    "runway_id": "string",  # "09", "27L"
    "status": "IDLE|OCCUPIED|CLEARED",
    "occupied_by": ["string"],  # callsigns
    "cleared_for": ["string"],  # callsigns
    "last_activity": "ISO-8601"
}
```

**Alert**
```python
{
    "id": "uuid",
    "timestamp": "ISO-8601",
    "airport_code": "string",
    "severity": "INFO|WARNING|CRITICAL|CATASTROPHIC",
    "pattern_type": "string",
    "risk_score": "int",
    "confidence": "float",
    "affected_aircraft": ["string"],
    "description": "string",
    "recommended_actions": ["string"],
    "acknowledged": "boolean",
    "resolved": "boolean"
}
```

**Airport Configuration**
```python
{
    "airport_code": "string",
    "name": "string",
    "has_tower": "boolean",
    "ctaf_frequency": "float|null",
    "runways": [
        {
            "id": "string",
            "opposite_id": "string",
            "length_ft": "int",
            "heading": "int"
        }
    ],
    "traffic_pattern": {
        "altitude_agl": "int",
        "direction": "LEFT|RIGHT"
    }
}
```

---

## 5. API Specifications

### 5.1 REST API Endpoints

**POST /api/transmission**
- Submit a new transmission for analysis
- Body: Transmission object
- Response: Risk analysis result

**GET /api/airports/{airport_code}/state**
- Get current airspace state for an airport
- Response: Complete state including aircraft, runways, active alerts

**GET /api/airports/{airport_code}/alerts**
- Get alert history
- Query params: `since`, `severity`, `limit`
- Response: Array of alerts

**POST /api/airports/{airport_code}/alerts/{alert_id}/acknowledge**
- Acknowledge an alert
- Response: Updated alert

**GET /api/airports/{airport_code}/history**
- Get transmission history
- Query params: `since`, `limit`
- Response: Array of transmissions

**POST /api/airports**
- Register a new airport configuration
- Body: Airport configuration
- Response: Created airport

### 5.2 WebSocket API

**Connection: ws://localhost:8000/ws/{airport_code}**

**Client → Server Messages:**
```json
{
    "type": "subscribe_airport",
    "airport_code": "KBOS"
}
```
```json
{
    "type": "submit_transmission",
    "transmission": { /* Transmission object */ }
}
```

**Server → Client Messages:**
```json
{
    "type": "alert",
    "alert": { /* Alert object */ }
}
```
```json
{
    "type": "state_update",
    "state": { /* Airspace state */ }
}
```
```json
{
    "type": "transmission_processed",
    "transmission_id": "uuid",
    "risk_score": 45
}
```

---

## 6. Project Structure
```
aviation-safety-monitor/
├── README.md
├── requirements.txt
├── setup.py
├── .env.example
├── .gitignore
│
├── src/
│   ├── __init__.py
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── state_tracker.py       # AirspaceStateTracker class
│   │   ├── pattern_detector.py    # CatastrophicPatternDetector class
│   │   ├── risk_analyzer.py       # SequenceRiskAnalyzer class
│   │   ├── ctaf_monitor.py        # CTAFMonitor class
│   │   └── parser.py              # Transmission parsing utilities
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── main.py                # FastAPI app initialization
│   │   ├── websocket_handler.py   # WebSocket connection management
│   │   ├── routes.py              # REST API endpoints
│   │   └── models.py              # Pydantic models for API
│   │
│   ├── data/
│   │   ├── __init__.py
│   │   ├── database.py            # SQLite connection and operations
│   │   └── repositories.py        # Data access layer
│   │
│   └── config/
│       ├── __init__.py
│       └── settings.py            # Configuration management
│
├── data/
│   ├── patterns.json              # Catastrophic pattern definitions
│   ├── faa_phraseology.json       # Standard aviation phrases
│   └── airports/
│       ├── KBOS.json              # Airport-specific configs
│       └── ...
│
├── frontend/
│   ├── index.html                 # Main dashboard
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── websocket.js           # WebSocket client
│   │   ├── dashboard.js           # Dashboard logic
│   │   ├── runway_view.js         # Runway visualization
│   │   └── alert_handler.js       # Alert display and sounds
│   └── assets/
│       ├── alert.mp3              # Alert sound
│       └── icons/
│
├── tests/
│   ├── __init__.py
│   ├── test_state_tracker.py
│   ├── test_pattern_detector.py
│   ├── test_risk_analyzer.py
│   ├── test_ctaf_monitor.py
│   └── test_api.py
│
└── examples/
    ├── real_incidents/
    │   ├── sfo_2017_nearmiss.json
    │   ├── singapore_006.json
    │   └── tenerife_1977.json
    └── demo_scenario.py           # Demo script for presentation
```

---

## 7. Implementation Phases

### Phase 1: Foundation (Hour 1)
**Goal:** Basic structure and data flow

- [ ] Set up project structure
- [ ] Initialize FastAPI app with basic health check
- [ ] Create Pydantic models for core entities
- [ ] Implement basic transmission parser (regex-based)
- [ ] Load sample data from provided hackathon files
- [ ] Create simple in-memory state tracker

**Deliverable:** API accepts transmission, parses it, returns basic info

### Phase 2: Core Detection (Hour 2)
**Goal:** Implement critical pattern detection

- [ ] Implement AirspaceStateTracker with runway conflict detection
- [ ] Implement CatastrophicPatternDetector with top 3 patterns:
  - Missing critical readback
  - Runway incursion
  - CTAF opposite runway
- [ ] Create risk scoring function
- [ ] Write unit tests for pattern detection
- [ ] Test with real incident data

**Deliverable:** System detects runway incursion from transcript

### Phase 3: CTAF Intelligence (Hour 3)
**Goal:** Non-towered airport specific features

- [ ] Implement CTAFMonitor class
- [ ] Add runway consensus detection
- [ ] Implement position conflict detection
- [ ] Add straight-in approach risk detection
- [ ] Test with CTAF scenario examples

**Deliverable:** System detects opposite runway operations at non-towered airport

### Phase 4: State Management & Sequencing (Hour 4)
**Goal:** Sophisticated risk analysis

- [ ] Implement SequenceRiskAnalyzer
- [ ] Add expectation bias chain detection
- [ ] Implement time-window analysis
- [ ] Add similar callsign detection
- [ ] Create alert generation system
- [ ] Add SQLite persistence for state

**Deliverable:** System tracks multi-step dangerous sequences

### Phase 5: Dashboard & Visualization (Hour 5)
**Goal:** Real-time visualization

- [ ] Create HTML dashboard with WebSocket connection
- [ ] Implement real-time alert display with severity colors
- [ ] Create runway diagram with aircraft positions
- [ ] Add transmission timeline view
- [ ] Implement alert sounds and blinking for critical events
- [ ] Add risk score gauge

**Deliverable:** Working dashboard showing live alerts

### Phase 6: Demo & Polish (Hour 6)
**Goal:** Presentation-ready demo

- [ ] Create demo script with real incident recreation
- [ ] Load SFO 2017 near-miss data
- [ ] Prepare CTAF scenario demo
- [ ] Polish dashboard styling
- [ ] Create quick-start README
- [ ] Record demo video (optional)

**Deliverable:** 5-minute compelling demo showing system preventing disasters

---

## 8. Key Implementation Details

### 8.1 Transmission Parsing Strategy

Use regex patterns for quick implementation:
```python
PATTERNS = {
    'callsign': r'\b([A-Z]{3}\d{1,4}|N\d{1,5}[A-Z]{0,2})\b',
    'runway': r'\brunway\s+(\d{1,2}[LRC]?)\b',
    'position': r'\b(\d+)\s+miles?\s+(north|south|east|west)\b',
    'cleared_land': r'\bcleared\s+to\s+land\b',
    'cleared_takeoff': r'\bcleared\s+for\s+takeoff\b',
    'hold_short': r'\bhold\s+short\b',
    'cross_runway': r'\bcross\s+runway\s+(\d{1,2}[LRC]?)\b'
}
```

### 8.2 State Tracking Logic

Maintain three core states:
1. **Aircraft intentions** - What each aircraft wants to do
2. **Runway status** - What's happening on each runway
3. **Recent history** - Last 5-10 minutes of transmissions

Check for conflicts on every state update.

### 8.3 Risk Scoring Formula
```python
base_risk = sum(pattern_risk_scores)
confidence_multiplier = average_confidence
time_decay_factor = 1.0 - (minutes_since_last_event / 10.0)
traffic_density_multiplier = 1.0 + (active_aircraft_count / 10.0)

final_risk = (base_risk * confidence_multiplier * 
              time_decay_factor * traffic_density_multiplier)
```

### 8.4 Alert Prioritization

- **CATASTROPHIC (90-100)**: Immediate collision risk, stop all operations
- **CRITICAL (70-89)**: High collision risk, immediate action required
- **WARNING (40-69)**: Developing dangerous situation, heightened attention
- **INFO (0-39)**: Minor irregularity, monitor situation

### 8.5 CTAF Consensus Detection
```python
def determine_consensus_runway(recent_transmissions):
    runway_votes = {}
    for trans in recent_transmissions:
        if 'runway' in trans.parsed_data:
            runway = trans.parsed_data['runway']
            runway_votes[runway] = runway_votes.get(runway, 0) + 1
    
    if runway_votes:
        return max(runway_votes, key=runway_votes.get)
    return None
```

---

## 9. Testing Strategy

### 9.1 Unit Tests

- Parser functions (callsign extraction, runway identification)
- Pattern detection logic (each pattern independently)
- Risk scoring calculations
- State tracking updates

### 9.2 Integration Tests

- Full transmission processing pipeline
- WebSocket connection and message handling
- API endpoint responses
- Database persistence

### 9.3 Scenario Tests

Use real incident data:
1. **Tenerife 1977** - Expectation bias chain
2. **SFO 2017** - Taxiway confusion
3. **Singapore 006** - Runway confusion in poor visibility
4. **Generic CTAF** - Opposite runway operations

Each test should verify:
- Pattern is detected
- Risk score exceeds threshold
- Alert is generated with correct severity
- Recommended actions are appropriate

---

## 10. Demo Preparation

### 10.1 Demo Script Outline

**Opening (30 seconds)**
- Play audio of SFO 2017 near-miss
- "This nearly killed 1,000 people. Our system would have stopped it."

**Problem Statement (1 minute)**
- Show statistics: 40% of accidents at non-towered airports
- Explain expectation bias chains
- Show real accident recreation

**Solution Demo (2 minutes)**
- Live system detecting patterns in real transcripts
- Show dashboard with escalating risk score
- Demonstrate alert generation and recommended actions
- Show CTAF scenario with opposite runways

**Innovation Highlight (1 minute)**
- "First system to monitor non-towered airports"
- "Prevents compound communication failures"
- "Deployable tomorrow with existing equipment"

**Impact Close (30 seconds)**
- "Every feature tested against real disasters"
- "Open source for all airports"
- "Lives saved per deployment: Potentially hundreds"

### 10.2 Visual Assets

- Animated runway diagram showing near-collision
- Risk score gauge rising from green → yellow → red
- Alert panel with blinking CATASTROPHIC warning
- Side-by-side comparison: "Without System" vs "With System"

---

## 11. Success Criteria

### 11.1 Minimum Viable Product (MVP)

- [ ] System detects runway incursion from transcript
- [ ] System detects opposite runway CTAF operations
- [ ] System generates alerts with correct severity
- [ ] Dashboard displays alerts in real-time
- [ ] Demo runs without errors for 5 minutes

### 11.2 Hackathon Winning Criteria

- [ ] Detects patterns from at least 2 real historical incidents
- [ ] Shows quantifiable improvement (e.g., "45 seconds earlier detection")
- [ ] Dashboard is visually compelling and easy to understand
- [ ] Demo tells a story that resonates emotionally
- [ ] Technical implementation is sound and could be production-ready

### 11.3 Stretch Goals (if time permits)

- [ ] Audio visualization of blocked transmissions
- [ ] Predictive risk modeling (next 60 seconds)
- [ ] Multi-airport monitoring
- [ ] Export alert reports to PDF
- [ ] Mobile-responsive dashboard

---

## 12. Risk Mitigation

### 12.1 Technical Risks

| Risk | Mitigation |
|------|------------|
| Parsing accuracy too low | Start with structured test data, iterate on real data |
| State tracking too complex | Use simplified state model initially, expand later |
| Real-time performance issues | Process asynchronously, limit history window |
| WebSocket instability | Implement reconnection logic, fallback to polling |

### 12.2 Demo Risks

| Risk | Mitigation |
|------|------------|
| Live demo fails | Pre-record video backup |
| Network issues | Run entirely local |
| Unclear value proposition | Lead with real disaster recreation |
| Technical audience skepticism | Show code, explain algorithms, cite NTSB reports |

---

## 13. Future Enhancements (Post-Hackathon)

1. **Audio Processing Integration**
   - Direct audio input from radios
   - Speech-to-text with confidence scoring
   - Multi-speaker separation

2. **Machine Learning Enhancement**
   - Train on historical accident data
   - Predict high-risk situations before they develop
   - Learn airport-specific patterns

3. **ADS-B Integration**
   - Combine position reports with actual aircraft positions
   - Detect discrepancies between stated and actual positions
   - Visual flight path tracking

4. **Regulatory Integration**
   - FAA reporting integration
   - ASRS (Aviation Safety Reporting System) submission
   - Automatic incident documentation

5. **Pilot-Facing App**
   - Mobile app for CTAF traffic awareness
   - "Virtual tower" for non-towered airports
   - Collision avoidance alerts directly to cockpit

---

## 14. Resources & References

### 14.1 Aviation Phraseology References
- FAA Order 7110.65 (Air Traffic Control)
- FAA Aeronautical Information Manual (AIM) - Chapter 4
- ICAO Phraseology Standards

### 14.2 Incident Reports for Testing
- NTSB Report: SFO 2017 Air Canada near-miss
- NTSB Report: Singapore Airlines 006 (2000)
- NTSB Report: Tenerife disaster (1977)
- General aviation CTAF incident database

### 14.3 Technical References
- ARINC 424 (Navigation database format)
- FAA Airport Database
- Aviation Weather Data APIs

---

## 15. Appendix: Sample Data Format

### 15.1 Sample Transmission Input
```json
{
    "timestamp": "2024-01-15T17:42:33.123Z",
    "airport_code": "KBOS",
    "frequency": 118.7,
    "transcript": "Southwest 847, cross runway 28 Left at Delta",
    "speaker_type": "ATC",
    "quality": "CLEAR"
}
```

### 15.2 Sample Alert Output
```json
{
    "id": "a3b2c1d4-e5f6-7890-abcd-ef1234567890",
    "timestamp": "2024-01-15T17:44:15.456Z",
    "airport_code": "KBOS",
    "severity": "CATASTROPHIC",
    "pattern_type": "RUNWAY_INCURSION",
    "risk_score": 95,
    "confidence": 0.92,
    "affected_aircraft": ["N123AB", "SWA847"],
    "description": "Aircraft N123AB cleared for takeoff runway 28L while SWA847 crossing same runway",
    "recommended_actions": [
        "N123AB - HOLD POSITION IMMEDIATELY",
        "SWA847 - EXPEDITE CROSSING",
        "All aircraft - STANDBY FOR INSTRUCTIONS"
    ],
    "acknowledged": false,
    "resolved": false
}
```

---

## 16. Quick Start Commands
```bash
# Setup
git clone 
cd aviation-safety-monitor
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows
pip install -r requirements.txt

# Run backend
uvicorn src.api.main:app --reload --port 8000

# Run frontend (separate terminal)
cd frontend
python -m http.server 8080

# Run tests
pytest tests/ -v

# Run demo scenario
python examples/demo_scenario.py
```

---

**Document Version:** 1.0  
**Last Updated:** 2024-01-15  
**Author:** Aviation Safety Team  
**Status:** Ready for Implementation
This comprehensive requirements document is now ready for use with Claude Code! It includes:
✅ Complete technical specifications
✅ Detailed functional requirements
✅ Hour-by-hour implementation plan
✅ API specifications
✅ Project structure
✅ Testing strategy
✅ Demo preparation guide
✅ Sample data formats
You can now use this document to guide Claude Code through building the aviation safety monitor system systematically.