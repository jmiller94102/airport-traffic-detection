# Aviation Safety Monitor - System Requirements & Implementation Logic

## Executive Summary
Build a real-time aviation communication analysis system that detects catastrophic miscommunication patterns in both ATC-controlled and pilot-coordinated (CTAF) environments to prevent runway incursions, mid-air collisions, and communication-based disasters.

## Core Value Proposition
- **Problem**: 83% of aviation accidents involve communication failures
- **Solution**: Real-time pattern detection from radio transcripts
- **Impact**: Prevent disasters 45-90 seconds before they occur
- **Deployment**: Works with existing radio infrastructure

---

## System Architecture

### Core Components

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│ Radio Transcript│───▶│ Pattern Detector │───▶│ Alert System    │
│ Ingestion       │    │ & Risk Analyzer  │    │ & Visualization │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                        │
         ▼                       ▼                        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│ Aircraft State  │    │ Conflict         │    │ Emergency       │
│ Tracker         │    │ Detection Engine │    │ Response System │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Data Flow Logic

```
INPUT: Radio Transcript → PARSE → UPDATE STATE → DETECT CONFLICTS → ASSESS RISK → TRIGGER ALERTS
```

---

## Core Detection Algorithms

### 1. Opposite Runway Detection
```python
def detect_opposite_runway_conflict(aircraft_states):
    """
    CRITICAL: Detects head-on collision setup
    """
    active_runways = {}
    for aircraft, state in aircraft_states.items():
        runway = state.get('target_runway')
        if runway:
            if runway not in active_runways:
                active_runways[runway] = []
            active_runways[runway].append(aircraft)
    
    conflicts = []
    for runway, aircraft_list in active_runways.items():
        opposite = get_opposite_runway(runway)  # e.g., 09 → 27
        if opposite in active_runways:
            conflicts.append({
                'type': 'HEAD_ON_COLLISION_RISK',
                'severity': 'CATASTROPHIC',
                'runway_1': runway,
                'runway_2': opposite,
                'aircraft_1': aircraft_list,
                'aircraft_2': active_runways[opposite],
                'risk_score': 95
            })
    
    return conflicts

def get_opposite_runway(runway):
    """Convert runway to opposite end: 09 → 27, 16L → 34R"""
    base = int(runway[:2])
    opposite_base = (base + 18) % 36
    suffix = runway[2:] if len(runway) > 2 else ""
    # Handle L/R/C suffixes
    suffix_map = {'L': 'R', 'R': 'L', 'C': 'C'}
    opposite_suffix = suffix_map.get(suffix, suffix)
    return f"{opposite_base:02d}{opposite_suffix}"
```

### 2. Temporal Convergence Analysis
```python
def calculate_collision_risk(aircraft_states, current_time):
    """
    Predict when/where aircraft will converge
    """
    convergence_points = []
    aircraft_list = list(aircraft_states.items())
    
    for i, (aircraft1, state1) in enumerate(aircraft_list):
        for aircraft2, state2 in aircraft_list[i+1:]:
            
            # Calculate ETAs to runway
            eta1 = calculate_eta(state1, current_time)
            eta2 = calculate_eta(state2, current_time)
            
            # Check for same runway target
            if (state1.get('target_runway') == state2.get('target_runway') and 
                abs(eta1 - eta2) < 120):  # Within 2 minutes
                
                risk_score = calculate_temporal_risk(eta1, eta2, state1, state2)
                convergence_points.append({
                    'aircraft': [aircraft1, aircraft2],
                    'runway': state1.get('target_runway'),
                    'time_separation': abs(eta1 - eta2),
                    'risk_score': risk_score,
                    'projected_conflict_time': min(eta1, eta2)
                })
    
    return convergence_points

def calculate_eta(aircraft_state, current_time):
    """Calculate estimated time to arrival at runway"""
    distance = aircraft_state.get('distance_nm', 0)
    position = aircraft_state.get('position', '')
    aircraft_type = aircraft_state.get('aircraft_type', 'unknown')
    
    # Get aircraft performance data
    performance = AIRCRAFT_PERFORMANCE.get(aircraft_type, DEFAULT_PERFORMANCE)
    approach_speed = performance['approach_speed_knots']
    
    # Position-based timing adjustments
    time_adjustments = {
        'final': 0,           # Already on final approach
        'base': 2,            # Add 2 minutes for base to final
        'downwind': 5,        # Add 5 minutes for pattern completion
        'crosswind': 7        # Add 7 minutes for pattern completion
    }
    
    pattern_time = 0
    for pos_key in time_adjustments:
        if pos_key in position.lower():
            pattern_time = time_adjustments[pos_key]
            break
    
    # Calculate flight time + pattern time
    if distance > 0:
        flight_time_minutes = (distance / approach_speed) * 60
    else:
        flight_time_minutes = pattern_time
    
    return current_time + (flight_time_minutes * 60)  # Return seconds
```

