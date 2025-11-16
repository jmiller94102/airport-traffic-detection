# PRP-012: Airspace State Tracker

**Domain**: Backend
**Phase**: Phase 2 - Core Detection
**Dependencies**: PRP-011 (Aviation Communication Parser)
**Status**: NOT STARTED
**Estimated Complexity**: Medium

---

## OBJECTIVE

Implement a real-time airspace state tracker that maintains comprehensive state for all active aircraft, runway statuses, active clearances, and recent transmissions. This component is critical for enabling pattern detection by providing current context for incoming aviation communications.

### Success Criteria
- [ ] Tracks 10+ concurrent aircraft with individual state (position, clearances, intentions)
- [ ] Updates state atomically in <10ms per update
- [ ] Implements time-based state expiration (3-minute default for stale aircraft)
- [ ] State queries complete in <50ms
- [ ] Thread-safe state updates for concurrent access
- [ ] Detects state conflicts (runway incursions, position conflicts)
- [ ] Memory usage <100MB for 50 aircraft
- [ ] All 5 quality gates passed
- [ ] TASKS.md updated with completion status

---

## CRITICAL REQUIREMENTS

### Aviation Safety Requirements (CLAUDE.md Pattern 2)
- **State Consistency**: Never allow impossible states (e.g., 2 aircraft cleared for same runway simultaneously)
- **Temporal Accuracy**: Track timestamps for all state changes to enable time-based analysis
- **Conflict Detection**: Immediately identify runway incursions, position conflicts, and clearance violations
- **Audit Trail**: Maintain recent transmission history for pattern detection and debugging

### Performance Requirements (project-requirements.md)
- **Real-time Updates**: State updates must complete in <10ms to support real-time processing
- **Fast Queries**: State queries must complete in <50ms for pattern detection responsiveness
- **Concurrent Aircraft**: Support tracking 10+ aircraft simultaneously without performance degradation
- **Memory Efficiency**: Total memory usage <100MB for 50 aircraft (≈2MB per aircraft)
- **Scalability**: Handle 100 transmissions/minute per airport without queuing

### Security Requirements
- **Input Validation**: Validate all state updates (aircraft positions, clearances)
- **State Integrity**: Prevent state corruption from malformed transmissions
- **PII Protection**: Callsigns and positions stored in memory only (not persisted yet)
- **Audit Logging**: Log all state changes for debugging and incident investigation

---

## IMPLEMENTATION STEPS

### Step 1: Define State Data Models

**Goal**: Create dataclasses for aircraft state, runway state, and airspace state representation.

**Files to Create/Modify**:
- `src/core/state_tracker.py` - Main state tracker implementation with all dataclasses

**Instructions**:
1. Create `AircraftState` dataclass with fields:
   - `callsign: str` - Aircraft identifier (AAL123, N12345)
   - `last_position: Optional[Dict[str, Any]]` - Last known position from parser
   - `clearances: List[str]` - Active clearances (cleared to land, hold short, etc.)
   - `flight_phase: str` - Current phase (TAXI, TAKEOFF, PATTERN, LANDING, AIRBORNE)
   - `last_seen: datetime` - Timestamp of last transmission
   - `communication_quality: List[TransmissionQuality]` - Recent quality history
   - `intentions: List[str]` - Pilot's stated intentions

2. Create `RunwayState` dataclass with fields:
   - `runway_id: str` - Runway identifier (28L, 09, etc.)
   - `status: str` - Current status (IDLE, OCCUPIED, CLEARED_FOR_LANDING, CLEARED_FOR_TAKEOFF)
   - `occupied_by: Optional[str]` - Callsign of aircraft currently on runway
   - `cleared_for: List[str]` - Callsigns with active clearances for this runway
   - `last_updated: datetime` - Timestamp of last status change

3. Create `AirspaceState` dataclass with fields:
   - `airport_code: str` - Airport identifier (KSFO, KBOS)
   - `aircraft: Dict[str, AircraftState]` - Dict mapping callsign → state
   - `runways: Dict[str, RunwayState]` - Dict mapping runway_id → state
   - `recent_transmissions: List[ParsedTransmission]` - Last N transmissions (for pattern detection)
   - `last_updated: datetime` - Timestamp of last state change

