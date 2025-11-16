/**
 * Main Dashboard Controller
 * Orchestrates all components and handles demo scenarios
 */

import { ScenarioBuilder } from './scenarios.js';

class Dashboard {
    constructor() {
        this.runwayView = null;
        this.flightTrackView = null;
        this.currentView = 'airspace';  // 'airspace' or 'flight-track'
        this.transmissions = [];
        this.patterns = [];
        this.airspaceState = null;
        this.riskScore = 0;
        this.timelineData = [];
        this.demoRunning = false;
        this.playbackState = {
            playing: false,
            currentTime: 0,
            duration: 0,
            speed: 1,
            scenarioData: []
        };
        this.playbackInterval = null;

        // DOM elements
        this.connectionStatus = document.getElementById('connection-status');
        this.airportCode = document.getElementById('airport-code');
        this.activeAircraft = document.getElementById('active-aircraft');
        this.riskScoreValue = document.getElementById('risk-score-value');
        this.riskStatus = document.getElementById('risk-status');
        this.riskDescription = document.getElementById('risk-description');
        this.communicationMonitor = document.getElementById('communication-monitor');
        this.patternList = document.getElementById('pattern-list');

        this._init();
    }

    /**
     * Initialize dashboard
     * @private
     */
    _init() {
        // Initialize runway view
        this.runwayView = new RunwayView('runway-canvas');

        // Initialize flight track view
        this.flightTrackView = new FlightTrackVisualizer('flight-track-canvas');

        // Initialize risk meter
        this._initRiskMeter();

        // Set up WebSocket callbacks
        this._setupWebSocketCallbacks();

        // Set up control panel
        this._setupControlPanel();

        // Set up view mode toggle
        this._setupViewModeToggle();

        // Set up zoom controls
        this._setupZoomControls();

        // Set up playback controls
        this._setupPlaybackControls();

        // Set up window resize handler
        window.addEventListener('resize', () => {
            this.runwayView.resize();
            this.flightTrackView.resize();
            this._drawRiskMeter();
        });

        console.log('Dashboard initialized');
    }

    /**
     * Setup view mode toggle
     * @private
     */
    _setupViewModeToggle() {
        const viewAirspace = document.getElementById('view-airspace');
        const viewFlightTrack = document.getElementById('view-flight-track');
        const avionicsSelect = document.getElementById('avionics-flight');
        const scenarioSelect = document.getElementById('demo-scenario');

        if (viewAirspace && viewFlightTrack) {
            viewAirspace.addEventListener('click', () => {
                this._switchView('airspace');
                viewAirspace.classList.add('active');
                viewFlightTrack.classList.remove('active');
                scenarioSelect.style.display = '';
                avionicsSelect.style.display = 'none';
            });

            viewFlightTrack.addEventListener('click', () => {
                this._switchView('flight-track');
                viewFlightTrack.classList.add('active');
                viewAirspace.classList.remove('active');
                scenarioSelect.style.display = 'none';
                avionicsSelect.style.display = '';
            });
        }

        // Load flight track when selected
        if (avionicsSelect) {
            avionicsSelect.addEventListener('change', (e) => {
                const filename = e.target.value;
                if (filename) {
                    this._loadFlightTrack(filename);
                }
            });
        }
    }

    /**
     * Switch between airspace and flight track views
     * @private
     */
    _switchView(viewName) {
        this.currentView = viewName;

        const runwayCanvas = document.getElementById('runway-canvas');
        const flightTrackCanvas = document.getElementById('flight-track-canvas');

        if (viewName === 'airspace') {
            runwayCanvas.style.display = 'block';
            flightTrackCanvas.style.display = 'none';
        } else {
            runwayCanvas.style.display = 'none';
            flightTrackCanvas.style.display = 'block';
        }
    }

