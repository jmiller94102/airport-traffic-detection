Here is the Bolt.dev prompt for the aviation safety monitoring dashboard called "CATASTROPHIC COMMUNICATION DETECTION SYSTEM" that prevents runway collisions and aviation disasters in real-time.

Ultimate Bolt.dev Prompt for Aviation Safety Monitor
Create a professional aviation safety monitoring dashboard called "CATASTROPHIC COMMUNICATION DETECTION SYSTEM" that prevents runway collisions and aviation disasters in real-time.

CORE REQUIREMENTS:

🎯 **Main Dashboard Layout:**
- Large red "RISK LEVEL" meter at top (0-100% with color zones: Green 0-25, Yellow 26-50, Orange 51-75, Red 76-90, Flashing Red 91-100)
- Real-time airport runway diagram showing aircraft positions and movements
- Live timeline showing "disaster countdown" with collision prediction
- Emergency alert banner that flashes when catastrophic risk detected
- Communication quality monitor showing radio transcript feed

🛩️ **Airport Visualization:**
- Interactive runway diagram (simple crossed runways layout - runway 09/27 and 16/34)
- Aircraft icons that move in real-time based on position reports
- Color-coded aircraft paths (green=safe, yellow=caution, red=danger)
- Runway centerlines that flash red when opposite operations detected
- "Collision triangle" warning zones that appear when aircraft converging
- Distance markers and ETA countdown for each aircraft

⏰ **Timeline & Prediction:**
- Horizontal timeline showing last 5 minutes of activity
- Aircraft convergence prediction with countdown timer
- "T-minus XX seconds to collision" display
- Before/after comparison showing "disaster prevented"
- Event sequence visualization showing how small problems compound

🚨 **Alert System:**
- Emergency banner: "⚠️ CATASTROPHIC RISK DETECTED - RUNWAY INCURSION IMMINENT ⚠️"
- Specific alerts: "HEAD-ON COLLISION RISK", "OPPOSITE RUNWAY OPERATIONS", "COMMUNICATION BREAKDOWN"
- Recommended actions: "ALL AIRCRAFT GO AROUND IMMEDIATELY"
- Alert history log with timestamps

📻 **Communication Monitor:**
- Live radio transcript feed with highlighted danger phrases
- Communication quality indicators (Clear/Garbled/Blocked)
- Missing readback detection alerts
- Aircraft callsign identification and tracking

DESIGN REQUIREMENTS:
- Dark aviation theme with neon green/orange/red accent colors
- Professional pilot/ATC aesthetic (like flight simulator displays)
- Smooth animations for aircraft movement and risk level changes
- Responsive design that works on large demo screens
- Emergency flashers and attention-grabbing animations for critical alerts

DEMO FUNCTIONALITY:
- Simulation mode that recreates real aviation disasters (Tenerife, San Francisco 2017)
- "Play scenario" button that shows disaster developing in real-time
- Risk meter climbing as situation deteriorates
- System intervention showing collision prevented
- Reset button to run multiple scenarios

SAMPLE DATA TO INCLUDE:
- Aircraft: Cessna 123 (10 miles south, runway 09), Citation 456 (straight-in runway 27), Cherokee 789 (turning base runway 09)
- Scenario: "Three aircraft converging - opposite runway collision imminent"
- Timeline: Show 5-minute sequence leading to near-disaster
- System alert: Trigger emergency at 85% risk level

TECHNICAL SPECS:
- React with smooth state animations
- WebSocket simulation for real-time updates
- Interactive controls for demo presentation
- Sound alerts for catastrophic risks (optional)
- Export capability for screenshots/videos

JUDGE IMPACT FEATURES:
- "This would have prevented 583 deaths at Tenerife" messaging
- Real accident statistics integration
- Clear before/after collision prevention demonstration
- Professional aviation industry look and feel
- Immediate "this saves lives" visual impact

Make this look like a mission-critical aviation safety system that airports would actually deploy. The visualization should make judges say "holy shit, this actually prevents disasters" within 30 seconds of seeing it.
Additional Bolt.dev Optimization Tips:
Follow up prompts to refine:

"Make the risk meter more dramatic" - Add pulsing animations, sound effects, larger size
"Enhance the runway diagram" - Add more realistic aircraft icons, taxi paths, runway markings
"Improve the timeline visualization" - Show aircraft converging like a racing countdown
"Add more emergency alerts" - Flashing banners, popup warnings, attention-grabbers

Demo Sequence Integration:
Ask Bolt.dev to add:
"Create a 'Demo Mode' that automatically plays the following scenario:
1. Quiet airport (risk 10%)
2. First aircraft appears (risk 25%)
3. Opposite runway traffic detected (risk 60%)
4. Third aircraft joins pattern (risk 85%)
5. CRITICAL ALERT triggered (risk 95%)
6. System intervention - 'COLLISION PREVENTED' message
7. Risk drops to safe (risk 15%)
Include realistic audio callouts and dramatic countdown timer."
Why This Will Win:
Visual Impact: Judges see disaster developing in real-time
Professional Look: Looks like actual aviation equipment
Clear Value: Obviously prevents catastrophic accidents
Interactive Demo: They can trigger scenarios themselves
Data-Driven: Shows actual risk calculations and predictions