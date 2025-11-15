"""
Aviation Communication Parser

Extracts structured data from aviation radio transmissions using regex patterns.
Handles standard ATC/pilot communications, position reports, clearances, and
critical phraseology.
"""

from dataclasses import dataclass
from typing import List, Dict, Any
from enum import Enum
import re


class TransmissionQuality(Enum):
    """Quality assessment of transmission."""

    CLEAR = "CLEAR"
    GARBLED = "GARBLED"
    BLOCKED = "BLOCKED"


class SpeakerType(Enum):
    """Type of speaker on frequency."""

    ATC = "ATC"
    PILOT = "PILOT"
    UNKNOWN = "UNKNOWN"


@dataclass
class ParsedTransmission:  # pylint: disable=too-many-instance-attributes
    """Structured data extracted from transmission."""

    transcript: str
    callsigns: List[str]
    runways: List[str]
    positions: List[Dict[str, Any]]
    critical_phrases: List[str]
    intentions: List[str]
    quality: TransmissionQuality
    speaker_type: SpeakerType
    confidence: float  # 0.0-1.0


# Regex patterns for aviation phraseology (CLAUDE.md Rule 3)
PATTERNS = {
    "callsign": r"\b([A-Z]{3}\d{1,4}|N\d{1,5}[A-Z]{0,2})\b",
    "runway": r"\brunway\s+(\d{1,2}[LRC]?)\b",
    "runway_short": r"\b(\d{1,2}[LRC]?)\b",  # When "runway" not mentioned
    "cleared_land": r"\bcleared\s+to\s+land\b",
    "cleared_takeoff": r"\bcleared\s+for\s+takeoff\b",
    "hold_short": r"\bhold\s+short\b",
    "cross_runway": r"\bcross\s+runway\b",
    "line_up_wait": r"\bline\s+up\s+and\s+wait\b",
    "go_around": r"\bgo\s+around\b",
    "position": (
        r"\b(\d+)\s+miles?\s+"
        r"(north|south|east|west|northeast|northwest|southeast|southwest)\b"
    ),
    "altitude": r"\b(\d{1,5})\s*feet\b",
    "downwind": r"\b(downwind|base|final|crosswind|upwind)\b",
    "inbound": r"\binbound\b",
    "taxi": r"\btaxi\b",
    "contact": r"\bcontact\b",
}


def extract_callsigns(transcript: str) -> List[str]:
    """
    Extract all callsigns from transmission.

    Supports:
    - Commercial aviation: AAL123, DAL456, SWA789
    - General aviation: N12345, N123AB, N5678CD

    Args:
        transcript: Raw transmission text

    Returns:
        List of unique callsigns in order of appearance
    """
    callsigns = []

    # Find all callsign matches
    matches = re.finditer(PATTERNS["callsign"], transcript, re.IGNORECASE)

    for match in matches:
        callsign = match.group(1).upper()
        if callsign not in callsigns:  # Only add unique
            callsigns.append(callsign)

    return callsigns


def extract_runways(transcript: str) -> List[str]:
    """
    Extract runway identifiers from transmission.

    Supports:
    - Explicit: "runway 28L", "runway 01R"
    - Implicit: "28L" (when context is clear)

    Args:
        transcript: Raw transmission text

    Returns:
        List of unique runway identifiers
    """
    runways = []

    # First, try explicit "runway XX" format
    explicit_matches = re.finditer(PATTERNS["runway"], transcript, re.IGNORECASE)
    for match in explicit_matches:
        runway = match.group(1).upper()
        if runway not in runways:
            runways.append(runway)

    # If no explicit runways found, try implicit format
    # (but be careful not to match altitudes or other numbers)
    if not runways:
        # Only match if preceded by cleared/land/takeoff context
        contextual_runway = r"(?:cleared|land|takeoff|depart|cross).*?(\d{1,2}[LRC]?)\b"
        context_matches = re.finditer(contextual_runway, transcript, re.IGNORECASE)
        for match in context_matches:
            runway = match.group(1).upper()
            if runway not in runways and len(runway) <= 3:  # Runway IDs are short
                runways.append(runway)

    return runways


def extract_positions(transcript: str) -> List[Dict[str, Any]]:
    """
    Extract position reports from transmission.

    Formats:
    - Distance/direction: "10 miles north", "5 miles southwest"
    - Pattern position: "downwind", "base", "final"
    - Altitude: "2500 feet"

    Returns:
        List of position dictionaries with distance, direction, altitude, location
    """
    positions = []

    # Extract distance/direction positions
    position_matches = re.finditer(PATTERNS["position"], transcript, re.IGNORECASE)
    for match in position_matches:
        positions.append(
            {
                "distance": int(match.group(1)),
                "direction": match.group(2).lower(),
                "altitude": None,
                "location": None,
            }
        )

    # Extract pattern positions
    pattern_matches = re.finditer(PATTERNS["downwind"], transcript, re.IGNORECASE)
    for match in pattern_matches:
        positions.append(
            {
                "distance": None,
                "direction": None,
                "altitude": None,
                "location": match.group(1).lower(),
            }
        )

    # Extract altitudes and merge with positions
    altitude_matches = re.finditer(PATTERNS["altitude"], transcript, re.IGNORECASE)
    altitudes = [int(m.group(1)) for m in altitude_matches]

    if altitudes and positions:
        # Assign first altitude to first position (heuristic)
        positions[0]["altitude"] = altitudes[0]
    elif altitudes and not positions:
        # Altitude only
        positions.append(
            {
                "distance": None,
                "direction": None,
                "altitude": altitudes[0],
                "location": None,
            }
        )

    return positions


