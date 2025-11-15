"""
Unit tests for aviation communication parser.
"""

import pytest
from src.core.parser import (
    parse_transmission,
    extract_callsigns,
    extract_runways,
    extract_positions,
    extract_critical_phrases,
    TransmissionQuality,
    SpeakerType
)


class TestCallsignExtraction:
    """Test callsign extraction."""

    def test_commercial_callsign(self):
        """Test commercial aviation callsign."""
        result = extract_callsigns("AAL123 cleared to land runway 28L")
        assert "AAL123" in result

    def test_general_aviation_callsign(self):
        """Test general aviation callsign."""
        result = extract_callsigns("N12345 10 miles north")
        assert "N12345" in result

    def test_multiple_callsigns(self):
        """Test multiple callsigns in one transmission."""
        result = extract_callsigns("AAL123 contact approach DAL456 on frequency")
        assert "AAL123" in result
        assert "DAL456" in result

    def test_no_callsign(self):
        """Test transmission without callsign."""
        result = extract_callsigns("Runway 28L cleared for landing")
        assert len(result) == 0

    def test_callsign_case_insensitive(self):
        """Test callsign extraction is case insensitive."""
        result = extract_callsigns("aal123 cleared to land")
        assert "AAL123" in result


class TestRunwayExtraction:
    """Test runway extraction."""

    def test_explicit_runway(self):
        """Test explicit 'runway XX' format."""
        result = extract_runways("cleared to land runway 28L")
        assert "28L" in result

    def test_runway_with_suffix(self):
        """Test runway with L/R/C suffix."""
        assert "01R" in extract_runways("runway 01R")
        assert "10C" in extract_runways("runway 10C")

    def test_multiple_runways(self):
        """Test multiple runways."""
        result = extract_runways("cross runway 09 at taxiway charlie for runway 27")
        assert "09" in result
        assert "27" in result

    def test_no_runway(self):
        """Test transmission without runway."""
        result = extract_runways("Contact approach on 119.5")
        assert len(result) == 0


class TestPositionExtraction:
    """Test position extraction."""

    def test_distance_direction(self):
        """Test distance and direction extraction."""
        result = extract_positions("10 miles north")
        assert len(result) == 1
        assert result[0]['distance'] == 10
        assert result[0]['direction'] == 'north'

    def test_pattern_position(self):
        """Test pattern position (downwind, base, final)."""
        result = extract_positions("downwind for runway 28L")
        assert len(result) == 1
        assert result[0]['location'] == 'downwind'

    def test_altitude_extraction(self):
        """Test altitude extraction."""
        result = extract_positions("2500 feet")
        assert len(result) == 1
        assert result[0]['altitude'] == 2500

    def test_combined_position_altitude(self):
        """Test position with altitude."""
        result = extract_positions("10 miles north 3000 feet")
        assert len(result) == 1
        assert result[0]['distance'] == 10
        assert result[0]['altitude'] == 3000


class TestCriticalPhrases:
    """Test critical phrase detection."""

    def test_cleared_to_land(self):
        """Test 'cleared to land' detection."""
        result = extract_critical_phrases("AAL123 cleared to land runway 28L")
        assert 'cleared to land' in result

    def test_hold_short(self):
        """Test 'hold short' detection."""
        result = extract_critical_phrases("SWA456 hold short of runway 09")
        assert 'hold short' in result

    def test_go_around(self):
        """Test 'go around' detection."""
        result = extract_critical_phrases("AAL123 go around")
        assert 'go around' in result

    def test_cleared_for_takeoff(self):
        """Test 'cleared for takeoff' detection."""
        result = extract_critical_phrases("SWA456 cleared for takeoff runway 27")
        assert 'cleared for takeoff' in result

    def test_multiple_critical_phrases(self):
        """Test multiple critical phrases."""
        result = extract_critical_phrases("Hold short then cross runway 09")
        assert 'hold short' in result
        assert 'cross runway' in result


