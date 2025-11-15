# Flight Traffic Detection - TODO & Known Issues

## CURRENT STATUS (Session 2 - 2025-11-14)

### Recently Completed
- 2025-11-14: **Session 2 - Normal Operations Scenario & User Feedback Fixes**
  - Created "Normal Operations" scenario with 4 aircraft landing consecutively on RWY04L
  - Fixed CTAF Opposite Runway scenario aircraft alignment (all aircraft now align velocity vectors with runways)
  - Fixed aircraft position calculations to use correct pixelsPerNM scale (200 instead of 35.3)
  - Fixed collision zone radius from 1.5 NM to 1.0 NM for better visualization
  - Made velocity vector length scale with aircraft speed (0.8x multiplier, max 200px)
  - Fixed active aircraft count and list display during playback
  - Implemented smooth aircraft interpolation between timeline events with realistic deceleration curves
  - (All frontend visualization bugs resolved, ready for backend implementation)

### In Progress
- None - Frontend Phase 1 complete with all user feedback addressed

### Next Steps
1. Begin Phase 2: Core Detection - Implement AirspaceStateTracker class
2. Implement CatastrophicPatternDetector (top 3 patterns)
3. Add risk scoring function with compound risk calculation

### Blockers
None currently

---

## Next Steps / Incomplete Tasks

### High Priority

#### 1. **Complete Timeline Conversion for Remaining Scenarios** ✅ COMPLETED (2025-11-14)
- [x] Convert `_runTenerifeScenario()` to timeline-based
- [x] Convert `_runExpectationBiasScenario()` to timeline-based
- [x] Convert `_runSimilarCallsignScenario()` to timeline-based
- **Status:** All 5 scenarios now support playback controls

#### 2. **Verify Aircraft Velocity Vector Accuracy** ✅ COMPLETED (2025-11-14)
- [x] Test with multiple headings (0°, 90°, 180°, 270°)
- [x] Verify vector points in correct direction of flight
- [x] Check vector length scaling is appropriate for speed
- **Status:** Formula `90 - heading` verified correct, test file created

#### 3. **Fix CTAF Aircraft Positioning** ✅ COMPLETED (2025-11-14)
- [x] Fixed aircraft approaching RWY04L (heading 040°) positioning
- [x] Aircraft now positioned correctly south-southwest heading northeast
- [x] All traffic patterns geographically accurate
- **Status:** CTAF scenario now shows correct approach paths

### Medium Priority

#### 4. **Improve Playback Scrubbing**
- [ ] Add interpolation between timeline events for smoother scrubbing
- [ ] Show visual feedback when scrubbing (e.g., preview of positions)
- [ ] Add keyboard shortcuts (space for play/pause, arrow keys for scrub)
- **Current:** Jumps between discrete timeline events
- **Desired:** Smooth interpolation between states

#### 5. **Add Playback Loop Option**
- [ ] Add checkbox/toggle for "Loop scenario"
- [ ] Reset to beginning when loop is enabled and playback finishes
- [ ] Consider adding "Restart" button
- **Use Case:** Demonstration and training purposes

#### 6. **Enhance Ground Aircraft Visualization**
- [ ] Add different visual indicator for ground vs airborne aircraft
- [ ] Show taxiway labels near ground aircraft
- [ ] Add "on ground" icon or indicator
- **Current:** Only differentiated by altitude=0 and no velocity vector

#### 7. **Add More Speed Options**
- [ ] Add 0.5x (slow motion) speed option
- [ ] Add 4x (fast) speed option
- [ ] Consider variable speed slider instead of discrete options
- **Current:** Only 1x and 2x speeds available

### Low Priority

#### 8. **Optimize Canvas Rendering Performance**
- [ ] Profile canvas rendering to identify bottlenecks
- [ ] Consider using requestAnimationFrame instead of setInterval
- [ ] Cache rotated aircraft sprites if performance is an issue
- [ ] Implement dirty rectangle optimization

#### 9. **Add Scenario Metadata Display**
- [ ] Show scenario name during playback
- [ ] Display scenario description in UI
- [ ] Add information about historical incident
- [ ] Show learning objectives

#### 10. **Improve Emergency Banner Animation**
- [ ] Make banner slide in/out instead of instant show/hide
- [ ] Add sound alert option
- [ ] Ensure banner doesn't overlap with critical info

---

## Known Issues

### Critical Issues
None currently - all critical issues have been addressed.

### Major Issues

#### 1. **Playback Only Works for 2 Scenarios**
**Problem:** Only SFO 2017 and CTAF Opposite scenarios support playback controls
**Impact:** Other scenarios use old async/await approach without playback
**Workaround:** Use SFO or CTAF scenarios for demonstrations
**Fix Required:** Convert remaining scenarios to timeline format
**Priority:** High
**Estimated Effort:** 2-3 hours per scenario

