# PRP-XXX: [Feature/Component Name]

**Domain**: [Backend / Frontend / Fullstack / Infrastructure]
**Phase**: [Phase number or name]
**Dependencies**: [List any PRPs that must be completed first, or "None"]
**Status**: NOT STARTED
**Estimated Complexity**: [Low / Medium / High]

---

## OBJECTIVE

[1-2 sentences describing what this PRP accomplishes and why it's important for aviation safety]

### Success Criteria
- [ ] [Specific, measurable outcome 1]
- [ ] [Specific, measurable outcome 2]
- [ ] [Specific, measurable outcome 3]
- [ ] All 5 quality gates passed
- [ ] TASKS.md updated with completion status

---

## CRITICAL REQUIREMENTS

[Reference any critical requirements from CLAUDE.md or project-requirements.md that apply to this PRP]

### Aviation Safety Requirements
[Aviation-specific requirements]
- Aviation phraseology parsing accuracy
- Real-time processing requirements
- Pattern detection accuracy targets

### Performance Requirements
[Real-time system performance requirements]
- Target: Transmission processing <500ms
- Target: Alert generation <100ms
- Target: State queries <50ms
- Memory: Support 10+ concurrent aircraft

### Security Requirements
[Security requirements for aviation system]
- Input validation on all transmissions
- No PII stored without encryption
- Audit logging for all alerts

---

## IMPLEMENTATION STEPS

### Step 1: [First Major Step]

**Goal**: [What this step accomplishes]

**Files to Create/Modify**:
- `path/to/file1.py` - [What changes to make]
- `path/to/file2.py` - [What changes to make]

**Instructions**:
1. [Detailed instruction 1]
2. [Detailed instruction 2]
3. [Detailed instruction 3]

**Code Example** (if helpful):
```python
# Example code showing the pattern to follow
def example_function(transmission: str) -> Dict:
    """Aviation-specific example."""
    # Implementation
    pass
```

**Expected Outcome**: [What should be true after this step]

**Validation**: [How to verify this step worked]
```bash
# Commands to verify
pytest tests/test_component.py::test_step1 -v
```

---

### Step 2: [Second Major Step]

**Goal**: [What this step accomplishes]

**Files to Create/Modify**:
- `path/to/file3.py` - [What changes to make]

**Instructions**:
1. [Detailed instruction 1]
2. [Detailed instruction 2]

**Code Example** (if helpful):
```python
# Example code
```

**Expected Outcome**: [What should be true after this step]

**Validation**: [How to verify this step worked]

---

### Step N: Write Tests

**Goal**: Achieve >80% test coverage for implemented features

**Files to Create**:
- `tests/test_component.py` - [What to test]

**Instructions**:
1. Write unit tests for all functions/components
   - Test happy path (expected inputs)
   - Test edge cases (garbled transmissions, partial data)
   - Test error conditions (invalid callsigns, unknown runways)
2. Write integration tests for workflows
   - Test end-to-end transmission processing
   - Test pattern detection with real incident data
3. Ensure all tests pass
4. Check coverage meets >80% target

**Test Examples**:
```python
# Unit test example
def test_parse_callsign_valid():
    """Test callsign parsing with valid input."""
    # Arrange
    transmission = "AAL123 cleared to land runway 28L"

    # Act
    result = parse_transmission(transmission)

    # Assert
    assert "AAL123" in result['callsigns']
    assert "28L" in result['runways']

def test_parse_transmission_garbled():
    """Test handling of garbled transmission."""
    transmission = "A--L12- clea--- la-- run--- 2-L"
    result = parse_transmission(transmission)
    assert result['quality'] == 'GARBLED'

def test_detect_runway_incursion():
    """Test runway incursion pattern detection."""
    state = AirspaceStateTracker()
    state.update_runway("28L", "OCCUPIED", "AAL123")

    transmission = "SWA456 cleared for takeoff runway 28L"
    result = detect_patterns(transmission, state)

    assert result.pattern_detected == "RUNWAY_INCURSION"
    assert result.risk_score >= 90
    assert "AAL123" in result.affected_aircraft
    assert "SWA456" in result.affected_aircraft
```

**Expected Outcome**: All tests passing, >80% coverage

**Validation**:
```bash
pytest --cov=src tests/ --cov-report=term-missing
```

---

## SUB-AGENT VALIDATION CHECKPOINTS

[Reference: See `.claude/SHARED-PATTERNS.md` for detailed validation patterns]

### Checkpoint 1: After [Step X] - Code Quality Validation

**When**: After completing Step X ([specific step name])

**Use Task Tool**: Create validation sub-agent

**What to Validate**:
- [ ] Code follows aviation safety patterns from CLAUDE.md
- [ ] Regex patterns match FAA phraseology standards
- [ ] Error handling comprehensive (garbled transmissions, unknown aircraft)
- [ ] Type hints correct and complete

**Validation Prompt for Sub-Agent**:
```
Review the following files for aviation code quality:
- src/core/[component].py
- tests/test_[component].py

Check for:
1. Aviation phraseology parsing accuracy (CLAUDE.md Rule 3)
2. Real-time performance requirements met (<500ms)
3. Proper error handling for garbled/partial transmissions
4. Type safety and validation

Verify against project rules in CLAUDE.md and project-requirements.md.
```

**Expected Outcome**: Sub-agent confirms quality or provides specific fixes needed.

**Do NOT Proceed Until**: All validation issues are resolved.

---

### Checkpoint 2: After Testing - Pattern Accuracy Validation

**When**: After writing tests and achieving >80% coverage

**Use Task Tool**: Create validation sub-agent

**What to Validate**:
- [ ] Pattern detection accuracy >95% on test suite
- [ ] False positive rate <5%
- [ ] Real incident test cases passing (Tenerife, SFO 2017, etc.)
- [ ] Confidence scoring calibrated correctly

**Validation Prompt for Sub-Agent**:
```
Review pattern detection accuracy:
- tests/test_scenarios.py
- tests/test_pattern_detector.py

Validate:
1. All catastrophic patterns detected in test suite
2. False positive rate <5% on clean transmissions
3. Real incident scenarios detect correctly (SFO 2017, Tenerife 1977)
4. Confidence scores between 0.0-1.0, calibrated appropriately

Check against project-requirements.md Pattern Detection section.
```

**Expected Outcome**: Pattern accuracy validated, real incidents detected.

**Do NOT Proceed Until**: All pattern accuracy requirements met.

---

### Checkpoint 3: Before Commit - Final Validation (MANDATORY)

**When**: All implementation and tests complete, before marking PRP done

**Use Task Tool**: Create final validation sub-agent

**What to Validate**:
- [ ] All 5 quality gates passed
- [ ] Real-time performance targets met
- [ ] Aviation safety requirements satisfied
- [ ] No regressions in existing functionality

**Validation Prompt for Sub-Agent**:
```
Perform comprehensive final validation for PRP-XXX:

Files to review:
- All implementation files
- All test files
- TASKS.md updates

Verify:
1. All 5 quality gates passed (code quality, testing, security, pattern accuracy, performance)
2. Real-time processing <500ms per transmission
3. Pattern detection accuracy >95%
4. No aviation safety regressions
5. TASKS.md updated correctly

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
pylint src/

# Formatting
black src/ --check

# Type checking
mypy src/
```

**Pass Criteria**:
- Zero linting errors
- Code follows black formatting
- Zero type errors
- Code follows aviation patterns from CLAUDE.md

**If Fails**: Fix all errors before proceeding.

---

### Gate 2: Testing ✓

**Run**:
```bash
pytest --cov=src tests/ --cov-report=term-missing
```

**Pass Criteria**:
- All tests passing (100% pass rate)
- Coverage >80% (project target)
- All edge cases tested (garbled transmissions, partial data)
- All error conditions tested

**If Fails**: Write missing tests or fix failing tests.

---

### Gate 3: Security ✓

**Manual Checklist**:
- [ ] All transmission inputs validated
- [ ] SQL injection prevented (parameterized queries)
- [ ] No secrets committed (.env vs .env.example)
- [ ] PII handling compliant (callsigns, positions)
- [ ] Rate limiting considered (if API endpoints)
- [ ] Audit logging for all alerts
- [ ] No unsafe regex patterns (ReDoS prevention)

**Security Scan**:
```bash
safety check
bandit -r src/
```

**Pass Criteria**: All security checks passed, no vulnerabilities.

**If Fails**: Fix security issues immediately (highest priority).

---

### Gate 4: Pattern Detection Accuracy ✓ (AVIATION-SPECIFIC)

**Critical for Safety System**

**Run**:
```bash
# Pattern accuracy tests
pytest tests/test_pattern_detector.py -v

# Real incident tests
pytest tests/test_scenarios.py -v

# Performance benchmarks
pytest tests/test_performance.py -v
```

**Pass Criteria**:
- [ ] All 7 catastrophic patterns detectable
- [ ] Pattern detection accuracy >95% on test suite
- [ ] False positive rate <5% on clean transmissions
- [ ] Real incidents detected:
  - [ ] Tenerife 1977 (expectation bias chain)
  - [ ] SFO 2017 (taxiway confusion/runway incursion)
  - [ ] Singapore 006 (runway confusion)
  - [ ] CTAF opposite runway scenarios
- [ ] Confidence scores calibrated (0.0-1.0 range)
- [ ] Risk scores appropriate (0-100 scale)

**If Fails**: Adjust detection logic, recalibrate confidence/risk scoring.

---

### Gate 5: Performance ✓

**Checks**:
- [ ] Transmission processing <500ms (per transmission)
- [ ] Alert generation <100ms (after pattern detection)
- [ ] State queries <50ms (for aircraft/runway lookups)
- [ ] WebSocket latency <200ms (when implemented)
- [ ] Support 10+ concurrent aircraft tracking
- [ ] Memory usage acceptable (<100MB for 50 aircraft)
- [ ] No memory leaks during extended operation

**Run**:
```bash
# Performance tests
pytest tests/test_performance.py -v

# Profiling (if needed)
python -m cProfile -o profile.stats src/main.py
```

**Pass Criteria**: All performance targets met.

**If Fails**: Optimize queries, add caching, refactor algorithms.

---

## DOCUMENTATION UPDATES

### Files to Update

**README.md** (if user-facing changes):
- [ ] Update installation instructions
- [ ] Update usage examples
- [ ] Add pattern detection documentation

**project-requirements.md** (if architecture changes):
- [ ] Document new components
- [ ] Update data flow diagrams
- [ ] Add performance benchmarks

**CLAUDE.md** (if new patterns discovered):
- [ ] Add new aviation parsing patterns
- [ ] Document common issues and solutions
- [ ] Update validation checkpoints

**Code Comments** (inline):
- [ ] Add comments explaining aviation domain logic
- [ ] Document regex patterns with examples
- [ ] Add references to FAA regulations (where applicable)

---

## TESTING STRATEGY

### Unit Tests

**Location**: `tests/test_[component].py`

**What to Test**:
- All parsing functions (callsigns, runways, positions, critical phrases)
- All pattern detection logic
- All risk scoring calculations
- All state tracking updates

**Coverage Target**: >90% for safety-critical code

**Example Test Cases**:
1. Valid aviation transmissions (standard phraseology)
2. Garbled transmissions (partial/corrupted data)
3. Non-standard transmissions (pilot deviations)
4. Edge cases (empty, null, very long transmissions)
5. Invalid data (wrong formats, unknown airports)

---

### Integration Tests

**Location**: `tests/integration/test_[workflow].py`

**What to Test**:
- Complete transmission processing pipeline
- Pattern detection with state updates
- Alert generation workflow
- Multi-aircraft scenarios

**Coverage Target**: All critical aviation safety paths

**Example Test Cases**:
1. Runway incursion detection flow
2. CTAF opposite runway detection
3. Expectation bias chain detection
4. Similar callsign confusion detection

---

### Scenario Tests (Real Incidents)

**Location**: `tests/test_scenarios.py`

**What to Test**:
- Historical aviation incidents
- System must detect patterns that caused real disasters

**Test Data**:
- `examples/real_incidents/tenerife_1977.json`
- `examples/real_incidents/sfo_2017_nearmiss.json`
- `examples/real_incidents/singapore_006.json`

**Example Test**:
```python
def test_sfo_2017_near_miss_detection():
    """
    SFO 2017: Air Canada nearly landed on taxiway with 4 aircraft.
    System must detect runway incursion/confusion pattern.
    """
    scenario = load_scenario("sfo_2017_nearmiss.json")
    state = AirspaceStateTracker()

    for transmission in scenario.transmissions:
        result = process_transmission(transmission, state)

    # Must detect the catastrophic pattern
    assert any(alert.severity == "CATASTROPHIC" for alert in result.alerts)
    assert any("RUNWAY" in alert.pattern_type for alert in result.alerts)
    assert result.final_risk_score >= 85
```

---

### Performance Tests

**Location**: `tests/test_performance.py`

**What to Test**:
- Processing time per transmission
- Alert generation latency
- State query performance
- Concurrent aircraft handling

**Performance Targets** (from project-requirements.md):
- Transmission processing: <500ms
- Alert generation: <100ms
- State queries: <50ms
- Support 10+ concurrent aircraft
- Handle 100 transmissions/minute per airport

---

## COMPLETION CHECKLIST

Before marking this PRP as complete:

### Implementation
- [ ] All implementation steps completed
- [ ] All files created/modified as specified
- [ ] Code follows aviation safety patterns (CLAUDE.md)
- [ ] No debug print statements left in code
- [ ] No commented-out code blocks
- [ ] No TODO comments without tracking

### Testing
- [ ] All tests written (unit + integration + scenario)
- [ ] All tests passing (100% pass rate)
- [ ] Coverage >80%
- [ ] Edge cases tested (garbled transmissions, partial data)
- [ ] Real incident scenarios tested

### Validation
- [ ] All sub-agent validation checkpoints passed
- [ ] Code quality validated
- [ ] Pattern accuracy validated
- [ ] Performance validated

### Quality Gates
- [ ] Gate 1: Code Quality ✓
- [ ] Gate 2: Testing ✓
- [ ] Gate 3: Security ✓
- [ ] Gate 4: Pattern Detection Accuracy ✓ (AVIATION-SPECIFIC)
- [ ] Gate 5: Performance ✓

### Documentation
- [ ] README.md updated (if applicable)
- [ ] project-requirements.md updated (if architecture changes)
- [ ] Code comments added (aviation domain explanations)
- [ ] CLAUDE.md updated (if new patterns)

### Progress Tracking
- [ ] TASKS.md updated with completion status
- [ ] All TodoWrite items marked complete
- [ ] Code committed with PRP reference
- [ ] No blockers documented

### Final Validation (MANDATORY)
- [ ] Sub-agent final review completed
- [ ] Sub-agent confirmed ready to commit
- [ ] All quality gates confirmed passing
- [ ] Real incident tests passing

---

## ROLLBACK PLAN

If issues are discovered after marking complete:

1. **Document Issue**: Add to TASKS.md blockers section with aviation safety impact assessment
2. **Assess Impact**: Determine if issue blocks other PRPs or compromises safety
3. **Decide**: Fix immediately (if safety-critical) or create follow-up PRP
4. **If Immediate Fix**:
   - Mark PRP as in-progress again
   - Fix issue
   - Re-run all quality gates
   - Re-validate with sub-agent
   - Re-test real incident scenarios
   - Mark complete again
5. **If Follow-Up PRP**:
   - Create new PRP for fix
   - Document workaround (if any)
   - Prioritize in TASKS.md

**Safety-Critical Issues**: Always fix immediately, never defer.

---

## NOTES

[Any additional notes, gotchas, or context about this PRP]

**Common Issues**:
- Regex patterns may not match all aviation phraseology variations
- Performance may degrade with >20 concurrent aircraft
- False positives possible with non-standard pilot communications

**Aviation References**:
- FAA Order 7110.65 (Air Traffic Control)
- FAA Aeronautical Information Manual (AIM) - Chapter 4
- ICAO Phraseology Standards

**Related Resources**:
- project-requirements.md - Complete specifications
- CLAUDE.md - Aviation safety patterns
- examples/real_incidents/ - Historical test data

**Estimated Time**: [X hours based on complexity]

---

**Generated**: [Date]
**Last Updated**: [Date]
**Status**: [NOT STARTED / IN PROGRESS / BLOCKED / COMPLETED]
