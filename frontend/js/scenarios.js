/**
 * Scenario Builder - Timeline data for demo scenarios
 * All scenarios return timeline arrays for playback visualization
 */

export class ScenarioBuilder {
    /**
     * Build SFO 2017 timeline for playback
     * Recreates the Air Canada 759 near-miss incident where an aircraft lined up
     * with a taxiway instead of the runway, nearly colliding with aircraft on the ground.
     *
     * @returns {Array} Timeline array with aircraft states, transmissions, and alerts
     */
    static buildSFO2017Timeline() {
        const timeline = [];

        // T+0s: Initial state
        timeline.push({
            time: 0,
            aircraft: [],
            riskScore: 0
        });

        // T+1s: Tower clearance
        timeline.push({
            time: 1,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'Air Canada 759, runway 22 right, cleared to land',
                quality: 'clear',
                isDanger: false
            }
        });

        // T+3s: AC759 readback
        timeline.push({
            time: 3,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'AC759',
                transcript: 'Cleared to land runway 22 right, Air Canada 759',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 15,
            aircraft: [{
                id: 'AC759',
                callsign: 'AC759',
                position: { x: 470, y: -470 },
                heading: 220,
                runway: '22R',
                distance: 8,
                eta: 180,
                status: 'safe',
                speed: 160,
                altitude: 2400,
                type: 'A320'
            }]
        });