**Code Example**:
```python
"""
Airspace State Tracker

Maintains real-time state of aircraft positions, runway status, active clearances,
and recent transmissions for pattern detection.
"""

from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from threading import Lock
from src.core.parser import ParsedTransmission, TransmissionQuality


@dataclass
class AircraftState:
    """State tracking for a single aircraft."""

    callsign: str
    last_position: Optional[Dict[str, Any]] = None
    clearances: List[str] = field(default_factory=list)
    flight_phase: str = "UNKNOWN"  # TAXI, TAKEOFF, PATTERN, LANDING, AIRBORNE
    last_seen: datetime = field(default_factory=datetime.utcnow)
    communication_quality: List[TransmissionQuality] = field(default_factory=list)
    intentions: List[str] = field(default_factory=list)


@dataclass
class RunwayState:
    """State tracking for a single runway."""

    runway_id: str
    status: str = "IDLE"  # IDLE, OCCUPIED, CLEARED_FOR_LANDING, CLEARED_FOR_TAKEOFF
    occupied_by: Optional[str] = None
    cleared_for: List[str] = field(default_factory=list)
    last_updated: datetime = field(default_factory=datetime.utcnow)


@dataclass
class AirspaceState:
    """Complete state of airspace at an airport."""

    airport_code: str
    aircraft: Dict[str, AircraftState] = field(default_factory=dict)
    runways: Dict[str, RunwayState] = field(default_factory=dict)
    recent_transmissions: List[ParsedTransmission] = field(default_factory=list)
    last_updated: datetime = field(default_factory=datetime.utcnow)
```

**Expected Outcome**: State data models defined with proper type hints and default values.

**Validation**:
```bash
# Verify imports and type checking
mypy src/core/state_tracker.py
```

---

### Step 2: Implement AirspaceStateTracker Class

**Goal**: Create main tracker class with state update and query methods.

**Files to Modify**:
- `src/core/state_tracker.py` - Add AirspaceStateTracker class

**Instructions**:
1. Create `AirspaceStateTracker` class with:
   - `__init__(airport_code: str, max_transmissions: int = 50)` - Initialize with airport
   - `_lock: Lock` - Thread lock for concurrent access safety
   - `_state: AirspaceState` - Internal state object
   - `_expiration_time: timedelta` - Default 3 minutes for stale aircraft removal

2. Implement core update methods:
   - `update_from_transmission(parsed: ParsedTransmission) -> None` - Main state update entry point
   - `_update_aircraft_state(parsed: ParsedTransmission) -> None` - Update aircraft state
   - `_update_runway_state(parsed: ParsedTransmission) -> None` - Update runway state
   - `_add_transmission(parsed: ParsedTransmission) -> None` - Add to recent transmissions list

3. Implement query methods:
   - `get_aircraft(callsign: str) -> Optional[AircraftState]` - Query single aircraft
   - `get_all_aircraft() -> List[AircraftState]` - Query all active aircraft
   - `get_runway(runway_id: str) -> Optional[RunwayState]` - Query single runway
   - `get_all_runways() -> List[RunwayState]` - Query all runways
   - `get_recent_transmissions(limit: int = 10) -> List[ParsedTransmission]` - Recent history

4. Implement maintenance methods:
   - `expire_stale_aircraft() -> List[str]` - Remove aircraft not seen in 3+ minutes
   - `clear_state() -> None` - Reset all state (for testing)