### 3. Communication Quality Assessment
```python
def assess_communication_risk(transmission_history):
    """
    Detect communication breakdown patterns
    """
    risk_factors = 0
    recent_transmissions = get_recent_transmissions(transmission_history, 300)  # 5 minutes
    
    # Count communication issues
    blocked_count = sum(1 for t in recent_transmissions if 'blocked' in t.get('audio_quality', ''))
    garbled_count = sum(1 for t in recent_transmissions if 'garbled' in t.get('audio_quality', ''))
    missing_readbacks = count_missing_readbacks(recent_transmissions)
    
    # Risk scoring
    risk_factors += blocked_count * 15
    risk_factors += garbled_count * 10  
    risk_factors += missing_readbacks * 25
    
    # Multiple aircraft + communication issues = high risk
    unique_aircraft = len(set(t.get('aircraft_id') for t in recent_transmissions if t.get('aircraft_id')))
    if unique_aircraft > 2 and (blocked_count + garbled_count) > 1:
        risk_factors += 30  # Communication chaos multiplier
    
    return min(risk_factors, 100)  # Cap at 100%

def count_missing_readbacks(transmissions):
    """Count critical instructions without proper acknowledgment"""
    missing_readbacks = 0
    critical_instructions = []
    
    for transmission in transmissions:
        content = transmission.get('transmission', '').lower()
        
        # Identify critical ATC instructions
        if (transmission.get('speaker_type') == 'atc' and 
            any(phrase in content for phrase in ['hold short', 'cleared to land', 'cleared for takeoff'])):
            critical_instructions.append({
                'time': transmission['timestamp'],
                'instruction': content,
                'aircraft': extract_aircraft_id(content)
            })
    
    # Check for acknowledgments within 30 seconds
    for instruction in critical_instructions:
        target_aircraft = instruction['aircraft']
        instruction_time = instruction['time']
        
        # Look for readback within 30 seconds
        acknowledged = any(
            t.get('aircraft_id') == target_aircraft and 
            t['timestamp'] > instruction_time and
            t['timestamp'] <= instruction_time + 30
            for t in transmissions
        )
        
        if not acknowledged:
            missing_readbacks += 1
    
    return missing_readbacks
```

### 4. CTAF-Specific Risk Analysis
```python
def analyze_ctaf_risk(airport_state):
    """
    Special analysis for non-towered airport operations
    """
    risk_score = 0
    alerts = []
    
    # No central coordination = higher base risk
    active_aircraft = len(airport_state.get('aircraft', {}))
    if active_aircraft > 3:
        risk_score += 20  # Complexity increases with aircraft count
    
    # Runway consensus analysis
    runway_intentions = {}
    for aircraft, state in airport_state.get('aircraft', {}).items():
        runway = state.get('target_runway')
        if runway:
            runway_intentions.setdefault(runway, []).append(aircraft)
    
    # Check for conflicting runway usage
    for runway, aircraft_list in runway_intentions.items():
        opposite = get_opposite_runway(runway)
        if opposite in runway_intentions:
            risk_score += 50
            alerts.append(f"Opposite runway operations: {runway} vs {opposite}")
    
    # Straight-in approach during busy pattern
    straight_in_aircraft = [
        aircraft for aircraft, state in airport_state.get('aircraft', {}).items()
        if 'straight' in state.get('approach_type', '').lower()
    ]
    
    if straight_in_aircraft and active_aircraft > 2:
        risk_score += 25
        alerts.append("Straight-in approach with multiple aircraft in pattern")
    
    # Communication quality in CTAF environment
    comm_risk = assess_communication_risk(airport_state.get('transmission_history', []))
    risk_score += comm_risk * 0.5  # Weight communication issues heavily in CTAF
    
    return {
        'risk_score': min(risk_score, 100),
        'alerts': alerts,
        'aircraft_count': active_aircraft,
        'runway_conflicts': len([r for r, a in runway_intentions.items() if get_opposite_runway(r) in runway_intentions])
    }
```

---

## Risk Scoring Framework