def extract_critical_phrases(transcript: str) -> List[str]:
    """
    Extract critical phraseology from transmission.

    Critical phrases:
    - cleared to land
    - cleared for takeoff
    - hold short
    - cross runway
    - line up and wait
    - go around

    Returns:
        List of critical phrases found
    """
    critical_phrases = []

    critical_patterns = {
        "cleared to land": PATTERNS["cleared_land"],
        "cleared for takeoff": PATTERNS["cleared_takeoff"],
        "hold short": PATTERNS["hold_short"],
        "cross runway": PATTERNS["cross_runway"],
        "line up and wait": PATTERNS["line_up_wait"],
        "go around": PATTERNS["go_around"],
    }

    for phrase_name, pattern in critical_patterns.items():
        if re.search(pattern, transcript, re.IGNORECASE):
            critical_phrases.append(phrase_name)

    return critical_phrases


def assess_quality(transcript: str) -> TransmissionQuality:
    """
    Assess transmission quality based on garbling indicators.

    Args:
        transcript: Raw transmission text

    Returns:
        TransmissionQuality enum value
    """
    # Check for garbling indicators
    garble_indicators = ["-", "...", "[unintelligible]", "[garbled]"]

    if any(indicator in transcript.lower() for indicator in garble_indicators):
        return TransmissionQuality.GARBLED

    # Check for blocked transmission indicators
    if "[blocked]" in transcript.lower() or transcript.count("[") > 2:
        return TransmissionQuality.BLOCKED

    return TransmissionQuality.CLEAR


def classify_speaker(transcript: str, callsigns: List[str]) -> SpeakerType:
    """
    Classify speaker as ATC or PILOT based on transmission content.

    Args:
        transcript: Raw transmission text
        callsigns: Extracted callsigns

    Returns:
        SpeakerType enum value
    """
    atc_indicators = ["cleared", "contact", "taxi", "hold short", "cross runway"]
    pilot_indicators = ["request", "ready", "inbound", "miles", "with you"]

    transcript_lower = transcript.lower()

    # Check for ATC phrases
    if any(phrase in transcript_lower for phrase in atc_indicators):
        return SpeakerType.ATC

    # Check for pilot phrases
    if any(phrase in transcript_lower for phrase in pilot_indicators):
        return SpeakerType.PILOT

    # If callsign is at the beginning, likely pilot
    if callsigns and transcript.startswith(callsigns[0]):
        return SpeakerType.PILOT

    return SpeakerType.UNKNOWN


def calculate_confidence(
    quality: TransmissionQuality,
    callsigns: List[str],
    runways: List[str],  # Reserved for future runway validation logic
    critical_phrases: List[str],
) -> float:
    """
    Calculate confidence score for parsed transmission.

    Args:
        quality: Transmission quality assessment
        callsigns: Extracted callsigns
        runways: Extracted runways (reserved for future validation)
        critical_phrases: Critical phrases found

    Returns:
        float between 0.0-1.0
    """
    _ = runways  # Reserved for future runway-based confidence adjustment
    confidence = 1.0

    # Reduce confidence for poor quality
    if quality == TransmissionQuality.GARBLED:
        confidence *= 0.7
    elif quality == TransmissionQuality.BLOCKED:
        confidence *= 0.5

    # Reduce confidence if no callsign extracted
    if not callsigns:
        confidence *= 0.8

    # Increase confidence if critical phrases found (high-value extraction)
    if critical_phrases:
        confidence = min(1.0, confidence + 0.1)

    return round(confidence, 2)


def parse_transmission(transcript: str) -> ParsedTransmission:
    """
    Parse aviation transmission transcript into structured data.

    Args:
        transcript: Raw transmission text

    Returns:
        ParsedTransmission with extracted data

    Example:
        >>> result = parse_transmission("AAL123 cleared to land runway 28L")
        >>> result.callsigns
        ['AAL123']
        >>> result.runways
        ['28L']
        >>> result.critical_phrases
        ['cleared to land']
    """
    # Extract all components
    callsigns = extract_callsigns(transcript)
    runways = extract_runways(transcript)
    positions = extract_positions(transcript)
    critical_phrases = extract_critical_phrases(transcript)

    # Assess quality
    quality = assess_quality(transcript)

    # Classify speaker
    speaker_type = classify_speaker(transcript, callsigns)

    # Extract intentions (simplified for now)
    intentions = []
    if "inbound" in transcript.lower():
        intentions.append("inbound")
    if "landing" in transcript.lower() or "cleared to land" in critical_phrases:
        intentions.append("landing")
    if "takeoff" in transcript.lower() or "cleared for takeoff" in critical_phrases:
        intentions.append("takeoff")
    if "taxi" in transcript.lower():
        intentions.append("taxi")

    # Calculate confidence
    confidence = calculate_confidence(quality, callsigns, runways, critical_phrases)

    return ParsedTransmission(
        transcript=transcript,
        callsigns=callsigns,
        runways=runways,
        positions=positions,
        critical_phrases=critical_phrases,
        intentions=intentions,
        quality=quality,
        speaker_type=speaker_type,
        confidence=confidence,
    )