**Code Example**:
```python
class AirspaceStateTracker:
    """
    Real-time airspace state tracker.

    Thread-safe tracker for aircraft positions, runway status, and clearances.
    Supports atomic updates and fast queries for pattern detection.
    """

    def __init__(self, airport_code: str, max_transmissions: int = 50):
        """
        Initialize airspace state tracker.

        Args:
            airport_code: Airport identifier (KSFO, KBOS, etc.)
            max_transmissions: Max recent transmissions to keep (default 50)
        """
        self._lock = Lock()
        self._state = AirspaceState(airport_code=airport_code)
        self._max_transmissions = max_transmissions
        self._expiration_time = timedelta(minutes=3)

    def update_from_transmission(self, parsed: ParsedTransmission) -> None:
        """
        Update state from parsed transmission.

        Thread-safe atomic update of aircraft and runway state.

        Args:
            parsed: ParsedTransmission from parser
        """
        with self._lock:
            # Update aircraft state
            self._update_aircraft_state(parsed)

            # Update runway state
            self._update_runway_state(parsed)

            # Add to recent transmissions
            self._add_transmission(parsed)

            # Update timestamp
            self._state.last_updated = datetime.utcnow()

    def _update_aircraft_state(self, parsed: ParsedTransmission) -> None:
        """Update aircraft state from transmission."""
        for callsign in parsed.callsigns:
            if callsign not in self._state.aircraft:
                # New aircraft
                self._state.aircraft[callsign] = AircraftState(callsign=callsign)

            aircraft = self._state.aircraft[callsign]

            # Update position if available
            if parsed.positions:
                aircraft.last_position = parsed.positions[0]

            # Update clearances
            if "cleared to land" in parsed.critical_phrases:
                aircraft.clearances.append("cleared to land")
                aircraft.flight_phase = "LANDING"
            if "cleared for takeoff" in parsed.critical_phrases:
                aircraft.clearances.append("cleared for takeoff")
                aircraft.flight_phase = "TAKEOFF"
            if "hold short" in parsed.critical_phrases:
                aircraft.clearances.append("hold short")
                aircraft.flight_phase = "TAXI"

            # Update communication quality history
            aircraft.communication_quality.append(parsed.quality)
            if len(aircraft.communication_quality) > 10:
                aircraft.communication_quality.pop(0)

            # Update intentions
            aircraft.intentions = parsed.intentions

            # Update last seen
            aircraft.last_seen = datetime.utcnow()

    def _update_runway_state(self, parsed: ParsedTransmission) -> None:
        """Update runway state from transmission."""
        for runway_id in parsed.runways:
            if runway_id not in self._state.runways:
                # New runway
                self._state.runways[runway_id] = RunwayState(runway_id=runway_id)

            runway = self._state.runways[runway_id]

            # Update runway status based on critical phrases
            if "cleared to land" in parsed.critical_phrases:
                runway.status = "CLEARED_FOR_LANDING"
                if parsed.callsigns:
                    runway.cleared_for.append(parsed.callsigns[0])
            elif "cleared for takeoff" in parsed.critical_phrases:
                runway.status = "CLEARED_FOR_TAKEOFF"
                if parsed.callsigns:
                    runway.cleared_for.append(parsed.callsigns[0])
            elif "hold short" in parsed.critical_phrases:
                # Aircraft holding, runway idle or occupied by others
                pass

            runway.last_updated = datetime.utcnow()

    def _add_transmission(self, parsed: ParsedTransmission) -> None:
        """Add transmission to recent history."""
        self._state.recent_transmissions.append(parsed)

        # Trim to max size
        if len(self._state.recent_transmissions) > self._max_transmissions:
            self._state.recent_transmissions.pop(0)

    def get_aircraft(self, callsign: str) -> Optional[AircraftState]:
        """Get state for specific aircraft."""
        with self._lock:
            return self._state.aircraft.get(callsign)

    def get_all_aircraft(self) -> List[AircraftState]:
        """Get all active aircraft."""
        with self._lock:
            return list(self._state.aircraft.values())

    def get_runway(self, runway_id: str) -> Optional[RunwayState]:
        """Get state for specific runway."""
        with self._lock:
            return self._state.runways.get(runway_id)

    def get_all_runways(self) -> List[RunwayState]:
        """Get all tracked runways."""
        with self._lock:
            return list(self._state.runways.values())

    def get_recent_transmissions(self, limit: int = 10) -> List[ParsedTransmission]:
        """Get recent transmissions."""
        with self._lock:
            return self._state.recent_transmissions[-limit:]

    def expire_stale_aircraft(self) -> List[str]:
        """
        Remove aircraft not seen in expiration time.

        Returns:
            List of expired callsigns
        """
        with self._lock:
            now = datetime.utcnow()
            expired = []

            for callsign, aircraft in list(self._state.aircraft.items()):
                if now - aircraft.last_seen > self._expiration_time:
                    expired.append(callsign)
                    del self._state.aircraft[callsign]

            return expired

    def clear_state(self) -> None:
        """Clear all state (for testing)."""
        with self._lock:
            self._state.aircraft.clear()
            self._state.runways.clear()
            self._state.recent_transmissions.clear()
```

**Expected Outcome**: Fully functional state tracker with thread-safe updates and queries.

**Validation**:
```bash
# Test basic functionality
python -c "from src.core.state_tracker import AirspaceStateTracker; tracker = AirspaceStateTracker('KSFO'); print('State tracker initialized')"
```

---

### Step 3: Implement Conflict Detection

**Goal**: Add methods to detect state conflicts (runway incursions, position conflicts).

**Files to Modify**:
- `src.core/state_tracker.py` - Add conflict detection methods

**Instructions**:
1. Create `ConflictType` enum:
   - `RUNWAY_INCURSION` - Multiple aircraft cleared for same runway
   - `POSITION_CONFLICT` - Aircraft in same position/altitude
   - `CLEARANCE_VIOLATION` - Aircraft acting without clearance

2. Create `StateConflict` dataclass:
   - `conflict_type: ConflictType`
   - `affected_aircraft: List[str]`
   - `runway_id: Optional[str]`
   - `description: str`
   - `severity: str` - INFO, WARNING, CRITICAL, CATASTROPHIC