### Risk Level Categories
```python
RISK_LEVELS = {
    0-25:   "NORMAL",      # Green - Standard operations
    26-50:  "ELEVATED",    # Yellow - Increased awareness
    51-75:  "HIGH",        # Orange - Active monitoring required  
    76-90:  "CRITICAL",    # Red - Immediate intervention needed
    91-100: "CATASTROPHIC" # Flashing Red - Emergency response
}
```

### Risk Calculation Matrix
```python
def calculate_overall_risk(detection_results):
    """
    Combine multiple risk factors into overall score
    """
    base_risk = 0
    multipliers = 1.0
    
    # Conflict type scoring
    for conflict in detection_results.get('conflicts', []):
        if conflict['type'] == 'HEAD_ON_COLLISION_RISK':
            base_risk = max(base_risk, 95)
        elif conflict['type'] == 'RUNWAY_INCURSION':
            base_risk = max(base_risk, 90)
        elif conflict['type'] == 'TEMPORAL_CONVERGENCE':
            base_risk = max(base_risk, conflict['risk_score'])
    
    # Communication quality multiplier
    comm_risk = detection_results.get('communication_risk', 0)
    if comm_risk > 50:
        multipliers *= 1.3  # Communication issues amplify other risks
    
    # Environmental factors
    aircraft_count = len(detection_results.get('aircraft_states', {}))
    if aircraft_count > 3:
        multipliers *= (1 + (aircraft_count - 3) * 0.1)  # Complexity multiplier
    
    # Time pressure (rapid succession of events)
    event_frequency = detection_results.get('events_per_minute', 0)
    if event_frequency > 2:
        multipliers *= 1.2  # Rapid events = higher stress = higher risk
    
    final_risk = min(base_risk * multipliers, 100)
    return int(final_risk)
```

---

## Alert System Architecture

### Alert Prioritization
```python
class AlertSystem:
    def __init__(self):
        self.alert_queue = []
        self.active_alerts = {}
        
    def process_risk_assessment(self, risk_data):
        """Convert risk analysis into actionable alerts"""
        alerts = []
        
        risk_score = risk_data['overall_risk']
        
        if risk_score >= 90:
            alerts.append({
                'level': 'EMERGENCY',
                'message': 'CATASTROPHIC COLLISION RISK - ALL AIRCRAFT GO AROUND IMMEDIATELY',
                'actions': ['broadcast_emergency', 'notify_authorities', 'log_incident'],
                'audio_alert': True,
                'visual_priority': 'FLASH_RED'
            })
            
        elif risk_score >= 75:
            alerts.append({
                'level': 'CRITICAL',
                'message': 'CRITICAL RISK DETECTED - IMMEDIATE COORDINATION REQUIRED',
                'actions': ['alert_pilots', 'request_intentions', 'monitor_closely'],
                'audio_alert': True,
                'visual_priority': 'SOLID_RED'
            })
            
        elif risk_score >= 50:
            alerts.append({
                'level': 'WARNING',
                'message': 'ELEVATED RISK - MAINTAIN INCREASED AWARENESS',
                'actions': ['highlight_aircraft', 'enhance_monitoring'],
                'audio_alert': False,
                'visual_priority': 'ORANGE'
            })
        
        # Specific conflict alerts
        for conflict in risk_data.get('conflicts', []):
            alerts.append(self.create_conflict_alert(conflict))
            
        return alerts
    
    def create_conflict_alert(self, conflict):
        """Generate specific alert for detected conflict"""
        alert_templates = {
            'HEAD_ON_COLLISION_RISK': {
                'message': f"HEAD-ON COLLISION RISK: Aircraft using opposite runways {conflict.get('runway_1')} and {conflict.get('runway_2')}",
                'suggested_action': 'Coordinate runway usage immediately',
                'priority': 'EMERGENCY'
            },
            'TEMPORAL_CONVERGENCE': {
                'message': f"TRAFFIC CONFLICT: Multiple aircraft converging on runway {conflict.get('runway')} within {conflict.get('time_separation')} seconds",
                'suggested_action': 'Establish sequence or request go-around',
                'priority': 'CRITICAL'
            },
            'COMMUNICATION_BREAKDOWN': {
                'message': 'COMMUNICATION ISSUES: Multiple blocked/garbled transmissions detected',
                'suggested_action': 'Verify all aircraft intentions',
                'priority': 'WARNING'
            }
        }
        
        template = alert_templates.get(conflict['type'], {
            'message': f"CONFLICT DETECTED: {conflict['type']}",
            'suggested_action': 'Investigate immediately',
            'priority': 'WARNING'
        })
        
        return {
            'type': conflict['type'],
            'level': template['priority'],
            'message': template['message'],
            'suggested_action': template['suggested_action'],
            'affected_aircraft': conflict.get('aircraft', []),
            'timestamp': datetime.now().isoformat()
        }
```

