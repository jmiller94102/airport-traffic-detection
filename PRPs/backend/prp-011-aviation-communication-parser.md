# PRP-011: Aviation Communication Parser

**Domain**: Backend
**Phase**: Phase 2 - Core Detection
**Dependencies**: None
**Status**: NOT STARTED
**Estimated Complexity**: Medium

---

## OBJECTIVE

Implement a regex-based parser for aviation phraseology that extracts structured data from raw transmission transcripts. This parser is the foundation for all pattern detection and must handle standard ATC/pilot communications, garbled transmissions, and various aviation phraseology formats.

### Success Criteria
- [ ] Parser extracts callsigns (commercial and general aviation)
- [ ] Parser extracts runway identifiers
- [ ] Parser extracts position reports
- [ ] Parser extracts critical phraseology
- [ ] >90% accuracy on test transmission corpus
- [ ] <50ms parsing time per transmission
- [ ] All 5 quality gates passed
- [ ] TASKS.md updated with completion status

---

## CRITICAL REQUIREMENTS

### Aviation Safety Requirements
- **Phraseology Accuracy**: Must recognize FAA standard phraseology (FAA Order 7110.65)
- **Callsign Formats**: Commercial (AAL123), General Aviation (N12345), military (various)
- **Runway Formats**: Simple (09, 27), with suffix (28L, 01R, 10C)
- **Garbled Handling**: Quality indicators (CLEAR, GARBLED, BLOCKED)

### Performance Requirements
- Target: Parsing <50ms per transmission
- Memory: Lightweight regex operations, no ML models
- Scalability: Handle 100 transmissions/minute per airport

### Security Requirements
- Input validation on all transmission text
- No code injection via malformed transmissions
- Sanitize outputs before storage

---

## IMPLEMENTATION STEPS

### Step 1: Create Parser Module Structure

**Goal**: Set up the parser module with data models

**Files to Create/Modify**:
- `src/core/__init__.py` - Create if doesn't exist
- `src/core/parser.py` - Main parser implementation

**Instructions**:
1. Create `src/core/` directory if it doesn't exist
2. Create `src/core/__init__.py` (empty or with package exports)
3. Create `src/core/parser.py` with the following structure:

**Code Example**:
```python
"""
Aviation Communication Parser

Extracts structured data from aviation radio transmissions using regex patterns.
Handles standard ATC/pilot communications, position reports, clearances, and
critical phraseology.
"""

from dataclasses import dataclass
from typing import List, Dict, Optional
from enum import Enum
import re
from datetime import datetime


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
class ParsedTransmission:
    """Structured data extracted from transmission."""
    transcript: str
    callsigns: List[str]
    runways: List[str]
    positions: List[Dict[str, any]]
    critical_phrases: List[str]
    intentions: List[str]
    quality: TransmissionQuality
    speaker_type: SpeakerType
    confidence: float  # 0.0-1.0


# Regex patterns for aviation phraseology (CLAUDE.md Rule 3)
PATTERNS = {
    'callsign': r'\b([A-Z]{3}\d{1,4}|N\d{1,5}[A-Z]{0,2})\b',
    'runway': r'\brunway\s+(\d{1,2}[LRC]?)\b',
    'runway_short': r'\b(\d{1,2}[LRC]?)\b',  # When "runway" not mentioned
    'cleared_land': r'\bcleared\s+to\s+land\b',
    'cleared_takeoff': r'\bcleared\s+for\s+takeoff\b',
    'hold_short': r'\bhold\s+short\b',
    'cross_runway': r'\bcross\s+runway\b',
    'line_up_wait': r'\bline\s+up\s+and\s+wait\b',
    'go_around': r'\bgo\s+around\b',
    'position': r'\b(\d+)\s+miles?\s+(north|south|east|west|northeast|northwest|southeast|southwest)\b',
    'altitude': r'\b(\d{1,5})\s*feet\b',
    'downwind': r'\b(downwind|base|final|crosswind|upwind)\b',
    'inbound': r'\binbound\b',
    'taxi': r'\btaxi\b',
    'contact': r'\bcontact\b',
}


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
    # Implementation in next step
    pass


def assess_quality(transcript: str) -> TransmissionQuality:
    """
    Assess transmission quality based on garbling indicators.

    Args:
        transcript: Raw transmission text

    Returns:
        TransmissionQuality enum value
    """
    # Check for garbling indicators
    garble_indicators = ['-', '...', '[unintelligible]', '[garbled]']

    if any(indicator in transcript.lower() for indicator in garble_indicators):
        return TransmissionQuality.GARBLED

    # Check for blocked transmission indicators
    if '[blocked]' in transcript.lower() or transcript.count('[') > 2:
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
    atc_indicators = ['cleared', 'contact', 'taxi', 'hold short', 'cross runway']
    pilot_indicators = ['request', 'ready', 'inbound', 'miles', 'with you']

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
```