3. Add conflict detection methods to `AirspaceStateTracker`:
   - `check_runway_conflicts() -> List[StateConflict]` - Detect runway incursions
   - `check_position_conflicts() -> List[StateConflict]` - Detect position overlaps
   - `check_all_conflicts() -> List[StateConflict]` - Run all conflict checks

**Code Example**:
```python
from enum import Enum


class ConflictType(Enum):
    """Types of state conflicts."""

    RUNWAY_INCURSION = "RUNWAY_INCURSION"
    POSITION_CONFLICT = "POSITION_CONFLICT"
    CLEARANCE_VIOLATION = "CLEARANCE_VIOLATION"


@dataclass
class StateConflict:
    """Detected state conflict."""

    conflict_type: ConflictType
    affected_aircraft: List[str]
    runway_id: Optional[str] = None
    description: str = ""
    severity: str = "WARNING"  # INFO, WARNING, CRITICAL, CATASTROPHIC


# Add to AirspaceStateTracker class:

def check_runway_conflicts(self) -> List[StateConflict]:
    """
    Check for runway incursion conflicts.

    Detects:
    - Multiple aircraft cleared for same runway
    - Aircraft cleared for occupied runway
    - Conflicting clearances (landing vs takeoff)

    Returns:
        List of detected conflicts
    """
    conflicts = []

    with self._lock:
        for runway_id, runway in self._state.runways.items():
            # Check for multiple clearances on same runway
            if len(runway.cleared_for) > 1:
                conflicts.append(
                    StateConflict(
                        conflict_type=ConflictType.RUNWAY_INCURSION,
                        affected_aircraft=runway.cleared_for.copy(),
                        runway_id=runway_id,
                        description=(
                            f"Multiple aircraft cleared for runway {runway_id}: "
                            f"{', '.join(runway.cleared_for)}"
                        ),
                        severity="CATASTROPHIC",
                    )
                )

    return conflicts


def check_position_conflicts(self) -> List[StateConflict]:
    """
    Check for position conflicts between aircraft.

    Detects:
    - Aircraft at same position/altitude
    - Converging aircraft (distance decreasing)

    Returns:
        List of detected conflicts
    """
    conflicts = []

    with self._lock:
        aircraft_list = list(self._state.aircraft.values())

        # Check all pairs for position conflicts
        for i, aircraft1 in enumerate(aircraft_list):
            for aircraft2 in aircraft_list[i + 1 :]:
                if (
                    aircraft1.last_position
                    and aircraft2.last_position
                    and aircraft1.last_position.get("location")
                    == aircraft2.last_position.get("location")
                    and aircraft1.last_position.get("altitude")
                    == aircraft2.last_position.get("altitude")
                ):
                    conflicts.append(
                        StateConflict(
                            conflict_type=ConflictType.POSITION_CONFLICT,
                            affected_aircraft=[
                                aircraft1.callsign,
                                aircraft2.callsign,
                            ],
                            description=(
                                f"Position conflict: {aircraft1.callsign} and "
                                f"{aircraft2.callsign} at same location/altitude"
                            ),
                            severity="CRITICAL",
                        )
                    )

    return conflicts


def check_all_conflicts(self) -> List[StateConflict]:
    """
    Run all conflict detection checks.

    Returns:
        List of all detected conflicts
    """
    conflicts = []
    conflicts.extend(self.check_runway_conflicts())
    conflicts.extend(self.check_position_conflicts())
    return conflicts
```

**Expected Outcome**: Conflict detection working for runway incursions and position conflicts.

**Validation**:
```python
# Test conflict detection
from src.core.state_tracker import AirspaceStateTracker
from src.core.parser import parse_transmission

tracker = AirspaceStateTracker("KSFO")

# Simulate runway incursion
trans1 = parse_transmission("AAL123 cleared to land runway 28L")
trans2 = parse_transmission("SWA456 cleared for takeoff runway 28L")

tracker.update_from_transmission(trans1)
tracker.update_from_transmission(trans2)

conflicts = tracker.check_all_conflicts()
assert len(conflicts) > 0
assert conflicts[0].conflict_type.value == "RUNWAY_INCURSION"
print("Conflict detection working!")
```

---

### Step 4: Add Performance Optimizations

**Goal**: Ensure state updates complete in <10ms and queries in <50ms.

**Files to Modify**:
- `src/core/state_tracker.py` - Add performance optimizations

**Instructions**:
1. Add indexes for fast lookups:
   - Aircraft dictionary already indexed by callsign (O(1) lookup)
   - Runway dictionary already indexed by runway_id (O(1) lookup)

2. Optimize expiration check:
   - Only check expiration when explicitly called (not on every update)
   - Consider adding background thread for automatic expiration (future enhancement)