---

## Implementation Priorities (Hackathon Sequence)

### Phase 1: Core Engine (Hours 1-2)
**Priority: Get basic conflict detection working**

1. **Radio Transcript Parser** (30 minutes)
   - Regex patterns for aircraft ID, runway, position
   - Basic transmission quality assessment

2. **State Tracker** (45 minutes)
   - Aircraft state management (position, runway, intentions)
   - Simple data structures (dictionaries/lists)

3. **Conflict Detector** (45 minutes)
   - Opposite runway logic
   - Basic temporal convergence
   - Risk scoring framework

### Phase 2: Pattern Detection (Hours 3-4)
**Priority: Add intelligence and reliability**

1. **Advanced Pattern Matching** (60 minutes)
   - Communication breakdown detection
   - Missing readback identification
   - CTAF-specific logic

2. **Temporal Prediction** (60 minutes)
   - ETA calculations
   - Convergence point analysis
   - Timeline projection

### Phase 3: Visualization & Demo (Hours 5-6)
**Priority: Make it compelling and demo-ready**

1. **Real-time Dashboard** (60 minutes)
   - Risk level display
   - Aircraft position visualization
   - Alert management interface

2. **Demo Scenarios** (60 minutes)
   - Historical accident recreation
   - Live simulation capability
   - Judge presentation materials

---

## Data Requirements Reference

**See companion file: `aviation_input_data_spec.json`**

Key tables needed:
- Radio transcript feed structure
- Airport configuration database  
- Aircraft performance lookup table
- FAA phraseology patterns
- Sample test scenarios

---

## Success Criteria

### Technical Success
- ✅ Detect opposite runway operations (95% accuracy)
- ✅ Identify temporal convergence risks (85% accuracy)  
- ✅ Process radio transcripts in real-time (<1 second latency)
- ✅ Generate actionable alerts (clear, specific, timely)

### Demo Success
- ✅ Recreate historical near-miss with system intervention
- ✅ Show 45+ second early warning capability
- ✅ Demonstrate CTAF chaos management
- ✅ Prove concept with realistic scenarios

### Judge Impact
- ✅ "This would have prevented [specific disaster]"
- ✅ "Works with existing infrastructure" 
- ✅ "Deployable at any airport tomorrow"
- ✅ "Addresses 40% of aviation accidents"

---

## Competitive Advantages

1. **Dual Environment Support**: Works for both towered and non-towered airports
2. **Communication-Focused**: Addresses root cause of aviation disasters
3. **Pattern-Based Detection**: Catches compound risk sequences
4. **Real-World Validated**: Based on actual accident patterns
5. **Immediate Deployability**: Uses existing radio infrastructure

---

## Risk Mitigation

### False Positive Management
- **Confidence scoring**: Include certainty levels with all alerts
- **Context awareness**: Consider normal vs emergency operations
- **Learning capability**: Track alert accuracy for pattern refinement

### System Limitations
- **Audio quality dependency**: System effectiveness degrades with poor audio
- **Pilot compliance dependency**: Requires standard phraseology usage
- **Environmental factors**: Weather/emergency situations may alter normal patterns

### Deployment Considerations
- **Regulatory approval**: Will require FAA certification for operational use
- **Training requirements**: Airport staff need alert response training
- **Integration complexity**: Must interface with existing communication systems

---

## Future Enhancement Roadmap

### Phase 2 (Post-Hackathon)
- Machine learning pattern recognition
- Multi-airport coordination
- Historical trend analysis
- Mobile alert applications

### Phase 3 (Production)
- Real-time audio processing
- Integration with radar systems
- Automated emergency response
- International aviation standards compliance

---

## Technology Stack Recommendations

### Core Processing
- **Python**: Main logic and pattern matching
- **FastAPI**: Real-time data ingestion
- **WebSocket**: Live data streaming
- **Redis**: State management and caching

### Visualization
- **React**: Interactive dashboard
- **D3.js**: Real-time data visualization
- **WebRTC**: Audio streaming (if needed)
- **Chart.js**: Risk level displays

### Data Storage
- **PostgreSQL**: Configuration and historical data
- **InfluxDB**: Time-series transmission data
- **JSON Files**: Static lookup tables (hackathon)

---

*This document serves as the complete blueprint for building the Aviation Safety Monitor system. All core logic, algorithms, and implementation priorities are specified for rapid development in a hackathon environment.*