    /**
     * Load flight track data from API
     * @private
     */
    async _loadFlightTrack(filename) {
        try {
            console.log(`Loading flight track: ${filename}`);

            const API_URL = 'http://localhost:5001';

            // Load flight data
            const response = await fetch(`${API_URL}/api/flight/${filename}`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();

            console.log(`Loaded ${data.track.length} GPS points, ${data.events.length} events`);

            // Load into flight track visualizer
            this.flightTrackView.loadFlightData(data.track, data.events);

            // Load audio (KHAF flight has audio)
            if (filename.includes('KHAF')) {
                console.log('📢 Loading audio for KHAF flight...');
                this.flightTrackView.loadAudio('assets/audio_log240505_132633_KHAF.m4a');

                // Load transcriptions
                try {
                    const transResponse = await fetch(`${API_URL}/api/flight/${filename}/transcription`);
                    if (transResponse.ok) {
                        const transData = await transResponse.json();
                        this.flightTrackView.loadTranscriptions(transData.transcriptions);
                        console.log(`✅ Loaded ${transData.total_segments} transcriptions`);

                        // Update stats with transcription info
                        data.transcriptions = transData;
                    }
                } catch (transError) {
                    console.warn('Transcriptions not available:', transError);
                }
            }

            // Update airport code
            if (data.statistics && data.statistics.bounds) {
                this.airportCode.textContent = filename.replace('.csv', '');
            }

            // Show stats in communication monitor
            this._updateFlightTrackStats(data);

        } catch (error) {
            console.error('Error loading flight track:', error);
            alert(`Failed to load flight track: ${error.message}\n\nMake sure the Avionics API is running on port 5001:\n\npython src/api/avionics_api.py`);
        }
    }

    /**
     * Update UI with flight track statistics
     * @private
     */
    _updateFlightTrackStats(data) {
        const { statistics, events } = data;

        // Update communication monitor with flight events
        this.communicationMonitor.innerHTML = '<div class="flight-stats">';

        // Add statistics
        this.communicationMonitor.innerHTML += `
            <div class="stat-item">
                <strong>Flight Duration:</strong> ${Math.floor(statistics.duration_seconds / 60)} minutes
            </div>
            <div class="stat-item">
                <strong>GPS Coverage:</strong> ${statistics.gps_coverage_percent.toFixed(1)}%
            </div>
            <div class="stat-item">
                <strong>Max Altitude:</strong> ${statistics.max_altitude?.toFixed(0) || 'N/A'} ft
            </div>
            <div class="stat-item">
                <strong>Max Speed:</strong> ${statistics.max_ground_speed?.toFixed(0) || 'N/A'} kt
            </div>
            <div class="stat-item">
                <strong>Events Detected:</strong> ${statistics.events_detected}
            </div>
        `;

        // Add events list
        if (events.length > 0) {
            this.communicationMonitor.innerHTML += `
                <div class="events-list">
                    <h4>Flight Events</h4>
                    ${events.slice(0, 10).map(e => `
                        <div class="event-item event-${e.type}">
                            <span class="event-time">${e.time.split(' ')[1]}</span>
                            <span class="event-desc">${e.description}</span>
                        </div>
                    `).join('')}
                    ${events.length > 10 ? `<div class="more-events">... and ${events.length - 10} more events</div>` : ''}
                </div>
            `;
        }

        this.communicationMonitor.innerHTML += '</div>';
    }

    /**
     * Setup zoom controls
     * @private
     */
    _setupZoomControls() {
        const zoomIn = document.getElementById('zoom-in');
        const zoomOut = document.getElementById('zoom-out');

        if (zoomIn) {
            zoomIn.addEventListener('click', () => {
                const newZoom = Math.max(2, this.runwayView.zoomLevel - 1);
                this.runwayView.setZoom(newZoom);
            });
        }

        if (zoomOut) {
            zoomOut.addEventListener('click', () => {
                const newZoom = Math.min(10, this.runwayView.zoomLevel + 1);
                this.runwayView.setZoom(newZoom);
            });
        }
    }

    /**
     * Setup playback controls
     * @private
     */
    _setupPlaybackControls() {
        const playBtn = document.getElementById('playback-play');
        const slider = document.getElementById('playback-slider');
        const speedSelect = document.getElementById('playback-speed');
        const timeDisplay = document.getElementById('playback-time');

        if (playBtn) {
            playBtn.addEventListener('click', () => {
                // Check which view is active
                if (this.currentView === 'flight-track') {
                    // Flight track playback
                    if (this.flightTrackView.isPlaying) {
                        this.flightTrackView.pause();
                        playBtn.textContent = '▶';
                        playBtn.classList.remove('playing');
                    } else {
                        this.flightTrackView.play();
                        playBtn.textContent = '⏸';
                        playBtn.classList.add('playing');

                        // Start updating transcriptions
                        this._startTranscriptionUpdates();
                    }
                } else {
                    // Scenario playback
                    this.playbackState.playing = !this.playbackState.playing;

                    if (this.playbackState.playing) {
                        playBtn.textContent = '⏸';
                        playBtn.classList.add('playing');
                        this._startPlayback();
                    } else {
                        playBtn.textContent = '▶';
                        playBtn.classList.remove('playing');
                        this._pausePlayback();
                    }
                }
            });
        }

        if (slider) {
            slider.addEventListener('input', (e) => {
                if (this.currentView === 'flight-track') {
                    // Flight track scrubbing
                    const percent = e.target.value / 100;
                    const maxIndex = this.flightTrackView.flightData.length - 1;
                    const targetIndex = Math.floor(percent * maxIndex);
                    this.flightTrackView.seekTo(targetIndex);

                    // Update transcription immediately
                    this._updateCurrentTranscription();
                } else {
                    // Scenario scrubbing
                    const percent = e.target.value / 100;
                    this.playbackState.currentTime = percent * this.playbackState.duration;
                    this._updatePlaybackTime();
                    this._scrubToTime(this.playbackState.currentTime);
                }
            });
        }

        if (speedSelect) {
            speedSelect.addEventListener('change', (e) => {
                const speed = parseFloat(e.target.value);
                if (this.currentView === 'flight-track') {
                    this.flightTrackView.setSpeed(speed);
                } else {
                    this.playbackState.speed = speed;
                }
            });
        }
    }

    /**
     * Start real-time transcription updates during playback
     * @private
     */
    _startTranscriptionUpdates() {
        if (this.transcriptionUpdateInterval) {
            clearInterval(this.transcriptionUpdateInterval);
        }

        this.transcriptionUpdateInterval = setInterval(() => {
            if (!this.flightTrackView.isPlaying) {
                clearInterval(this.transcriptionUpdateInterval);
                return;
            }

            this._updateCurrentTranscription();
        }, 100); // Update every 100ms
    }

    /**
     * Update current transcription display
     * @private
     */
    _updateCurrentTranscription() {
        const transcription = this.flightTrackView.getCurrentTranscription();

        if (transcription && this.currentTranscription !== transcription.text) {
            this.currentTranscription = transcription.text;

            // Display in communication monitor
            const isATC = transcription.text.toLowerCase().includes('cleared') ||
                         transcription.text.toLowerCase().includes('runway') ||
                         transcription.text.toLowerCase().includes('contact') ||
                         transcription.text.toLowerCase().includes('tower');

            const speaker = isATC ? 'ATC' : 'COCKPIT';
            const color = isATC ? '#00ff88' : '#aaaaaa';

            // Add to top of communication monitor
            const commMonitor = document.getElementById('communication-monitor');
            const transDiv = document.createElement('div');
            transDiv.className = 'transmission-item';
            transDiv.style.cssText = `
                padding: 10px;
                margin: 5px 0;
                background: rgba(0, 0, 0, 0.3);
                border-left: 3px solid ${color};
                border-radius: 3px;
                animation: slideIn 0.3s ease-out;
            `;
            transDiv.innerHTML = `
                <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                    <span style="color: ${color}; font-weight: bold; font-size: 11px;">${speaker}</span>
                    <span style="color: #666; font-size: 11px;">${transcription.timestamp.split(' ')[1]}</span>
                </div>
                <div style="color: #ffffff; font-size: 13px;">${transcription.text}</div>
            `;

            commMonitor.prepend(transDiv);

            // Keep only last 10 transcriptions
            while (commMonitor.children.length > 10) {
                commMonitor.removeChild(commMonitor.lastChild);
            }
        }
    }

    /**
     * Start playback
     * @private
     */
    _startPlayback() {
        if (this.playbackInterval) {
            clearInterval(this.playbackInterval);
        }

        this.playbackInterval = setInterval(() => {
            this.playbackState.currentTime += 0.1 * this.playbackState.speed;

            if (this.playbackState.currentTime >= this.playbackState.duration) {
                this.playbackState.currentTime = this.playbackState.duration;
                this._pausePlayback();
                const playBtn = document.getElementById('playback-play');
                if (playBtn) {
                    playBtn.textContent = '▶';
                    playBtn.classList.remove('playing');
                }
            }

            this._updatePlaybackTime();
            this._updatePlaybackSlider();
            this._scrubToTime(this.playbackState.currentTime);
        }, 100);
    }

    /**
     * Pause playback
     * @private
     */
    _pausePlayback() {
        if (this.playbackInterval) {
            clearInterval(this.playbackInterval);
            this.playbackInterval = null;
        }
    }

    /**
     * Update playback time display
     * @private
     */
    _updatePlaybackTime() {
        const timeDisplay = document.getElementById('playback-time');
        if (timeDisplay) {
            const current = this._formatTime(this.playbackState.currentTime);
            const total = this._formatTime(this.playbackState.duration);
            timeDisplay.textContent = `${current} / ${total}`;
        }
    }

    /**
     * Update playback slider position
     * @private
     */
    _updatePlaybackSlider() {
        const slider = document.getElementById('playback-slider');
        if (slider && this.playbackState.duration > 0) {
            const percent = (this.playbackState.currentTime / this.playbackState.duration) * 100;
            slider.value = percent;
        }
    }

    /**
     * Format time in MM:SS
     * @private
     */
    _formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    /**
     * Scrub to specific time in scenario
     * @private
     */
    _scrubToTime(time) {
        if (!this.playbackState.scenarioData || this.playbackState.scenarioData.length === 0) {
            return;
        }

        // Find all events up to this time and apply them
        const eventsToApply = this.playbackState.scenarioData.filter(e => e.time <= time);

        if (eventsToApply.length === 0) {
            return;
        }

        // Get the most recent state for each type of update
        let latestAircraft = null;
        let latestRiskScore = null;
        let latestTransmissions = [];
        let latestPatterns = [];
        let latestAlerts = [];
        let latestCollisionZone = null;

        eventsToApply.forEach(event => {
            if (event.aircraft) latestAircraft = event.aircraft;
            if (event.riskScore !== undefined) latestRiskScore = event.riskScore;
            if (event.transmission) latestTransmissions.push(event.transmission);
            if (event.pattern) latestPatterns.push(event.pattern);
            if (event.alert) latestAlerts.push(event.alert);
            if (event.collisionZone !== undefined) latestCollisionZone = event.collisionZone;
        });

        // Interpolate aircraft positions between timeline events for smooth movement
        if (latestAircraft) {
            latestAircraft = this._interpolateAircraftPositions(latestAircraft, time);
        }

        // Apply the updates
        if (latestAircraft) {
            this.runwayView.updateAircraft(latestAircraft);
            // Update aircraft count
            this.activeAircraft.textContent = latestAircraft.length;
            // Update aircraft list in sidebar
            this._updateAircraftList(latestAircraft);
        }
        if (latestRiskScore !== null) {
            this.updateRiskScore(latestRiskScore);
        }
        if (latestCollisionZone !== null) {
            this.runwayView.setCollisionZone(latestCollisionZone);
        }

        // Handle CTAF mode if present in events
        const ctafModeEvent = eventsToApply.find(e => e.ctafMode);
        if (ctafModeEvent && ctafModeEvent.ctafMode) {
            const toggleBtn = document.getElementById('toggle-ctaf');
            if (toggleBtn && ctafModeEvent.ctafMode.enabled) {
                toggleBtn.classList.add('active');
                this.runwayView.setCTAFMode(true, ctafModeEvent.ctafMode.activeRunway);
            } else if (toggleBtn) {
                toggleBtn.classList.remove('active');
                this.runwayView.setCTAFMode(false);
            }
        }

        // Clear and re-add transmissions and patterns (simplified - just show latest few)
        this.transmissions = latestTransmissions.slice(-10);
        this.patterns = latestPatterns.slice(-5);

        // Clear and re-add alerts
        alertHandler.clearAlerts();
        latestAlerts.forEach(alert => alertHandler.addAlert(alert));

        this._renderTransmissions();
        this._renderPatterns();
    }

    /**
     * Initialize risk meter canvas
     * @private
     */
    _initRiskMeter() {
        this.riskMeterCanvas = document.getElementById('risk-meter');
        this.riskMeterCtx = this.riskMeterCanvas.getContext('2d');
        this._drawRiskMeter();
    }

    /**
     * Interpolate aircraft positions between timeline events
     * Creates smooth movement by estimating positions based on speed and time
     * @private
     */
    _interpolateAircraftPositions(aircraft, currentTime) {
        // Find the previous and next timeline events with aircraft data
        const allEvents = this.playbackState.scenarioData.filter(e => e.aircraft && e.aircraft.length > 0);

        // Find the event before and after current time
        let prevEvent = null;
        let nextEvent = null;

        for (let i = 0; i < allEvents.length; i++) {
            if (allEvents[i].time <= currentTime) {
                prevEvent = allEvents[i];
            }
            if (allEvents[i].time > currentTime && !nextEvent) {
                nextEvent = allEvents[i];
                break;
            }
        }

        // If no next event, just return current aircraft (at end of timeline)
        if (!nextEvent || !prevEvent) {
            return aircraft;
        }

        // Calculate interpolation progress (0 to 1)
        const timeDelta = nextEvent.time - prevEvent.time;
        const progress = timeDelta > 0 ? (currentTime - prevEvent.time) / timeDelta : 0;

        // Interpolate each aircraft
        return aircraft.map(currentAircraft => {
            // Find this aircraft in the next event
            const nextAircraft = nextEvent.aircraft.find(a => a.id === currentAircraft.id);

            if (!nextAircraft) {
                // Aircraft not in next event, return as-is
                return currentAircraft;
            }

            // Linear interpolation for position
            const interpolatedX = currentAircraft.position.x +
                (nextAircraft.position.x - currentAircraft.position.x) * progress;
            const interpolatedY = currentAircraft.position.y +
                (nextAircraft.position.y - currentAircraft.position.y) * progress;

            // Linear interpolation for altitude (with deceleration curve for landing)
            let interpolatedAltitude = currentAircraft.altitude;
            if (nextAircraft.altitude !== currentAircraft.altitude) {
                // Use ease-out curve for descent (more realistic)
                const altProgress = 1 - Math.pow(1 - progress, 2);
                interpolatedAltitude = currentAircraft.altitude +
                    (nextAircraft.altitude - currentAircraft.altitude) * altProgress;
            }

            // Linear interpolation for speed (with deceleration for landing)
            let interpolatedSpeed = currentAircraft.speed;
            if (nextAircraft.speed !== currentAircraft.speed) {
                // Use ease-out curve for deceleration
                const speedProgress = 1 - Math.pow(1 - progress, 1.5);
                interpolatedSpeed = currentAircraft.speed +
                    (nextAircraft.speed - currentAircraft.speed) * speedProgress;
            }

            // Calculate interpolated distance from airport
            const distX = interpolatedX;
            const distY = interpolatedY;
            const interpolatedDistance = Math.sqrt(distX * distX + distY * distY) / 200; // Convert pixels to NM

            // Calculate interpolated ETA
            const interpolatedEta = nextAircraft.eta + (currentTime - nextEvent.time);

            return {
                ...currentAircraft,
                position: {
                    x: interpolatedX,
                    y: interpolatedY
                },
                altitude: Math.round(interpolatedAltitude),
                speed: Math.round(interpolatedSpeed),
                distance: interpolatedDistance,
                eta: Math.max(0, Math.round(interpolatedEta))
            };
        });
    }

    /**
     * Draw risk meter gauge (compact version for sidebar)
     * @private
     */
    _drawRiskMeter() {
        const ctx = this.riskMeterCtx;
        const canvas = this.riskMeterCanvas;
        const centerX = canvas.width / 2;
        const centerY = canvas.height - 15;
        const radius = 70;

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw background arc
        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 25;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, Math.PI, 2 * Math.PI);
        ctx.stroke();

        // Draw risk level arc
        const riskAngle = Math.PI + (this.riskScore / 100) * Math.PI;

        // Color based on risk level
        let color = '#10b981'; // Green
        if (this.riskScore >= 70) color = '#ef4444'; // Red
        else if (this.riskScore >= 40) color = '#f59e0b'; // Orange
        else if (this.riskScore >= 20) color = '#eab308'; // Yellow

        ctx.strokeStyle = color;
        ctx.lineWidth = 25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, Math.PI, riskAngle);
        ctx.stroke();