3. Optimize transmission history:
   - Use deque instead of list for O(1) pop from front
   - Limit size to prevent unbounded growth

4. Add timing instrumentation for validation

**Code Example**:
```python
from collections import deque

# In __init__:
self._state.recent_transmissions = deque(maxlen=max_transmissions)

# Modify _add_transmission:
def _add_transmission(self, parsed: ParsedTransmission) -> None:
    """Add transmission to recent history."""
    self._state.recent_transmissions.append(parsed)
    # deque automatically removes oldest when maxlen exceeded
```

**Expected Outcome**: State updates consistently <10ms, queries <50ms.

**Validation**:
```python
import time

# Test update performance
tracker = AirspaceStateTracker("KSFO")
transmission = parse_transmission("AAL123 cleared to land runway 28L")

start = time.time()
tracker.update_from_transmission(transmission)
elapsed = (time.time() - start) * 1000

assert elapsed < 10, f"Update took {elapsed:.2f}ms, should be <10ms"
print(f"Update performance: {elapsed:.2f}ms ✓")

# Test query performance
start = time.time()
aircraft = tracker.get_all_aircraft()
elapsed = (time.time() - start) * 1000

assert elapsed < 50, f"Query took {elapsed:.2f}ms, should be <50ms"
print(f"Query performance: {elapsed:.2f}ms ✓")
```

---

### Step 5: Update Module Exports

**Goal**: Export state tracker classes from core module.

**Files to Modify**:
- `src/core/__init__.py` - Add state tracker exports

**Instructions**:
1. Import state tracker classes
2. Add to `__all__` list for public API

**Code Example**:
```python
"""
Core aviation safety monitoring components.

This package contains the core pattern detection and state tracking
components for the Aviation Safety Monitor system.
"""

from src.core.parser import (
    ParsedTransmission,
    TransmissionQuality,
    SpeakerType,
    parse_transmission,
)
from src.core.state_tracker import (
    AircraftState,
    RunwayState,
    AirspaceState,
    AirspaceStateTracker,
    ConflictType,
    StateConflict,
)

__all__ = [
    # Parser exports
    "ParsedTransmission",
    "TransmissionQuality",
    "SpeakerType",
    "parse_transmission",
    # State tracker exports
    "AircraftState",
    "RunwayState",
    "AirspaceState",
    "AirspaceStateTracker",
    "ConflictType",
    "StateConflict",
]
```

**Expected Outcome**: State tracker classes accessible from `src.core` module.

**Validation**:
```bash
python -c "from src.core import AirspaceStateTracker; print('Exports working ✓')"
```

---

### Step 6: Write Comprehensive Tests

**Goal**: Achieve >80% test coverage with comprehensive unit tests.

**Files to Create**:
- `tests/test_state_tracker.py` - Comprehensive test suite

**Instructions**:
1. Create test classes:
   - `TestAircraftState` - Test aircraft state dataclass
   - `TestRunwayState` - Test runway state dataclass
   - `TestStateUpdates` - Test state update methods
   - `TestStateQueries` - Test state query methods
   - `TestConflictDetection` - Test conflict detection
   - `TestStateExpiration` - Test stale aircraft removal
   - `TestConcurrency` - Test thread safety
   - `TestPerformance` - Test update/query performance

2. Write tests for each method in AirspaceStateTracker

3. Write integration tests for complete workflows