**Expected Outcome**: Module structure created with data models and regex patterns

**Validation**:
```bash
python -c "from src.core.parser import ParsedTransmission, PATTERNS; print('Parser module imported successfully')"
```

---

### Step 2: Implement Callsign Extraction

**Goal**: Extract all callsigns from transmission

**Files to Modify**:
- `src/core/parser.py` - Implement callsign extraction

**Instructions**:
1. Implement `extract_callsigns()` function
2. Handle both commercial (AAL123) and general aviation (N12345) callsigns
3. Return unique callsigns in order of appearance

**Code Example**:
```python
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
    matches = re.finditer(PATTERNS['callsign'], transcript, re.IGNORECASE)

    for match in matches:
        callsign = match.group(1).upper()
        if callsign not in callsigns:  # Only add unique
            callsigns.append(callsign)

    return callsigns
```

**Expected Outcome**: Callsigns extracted correctly from test transmissions

**Validation**:
```bash
python -c "
from src.core.parser import extract_callsigns
assert extract_callsigns('AAL123 cleared to land runway 28L') == ['AAL123']
assert extract_callsigns('N12345 10 miles north') == ['N12345']
print('Callsign extraction tests passed')
"
```

---

### Step 3: Implement Runway Extraction

**Goal**: Extract runway identifiers

**Files to Modify**:
- `src/core/parser.py` - Implement runway extraction

**Code Example**:
```python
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
    explicit_matches = re.finditer(PATTERNS['runway'], transcript, re.IGNORECASE)
    for match in matches:
        runway = match.group(1).upper()
        if runway not in runways:
            runways.append(runway)

    # If no explicit runways found, try implicit format
    # (but be careful not to match altitudes or other numbers)
    if not runways:
        # Only match if preceded by cleared/land/takeoff context
        contextual_runway = r'(?:cleared|land|takeoff|depart|cross).*?(\d{1,2}[LRC]?)\b'
        context_matches = re.finditer(contextual_runway, transcript, re.IGNORECASE)
        for match in context_matches:
            runway = match.group(1).upper()
            if runway not in runways and len(runway) <= 3:  # Runway IDs are short
                runways.append(runway)

    return runways
```

---

### Step 4: Implement Position Extraction

**Goal**: Extract position reports

**Code Example**:
```python
def extract_positions(transcript: str) -> List[Dict[str, any]]:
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
    position_matches = re.finditer(PATTERNS['position'], transcript, re.IGNORECASE)
    for match in position_matches:
        positions.append({
            'distance': int(match.group(1)),
            'direction': match.group(2).lower(),
            'altitude': None,
            'location': None
        })

    # Extract pattern positions
    pattern_matches = re.finditer(PATTERNS['downwind'], transcript, re.IGNORECASE)
    for match in pattern_matches:
        positions.append({
            'distance': None,
            'direction': None,
            'altitude': None,
            'location': match.group(1).lower()
        })

    # Extract altitudes and merge with positions
    altitude_matches = re.finditer(PATTERNS['altitude'], transcript, re.IGNORECASE)
    altitudes = [int(m.group(1)) for m in altitude_matches]

    if altitudes and positions:
        # Assign first altitude to first position (heuristic)
        positions[0]['altitude'] = altitudes[0]
    elif altitudes and not positions:
        # Altitude only
        positions.append({
            'distance': None,
            'direction': None,
            'altitude': altitudes[0],
            'location': None
        })

    return positions
```

