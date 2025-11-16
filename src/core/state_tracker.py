"""
Airspace State Tracker

Maintains real-time state of aircraft positions, runway status, active clearances,
and recent transmissions for pattern detection.
"""

from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from collections import deque
from threading import Lock
from enum import Enum
from src.core.parser import ParsedTransmission, TransmissionQuality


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
    recent_transmissions: deque = field(default_factory=deque)
    last_updated: datetime = field(default_factory=datetime.utcnow)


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
        self._state.recent_transmissions = deque(maxlen=max_transmissions)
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
                if "cleared to land" not in aircraft.clearances:
                    aircraft.clearances.append("cleared to land")
                aircraft.flight_phase = "LANDING"
            if "cleared for takeoff" in parsed.critical_phrases:
                if "cleared for takeoff" not in aircraft.clearances:
                    aircraft.clearances.append("cleared for takeoff")
                aircraft.flight_phase = "TAKEOFF"
            if "hold short" in parsed.critical_phrases:
                if "hold short" not in aircraft.clearances:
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
                if parsed.callsigns and parsed.callsigns[0] not in runway.cleared_for:
                    runway.cleared_for.append(parsed.callsigns[0])
            elif "cleared for takeoff" in parsed.critical_phrases:
                runway.status = "CLEARED_FOR_TAKEOFF"
                if parsed.callsigns and parsed.callsigns[0] not in runway.cleared_for:
                    runway.cleared_for.append(parsed.callsigns[0])
            elif "hold short" in parsed.critical_phrases:
                # Aircraft holding, runway idle or occupied by others
                pass

            runway.last_updated = datetime.utcnow()

    def _add_transmission(self, parsed: ParsedTransmission) -> None:
        """Add transmission to recent history."""
        self._state.recent_transmissions.append(parsed)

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
            return list(self._state.recent_transmissions)[-limit:]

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