**Code Example**:
```python
"""
Unit tests for airspace state tracker.
"""

import pytest
import time
from datetime import datetime, timedelta
from threading import Thread
from src.core.state_tracker import (
    AirspaceStateTracker,
    AircraftState,
    RunwayState,
    ConflictType,
)
from src.core.parser import parse_transmission


class TestStateUpdates:
    """Test state update functionality."""

    def test_update_aircraft_from_transmission(self):
        """Test aircraft state updated from transmission."""
        tracker = AirspaceStateTracker("KSFO")
        transmission = parse_transmission("AAL123 cleared to land runway 28L")

        tracker.update_from_transmission(transmission)

        aircraft = tracker.get_aircraft("AAL123")
        assert aircraft is not None
        assert aircraft.callsign == "AAL123"
        assert "cleared to land" in aircraft.clearances
        assert aircraft.flight_phase == "LANDING"

    def test_update_runway_from_transmission(self):
        """Test runway state updated from transmission."""
        tracker = AirspaceStateTracker("KSFO")
        transmission = parse_transmission("AAL123 cleared to land runway 28L")

        tracker.update_from_transmission(transmission)

        runway = tracker.get_runway("28L")
        assert runway is not None
        assert runway.runway_id == "28L"
        assert runway.status == "CLEARED_FOR_LANDING"
        assert "AAL123" in runway.cleared_for

    def test_multiple_aircraft_tracking(self):
        """Test tracking multiple aircraft simultaneously."""
        tracker = AirspaceStateTracker("KSFO")

        transmissions = [
            "AAL123 cleared to land runway 28L",
            "SWA456 hold short of runway 28R",
            "N12345 10 miles north inbound",
            "DAL789 downwind for runway 28L",
        ]

        for trans in transmissions:
            tracker.update_from_transmission(parse_transmission(trans))

        aircraft = tracker.get_all_aircraft()
        assert len(aircraft) >= 4


class TestConflictDetection:
    """Test conflict detection."""

    def test_runway_incursion_detection(self):
        """Test detection of runway incursion."""
        tracker = AirspaceStateTracker("KSFO")

        # Two aircraft cleared for same runway
        trans1 = parse_transmission("AAL123 cleared to land runway 28L")
        trans2 = parse_transmission("SWA456 cleared for takeoff runway 28L")

        tracker.update_from_transmission(trans1)
        tracker.update_from_transmission(trans2)

        conflicts = tracker.check_runway_conflicts()

        assert len(conflicts) > 0
        assert conflicts[0].conflict_type == ConflictType.RUNWAY_INCURSION
        assert "AAL123" in conflicts[0].affected_aircraft
        assert "SWA456" in conflicts[0].affected_aircraft
        assert conflicts[0].severity == "CATASTROPHIC"

    def test_no_conflict_different_runways(self):
        """Test no conflict when aircraft on different runways."""
        tracker = AirspaceStateTracker("KSFO")

        trans1 = parse_transmission("AAL123 cleared to land runway 28L")
        trans2 = parse_transmission("SWA456 cleared for takeoff runway 28R")

        tracker.update_from_transmission(trans1)
        tracker.update_from_transmission(trans2)

        conflicts = tracker.check_runway_conflicts()

        assert len(conflicts) == 0


class TestStateExpiration:
    """Test state expiration."""

    def test_expire_stale_aircraft(self):
        """Test removal of stale aircraft."""
        tracker = AirspaceStateTracker("KSFO")

        # Add aircraft
        trans = parse_transmission("AAL123 cleared to land runway 28L")
        tracker.update_from_transmission(trans)

        # Manually set last_seen to 5 minutes ago
        aircraft = tracker.get_aircraft("AAL123")
        aircraft.last_seen = datetime.utcnow() - timedelta(minutes=5)

        # Expire stale aircraft
        expired = tracker.expire_stale_aircraft()

        assert "AAL123" in expired
        assert tracker.get_aircraft("AAL123") is None


class TestPerformance:
    """Test performance requirements."""

    def test_update_performance(self):
        """Test state update completes in <10ms."""
        tracker = AirspaceStateTracker("KSFO")
        transmission = parse_transmission("AAL123 cleared to land runway 28L")

        start = time.time()
        tracker.update_from_transmission(transmission)
        elapsed = (time.time() - start) * 1000

        assert elapsed < 10, f"Update took {elapsed:.2f}ms, should be <10ms"

    def test_query_performance(self):
        """Test state query completes in <50ms."""
        tracker = AirspaceStateTracker("KSFO")

        # Add 10 aircraft
        for i in range(10):
            trans = parse_transmission(f"AAL{100+i} cleared to land runway 28L")
            tracker.update_from_transmission(trans)

        start = time.time()
        aircraft = tracker.get_all_aircraft()
        elapsed = (time.time() - start) * 1000

        assert elapsed < 50, f"Query took {elapsed:.2f}ms, should be <50ms"
        assert len(aircraft) == 10

    def test_concurrent_aircraft_tracking(self):
        """Test tracking 10+ concurrent aircraft."""
        tracker = AirspaceStateTracker("KSFO")

        # Add 15 aircraft
        for i in range(15):
            trans = parse_transmission(f"AAL{100+i} 10 miles north inbound")
            tracker.update_from_transmission(trans)

        aircraft = tracker.get_all_aircraft()
        assert len(aircraft) == 15


class TestConcurrency:
    """Test thread safety."""

    def test_concurrent_updates(self):
        """Test thread-safe concurrent updates."""
        tracker = AirspaceStateTracker("KSFO")

        def update_aircraft(callsign):
            for _ in range(10):
                trans = parse_transmission(f"{callsign} 10 miles north")
                tracker.update_from_transmission(trans)

        threads = [
            Thread(target=update_aircraft, args=(f"AAL{100+i}",))
            for i in range(5)
        ]

        for thread in threads:
            thread.start()

        for thread in threads:
            thread.join()

        aircraft = tracker.get_all_aircraft()
        assert len(aircraft) == 5
```

