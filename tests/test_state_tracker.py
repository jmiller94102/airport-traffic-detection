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
    StateConflict,
)
from src.core.parser import parse_transmission


class TestAircraftState:
    """Test aircraft state dataclass."""

    def test_aircraft_state_creation(self):
        """Test creating aircraft state."""
        aircraft = AircraftState(callsign="AAL123")
        assert aircraft.callsign == "AAL123"
        assert aircraft.last_position is None
        assert aircraft.clearances == []
        assert aircraft.flight_phase == "UNKNOWN"
        assert isinstance(aircraft.last_seen, datetime)

    def test_aircraft_state_with_position(self):
        """Test aircraft state with position."""
        position = {"distance": 10, "direction": "north", "altitude": 3000}
        aircraft = AircraftState(callsign="AAL123", last_position=position)
        assert aircraft.last_position == position


class TestRunwayState:
    """Test runway state dataclass."""

    def test_runway_state_creation(self):
        """Test creating runway state."""
        runway = RunwayState(runway_id="28L")
        assert runway.runway_id == "28L"
        assert runway.status == "IDLE"
        assert runway.occupied_by is None
        assert runway.cleared_for == []

    def test_runway_state_with_clearance(self):
        """Test runway state with clearance."""
        runway = RunwayState(
            runway_id="28L", status="CLEARED_FOR_LANDING", cleared_for=["AAL123"]
        )
        assert runway.status == "CLEARED_FOR_LANDING"
        assert "AAL123" in runway.cleared_for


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

    def test_clearance_takeoff(self):
        """Test takeoff clearance updates."""
        tracker = AirspaceStateTracker("KSFO")
        transmission = parse_transmission("SWA456 cleared for takeoff runway 09")

        tracker.update_from_transmission(transmission)

        aircraft = tracker.get_aircraft("SWA456")
        assert aircraft is not None
        assert "cleared for takeoff" in aircraft.clearances
        assert aircraft.flight_phase == "TAKEOFF"

    def test_hold_short_clearance(self):
        """Test hold short clearance updates."""
        tracker = AirspaceStateTracker("KSFO")
        transmission = parse_transmission("DAL789 hold short of runway 28R")

        tracker.update_from_transmission(transmission)

        aircraft = tracker.get_aircraft("DAL789")
        assert aircraft is not None
        assert "hold short" in aircraft.clearances
        assert aircraft.flight_phase == "TAXI"

    def test_communication_quality_tracking(self):
        """Test communication quality history tracking."""
        tracker = AirspaceStateTracker("KSFO")

        # Send multiple transmissions
        for i in range(3):
            trans = parse_transmission(f"AAL123 cleared to land runway 28L")
            tracker.update_from_transmission(trans)

        aircraft = tracker.get_aircraft("AAL123")
        assert len(aircraft.communication_quality) == 3

    def test_position_update(self):
        """Test position tracking."""
        tracker = AirspaceStateTracker("KSFO")
        transmission = parse_transmission("N12345 10 miles north 3000 feet")

        tracker.update_from_transmission(transmission)

        aircraft = tracker.get_aircraft("N12345")
        assert aircraft.last_position is not None
        assert aircraft.last_position["distance"] == 10
        assert aircraft.last_position["direction"] == "north"