---

### Step 5: Implement Critical Phrase Detection

**Goal**: Detect critical aviation phraseology

**Code Example**:
```python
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
        'cleared to land': PATTERNS['cleared_land'],
        'cleared for takeoff': PATTERNS['cleared_takeoff'],
        'hold short': PATTERNS['hold_short'],
        'cross runway': PATTERNS['cross_runway'],
        'line up and wait': PATTERNS['line_up_wait'],
        'go around': PATTERNS['go_around'],
    }

    for phrase_name, pattern in critical_patterns.items():
        if re.search(pattern, transcript, re.IGNORECASE):
            critical_phrases.append(phrase_name)

    return critical_phrases
```

---

### Step 6: Implement Main parse_transmission Function

**Goal**: Combine all extraction functions

**Code Example**:
```python
def parse_transmission(transcript: str) -> ParsedTransmission:
    """
    Parse aviation transmission transcript into structured data.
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
    if 'inbound' in transcript.lower():
        intentions.append('inbound')
    if 'landing' in transcript.lower() or 'cleared to land' in critical_phrases:
        intentions.append('landing')
    if 'takeoff' in transcript.lower() or 'cleared for takeoff' in critical_phrases:
        intentions.append('takeoff')
    if 'taxi' in transcript.lower():
        intentions.append('taxi')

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
        confidence=confidence
    )


def calculate_confidence(
    quality: TransmissionQuality,
    callsigns: List[str],
    runways: List[str],
    critical_phrases: List[str]
) -> float:
    """
    Calculate confidence score for parsed transmission.

    Returns:
        float between 0.0-1.0
    """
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
```

---

### Step 7: Write Unit Tests

**Goal**: Achieve >80% test coverage

**Files to Create**:
- `tests/test_parser.py` - Comprehensive parser tests

**Code Example**:
```python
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
```

**Expected Outcome**: All tests passing, >80% coverage

**Validation**:
```bash
pytest tests/test_parser.py -v --cov=src.core.parser --cov-report=term-missing
```

---

## SUB-AGENT VALIDATION CHECKPOINTS

### Checkpoint 1: After Step 6 - Code Quality Validation

**When**: After implementing complete parser

**Use Task Tool**: Create validation sub-agent

**What to Validate**:
- [ ] Code follows aviation safety patterns from CLAUDE.md Rule 3
- [ ] Regex patterns match FAA phraseology standards
- [ ] Error handling comprehensive (garbled transmissions, empty inputs)
- [ ] Type hints correct and complete
- [ ] No performance bottlenecks (excessive regex compilation)

**Validation Prompt for Sub-Agent**:
```
Review the following files for aviation parser code quality:
- src/core/parser.py
- tests/test_parser.py (if exists)

Check for:
1. Aviation phraseology parsing accuracy (CLAUDE.md Rule 3)
2. Regex pattern efficiency and correctness
3. Proper error handling for garbled/partial transmissions
4. Type safety and validation
5. Performance considerations (<50ms target)

Verify against project rules in CLAUDE.md and project-requirements.md section 3.1-3.2.
```

**Do NOT Proceed Until**: All validation issues are resolved.

---

### Checkpoint 2: After Step 7 - Testing Validation

**When**: After writing tests and achieving >80% coverage

**Use Task Tool**: Create validation sub-agent

**What to Validate**:
- [ ] Test coverage >80%
- [ ] Edge cases tested (garbled, empty, malformed)
- [ ] Performance tests included (<50ms)
- [ ] Real aviation transmission examples tested