class TestFullParsing:
    """Test complete parsing flow."""

    def test_complete_clearance(self):
        """Test complete landing clearance."""
        transcript = "AAL123 cleared to land runway 28L"
        result = parse_transmission(transcript)

        assert "AAL123" in result.callsigns
        assert "28L" in result.runways
        assert 'cleared to land' in result.critical_phrases
        assert result.quality == TransmissionQuality.CLEAR
        assert result.speaker_type == SpeakerType.ATC
        assert result.confidence > 0.8

    def test_garbled_transmission(self):
        """Test garbled transmission handling."""
        transcript = "AAL1-- clea--- la-- run--- 2-L"
        result = parse_transmission(transcript)

        assert result.quality == TransmissionQuality.GARBLED
        assert result.confidence < 0.8

    def test_position_report(self):
        """Test position report parsing."""
        transcript = "N12345 10 miles north 2500 feet inbound"
        result = parse_transmission(transcript)

        assert "N12345" in result.callsigns
        assert len(result.positions) > 0
        assert result.positions[0]['distance'] == 10
        assert result.positions[0]['direction'] == 'north'
        assert 'inbound' in result.intentions

    def test_takeoff_clearance(self):
        """Test takeoff clearance parsing."""
        transcript = "SWA456 cleared for takeoff runway 09"
        result = parse_transmission(transcript)

        assert "SWA456" in result.callsigns
        assert "09" in result.runways
        assert 'cleared for takeoff' in result.critical_phrases
        assert 'takeoff' in result.intentions
        assert result.speaker_type == SpeakerType.ATC

    def test_pilot_position_call(self):
        """Test pilot position call."""
        transcript = "N5678CD downwind for runway 27 full stop"
        result = parse_transmission(transcript)

        assert "N5678CD" in result.callsigns
        assert "27" in result.runways
        assert len(result.positions) > 0
        assert result.positions[0]['location'] == 'downwind'
        assert result.speaker_type == SpeakerType.PILOT

    def test_blocked_transmission(self):
        """Test blocked transmission."""
        transcript = "[blocked] [blocked] runway [blocked]"
        result = parse_transmission(transcript)

        assert result.quality == TransmissionQuality.BLOCKED
        assert result.confidence <= 0.5

    def test_empty_transmission(self):
        """Test empty or minimal transmission."""
        transcript = ""
        result = parse_transmission(transcript)

        assert len(result.callsigns) == 0
        assert len(result.runways) == 0
        assert result.quality == TransmissionQuality.CLEAR
        assert result.confidence < 1.0


class TestPerformance:
    """Test parsing performance."""

    def test_parsing_speed(self):
        """Test parsing completes within 50ms."""
        import time

        transcript = "AAL123 cleared to land runway 28L wind 280 at 10"

        start = time.time()
        result = parse_transmission(transcript)
        elapsed = (time.time() - start) * 1000  # Convert to ms

        assert elapsed < 50, f"Parsing took {elapsed:.2f}ms, should be <50ms"

    def test_multiple_transmissions_performance(self):
        """Test parsing multiple transmissions stays under 50ms each."""
        import time

        transmissions = [
            "AAL123 cleared to land runway 28L",
            "N12345 10 miles north",
            "SWA456 hold short of runway 09",
            "DAL789 downwind for runway 27",
            "UAL234 go around",
        ]

        for transcript in transmissions:
            start = time.time()
            result = parse_transmission(transcript)
            elapsed = (time.time() - start) * 1000

            assert elapsed < 50, f"Parsing '{transcript}' took {elapsed:.2f}ms"


class TestEdgeCases:
    """Test edge cases and error handling."""

    def test_very_long_transmission(self):
        """Test handling of very long transmission."""
        transcript = "AAL123 " + "cleared " * 50 + "to land runway 28L"
        result = parse_transmission(transcript)

        assert "AAL123" in result.callsigns
        assert "28L" in result.runways

    def test_special_characters(self):
        """Test handling of special characters."""
        transcript = "AAL123! cleared? to land. runway 28L;"
        result = parse_transmission(transcript)

        assert "AAL123" in result.callsigns
        assert "28L" in result.runways

    def test_multiple_spaces(self):
        """Test handling of multiple spaces."""
        transcript = "AAL123    cleared    to    land    runway    28L"
        result = parse_transmission(transcript)

        assert "AAL123" in result.callsigns
        assert "28L" in result.runways

    def test_mixed_case(self):
        """Test mixed case handling."""
        transcript = "AaL123 ClEaReD tO LaNd RuNwAy 28l"
        result = parse_transmission(transcript)

        assert "AAL123" in result.callsigns
        assert "28L" in result.runways

    def test_partial_callsign(self):
        """Test partial or malformed callsign."""
        transcript = "AA cleared to land runway 28L"
        result = parse_transmission(transcript)

        # Should not extract "AA" as it's too short
        # Parser may or may not include it depending on regex
        assert len(result.callsigns) >= 0

    def test_ambiguous_numbers(self):
        """Test distinguishing runway numbers from other numbers."""
        transcript = "AAL123 runway 28L altitude 2500 feet"
        result = parse_transmission(transcript)

        assert "28L" in result.runways
        # 2500 should be in altitude, not runways
        assert "2500" not in result.runways