#### 2. **Aircraft Rotation Formula May Need Further Testing**
**Problem:** Recent change to `90 - heading` formula needs validation
**Impact:** Aircraft might point in wrong direction for some headings
**Testing Status:** Tested with heading 220°, needs more test cases
**Priority:** High
**Estimated Effort:** 30 minutes testing

### Minor Issues

#### 3. **Velocity Vector Not Shown for Stationary Aircraft**
**Problem:** Ground aircraft (speed=0, distance=0) don't show velocity vectors
**Impact:** No heading indicator for stationary aircraft
**Expected Behavior:** Show small heading indicator even when stationary
**Workaround:** None - by design
**Priority:** Low
**Decision Needed:** Should stationary aircraft show heading indicator?

#### 4. **Playback Scrubbing is Discrete, Not Smooth**
**Problem:** Scrubbing jumps between timeline events instead of interpolating
**Impact:** Not as smooth as expected when dragging slider
**Workaround:** Use play/pause for smoother viewing
**Priority:** Medium
**Estimated Effort:** 2-3 hours for interpolation logic

#### 5. **No Visual Feedback During Playback**
**Problem:** Can't easily tell if scenario is playing without watching aircraft
**Impact:** User might think system is frozen
**Workaround:** Watch time display or slider position
**Suggestion:** Add playing indicator (pulsing icon, progress bar, etc.)
**Priority:** Low

#### 6. **Zoom Affects Line Widths**
**Problem:** When zoomed out, runway/taxiway lines might appear too thin
**Impact:** Reduced visibility at high zoom levels
**Workaround:** None
**Priority:** Low
**Possible Fix:** Scale line widths inversely with zoom (thicker when zoomed out)

#### 7. **Taxiway C Position May Not Be Realistic**
**Problem:** Taxiway position based on mathematical formula, not real airport layout
**Impact:** May not accurately represent actual SFO taxiway Charlie
**Workaround:** Accept as simplified representation
**Priority:** Low
**Reference Needed:** Real SFO airport diagram

---

## Enhancement Ideas

### User Experience
- [ ] Add scenario selection dropdown in UI
- [ ] Add "Reset Scenario" button
- [ ] Show scenario progress bar
- [ ] Add keyboard shortcuts for common actions
- [ ] Display alert history timeline
- [ ] Add minimap showing full airport extent

### Visualization
- [ ] Add aircraft trails showing flight path history
- [ ] Animate aircraft movement between positions (instead of instant jumps)
- [ ] Add wind indicator
- [ ] Show approach path visualization
- [ ] Add distance measuring tool
- [ ] Show altitude on 3D-style display

### Educational Features
- [ ] Add pause points with questions/quizzes
- [ ] Show what-if scenarios (what should pilot do?)
- [ ] Display aviation regulations relevant to scenario
- [ ] Add voice narration for scenarios
- [ ] Include post-scenario debrief with lessons learned

### Technical Improvements
- [ ] Add WebSocket real-time data support (reconnect to backend)
- [ ] Implement undo/redo for scenario edits
- [ ] Add scenario recording/export functionality
- [ ] Support custom scenario creation via UI
- [ ] Add scenario sharing (import/export JSON)

### Data & Analytics
- [ ] Track user interactions with playback controls
- [ ] Record which scenarios are viewed most
- [ ] Measure time spent on each scenario
- [ ] Export scenario data to CSV/JSON
- [ ] Generate reports on near-miss incidents

---

## Testing Checklist

### Before Next Session
- [ ] Test all 5 scenarios (SFO, CTAF, Tenerife, Expectation Bias, Similar Callsign)
- [ ] Verify playback controls work for converted scenarios
- [ ] Test zoom in/out at various levels (2, 5, 10 NM)
- [ ] Verify aircraft rotate correctly for headings: 0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°
- [ ] Check velocity vectors point forward from nose
- [ ] Confirm ground aircraft show up on taxiway
- [ ] Test emergency banner display/hide
- [ ] Verify playback speed changes (1x, 2x)
- [ ] Test slider scrubbing through scenarios
- [ ] Check time display formatting (MM:SS)

### Regression Testing
- [ ] Verify runway gray outline visible
- [ ] Check zoom tooltips appear on hover
- [ ] Confirm emergency banner stays in header
- [ ] Validate risk score updates during scenarios
- [ ] Test transmission log updates
- [ ] Verify pattern detection displays
- [ ] Check alert panel functionality
- [ ] Confirm collision zone appears when triggered

---

## Documentation Needed

### Code Documentation
- [ ] Add JSDoc comments to all new methods
- [ ] Document playback state management
- [ ] Explain timeline event structure
- [ ] Document coordinate transformation formulas
- [ ] Add examples of creating new timeline scenarios