        // Draw tick marks
        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 2;
        for (let i = 0; i <= 10; i++) {
            const angle = Math.PI + (i / 10) * Math.PI;
            const innerRadius = radius - 30;
            const outerRadius = radius - 15;
            const x1 = centerX + Math.cos(angle) * innerRadius;
            const y1 = centerY + Math.sin(angle) * innerRadius;
            const x2 = centerX + Math.cos(angle) * outerRadius;
            const y2 = centerY + Math.sin(angle) * outerRadius;

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }

        // Draw labels
        ctx.font = '12px Courier New';
        ctx.fillStyle = '#9ca3af';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const labels = [0, 25, 50, 75, 100];
        labels.forEach(label => {
            const angle = Math.PI + (label / 100) * Math.PI;
            const labelRadius = radius - 45;
            const x = centerX + Math.cos(angle) * labelRadius;
            const y = centerY + Math.sin(angle) * labelRadius;
            ctx.fillText(label.toString(), x, y);
        });
    }

    /**
     * Initialize timeline canvas
     * @private
     */
    _initTimeline() {
        this.timelineCanvas = document.getElementById('timeline-canvas');
        this.timelineCtx = this.timelineCanvas.getContext('2d');
        this._drawTimeline();

        // Timeline controls
        document.getElementById('timeline-play').addEventListener('click', () => {
            console.log('Play timeline');
        });

        document.getElementById('timeline-pause').addEventListener('click', () => {
            console.log('Pause timeline');
        });

        document.getElementById('timeline-reset').addEventListener('click', () => {
            this.timelineData = [];
            this._drawTimeline();
        });

        const speedSlider = document.getElementById('timeline-speed');
        speedSlider.addEventListener('input', (e) => {
            document.getElementById('speed-value').textContent = `${e.target.value}x`;
        });
    }

    /**
     * Draw timeline
     * @private
     */
    _drawTimeline() {
        const ctx = this.timelineCtx;
        const canvas = this.timelineCanvas;
        const width = canvas.width;
        const height = canvas.height;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        // Draw background
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, width, height);

        // Draw time axis
        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(50, height - 30);
        ctx.lineTo(width - 50, height - 30);
        ctx.stroke();

        if (this.timelineData.length === 0) {
            ctx.font = '14px Courier New';
            ctx.fillStyle = '#6b7280';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Timeline will appear here during scenario playback', width / 2, height / 2);
            return;
        }

        // Draw timeline events
        const eventWidth = (width - 100) / Math.max(this.timelineData.length, 10);

        this.timelineData.forEach((event, index) => {
            const x = 50 + index * eventWidth;
            const y = height - 30 - (event.riskLevel / 100) * (height - 60);

            // Draw point
            let color = '#10b981';
            if (event.riskLevel >= 70) color = '#ef4444';
            else if (event.riskLevel >= 40) color = '#f59e0b';

            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();

            // Draw line to next point
            if (index < this.timelineData.length - 1) {
                const nextEvent = this.timelineData[index + 1];
                const nextX = 50 + (index + 1) * eventWidth;
                const nextY = height - 30 - (nextEvent.riskLevel / 100) * (height - 60);

                ctx.strokeStyle = color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(nextX, nextY);
                ctx.stroke();
            }
        });
    }

    /**
     * Setup WebSocket callbacks
     * @private
     */
    _setupWebSocketCallbacks() {
        wsClient.on('onConnect', (data) => {
            this.connectionStatus.textContent = 'CONNECTED';
            this.connectionStatus.classList.remove('status-disconnected');
            console.log('Connected to:', data.airport);
        });

        wsClient.on('onDisconnect', () => {
            this.connectionStatus.textContent = 'DISCONNECTED';
            this.connectionStatus.classList.add('status-disconnected');
        });

        wsClient.on('onAlert', (alert) => {
            alertHandler.addAlert(alert);
        });

        wsClient.on('onStateUpdate', (state) => {
            this.updateAirspaceState(state);
        });

        wsClient.on('onTransmissionProcessed', (data) => {
            console.log('Transmission processed:', data);
        });

        wsClient.on('onError', (data) => {
            console.error('WebSocket error:', data.error);
        });
    }

    /**
     * Setup control panel
     * @private
     */
    _setupControlPanel() {
        // Connect button
        document.getElementById('connect-backend').addEventListener('click', () => {
            const airport = document.getElementById('airport-select').value || 'KBOS';
            wsClient.connect(airport);
        });

        // Run scenario button
        document.getElementById('run-scenario').addEventListener('click', () => {
            const scenario = document.getElementById('demo-scenario').value;
            if (scenario) {
                this.runDemoScenario(scenario);
            } else {
                alert('Please select a demo scenario');
            }
        });

        // Clear state button
        document.getElementById('clear-state').addEventListener('click', () => {
            this.clearState();
        });

        // CTAF toggle
        document.getElementById('toggle-ctaf').addEventListener('click', (e) => {
            const isActive = e.target.classList.toggle('active');
            this.runwayView.setCTAFMode(isActive);
        });
    }

    /**
     * Update airspace state
     * @param {Object} state - Airspace state from backend
     */
    updateAirspaceState(state) {
        this.airspaceState = state;

        // Update aircraft count
        if (state.aircraft) {
            this.activeAircraft.textContent = Object.keys(state.aircraft).length;

            // Convert aircraft state to runway view format
            const aircraftArray = Object.entries(state.aircraft).map(([callsign, ac]) => ({
                id: callsign,
                callsign: callsign,
                position: this._convertPosition(ac.position),
                heading: this._calculateHeading(ac),
                runway: ac.intentions?.runway || '09',
                distance: ac.position?.distance || 0,
                eta: this._estimateETA(ac),
                status: this._determineAircraftStatus(ac)
            }));

            this.runwayView.updateAircraft(aircraftArray);
            this._updateAircraftList(aircraftArray);
        }

        // Update risk score
        if (state.risk_score !== undefined) {
            this.updateRiskScore(state.risk_score);
        }
    }

    /**
     * Update aircraft list in sidebar
     * @private
     */
    _updateAircraftList(aircraft) {
        const listContainer = document.getElementById('aircraft-list');
        if (!listContainer) return;

        listContainer.innerHTML = '';

        if (aircraft.length === 0) {
            listContainer.innerHTML = '<div class="no-data-small">No aircraft</div>';
            return;
        }

        aircraft.forEach(ac => {
            const div = document.createElement('div');
            div.className = `aircraft-item ${ac.status}`;
            div.innerHTML = `
                <div class="aircraft-callsign">${ac.callsign}</div>
                <div class="aircraft-info">${ac.distance.toFixed(1)} NM • RWY ${ac.runway}</div>
                <div class="aircraft-info">ETA ${ac.eta}s • ${this._getStatusText(ac.status)}</div>
            `;
            listContainer.appendChild(div);
        });
    }

    /**
     * Get status text
     * @private
     */
    _getStatusText(status) {
        switch (status) {
            case 'safe': return '✓ Safe';
            case 'caution': return '⚠ Caution';
            case 'danger': return '⚠ DANGER';
            default: return 'Unknown';
        }
    }

    /**
     * Update risk score
     * @param {number} score - Risk score (0-100)
     */
    updateRiskScore(score) {
        this.riskScore = Math.max(0, Math.min(100, score));
        this.riskScoreValue.textContent = Math.round(this.riskScore);

        // Update risk status text
        let status, description, statusClass;
        if (this.riskScore < 20) {
            status = 'NORMAL';
            description = 'All operations normal';
            statusClass = 'risk-low';
        } else if (this.riskScore < 40) {
            status = 'ELEVATED';
            description = 'Minor irregularities detected';
            statusClass = 'risk-low';
        } else if (this.riskScore < 70) {
            status = 'WARNING';
            description = 'Developing dangerous situation';
            statusClass = 'risk-medium';
        } else if (this.riskScore < 90) {
            status = 'CRITICAL';
            description = 'High collision risk - immediate action required';
            statusClass = 'risk-high';
        } else {
            status = 'CATASTROPHIC';
            description = 'Immediate collision risk - EMERGENCY';
            statusClass = 'risk-critical';
        }

        this.riskStatus.textContent = status;
        this.riskDescription.textContent = description;
        this.riskStatus.className = `risk-status ${statusClass}`;

        // Update risk meter
        this._drawRiskMeter();

        // Show collision zone on runway if risk is high
        this.runwayView.setCollisionZone(this.riskScore > 75);
    }

    /**
     * Add transmission to monitor
     * @param {Object} transmission - Transmission object
     */
    addTransmission(transmission) {
        this.transmissions.unshift(transmission);
        if (this.transmissions.length > 20) {
            this.transmissions = this.transmissions.slice(0, 20);
        }
        this._renderTransmissions();
    }

    /**
     * Render transmissions
     * @private
     */
    _renderTransmissions() {
        this.communicationMonitor.innerHTML = '';

        if (this.transmissions.length === 0) {
            this.communicationMonitor.innerHTML = '<div class="no-data">Waiting for transmissions...</div>';
            return;
        }

        this.transmissions.forEach(trans => {
            const div = document.createElement('div');
            const qualityClass = trans.quality || 'clear';
            const dangerClass = trans.isDanger ? 'danger' : '';

            div.className = `transmission ${qualityClass} ${dangerClass}`;
            div.innerHTML = `
                <div class="transmission-header">
                    <span class="transmission-callsign">${trans.callsign || trans.speaker_type || 'Unknown'}</span>
                    <span class="transmission-quality quality-${qualityClass}">${qualityClass}</span>
                    <span class="transmission-time">${new Date(trans.timestamp).toLocaleTimeString()}</span>
                </div>
                <div class="transmission-message">${trans.transcript || trans.message}</div>
            `;

            this.communicationMonitor.appendChild(div);
        });
    }

    /**
     * Add detected pattern
     * @param {Object} pattern - Pattern object
     */
    addPattern(pattern) {
        this.patterns.unshift(pattern);
        if (this.patterns.length > 10) {
            this.patterns = this.patterns.slice(0, 10);
        }
        this._renderPatterns();
    }

    /**
     * Render patterns
     * @private
     */
    _renderPatterns() {
        this.patternList.innerHTML = '';

        if (this.patterns.length === 0) {
            this.patternList.innerHTML = '<div class="no-data">No patterns detected</div>';
            return;
        }

        this.patterns.forEach(pattern => {
            const div = document.createElement('div');
            div.className = 'pattern-item';
            div.innerHTML = `
                <div class="pattern-name">${pattern.type.replace(/_/g, ' ')}</div>
                <div class="pattern-confidence">Confidence: ${(pattern.confidence * 100).toFixed(0)}%</div>
                <div class="pattern-description">${pattern.description || 'Pattern detected in recent communications'}</div>
            `;
            this.patternList.appendChild(div);
        });
    }

    /**
     * Clear all state
     */
    clearState() {
        this.transmissions = [];
        this.patterns = [];
        this.timelineData = [];
        this.updateRiskScore(0);
        this.runwayView.updateAircraft([]);
        this.runwayView.setCollisionZone(false);
        alertHandler.clearAlerts();
        this._renderTransmissions();
        this._renderPatterns();
        console.log('State cleared');
    }

    /**
     * Run demo scenario
     * @param {string} scenario - Scenario ID
     */
    async runDemoScenario(scenario) {
        if (this.demoRunning) {
            console.log('Demo already running');
            return;
        }

        this.demoRunning = true;
        this.clearState();

        console.log(`Running demo scenario: ${scenario}`);

        // Build scenario timeline
        const scenarios = {
            sfo_2017: () => ScenarioBuilder.buildSFO2017Timeline(),
            tenerife_1977: () => ScenarioBuilder.buildTenerifeTimeline(),
            ctaf_opposite: () => ScenarioBuilder.buildCTAFTimeline(),
            expectation_bias: () => ScenarioBuilder.buildExpectationBiasTimeline(),
            similar_callsign: () => ScenarioBuilder.buildSimilarCallsignTimeline(),
            normal_operations: () => ScenarioBuilder.buildNormalOperationsTimeline()
        };

        if (scenarios[scenario]) {
            // Check if this is a timeline-based scenario
            const timelineScenarios = ['sfo_2017', 'ctaf_opposite', 'tenerife_1977', 'expectation_bias', 'similar_callsign', 'normal_operations'];
            if (timelineScenarios.includes(scenario)) {
                const timeline = await scenarios[scenario]();
                this._initializePlayback(timeline);
                // Auto-play the scenario
                const playBtn = document.getElementById('playback-play');
                if (playBtn) {
                    playBtn.click();
                }
            } else {
                await scenarios[scenario]();
            }
        }

        this.demoRunning = false;
    }

    /**
     * Initialize playback system with scenario timeline
     * @private
     */
    _initializePlayback(timeline) {
        this.playbackState.scenarioData = timeline;
        this.playbackState.currentTime = 0;
        this.playbackState.duration = timeline.length > 0 ? timeline[timeline.length - 1].time : 0;
        this.playbackState.playing = false;

        // Update time display
        this._updatePlaybackTime();
        this._updatePlaybackSlider();

        // Reset to beginning
        this._scrubToTime(0);
    }

}

// Initialize dashboard when DOM is ready
let dashboard;
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new Dashboard();
    console.log('Aviation Safety Monitor ready');
});