**Validation Prompt for Sub-Agent**:
```
Review parser testing:
- tests/test_parser.py

Validate:
1. Test coverage >80% for src/core/parser.py
2. Edge cases covered (garbled, empty, no callsign, multiple runways)
3. Performance test validates <50ms parsing time
4. Real aviation transmission examples included
5. All critical phraseology patterns tested

Run: pytest --cov=src.core.parser tests/test_parser.py
```

**Do NOT Proceed Until**: Coverage >80%, all tests passing.

---

### Checkpoint 3: Before Commit - Final Validation (MANDATORY)

**When**: All implementation and tests complete

**Use Task Tool**: Create final validation sub-agent

**What to Validate**:
- [ ] All 5 quality gates passed
- [ ] >90% accuracy on test corpus
- [ ] <50ms parsing time validated
- [ ] No regressions in existing functionality

**Validation Prompt for Sub-Agent**:
```
Perform comprehensive final validation for PRP-011:

Files to review:
- src/core/parser.py
- tests/test_parser.py
- TASKS.md updates

Verify:
1. All 5 quality gates passed (code quality, testing, security, pattern accuracy, performance)
2. Parsing accuracy >90% on test transmissions
3. Processing time <50ms per transmission
4. No aviation safety regressions
5. TASKS.md updated correctly with PRP-011 completion

This is the FINAL checkpoint before commit. Be thorough.
```

**Do NOT Proceed Until**: All validations passed, ready to commit.

---

## QUALITY GATES (ALL MUST PASS)

### Gate 1: Code Quality ✓

**Run**:
```bash
# Linting
pylint src/core/parser.py

# Formatting
black src/core/parser.py --check

# Type checking
mypy src/core/parser.py
```

**Pass Criteria**: Zero errors

---

### Gate 2: Testing ✓

**Run**:
```bash
pytest --cov=src.core.parser tests/test_parser.py --cov-report=term-missing
```

**Pass Criteria**: >80% coverage, all tests passing

---

### Gate 3: Security ✓

**Manual Checklist**:
- [ ] All transmission inputs validated (string type, reasonable length)
- [ ] Regex patterns safe from ReDoS attacks
- [ ] No code injection possible via malformed transmissions
- [ ] No secrets or credentials in code

---

### Gate 4: Pattern Detection Accuracy ✓ (AVIATION-SPECIFIC)

**Run**:
```bash
pytest tests/test_parser.py::TestFullParsing -v
```

**Pass Criteria**:
- [ ] Callsign extraction >95% accurate
- [ ] Runway extraction >95% accurate
- [ ] Critical phrase detection >95% accurate
- [ ] Parsing time <50ms per transmission

---

### Gate 5: Performance ✓

**Run**:
```bash
pytest tests/test_parser.py::TestPerformance -v
```

**Pass Criteria**:
- [ ] Transmission processing <50ms
- [ ] Memory usage minimal (no large data structures)
- [ ] No regex compilation bottlenecks

---

## DOCUMENTATION UPDATES

### Files to Update

**README.md**: Add parser usage example

**Code Comments**: Inline documentation for complex regex patterns

---

## TESTING STRATEGY

### Unit Tests
**Location**: `tests/test_parser.py`
**Coverage Target**: >90% for parser.py

### Performance Tests
**Location**: `tests/test_parser.py::TestPerformance`
**Target**: <50ms per transmission

---

## COMPLETION CHECKLIST

- [ ] All implementation steps completed
- [ ] All files created/modified
- [ ] All tests written (unit + performance)
- [ ] All tests passing (100% pass rate)
- [ ] Coverage >80%
- [ ] All sub-agent validation checkpoints passed
- [ ] All 5 quality gates passed
- [ ] Code comments added
- [ ] TASKS.md updated
- [ ] Code committed with PRP reference
- [ ] Sub-agent final review completed

---

**Generated**: 2025-11-14
**Last Updated**: 2025-11-14
**Status**: NOT STARTED