        // T+6s: AC759 sees lights
        timeline.push({
            time: 6,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'AC759',
                transcript: 'Tower, Air Canada 759, we see the lights',
                quality: 'clear',
                isDanger: false
            }
        });

        // T+8s: United 1 reports holding
        timeline.push({
            time: 8,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'United 1',
                transcript: 'Tower, United 1, holding short 28 right on Charlie',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 35,
            aircraft: [
                {
                    id: 'AC759',
                    callsign: 'AC759',
                    position: { x: 280, y: -280 },
                    heading: 220,
                    runway: '22R',
                    distance: 4,
                    eta: 120,
                    status: 'caution',
                    speed: 145,
                    altitude: 1200,
                    type: 'A320'
                },
                {
                    id: 'UAL1',
                    callsign: 'UAL1',
                    position: { x: -70, y: 30 },  // On taxiway Charlie (y = -3x/7), near runway
                    heading: 40,
                    runway: 'C',  // Taxiway Charlie
                    distance: 0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,
                    type: 'B738'
                }
            ]
        });

        // T+11s: System detects taxiway confusion
        timeline.push({
            time: 11,
            pattern: {
                type: 'TAXIWAY_CONFUSION',
                confidence: 0.78,
                description: 'Aircraft appears to be lined up with taxiway Charlie instead of runway 28R'
            },
            alert: {
                id: Date.now().toString() + '-1',
                severity: 'WARNING',
                message: 'POSSIBLE TAXIWAY ALIGNMENT',
                description: 'AC759 may be aligned with taxiway instead of runway',
                affected_aircraft: ['AC759'],
                recommended_actions: ['Verify runway alignment'],
                risk_score: 45,
                confidence: 0.78
            },
            riskScore: 55
        });

        // T+13s: United 2 also holding
        timeline.push({
            time: 13,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'United 2',
                transcript: 'United 2, also holding short on Charlie',
                quality: 'clear',
                isDanger: true
            },
            riskScore: 75,
            aircraft: [
                {
                    id: 'AC759',
                    callsign: 'AC759',
                    position: { x: 100, y: -100 },
                    heading: 220,
                    runway: '22R',
                    distance: 1.5,
                    eta: 45,
                    status: 'danger',
                    speed: 135,
                    altitude: 450,
                    type: 'A320'
                },
                {
                    id: 'UAL1',
                    callsign: 'UAL1',
                    position: { x: -100, y: 43 },  // On taxiway Charlie (y = -3x/7)
                    heading: 40,
                    runway: 'C',  // Taxiway Charlie
                    distance: 0,
                    eta: 0,
                    status: 'caution',
                    speed: 0,
                    altitude: 0,
                    type: 'B738'
                },
                {
                    id: 'UAL2',
                    callsign: 'UAL2',
                    position: { x: -105, y: 45 },  // On taxiway Charlie (y = -3x/7), behind UAL1
                    heading: 40,
                    runway: 'C',  // Taxiway Charlie
                    distance: 0,
                    eta: 0,
                    status: 'caution',
                    speed: 0,
                    altitude: 0,
                    type: 'B739'
                }
            ]
        });

        // T+16s: CATASTROPHIC alert
        timeline.push({
            time: 16,
            alert: {
                id: Date.now().toString() + '-2',
                severity: 'CATASTROPHIC',
                message: 'RUNWAY INCURSION IMMINENT - TAXIWAY OVERFLIGHT',
                description: 'AC759 is on final approach over Taxiway C with multiple aircraft present',
                affected_aircraft: ['AC759', 'UAL1', 'UAL2'],
                recommended_actions: [
                    'AC759 - GO AROUND IMMEDIATELY',
                    'Ground aircraft - REMAIN IN POSITION',
                    'Emergency vehicles on standby'
                ],
                risk_score: 95,
                confidence: 0.92
            },
            riskScore: 95,
            collisionZone: true
        });

        // T+18s: Tower orders go-around
        timeline.push({
            time: 18,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'Air Canada 759, GO AROUND! GO AROUND!',
                quality: 'urgent',
                isDanger: true
            }
        });

        // T+20s: AC759 executes go-around
        timeline.push({
            time: 20,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'AC759',
                transcript: 'Going around, Air Canada 759',
                quality: 'clear',
                isDanger: true
            },
            aircraft: [
                {
                    id: 'AC759',
                    callsign: 'AC759',
                    position: { x: 50, y: -50 },
                    heading: 220,
                    runway: '22R',
                    distance: 0.7,
                    eta: 25,
                    status: 'caution',
                    speed: 140,
                    altitude: 300,
                    type: 'A320'
                },
                {
                    id: 'UAL1',
                    callsign: 'UAL1',
                    position: { x: -70, y: 30 },  // On taxiway Charlie (y = -3x/7), near runway
                    heading: 40,
                    runway: 'C',  // Taxiway Charlie
                    distance: 0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,
                    type: 'B738'
                },
                {
                    id: 'UAL2',
                    callsign: 'UAL2',
                    position: { x: -120, y: 100 },
                    heading: 40,
                    runway: '22R',
                    distance: 0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,
                    type: 'B739'
                }
            ],
            riskScore: 45,
            collisionZone: false
        });

        // T+22s: AC759 beginning turn during go-around
        timeline.push({
            time: 22,
            aircraft: [
                {
                    id: 'AC759',
                    callsign: 'AC759',
                    position: { x: 30, y: -10 },
                    heading: 340,  // Starting to turn right (from 220° toward north)
                    runway: '22R',
                    distance: 0.4,
                    eta: 0,
                    status: 'caution',
                    speed: 145,
                    altitude: 500,
                    type: 'A320'
                },
                {
                    id: 'UAL1',
                    callsign: 'UAL1',
                    position: { x: 15, y: -100 },
                    heading: 220,
                    runway: '22R',
                    distance: 0.0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,
                    type: 'B737'
                },
                {
                    id: 'UAL2',
                    callsign: 'UAL2',
                    position: { x: 15, y: -180 },
                    heading: 220,
                    runway: '22R',
                    distance: 0.0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,
                    type: 'B739'
                }
            ],
            riskScore: 65
        });

        // T+25s: Crisis averted - AC759 completing turn
        timeline.push({
            time: 25,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'Air Canada 759, fly runway heading, maintain 3000',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 20,
            aircraft: [
                {
                    id: 'AC759',
                    callsign: 'AC759',
                    position: { x: 20, y: 60 },  // Moved to reflect gradual turn
                    heading: 20,  // Intermediate heading (gradual turn, not instant 180° flip)
                    runway: '22R',
                    distance: 0.6,
                    eta: 0,
                    status: 'safe',
                    speed: 150,
                    altitude: 800,
                    type: 'A320'
                }
            ]
        });

        return timeline;
    }

    /**
     * Build CTAF Opposite Runway timeline for playback
     * Demonstrates the danger when aircraft operate on opposite ends of the same runway
     * in non-towered (CTAF) airspace without proper coordination.
     *
     * @returns {Array} Timeline array with aircraft states, transmissions, and alerts
     */
    static buildCTAFTimeline() {
        const timeline = [];

        // T+0s: Enable CTAF mode
        timeline.push({
            time: 0,
            aircraft: [],
            riskScore: 0,
            ctafMode: { enabled: true, activeRunway: '09' }
        });

        // T+1s: Cessna announces
        timeline.push({
            time: 1,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Cessna 123',
                transcript: 'Podunk traffic, Cessna 123, 10 miles south, inbound for runway 04L, Podunk',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 10,
            aircraft: [{
                id: 'C123',
                callsign: 'C123',
                position: { x: -242, y: 242 },  // 10 NM on extended centerline for RWY04L (bearing 220° from airport)
                heading: 40,  // Runway 04L heading
                runway: '04L',
                distance: 10,
                eta: 180,
                status: 'safe',
                speed: 90,
                altitude: 1500,
                type: 'C172'
            }]
        });

        // T+4s: Cherokee enters pattern
        timeline.push({
            time: 4,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Cherokee 456',
                transcript: 'Podunk traffic, Cherokee 456, entering downwind for runway 04L, Podunk',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 15,
            aircraft: [
                {
                    id: 'C123',
                    callsign: 'C123',
                    position: { x: -169, y: 169 },  // 7 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 7,
                    eta: 150,
                    status: 'safe',
                    speed: 85,
                    altitude: 1200,
                    type: 'C172'
                },
                {
                    id: 'PA456',
                    callsign: 'PA456',
                    position: { x: 200, y: 100 },  // Downwind for 04L (parallel, east of runway)
                    heading: 220,  // Flying downwind (opposite of runway heading)
                    runway: '04L',
                    distance: 5,
                    eta: 120,
                    status: 'safe',
                    speed: 80,
                    altitude: 1000,
                    type: 'PA28'
                }
            ]
        });

        // T+7s: Citation announces OPPOSITE runway
        timeline.push({
            time: 7,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Citation 789',
                transcript: 'Podunk traffic, Citation 789, 8 miles out, straight in approach runway 22R, Podunk',
                quality: 'clear',
                isDanger: true
            },
            riskScore: 65,
            pattern: {
                type: 'CTAF_OPPOSITE_RUNWAY',
                confidence: 0.95,
                description: 'Aircraft operating on opposite ends of same runway without coordination'
            },
            alert: {
                id: Date.now().toString() + '-ctaf1',
                severity: 'CRITICAL',
                message: 'OPPOSITE RUNWAY OPERATIONS DETECTED',
                description: 'Citation 789 announcing runway 22R while traffic using runway 04L',
                affected_aircraft: ['C123', 'PA456', 'CJ789'],
                recommended_actions: [
                    'Alert all traffic of opposite runway operations',
                    'Advise Citation 789 of runway in use',
                    'Monitor for head-on collision risk'
                ],
                risk_score: 85,
                confidence: 0.95
            },
            aircraft: [
                {
                    id: 'C123',
                    callsign: 'C123',
                    position: { x: -97, y: 97 },  // 4 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 4,
                    eta: 90,
                    status: 'caution',
                    speed: 80,
                    altitude: 800,
                    type: 'C172'
                },
                {
                    id: 'PA456',
                    callsign: 'PA456',
                    position: { x: -24, y: 24 },  // Turning final for 04L (close to centerline)
                    heading: 40,  // Now aligned with final approach
                    runway: '04L',
                    distance: 3,
                    eta: 60,
                    status: 'caution',
                    speed: 75,
                    altitude: 600,
                    type: 'PA28'
                },
                {
                    id: 'CJ789',
                    callsign: 'CJ789',
                    position: { x: 194, y: -194 },  // 8 NM on extended centerline for RWY22R (bearing 040° from airport)
                    heading: 220,
                    runway: '22R',
                    distance: 8,
                    eta: 120,
                    status: 'danger',
                    speed: 150,
                    altitude: 2000,
                    type: 'C550'
                }
            ]
        });

        // T+12s: Resolution
        timeline.push({
            time: 12,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Citation 789',
                transcript: 'Citation 789, correcting, will circle and join for runway 04L',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 25,
            aircraft: [
                {
                    id: 'C123',
                    callsign: 'C123',
                    position: { x: -48, y: 48 },  // 2 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 2,
                    eta: 45,
                    status: 'safe',
                    speed: 70,
                    altitude: 400,
                    type: 'C172'
                },
                {
                    id: 'PA456',
                    callsign: 'PA456',
                    position: { x: -24, y: 24 },  // 1 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 1,
                    eta: 20,
                    status: 'safe',
                    speed: 65,
                    altitude: 200,
                    type: 'PA28'
                },
                {
                    id: 'CJ789',
                    callsign: 'CJ789',
                    position: { x: 200, y: -100 },  // Circling to join pattern for 04L
                    heading: 90,  // Heading east to join crosswind
                    runway: '04L',
                    distance: 5,
                    eta: 180,
                    status: 'safe',
                    speed: 120,
                    altitude: 1500,
                    type: 'C550'
                }
            ]
        });

        return timeline;
    }

    /**
     * Build Tenerife 1977 timeline for playback
     * Recreates the deadliest aviation accident in history: expectation bias combined
     * with blocked transmission led to two 747s colliding on a foggy runway.
     * 583 fatalities. March 27, 1977.
     *
     * @returns {Array} Timeline array with aircraft states, transmissions, and alerts
     */
    static buildTenerifeTimeline() {
        const timeline = [];

        // T+0s: Initial state - foggy conditions
        timeline.push({
            time: 0,
            aircraft: [],
            riskScore: 0
        });

        // T+2s: KLM 4805 at runway threshold
        timeline.push({
            time: 2,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'KLM4805',
                transcript: 'KLM 4805, we are ready for takeoff',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 20,
            aircraft: [{
                id: 'KLM4805',
                callsign: 'KLM4805',
                position: { x: -450, y: 0 },  // West end of runway 30
                heading: 90,  // Facing east along runway
                runway: '30',
                distance: 0,
                eta: 0,
                status: 'safe',
                speed: 0,
                altitude: 0,
                type: 'B747'
            }]
        });

        // T+4s: Tower's ambiguous response (critical moment #1)
        timeline.push({
            time: 4,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'KLM 4805, uh, you are cleared to the Papa Beacon...', // Not takeoff clearance!
                quality: 'clear',
                isDanger: true  // Ambiguous phraseology
            },
            riskScore: 45
        });

        // T+6s: KLM starts takeoff roll (expectation bias)
        timeline.push({
            time: 6,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'KLM4805',
                transcript: 'We are now at takeoff',  // Non-standard phraseology
                quality: 'clear',
                isDanger: true
            },
            riskScore: 70,
            aircraft: [{
                id: 'KLM4805',
                callsign: 'KLM4805',
                position: { x: -350, y: 0 },
                heading: 90,
                runway: '30',
                distance: 0,
                eta: 0,
                status: 'caution',
                speed: 50,  // Accelerating
                altitude: 0,
                type: 'B747'
            }]
        });

        // T+7s: PanAm reports still on runway (BLOCKED by KLM transmission!)
        timeline.push({
            time: 7,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'PAA1736',
                transcript: 'No, uh, we are still taxiing down the runway!', // Simultaneous with KLM
                quality: 'blocked',  // CRITICAL: Blocked transmission
                isDanger: true
            },
            riskScore: 85,
            aircraft: [
                {
                    id: 'KLM4805',
                    callsign: 'KLM4805',
                    position: { x: -250, y: 0 },
                    heading: 90,
                    runway: '30',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 80,
                    altitude: 0,
                    type: 'B747'
                },
                {
                    id: 'PAA1736',
                    callsign: 'PAA1736',
                    position: { x: 100, y: 0 },  // On same runway!
                    heading: 90,
                    runway: '30',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 10,  // Slow taxi
                    altitude: 0,
                    type: 'B747'
                }
            ]
        });

        // T+9s: Tower tries to confirm (too late)
        timeline.push({
            time: 9,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'KLM 4805, stand by for takeoff, I will call you',
                quality: 'clear',
                isDanger: true
            },
            riskScore: 90,
            aircraft: [
                {
                    id: 'KLM4805',
                    callsign: 'KLM4805',
                    position: { x: -100, y: 0 },
                    heading: 90,
                    runway: '30',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 120,  // High speed
                    altitude: 0,
                    type: 'B747'
                },
                {
                    id: 'PAA1736',
                    callsign: 'PAA1736',
                    position: { x: 150, y: 0 },
                    heading: 90,
                    runway: '30',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 10,
                    altitude: 0,
                    type: 'B747'
                }
            ]
        });

        // T+12s: CATASTROPHIC - Collision imminent
        timeline.push({
            time: 12,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'PAA1736',
                transcript: 'GET OFF! GET OFF! GET OFF!',
                quality: 'clear',
                isDanger: true
            },
            riskScore: 100,
            alert: {
                severity: 'CATASTROPHIC',
                message: 'RUNWAY INCURSION - BOTH AIRCRAFT ON SAME RUNWAY',
                actions: ['REJECT TAKEOFF IMMEDIATELY', 'VACATE RUNWAY', 'EMERGENCY STOP']
            },
            aircraft: [
                {
                    id: 'KLM4805',
                    callsign: 'KLM4805',
                    position: { x: 50, y: 0 },
                    heading: 90,
                    runway: '30',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 150,  // Near rotation speed
                    altitude: 0,
                    type: 'B747'
                },
                {
                    id: 'PAA1736',
                    callsign: 'PAA1736',
                    position: { x: 200, y: 0 },
                    heading: 90,
                    runway: '30',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 15,
                    altitude: 0,
                    type: 'B747'
                }
            ]
        });

        // T+15s: Impact point (historical accident)
        timeline.push({
            time: 15,
            riskScore: 100,
            alert: {
                severity: 'CATASTROPHIC',
                message: 'COLLISION ZONE - This scenario ended with 583 fatalities',
                actions: ['Historical incident: March 27, 1977', 'Cause: Expectation bias + blocked transmission']
            },
            aircraft: [
                {
                    id: 'KLM4805',
                    callsign: 'KLM4805',
                    position: { x: 150, y: 0 },
                    heading: 90,
                    runway: '30',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 160,
                    altitude: 15,  // Attempted rotation
                    type: 'B747'
                },
                {
                    id: 'PAA1736',
                    callsign: 'PAA1736',
                    position: { x: 230, y: 0 },
                    heading: 90,
                    runway: '30',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 20,
                    altitude: 0,
                    type: 'B747'
                }
            ]
        });

        return timeline;
    }

    /**
     * Build Expectation Bias timeline for playback
     * Shows how multiple missed readbacks and garbled communications compound into
     * catastrophic risk through expectation bias.
     *
     * @returns {Array} Timeline array with aircraft states, transmissions, and alerts
     */
    static buildExpectationBiasTimeline() {
        const timeline = [];

        // T+0s: Initial state
        timeline.push({
            time: 0,
            aircraft: [],
            riskScore: 0
        });

        // T+2s: Aircraft N123AB approaching
        timeline.push({
            time: 2,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'N123AB, hold short runway 27 at Alpha',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 10,
            aircraft: [{
                id: 'N123AB',
                callsign: 'N123AB',
                position: { x: -200, y: 100 },  // Approaching runway
                heading: 135,  // Southeast
                runway: '27',
                distance: 2,
                eta: 60,
                status: 'safe',
                speed: 15,
                altitude: 0,
                type: 'C172'
            }]
        });

        // T+4s: No readback (missed readback #1)
        timeline.push({
            time: 4,
            riskScore: 30,
            alert: {
                severity: 'WARNING',
                message: 'Missing readback: N123AB did not acknowledge hold short instruction',
                actions: ['Verify pilot received instruction', 'Repeat clearance']
            }
        });

        // T+6s: Another aircraft cleared for takeoff
        timeline.push({
            time: 6,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'N456CD, runway 27, cleared for takeoff',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 40,
            aircraft: [
                {
                    id: 'N123AB',
                    callsign: 'N123AB',
                    position: { x: -150, y: 75 },
                    heading: 135,
                    runway: '27',
                    distance: 1.5,
                    eta: 45,
                    status: 'caution',
                    speed: 15,
                    altitude: 0,
                    type: 'C172'
                },
                {
                    id: 'N456CD',
                    callsign: 'N456CD',
                    position: { x: -400, y: 0 },  // At threshold
                    heading: 90,
                    runway: '27',
                    distance: 0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,
                    type: 'C182'
                }
            ]
        });

        // T+8s: Garbled transmission (communication quality degradation)
        timeline.push({
            time: 8,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'N456CD',
                transcript: '[garbled]...cleared...takeoff',
                quality: 'garbled',
                isDanger: true
            },
            riskScore: 55,
            alert: {
                severity: 'WARNING',
                message: 'Garbled transmission - readback unclear',
                actions: ['Request pilot repeat', 'Verify clearance understood']
            }
        });

        // T+10s: N456CD starts takeoff roll (expects clearance)
        timeline.push({
            time: 10,
            riskScore: 70,
            aircraft: [
                {
                    id: 'N123AB',
                    callsign: 'N123AB',
                    position: { x: -100, y: 50 },  // Still approaching
                    heading: 135,
                    runway: '27',
                    distance: 1,
                    eta: 30,
                    status: 'caution',
                    speed: 15,
                    altitude: 0,
                    type: 'C172'
                },
                {
                    id: 'N456CD',
                    callsign: 'N456CD',
                    position: { x: -300, y: 0 },  // Rolling
                    heading: 90,
                    runway: '27',
                    distance: 0,
                    eta: 0,
                    status: 'caution',
                    speed: 40,
                    altitude: 0,
                    type: 'C182'
                }
            ]
        });

        // T+12s: N123AB crosses runway (missed hold short!)
        timeline.push({
            time: 12,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'N123AB',
                transcript: 'N123AB crossing runway 27',  // Too late!
                quality: 'clear',
                isDanger: true
            },
            riskScore: 90,
            alert: {
                severity: 'CRITICAL',
                message: 'RUNWAY INCURSION - Aircraft crossing active runway',
                actions: ['ABORT TAKEOFF', 'STOP ALL RUNWAY OPERATIONS']
            },
            aircraft: [
                {
                    id: 'N123AB',
                    callsign: 'N123AB',
                    position: { x: -50, y: 10 },  // Crossing runway!
                    heading: 135,
                    runway: '27',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 15,
                    altitude: 0,
                    type: 'C172'
                },
                {
                    id: 'N456CD',
                    callsign: 'N456CD',
                    position: { x: -150, y: 0 },  // Accelerating toward incursion
                    heading: 90,
                    runway: '27',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 65,
                    altitude: 0,
                    type: 'C182'
                }
            ]
        });

        // T+14s: CATASTROPHIC - Collision imminent
        timeline.push({
            time: 14,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'N456CD, ABORT TAKEOFF! ABORT!',
                quality: 'clear',
                isDanger: true
            },
            riskScore: 100,
            alert: {
                severity: 'CATASTROPHIC',
                message: 'COLLISION IMMINENT - Expectation bias chain',
                actions: [
                    'Emergency braking',
                    'Sequence: Missed readback → Garbled comm → Expectation bias → Incursion'
                ]
            },
            aircraft: [
                {
                    id: 'N123AB',
                    callsign: 'N123AB',
                    position: { x: -20, y: 5 },  // On runway
                    heading: 135,
                    runway: '27',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 15,
                    altitude: 0,
                    type: 'C172'
                },
                {
                    id: 'N456CD',
                    callsign: 'N456CD',
                    position: { x: -60, y: 0 },  // Close to collision
                    heading: 90,
                    runway: '27',
                    distance: 0,
                    eta: 0,
                    status: 'danger',
                    speed: 75,
                    altitude: 0,
                    type: 'C182'
                }
            ]
        });

        return timeline;
    }

    /**
     * Build Similar Callsign timeline for playback
     * Demonstrates the risk of phonetically similar callsigns causing misaddressed
     * clearances and expectation bias.
     *
     * @returns {Array} Timeline array with aircraft states, transmissions, and alerts
     */
    static buildSimilarCallsignTimeline() {
        const timeline = [];

        // T+0s: Initial state
        timeline.push({
            time: 0,
            aircraft: [],
            riskScore: 0
        });

        // T+2s: N123AB and N123BC both on frequency
        timeline.push({
            time: 2,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'N123AB',
                transcript: 'Tower, N123AB, 10 miles north, inbound',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 15,
            alert: {
                severity: 'INFO',
                message: 'Similar callsigns detected: N123AB and N123BC (Levenshtein distance: 1)',
                actions: ['Monitor for misaddressed clearances', 'Use full callsigns']
            },
            aircraft: [{
                id: 'N123AB',
                callsign: 'N123AB',
                position: { x: 0, y: -500 },  // 10 NM north
                heading: 180,  // Inbound south
                runway: '27',
                distance: 10,
                eta: 300,
                status: 'safe',
                speed: 120,
                altitude: 3000,
                type: 'C172'
            }]
        });

        // T+4s: N123BC also checks in
        timeline.push({
            time: 4,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'N123BC',
                transcript: 'Tower, N123BC, 8 miles south, inbound',
                quality: 'clear',
                isDanger: false
            },
            riskScore: 35,
            aircraft: [
                {
                    id: 'N123AB',
                    callsign: 'N123AB',
                    position: { x: 0, y: -450 },
                    heading: 180,
                    runway: '27',
                    distance: 9,
                    eta: 270,
                    status: 'safe',
                    speed: 120,
                    altitude: 2800,
                    type: 'C172'
                },
                {
                    id: 'N123BC',
                    callsign: 'N123BC',
                    position: { x: 0, y: 400 },  // 8 NM south
                    heading: 0,  // Inbound north
                    runway: '27',
                    distance: 8,
                    eta: 240,
                    status: 'safe',
                    speed: 110,
                    altitude: 2500,
                    type: 'C182'
                }
            ]
        });

        // T+6s: Tower clears "N123" (ambiguous - which one?)
        timeline.push({
            time: 6,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'N123, runway 27, cleared to land',  // AMBIGUOUS!
                quality: 'clear',
                isDanger: true
            },
            riskScore: 60,
            alert: {
                severity: 'WARNING',
                message: 'Ambiguous callsign clearance - which N123?',
                actions: ['Use full callsigns', 'Verify which aircraft was addressed']
            }
        });

        // T+8s: BOTH aircraft read back (confusion!)
        timeline.push({
            time: 8,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'N123AB',
                transcript: 'Cleared to land runway 27, N123AB',
                quality: 'clear',
                isDanger: true
            },
            riskScore: 75,
            aircraft: [
                {
                    id: 'N123AB',
                    callsign: 'N123AB',
                    position: { x: 0, y: -350 },
                    heading: 180,
                    runway: '27',
                    distance: 7,
                    eta: 210,
                    status: 'caution',
                    speed: 120,
                    altitude: 2200,
                    type: 'C172'
                },
                {
                    id: 'N123BC',
                    callsign: 'N123BC',
                    position: { x: 0, y: 350 },
                    heading: 0,
                    runway: '27',
                    distance: 7,
                    eta: 210,
                    status: 'caution',
                    speed: 110,
                    altitude: 2200,
                    type: 'C182'
                }
            ]
        });

        // T+9s: N123BC also reads back
        timeline.push({
            time: 9,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'N123BC',
                transcript: 'Cleared to land runway 27, N123BC',
                quality: 'clear',
                isDanger: true
            },
            riskScore: 85,
            alert: {
                severity: 'CRITICAL',
                message: 'BOTH aircraft acknowledged same clearance!',
                actions: ['Clarify clearance immediately', 'Verify only one aircraft cleared']
            }
        });

        // T+12s: Both aircraft on final approach (head-on!)
        timeline.push({
            time: 12,
            riskScore: 95,
            alert: {
                severity: 'CATASTROPHIC',
                message: 'HEAD-ON COLLISION RISK - Both aircraft on opposite approaches',
                actions: ['GO AROUND IMMEDIATELY', 'Separate aircraft', 'Clarify clearances']
            },
            aircraft: [
                {
                    id: 'N123AB',
                    callsign: 'N123AB',
                    position: { x: 0, y: -200 },  // North side final
                    heading: 180,
                    runway: '27',
                    distance: 4,
                    eta: 120,
                    status: 'danger',
                    speed: 90,
                    altitude: 1000,
                    type: 'C172'
                },
                {
                    id: 'N123BC',
                    callsign: 'N123BC',
                    position: { x: 0, y: 200 },  // South side final (opposite!)
                    heading: 0,
                    runway: '27',
                    distance: 4,
                    eta: 130,
                    status: 'danger',
                    speed: 85,
                    altitude: 1000,
                    type: 'C182'
                }
            ]
        });

        // T+15s: Tower realizes mistake
        timeline.push({
            time: 15,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'ALL AIRCRAFT GO AROUND! N123AB and N123BC, GO AROUND!',
                quality: 'clear',
                isDanger: true
            },
            riskScore: 100,
            alert: {
                severity: 'CATASTROPHIC',
                message: 'Emergency go-around - Similar callsign confusion',
                actions: [
                    'Immediate separation required',
                    'Lesson: Always use full, distinct callsigns'
                ]
            },
            aircraft: [
                {
                    id: 'N123AB',
                    callsign: 'N123AB',
                    position: { x: 0, y: -100 },
                    heading: 180,
                    runway: '27',
                    distance: 2,
                    eta: 60,
                    status: 'danger',
                    speed: 85,
                    altitude: 500,
                    type: 'C172'
                },
                {
                    id: 'N123BC',
                    callsign: 'N123BC',
                    position: { x: 0, y: 100 },
                    heading: 0,
                    runway: '27',
                    distance: 2,
                    eta: 70,
                    status: 'danger',
                    speed: 80,
                    altitude: 500,
                    type: 'C182'
                }
            ]
        });

        return timeline;
    }

    /**
     * Build Normal Operations timeline - 4 aircraft landing consecutively on RWY04L
     * Demonstrates safe, coordinated operations with proper spacing and communications.
     *
     * @returns {Array} Timeline array with aircraft states, transmissions, and alerts
     */
    static buildNormalOperationsTimeline() {
        const timeline = [];

        // T+0s: Initial state
        timeline.push({
            time: 0,
            aircraft: [],
            riskScore: 0
        });

        // T+2s: First aircraft (Delta 1234) 10 miles out
        timeline.push({
            time: 2,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'Delta 1234, runway 04 left, cleared to land',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [{
                id: 'DAL1234',
                callsign: 'DAL1234',
                position: { x: -1286, y: 1532 },  // 10 NM on extended centerline for RWY04L
                heading: 40,
                runway: '04L',
                distance: 10,
                eta: 240,
                status: 'safe',
                speed: 150,
                altitude: 3000,
                type: 'B738'
            }],
            riskScore: 5
        });

        // T+5s: Delta 1234 readback
        timeline.push({
            time: 5,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'DAL1234',
                transcript: 'Cleared to land runway 04 left, Delta 1234',
                quality: 'clear',
                isDanger: false
            }
        });

        // T+10s: Delta 1234 at 7 miles, American 567 checking in
        timeline.push({
            time: 10,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'AAL567',
                transcript: 'Tower, American 567, 15 miles southwest, inbound',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'DAL1234',
                    callsign: 'DAL1234',
                    position: { x: -900, y: 1073 },  // 7 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 7,
                    eta: 168,
                    status: 'safe',
                    speed: 145,
                    altitude: 2100,
                    type: 'B738'
                },
                {
                    id: 'AAL567',
                    callsign: 'AAL567',
                    position: { x: -1928, y: 2298 },  // 15 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 15,
                    eta: 360,
                    status: 'safe',
                    speed: 160,
                    altitude: 4500,
                    type: 'A321'
                }
            ],
            riskScore: 10
        });

        // T+15s: Tower clears American 567
        timeline.push({
            time: 15,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'American 567, number two following Delta 737, runway 04 left, cleared to land',
                quality: 'clear',
                isDanger: false
            }
        });

        // T+18s: American 567 readback
        timeline.push({
            time: 18,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'AAL567',
                transcript: 'Number two, cleared to land runway 04 left, American 567',
                quality: 'clear',
                isDanger: false
            }
        });

        // T+25s: Delta 1234 at 4 miles, United 890 checks in
        timeline.push({
            time: 25,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'UAL890',
                transcript: 'Tower, United 890, 18 miles southwest',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'DAL1234',
                    callsign: 'DAL1234',
                    position: { x: -514, y: 613 },  // 4 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 4,
                    eta: 96,
                    status: 'safe',
                    speed: 140,
                    altitude: 1200,
                    type: 'B738'
                },
                {
                    id: 'AAL567',
                    callsign: 'AAL567',
                    position: { x: -1414, y: 1685 },  // 11 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 11,
                    eta: 264,
                    status: 'safe',
                    speed: 150,
                    altitude: 3300,
                    type: 'A321'
                },
                {
                    id: 'UAL890',
                    callsign: 'UAL890',
                    position: { x: -2314, y: 2758 },  // 18 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 18,
                    eta: 432,
                    status: 'safe',
                    speed: 165,
                    altitude: 5400,
                    type: 'B752'
                }
            ],
            riskScore: 15
        });

        // T+30s: Tower clears United 890
        timeline.push({
            time: 30,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'United 890, number three, runway 04 left, cleared to land',
                quality: 'clear',
                isDanger: false
            }
        });

        // T+40s: Delta 1234 on short final (1 mile)
        timeline.push({
            time: 40,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'DAL1234',
                transcript: 'Delta 1234, short final runway 04 left',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'DAL1234',
                    callsign: 'DAL1234',
                    position: { x: -129, y: 153 },  // 1 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 1,
                    eta: 24,
                    status: 'safe',
                    speed: 130,
                    altitude: 300,
                    type: 'B738'
                },
                {
                    id: 'AAL567',
                    callsign: 'AAL567',
                    position: { x: -1029, y: 1226 },  // 8 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 8,
                    eta: 192,
                    status: 'safe',
                    speed: 145,
                    altitude: 2400,
                    type: 'A321'
                },
                {
                    id: 'UAL890',
                    callsign: 'UAL890',
                    position: { x: -1928, y: 2298 },  // 15 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 15,
                    eta: 360,
                    status: 'safe',
                    speed: 160,
                    altitude: 4500,
                    type: 'B752'
                }
            ],
            riskScore: 10
        });

        // T+45s: Southwest 2345 checks in
        timeline.push({
            time: 45,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'SWA2345',
                transcript: 'Tower, Southwest 2345, 20 miles southwest',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'DAL1234',
                    callsign: 'DAL1234',
                    position: { x: -51, y: 61 },  // 0.4 NM on extended centerline for RWY04L (about to land)
                    heading: 40,
                    runway: '04L',
                    distance: 0.4,
                    eta: 10,
                    status: 'safe',
                    speed: 120,
                    altitude: 100,
                    type: 'B738'
                },
                {
                    id: 'AAL567',
                    callsign: 'AAL567',
                    position: { x: -771, y: 919 },  // 6 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 6,
                    eta: 144,
                    status: 'safe',
                    speed: 145,
                    altitude: 1800,
                    type: 'A321'
                },
                {
                    id: 'UAL890',
                    callsign: 'UAL890',
                    position: { x: -1671, y: 1992 },  // 13 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 13,
                    eta: 312,
                    status: 'safe',
                    speed: 160,
                    altitude: 3900,
                    type: 'B752'
                },
                {
                    id: 'SWA2345',
                    callsign: 'SWA2345',
                    position: { x: -2571, y: 3064 },  // 20 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 20,
                    eta: 480,
                    status: 'safe',
                    speed: 170,
                    altitude: 6000,
                    type: 'B737'
                }
            ],
            riskScore: 20
        });

        // T+50s: Delta 1234 lands (now on ground)
        timeline.push({
            time: 50,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'Delta 1234, runway 04 left, contact ground point niner',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'DAL1234',
                    callsign: 'DAL1234',
                    position: { x: 20, y: -20 },  // On runway, past threshold
                    heading: 40,
                    runway: '04L',
                    distance: 0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,  // On ground
                    type: 'B738'
                },
                {
                    id: 'AAL567',
                    callsign: 'AAL567',
                    position: { x: -643, y: 766 },  // 5 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 5,
                    eta: 120,
                    status: 'safe',
                    speed: 145,
                    altitude: 1500,
                    type: 'A321'
                },
                {
                    id: 'UAL890',
                    callsign: 'UAL890',
                    position: { x: -1414, y: 1685 },  // 11 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 11,
                    eta: 264,
                    status: 'safe',
                    speed: 155,
                    altitude: 3300,
                    type: 'B752'
                },
                {
                    id: 'SWA2345',
                    callsign: 'SWA2345',
                    position: { x: -2314, y: 2758 },  // 18 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 18,
                    eta: 432,
                    status: 'safe',
                    speed: 165,
                    altitude: 5400,
                    type: 'B737'
                }
            ],
            riskScore: 15
        });

        // T+55s: Tower clears Southwest 2345
        timeline.push({
            time: 55,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'Southwest 2345, number four, runway 04 left, cleared to land',
                quality: 'clear',
                isDanger: false
            }
        });

        // T+65s: Delta 1234 exits runway, American 567 on final
        timeline.push({
            time: 65,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'DAL1234',
                transcript: 'Ground point niner, Delta 1234, runway vacated',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'AAL567',
                    callsign: 'AAL567',
                    position: { x: -257, y: 306 },  // 2 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 2,
                    eta: 48,
                    status: 'safe',
                    speed: 135,
                    altitude: 600,
                    type: 'A321'
                },
                {
                    id: 'UAL890',
                    callsign: 'UAL890',
                    position: { x: -1029, y: 1226 },  // 8 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 8,
                    eta: 192,
                    status: 'safe',
                    speed: 150,
                    altitude: 2400,
                    type: 'B752'
                },
                {
                    id: 'SWA2345',
                    callsign: 'SWA2345',
                    position: { x: -1928, y: 2298 },  // 15 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 15,
                    eta: 360,
                    status: 'safe',
                    speed: 160,
                    altitude: 4500,
                    type: 'B737'
                }
            ],
            riskScore: 10
        });

        // T+75s: American 567 lands
        timeline.push({
            time: 75,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'American 567, runway 04 left, contact ground point niner',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'AAL567',
                    callsign: 'AAL567',
                    position: { x: 20, y: -20 },  // On runway, past threshold
                    heading: 40,
                    runway: '04L',
                    distance: 0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,  // On ground
                    type: 'A321'
                },
                {
                    id: 'UAL890',
                    callsign: 'UAL890',
                    position: { x: -771, y: 919 },  // 6 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 6,
                    eta: 144,
                    status: 'safe',
                    speed: 145,
                    altitude: 1800,
                    type: 'B752'
                },
                {
                    id: 'SWA2345',
                    callsign: 'SWA2345',
                    position: { x: -1671, y: 1992 },  // 13 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 13,
                    eta: 312,
                    status: 'safe',
                    speed: 160,
                    altitude: 3900,
                    type: 'B737'
                }
            ],
            riskScore: 10
        });

        // T+95s: United 890 on final, American 567 exits
        timeline.push({
            time: 95,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'AAL567',
                transcript: 'Ground point niner, American 567, runway vacated',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'UAL890',
                    callsign: 'UAL890',
                    position: { x: -257, y: 306 },  // 2 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 2,
                    eta: 48,
                    status: 'safe',
                    speed: 135,
                    altitude: 600,
                    type: 'B752'
                },
                {
                    id: 'SWA2345',
                    callsign: 'SWA2345',
                    position: { x: -1157, y: 1379 },  // 9 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 9,
                    eta: 216,
                    status: 'safe',
                    speed: 155,
                    altitude: 2700,
                    type: 'B737'
                }
            ],
            riskScore: 5
        });

        // T+105s: United 890 lands
        timeline.push({
            time: 105,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'United 890, runway 04 left, contact ground point niner',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'UAL890',
                    callsign: 'UAL890',
                    position: { x: 20, y: -20 },  // On runway, past threshold
                    heading: 40,
                    runway: '04L',
                    distance: 0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,  // On ground
                    type: 'B752'
                },
                {
                    id: 'SWA2345',
                    callsign: 'SWA2345',
                    position: { x: -771, y: 919 },  // 6 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 6,
                    eta: 144,
                    status: 'safe',
                    speed: 145,
                    altitude: 1800,
                    type: 'B737'
                }
            ],
            riskScore: 5
        });

        // T+125s: United 890 exits, Southwest 2345 on final
        timeline.push({
            time: 125,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'UAL890',
                transcript: 'Ground point niner, United 890, runway vacated',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'SWA2345',
                    callsign: 'SWA2345',
                    position: { x: -257, y: 306 },  // 2 NM on extended centerline for RWY04L
                    heading: 40,
                    runway: '04L',
                    distance: 2,
                    eta: 48,
                    status: 'safe',
                    speed: 135,
                    altitude: 600,
                    type: 'B737'
                }
            ],
            riskScore: 5
        });

        // T+135s: Southwest 2345 lands
        timeline.push({
            time: 135,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'Tower',
                transcript: 'Southwest 2345, runway 04 left, contact ground point niner',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [
                {
                    id: 'SWA2345',
                    callsign: 'SWA2345',
                    position: { x: 20, y: -20 },  // On runway, past threshold
                    heading: 40,
                    runway: '04L',
                    distance: 0,
                    eta: 0,
                    status: 'safe',
                    speed: 0,
                    altitude: 0,  // On ground
                    type: 'B737'
                }
            ],
            riskScore: 0
        });

        // T+150s: Southwest 2345 exits - all clear
        timeline.push({
            time: 150,
            transmission: {
                timestamp: new Date().toISOString(),
                callsign: 'SWA2345',
                transcript: 'Ground point niner, Southwest 2345, runway vacated',
                quality: 'clear',
                isDanger: false
            },
            aircraft: [],
            riskScore: 0
        });

        return timeline;
    }
}