class TestStateQueries:
    """Test state query methods."""

    def test_get_aircraft(self):
        """Test querying specific aircraft."""
        tracker = AirspaceStateTracker("KSFO")
        transmission = parse_transmission("AAL123 cleared to land runway 28L")
        tracker.update_from_transmission(transmission)

        aircraft = tracker.get_aircraft("AAL123")
        assert aircraft is not None
        assert aircraft.callsign == "AAL123"

    def test_get_aircraft_not_found(self):
        """Test querying non-existent aircraft."""
        tracker = AirspaceStateTracker("KSFO")
        aircraft = tracker.get_aircraft("NONEXISTENT")
        assert aircraft is None

    def test_get_all_aircraft(self):
        """Test querying all aircraft."""
        tracker = AirspaceStateTracker("KSFO")

        for i in range(5):
            trans = parse_transmission(f"AAL{100+i} cleared to land runway 28L")
            tracker.update_from_transmission(trans)

        aircraft = tracker.get_all_aircraft()
        assert len(aircraft) == 5

    def test_get_runway(self):
        """Test querying specific runway."""
        tracker = AirspaceStateTracker("KSFO")
        transmission = parse_transmission("AAL123 cleared to land runway 28L")
        tracker.update_from_transmission(transmission)

        runway = tracker.get_runway("28L")
        assert runway is not None
        assert runway.runway_id == "28L"

    def test_get_runway_not_found(self):
        """Test querying non-existent runway."""
        tracker = AirspaceStateTracker("KSFO")
        runway = tracker.get_runway("99Z")
        assert runway is None

    def test_get_all_runways(self):
        """Test querying all runways."""
        tracker = AirspaceStateTracker("KSFO")

        transmissions = [
            "AAL123 cleared to land runway 28L",
            "SWA456 cleared for takeoff runway 28R",
            "DAL789 hold short of runway 09",
        ]

        for trans in transmissions:
            tracker.update_from_transmission(parse_transmission(trans))

        runways = tracker.get_all_runways()
        assert len(runways) == 3

    def test_get_recent_transmissions(self):
        """Test querying recent transmissions."""
        tracker = AirspaceStateTracker("KSFO")

        for i in range(15):
            trans = parse_transmission(f"AAL{100+i} cleared to land runway 28L")
            tracker.update_from_transmission(trans)

        # Get last 10 transmissions
        recent = tracker.get_recent_transmissions(limit=10)
        assert len(recent) == 10

    def test_transmission_history_limit(self):
        """Test transmission history respects max limit."""
        tracker = AirspaceStateTracker("KSFO", max_transmissions=5)

        for i in range(10):
            trans = parse_transmission(f"AAL{100+i} cleared to land runway 28L")
            tracker.update_from_transmission(trans)

        # Should only keep last 5
        recent = tracker.get_recent_transmissions(limit=100)
        assert len(recent) <= 5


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
        assert conflicts[0].runway_id == "28L"

    def test_no_conflict_different_runways(self):
        """Test no conflict when aircraft on different runways."""
        tracker = AirspaceStateTracker("KSFO")

        trans1 = parse_transmission("AAL123 cleared to land runway 28L")
        trans2 = parse_transmission("SWA456 cleared for takeoff runway 28R")

        tracker.update_from_transmission(trans1)
        tracker.update_from_transmission(trans2)

        conflicts = tracker.check_runway_conflicts()

        assert len(conflicts) == 0

    def test_position_conflict_detection(self):
        """Test detection of position conflicts."""
        tracker = AirspaceStateTracker("KSFO")

        # Two aircraft at same location
        trans1 = parse_transmission("AAL123 downwind for runway 28L")
        trans2 = parse_transmission("SWA456 downwind for runway 28L")

        tracker.update_from_transmission(trans1)
        tracker.update_from_transmission(trans2)

        conflicts = tracker.check_position_conflicts()

        # Should detect position conflict (both at downwind)
        assert len(conflicts) > 0
        assert conflicts[0].conflict_type == ConflictType.POSITION_CONFLICT
        assert "AAL123" in conflicts[0].affected_aircraft
        assert "SWA456" in conflicts[0].affected_aircraft
        assert conflicts[0].severity == "CRITICAL"

    def test_check_all_conflicts(self):
        """Test checking all conflicts at once."""
        tracker = AirspaceStateTracker("KSFO")

        # Create runway incursion
        trans1 = parse_transmission("AAL123 cleared to land runway 28L")
        trans2 = parse_transmission("SWA456 cleared for takeoff runway 28L")

        tracker.update_from_transmission(trans1)
        tracker.update_from_transmission(trans2)

        conflicts = tracker.check_all_conflicts()

        assert len(conflicts) > 0
        # Should detect runway incursion
        assert any(c.conflict_type == ConflictType.RUNWAY_INCURSION for c in conflicts)

    def test_three_aircraft_same_runway(self):
        """Test multiple aircraft on same runway."""
        tracker = AirspaceStateTracker("KSFO")

        transmissions = [
            "AAL123 cleared to land runway 28L",
            "SWA456 cleared for takeoff runway 28L",
            "DAL789 cleared to land runway 28L",
        ]

        for trans in transmissions:
            tracker.update_from_transmission(parse_transmission(trans))

        conflicts = tracker.check_runway_conflicts()

        assert len(conflicts) > 0
        conflict = conflicts[0]
        assert len(conflict.affected_aircraft) == 3
        assert "AAL123" in conflict.affected_aircraft
        assert "SWA456" in conflict.affected_aircraft
        assert "DAL789" in conflict.affected_aircraft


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

    def test_no_expiration_recent_aircraft(self):
        """Test that recent aircraft are not expired."""
        tracker = AirspaceStateTracker("KSFO")

        # Add aircraft
        trans = parse_transmission("AAL123 cleared to land runway 28L")
        tracker.update_from_transmission(trans)

        # Try to expire (should not expire recent aircraft)
        expired = tracker.expire_stale_aircraft()

        assert len(expired) == 0
        assert tracker.get_aircraft("AAL123") is not None

    def test_clear_state(self):
        """Test clearing all state."""
        tracker = AirspaceStateTracker("KSFO")

        # Add multiple aircraft and runways
        transmissions = [
            "AAL123 cleared to land runway 28L",
            "SWA456 hold short of runway 28R",
            "DAL789 cleared for takeoff runway 09",
        ]

        for trans in transmissions:
            tracker.update_from_transmission(parse_transmission(trans))

        # Clear state
        tracker.clear_state()

        assert len(tracker.get_all_aircraft()) == 0
        assert len(tracker.get_all_runways()) == 0
        assert len(tracker.get_recent_transmissions(100)) == 0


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

    def test_conflict_check_performance(self):
        """Test conflict checking completes quickly."""
        tracker = AirspaceStateTracker("KSFO")

        # Add 10 aircraft
        for i in range(10):
            trans = parse_transmission(f"AAL{100+i} cleared to land runway 28L")
            tracker.update_from_transmission(trans)

        start = time.time()
        conflicts = tracker.check_all_conflicts()
        elapsed = (time.time() - start) * 1000

        assert elapsed < 100, f"Conflict check took {elapsed:.2f}ms, should be <100ms"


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
            Thread(target=update_aircraft, args=(f"AAL{100+i}",)) for i in range(5)
        ]

        for thread in threads:
            thread.start()

        for thread in threads:
            thread.join()

        aircraft = tracker.get_all_aircraft()
        assert len(aircraft) == 5

    def test_concurrent_queries(self):
        """Test thread-safe concurrent queries."""
        tracker = AirspaceStateTracker("KSFO")

        # Add aircraft
        for i in range(5):
            trans = parse_transmission(f"AAL{100+i} cleared to land runway 28L")
            tracker.update_from_transmission(trans)

        results = []

        def query_aircraft():
            aircraft = tracker.get_all_aircraft()
            results.append(len(aircraft))

        threads = [Thread(target=query_aircraft) for _ in range(10)]

        for thread in threads:
            thread.start()

        for thread in threads:
            thread.join()

        # All queries should return same count
        assert all(count == 5 for count in results)