**Expected Outcome**: Comprehensive test suite with >80% coverage, all tests passing.

**Validation**:
```bash
pytest tests/test_state_tracker.py -v
pytest --cov=src.core.state_tracker tests/test_state_tracker.py --cov-report=term-missing
```

---

## SUB-AGENT VALIDATION CHECKPOINTS

### Checkpoint 1: After Step 3 - State Management Validation

**When**: After implementing conflict detection

**Use Task Tool**: Create validation sub-agent

**What to Validate**:
- [ ] State consistency maintained (no impossible states)
- [ ] Conflict detection accurate (runway incursions detected)
- [ ] Thread safety verified (no race conditions)
- [ ] State updates atomic (<10ms)

**Validation Prompt for Sub-Agent**:
```
Review the airspace state tracker implementation:
- src/core/state_tracker.py

Check for:
1. State consistency (impossible states prevented)
2. Conflict detection accuracy (runway incursions, position conflicts)
3. Thread safety (proper locking, no race conditions)
4. Performance (updates <10ms, queries <50ms)
5. Memory efficiency (reasonable memory usage)

Verify against CLAUDE.md Pattern 2 (State Update Pattern).
```

**Expected Outcome**: Sub-agent confirms state management is correct and performant.

**Do NOT Proceed Until**: All validation issues resolved.

---

### Checkpoint 2: After Step 6 - Testing Validation

**When**: After writing comprehensive tests

**Use Task Tool**: Create validation sub-agent

**What to Validate**:
- [ ] Test coverage >80%
- [ ] All edge cases tested (concurrent updates, stale data, conflicts)
- [ ] Performance tests passing (<10ms updates, <50ms queries)
- [ ] Thread safety tests passing

**Validation Prompt for Sub-Agent**:
```
Review state tracker test suite:
- tests/test_state_tracker.py

Validate:
1. Test coverage >80%
2. All state update scenarios tested
3. Conflict detection scenarios tested
4. Performance requirements validated (<10ms updates, <50ms queries)
5. Thread safety validated (concurrent access tests)
6. Edge cases covered (stale data, empty state, conflicting clearances)

Verify against project-requirements.md FR-4, FR-5, FR-6 (State Management).
```

**Expected Outcome**: Comprehensive test coverage with all edge cases.

**Do NOT Proceed Until**: Coverage >80%, all tests passing.

---

### Checkpoint 3: Before Commit - Final Validation (MANDATORY)

**When**: All implementation and tests complete

**Use Task Tool**: Create final validation sub-agent

**What to Validate**:
- [ ] All 5 quality gates passed
- [ ] State management working correctly
- [ ] No regressions in parser functionality
- [ ] Memory usage acceptable

**Validation Prompt for Sub-Agent**:
```
Perform comprehensive final validation for PRP-012:

Files to review:
- src/core/state_tracker.py
- src/core/__init__.py
- tests/test_state_tracker.py
- TASKS.md

Verify:
1. All 5 quality gates passed (code quality, testing, security, pattern accuracy, performance)
2. State updates <10ms
3. State queries <50ms
4. Tracks 10+ concurrent aircraft
5. Conflict detection working (runway incursions, position conflicts)
6. Thread safety verified
7. Memory usage <100MB for 50 aircraft
8. TASKS.md updated

This is the FINAL checkpoint before commit. Be thorough.
```

**Expected Outcome**: All validations passed, ready to commit.

**Do NOT Proceed Until**: Sub-agent confirms ready to commit.

---

## QUALITY GATES (ALL MUST PASS)

### Gate 1: Code Quality ✓

**Run**:
```bash
# Linting
pylint src/core/state_tracker.py

# Formatting
black src/core/state_tracker.py --check

# Type checking
mypy src/core/state_tracker.py
```

**Pass Criteria**:
- Zero linting errors (pylint score ≥9.0/10)
- Code follows black formatting
- Zero type errors
- Proper use of dataclasses and type hints

**If Fails**: Fix all errors before proceeding.

---

### Gate 2: Testing ✓

**Run**:
```bash
pytest tests/test_state_tracker.py -v
pytest --cov=src.core.state_tracker tests/test_state_tracker.py --cov-report=term-missing
```

**Pass Criteria**:
- All tests passing (100% pass rate)
- Coverage >80%
- Concurrent access tests passing
- Performance tests passing (<10ms updates, <50ms queries)
- Edge cases tested (stale data, empty state, conflicts)

**If Fails**: Write missing tests or fix failing tests.

---

### Gate 3: Security ✓