### User Documentation
- [ ] Create user guide for playback controls
- [ ] Explain zoom functionality
- [ ] Document scenario selection process
- [ ] Add troubleshooting section
- [ ] Create FAQ for common questions

### Developer Documentation
- [ ] Architecture diagram showing component relationships
- [ ] Sequence diagrams for playback flow
- [ ] Data flow diagram for scenario updates
- [ ] API documentation if backend exists
- [ ] Contribution guidelines for new scenarios

---

## Questions to Resolve

### Design Decisions
1. **Should stationary aircraft show heading indicators?**
   - Current: No vector shown for speed=0
   - Alternative: Show small heading line or arrow

2. **How should playback interpolation work?**
   - Option A: Linear interpolation between positions
   - Option B: Smooth curves (bezier/spline)
   - Option C: Keep discrete jumps (current)

3. **What should happen at end of playback?**
   - Current: Stop at last frame
   - Alternative: Loop back to start
   - Alternative: Show "Replay" button

4. **Should zoom affect line widths?**
   - Current: Fixed line widths
   - Alternative: Scale inversely (thicker when zoomed out)

5. **How to handle scenario without backend?**
   - Current: Pure frontend with hardcoded scenarios
   - Future: Connect to WebSocket backend for real-time data?

### Technical Questions
1. Should we use requestAnimationFrame instead of setInterval for playback?
2. Is the current scaling approach performant enough for many aircraft?
3. Should we cache rendered aircraft sprites?
4. Do we need to support touch gestures for mobile?
5. Should scenarios be loaded from JSON files or kept in code?

---

## Future Features (Long-term)

### Advanced Visualization
- 3D view of airspace
- Terrain/weather overlay
- Night mode with lighting
- Multiple airport support
- Satellite imagery background

### AI/ML Features
- Automatic conflict detection
- Predictive path visualization
- Risk scoring improvements
- Pattern recognition enhancements
- Voice recognition for radio calls

### Collaboration
- Multi-user viewing mode
- Instructor/student controls
- Live scenario sharing
- Commenting on incidents
- Scenario library/marketplace

### Integration
- FlightAware data integration
- ADS-B receiver support
- Real airport METAR/TAF data
- Integration with flight simulators
- Export to aviation safety tools

---

## Session Notes

### Session 1 - 2025-11-14 (Initial Setup)
**Focus**: Configuration and timeline-based playback conversion
**Completed**:
- CLAUDE.md and slash commands configured
- All 5 scenarios converted to timeline-based playback
- Aircraft rotation formula verified (`90 - heading`)
- CTAF positioning fixed, collision zone adjusted
**Decisions**: Timeline-based playback, `90 - heading` rotation formula
**Challenges**: Canvas Y-axis flip, velocity vector positioning
**Next Session**: User feedback implementation

### Session 2 - 2025-11-14 (User Feedback & Polish)
**Focus**: Normal Operations scenario and visualization bug fixes
**Completed**:
- Created Normal Operations scenario (4 aircraft landing consecutively)
- Fixed aircraft position calculations (200 px/NM scale)
- Implemented smooth interpolation between timeline events
- Fixed active aircraft list display
- Made velocity vectors scale with speed
- Reduced collision zone to 1.0 NM
- Fixed CTAF aircraft alignment with runways
**Quality Metrics**: All frontend bugs resolved, smooth playback achieved
**Decisions**: Linear interpolation with ease-out curves for realism
**Challenges**: Position scale mismatch (35.3 vs 200 px/NM), sporadic display bugs
**Next Session**: Begin Phase 2 - Backend pattern detection

---

## Git Setup (When Ready)

### Initial Setup Commands
```bash
cd /Users/johnney-fivemiller/PythonLearning/hackathons/11-2025-project/flight-traffic-detection
git init
git add .
git commit -m "Initial commit: Flight traffic detection system with playback controls"
```

### Suggested .gitignore
```
# Python
__pycache__/
*.py[cod]
*$py.class
venv/
*.so
.Python
env/
build/
dist/
*.egg-info/

# Node
node_modules/
npm-debug.log

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log

# Environment
.env
.env.local
```

### Recommended Branches
- `main` - Stable production code
- `develop` - Active development
- `feature/*` - New features
- `bugfix/*` - Bug fixes
- `hotfix/*` - Critical fixes

---

## Contact & Resources

### Useful References
- Canvas API: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API
- Aviation Headings: https://en.wikipedia.org/wiki/Course_(navigation)
- SFO Airport Diagram: https://www.faa.gov/airports/
- ATC Procedures: https://www.faa.gov/air_traffic/publications/

### Learning Resources
- Aircraft collision avoidance systems
- ATC radar display standards
- Aviation safety incident databases
- Flight pattern recognition
- Human factors in aviation

---

*Last Updated: 2025-11-14*
*Session Duration: ~2-3 hours*
*Next Session: TBD*
