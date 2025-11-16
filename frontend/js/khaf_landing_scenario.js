/**
 * KHAF Landing Scenario - Real Flight Data
 * Runway 30 Landing with ATC Audio Transcription
 * Source: May 5, 2024 - Cirrus SR20 Training Flight
 */

const KHAF_LANDING_SCENARIO = {
    id: 'khaf_landing',
    name: 'KHAF Runway 30 Landing (Real Data)',
    airport: 'KHAF',
    description: 'Real Cirrus SR20 landing at Half Moon Bay Airport with actual cockpit audio',
    runways: [
        { name: '30', heading: 300, length: 5000, x: 0, y: 0 }
    ],

    // Audio configuration
    audio: {
        file: 'assets/audio_log240505_132633_KHAF.m4a',
        start_time: '2024-05-05 13:26:33',
        transcription_url: '/api/flight/log_240505_132633_KHAF.csv/transcription'
    },

    // Aircraft timeline for visualization
    timeline: [
        // Approach - 14:09:00
        {
            time: 0,
            description: 'On final approach, runway 30',
            state: {
                aircraft: [
                    {
                        callsign: 'Bay Flight 30 (N-Mike Mike)',
                        position: { distance: 3, direction: 'southeast', altitude: 1351 },
                        heading: 300,
                        speed: 131,
                        vertical_speed: -366,
                        status: 'approaching',
                        clearance: 'Final approach runway 30'
                    }
                ],
                transmissions: [
                    '14:09:00: On final approach, descending through 1,350 feet'
                ]
            }
        },

        // Cleared to land - 14:09:52
        {
            time: 52,
            description: 'Cleared to land runway 30',
            state: {
                aircraft: [
                    {
                        callsign: 'Bay Flight 30 (N-Mike Mike)',
                        position: { distance: 1.5, direction: 'southeast', altitude: 1193 },
                        heading: 300,
                        speed: 118,
                        vertical_speed: -441,
                        status: 'cleared_land',
                        clearance: 'Cleared to land runway 30'
                    }
                ],
                transmissions: [
                    'TOWER: "Say Mike Mike, runway 30, cleared to land"',
                    'PILOT: "30, cleared to land, Mike Mike"'
                ]
            }
        },

        // Short final - 14:11:00
        {
            time: 148,
            description: 'Short final, 750 feet',
            state: {
                aircraft: [
                    {
                        callsign: 'Bay Flight 30',
                        position: { distance: 0.5, direction: 'southeast', altitude: 752 },
                        heading: 300,
                        speed: 124,
                        vertical_speed: -207,
                        status: 'landing',
                        clearance: 'On short final'
                    }
                ],
                transmissions: [
                    'PILOT: "You want to be about 500 on final"'
                ]
            }
        },

        // Final descent - 14:12:00
        {
            time: 207,
            description: 'Final descent, 660 feet',
            state: {
                aircraft: [
                    {
                        callsign: 'Bay Flight 30',
                        position: { distance: 0.3, direction: 'southeast', altitude: 660 },
                        heading: 300,
                        speed: 78,
                        vertical_speed: -639,
                        status: 'landing',
                        clearance: 'Landing'
                    }
                ],
                transmissions: [
                    'TOWER: "Number 2, Cirrus to final, runway 30, cleared for the option"'
                ]
            }
        },

        // Touchdown approach - 14:13:00
        {
            time: 267,
            description: 'Over threshold, 129 feet',
            state: {
                aircraft: [
                    {
                        callsign: 'Bay Flight 30',
                        position: { distance: 0.05, direction: 'southeast', altitude: 129 },
                        heading: 300,
                        speed: 61,
                        vertical_speed: -420,
                        status: 'landing',
                        clearance: 'Over threshold'
                    }
                ],
                transmissions: []
            }
        },

        // Touchdown - 14:13:20
        {
            time: 287,
            description: 'TOUCHDOWN',
            state: {
                aircraft: [
                    {
                        callsign: 'Bay Flight 30',
                        position: { distance: 0, direction: 'southeast', altitude: -21 },
                        heading: 300,
                        speed: 58,
                        vertical_speed: -409,
                        status: 'landed',
                        clearance: 'Runway 30'
                    }
                ],
                transmissions: [
                    '✓ TOUCHDOWN - Runway 30'
                ]
            }
        },

        // Rollout - 14:13:40
        {
            time: 307,
            description: 'Rolling out',
            state: {
                aircraft: [
                    {
                        callsign: 'Bay Flight 30',
                        position: { distance: -0.1, direction: 'northwest', altitude: -7 },
                        heading: 300,
                        speed: 20,
                        vertical_speed: -44,
                        status: 'taxiing',
                        clearance: 'Vacating runway'
                    }
                ],
                transmissions: []
            }
        },

        // Clear of runway - 14:13:50
        {
            time: 317,
            description: 'Clear of runway',
            state: {
                aircraft: [
                    {
                        callsign: 'Bay Flight 30',
                        position: { distance: -0.2, direction: 'northwest', altitude: 15 },
                        heading: 300,
                        speed: 7,
                        vertical_speed: 106,
                        status: 'taxiing',
                        clearance: 'Taxiing to parking'
                    }
                ],
                transmissions: [
                    'Clear of runway 30'
                ]
            }
        }
    ]
};

// Export for use in dashboard
if (typeof module !== 'undefined' && module.exports) {
    module.exports = KHAF_LANDING_SCENARIO;
}