**Manual Checklist**:
- [ ] State updates validated (no invalid aircraft states)
- [ ] No state corruption from malformed transmissions
- [ ] Thread safety verified (proper locking)
- [ ] No unbounded memory growth (transmission history limited)
- [ ] Audit logging for state conflicts
- [ ] No PII stored without encryption (in-memory only)

**Pass Criteria**: All security checks passed.

**If Fails**: Fix security issues immediately.

---

### Gate 4: Pattern Detection Accuracy ✓ (AVIATION-SPECIFIC)

**Run**:
```bash
# Conflict detection tests
pytest tests/test_state_tracker.py::TestConflictDetection -v
```

**Pass Criteria**:
- [ ] Runway incursion detection working (2+ aircraft same runway)
- [ ] Position conflict detection working (same location/altitude)
- [ ] Conflict severity correctly assigned (CATASTROPHIC for runway incursions)
- [ ] No false positives (different runways = no conflict)
- [ ] Affected aircraft correctly identified

**If Fails**: Adjust conflict detection logic.

---

### Gate 5: Performance ✓

**Checks**:
- [ ] State updates <10ms per transmission
- [ ] State queries <50ms (all aircraft, all runways)
- [ ] Tracks 10+ concurrent aircraft without degradation
- [ ] Memory usage <100MB for 50 aircraft
- [ ] Concurrent updates thread-safe (no race conditions)
- [ ] Stale aircraft expiration <100ms

**Run**:
```bash
pytest tests/test_state_tracker.py::TestPerformance -v
```

**Pass Criteria**: All performance targets met.

**If Fails**: Optimize data structures, add caching, reduce locking overhead.

---

## TESTING STRATEGY

### Unit Tests

**Location**: `tests/test_state_tracker.py`

**Test Classes**:
1. `TestAircraftState` - Aircraft state dataclass
2. `TestRunwayState` - Runway state dataclass
3. `TestStateUpdates` - State update methods
4. `TestStateQueries` - State query methods
5. `TestConflictDetection` - Conflict detection logic
6. `TestStateExpiration` - Stale aircraft removal
7. `TestConcurrency` - Thread safety
8. `TestPerformance` - Update/query performance

**Coverage Target**: >80%

---

### Integration Tests

**Test Scenarios**:
1. Complete transmission processing → state update → conflict check
2. Multiple aircraft → runway incursion detection
3. Stale aircraft → expiration → state cleanup
4. Concurrent updates → state consistency

---

### Performance Tests

**Targets**:
- State updates: <10ms
- State queries: <50ms
- Concurrent aircraft: 10+ without degradation
- Memory usage: <100MB for 50 aircraft

---

## COMPLETION CHECKLIST

### Implementation
- [ ] All data models defined (AircraftState, RunwayState, AirspaceState)
- [ ] AirspaceStateTracker class implemented
- [ ] State update methods working
- [ ] State query methods working
- [ ] Conflict detection implemented
- [ ] State expiration working
- [ ] Module exports updated

### Testing
- [ ] All test classes written (8 classes)
- [ ] All tests passing
- [ ] Coverage >80%
- [ ] Performance tests passing
- [ ] Thread safety tests passing

### Validation
- [ ] Checkpoint 1: State management validated
- [ ] Checkpoint 2: Testing validated
- [ ] Checkpoint 3: Final validation passed

### Quality Gates
- [ ] Gate 1: Code Quality ✓
- [ ] Gate 2: Testing ✓
- [ ] Gate 3: Security ✓
- [ ] Gate 4: Pattern Detection Accuracy ✓
- [ ] Gate 5: Performance ✓

### Documentation
- [ ] Code comments added
- [ ] TASKS.md updated with completion
- [ ] Module docstrings complete

### Progress Tracking
- [ ] TodoWrite items marked complete
- [ ] Code committed with PRP reference
- [ ] No blockers documented

---

## NOTES

**Common Issues**:
- Thread locking overhead may impact performance - minimize lock duration
- Stale aircraft expiration may need background thread for production use
- Position conflict detection simplified - enhance in future PRPs
- Memory usage assumes reasonable transmission sizes (<1KB each)

**Aviation References**:
- FAA Order 7110.65 (Air Traffic Control) - Section 3 (Airport Operations)
- project-requirements.md FR-4, FR-5, FR-6 (State Management)

**Performance Considerations**:
- Use dictionaries for O(1) lookups (aircraft, runways)
- Use deque for O(1) transmission history management
- Minimize lock duration for thread safety
- Consider read-write locks for future optimization

**Estimated Time**: 2-3 hours

---

**Generated**: 2025-11-14
**Last Updated**: 2025-11-14
**Status**: NOT STARTED
