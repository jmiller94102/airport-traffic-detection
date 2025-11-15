/**
 * Main Dashboard Controller
 * Orchestrates all components and handles demo scenarios
 */

class Dashboard {
    constructor() {
        this.runwayView = null;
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

        // Initialize risk meter
        this._initRiskMeter();

        // Set up WebSocket callbacks
        this._setupWebSocketCallbacks();

        // Set up control panel
        this._setupControlPanel();

        // Set up zoom controls
        this._setupZoomControls();

        // Set up playback controls
        this._setupPlaybackControls();

        // Set up window resize handler
        window.addEventListener('resize', () => {
            this.runwayView.resize();
            this._drawRiskMeter();
        });

        console.log('Dashboard initialized');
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
            });
        }

        if (slider) {
            slider.addEventListener('input', (e) => {
                const percent = e.target.value / 100;
                this.playbackState.currentTime = percent * this.playbackState.duration;
                this._updatePlaybackTime();
                this._scrubToTime(this.playbackState.currentTime);
            });
        }

        if (speedSelect) {
            speedSelect.addEventListener('change', (e) => {
                this.playbackState.speed = parseFloat(e.target.value);
            });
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
            sfo_2017: () => this._buildSFO2017Timeline(),
            tenerife_1977: () => this._buildTenerifeTimeline(),
            ctaf_opposite: () => this._buildCTAFTimeline(),
            expectation_bias: () => this._buildExpectationBiasTimeline(),
            similar_callsign: () => this._buildSimilarCallsignTimeline(),
            normal_operations: () => this._buildNormalOperationsTimeline()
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

    /**
     * Build SFO 2017 timeline for playback
     * @private
     */
    _buildSFO2017Timeline() {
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
     * SFO 2017 Near-Miss Scenario
     * @private
     */
    async _runSFO2017Scenario() {
        console.log('Running SFO 2017 scenario...');

        // Simulation of the near-miss event
        await this._delay(1000);

        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'Tower',
            transcript: 'Air Canada 759, runway 22 right, cleared to land',
            quality: 'clear',
            isDanger: false
        });

        await this._delay(2000);

        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'AC759',
            transcript: 'Cleared to land runway 22 right, Air Canada 759',
            quality: 'clear',
            isDanger: false
        });

        this.updateRiskScore(15);

        // Add aircraft - AC759 approaching from the northeast for runway 22R (heading 220°)
        // Scale: 100 pixels = 1 NM, so 8 NM = 800 pixels
        // Heading 220° = southwest, so approach from northeast means positive X, negative Y
        this.runwayView.updateAircraft([{
            id: 'AC759',
            callsign: 'AC759',
            position: { x: 470, y: -470 },  // 8 NM northeast (diagonal on 40° approach)
            heading: 220,  // Aligned with runway 22R (opposite of 40°)
            runway: '22R',
            distance: 8,
            eta: 180,
            status: 'safe',
            speed: 160,      // Approach speed in knots
            altitude: 2400,  // 8 NM out, ~3° glideslope = 2400ft
            type: 'A320'     // Airbus A320
        }]);

        await this._delay(3000);

        // Pilot confusion - lining up with taxiway instead
        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'AC759',
            transcript: 'Tower, Air Canada 759, we see the lights',
            quality: 'clear',
            isDanger: false
        });

        await this._delay(2000);

        // Aircraft on taxiway
        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'United 1',
            transcript: 'Tower, United 1, holding short 28 right on Charlie',
            quality: 'clear',
            isDanger: false
        });

        this.updateRiskScore(35);

        this.runwayView.updateAircraft([
            {
                id: 'AC759',
                callsign: 'AC759',
                position: { x: 280, y: -280 },  // 4 NM out (400 pixels diagonal)
                heading: 220,  // Aligned with runway 22R
                runway: '22R',
                distance: 4,
                eta: 120,
                status: 'caution',
                speed: 145,      // Slowing for approach
                altitude: 1200,  // 4 NM out, ~1200ft on glideslope
                type: 'A320'
            },
            {
                id: 'UAL1',
                callsign: 'UAL1',
                position: { x: -100, y: 43 },  // On taxiway Charlie (y = -3x/7)
                heading: 40,  // Facing down taxiway (parallel to 04L)
                runway: 'C',  // Taxiway Charlie
                distance: 0,
                eta: 0,
                status: 'safe',
                speed: 0,        // Stationary
                altitude: 0,     // On ground
                type: 'B738'     // Boeing 737-800
            }
        ]);

        await this._delay(3000);

        // System detects alignment issue
        this.addPattern({
            type: 'TAXIWAY_CONFUSION',
            confidence: 0.78,
            description: 'Aircraft appears to be lined up with taxiway Charlie instead of runway 28R'
        });

        alertHandler.addAlert({
            id: Date.now().toString(),
            severity: 'WARNING',
            message: 'POSSIBLE TAXIWAY ALIGNMENT',
            description: 'AC759 may be aligned with taxiway instead of runway',
            affected_aircraft: ['AC759'],
            recommended_actions: ['Verify runway alignment'],
            risk_score: 45,
            confidence: 0.78
        });

        this.updateRiskScore(55);

        await this._delay(2000);

        // Multiple aircraft on taxiway
        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'United 2',
            transcript: 'United 2, also holding short on Charlie',
            quality: 'clear',
            isDanger: true
        });

        this.updateRiskScore(75);

        this.runwayView.updateAircraft([
            {
                id: 'AC759',
                callsign: 'AC759',
                position: { x: 100, y: -100 },  // 1.5 NM on short final (~150 pixels diagonal)
                heading: 220,  // Should be aligned with runway, but lining up with taxiway
                runway: '22R',
                distance: 1.5,
                eta: 45,
                status: 'danger',
                speed: 135,      // Final approach speed
                altitude: 450,   // 1.5 NM out, ~450ft
                type: 'A320'
            },
            {
                id: 'UAL1',
                callsign: 'UAL1',
                position: { x: -100, y: 43 },  // On taxiway Charlie (y = -3x/7)
                heading: 40,  // Facing down taxiway
                runway: 'C',  // Taxiway Charlie
                distance: 0,
                eta: 0,
                status: 'danger',
                speed: 0,        // Stationary on taxiway
                altitude: 0,     // On ground
                type: 'B738'
            },
            {
                id: 'UAL2',
                callsign: 'UAL2',
                position: { x: -150, y: 64 },  // On taxiway Charlie (y = -3x/7), behind UAL1
                heading: 40,  // Facing down taxiway
                runway: 'C',  // Taxiway Charlie
                distance: 0,
                eta: 0,
                status: 'danger',
                speed: 0,        // Stationary on taxiway
                altitude: 0,     // On ground
                type: 'B737'     // Boeing 737
            }
        ]);

        await this._delay(2000);

        // CATASTROPHIC alert
        alertHandler.addAlert({
            id: Date.now().toString(),
            severity: 'CATASTROPHIC',
            message: 'RUNWAY INCURSION IMMINENT - TAXIWAY OVERFLIGHT',
            description: 'AC759 on approach to land on taxiway with 4 aircraft present',
            affected_aircraft: ['AC759', 'UAL1', 'UAL2', 'UAL3', 'UAL4'],
            recommended_actions: [
                'AC759 - GO AROUND IMMEDIATELY',
                'All aircraft on Charlie - REMAIN IN POSITION',
                'Issue immediate go-around clearance'
            ],
            pattern_type: 'TAXIWAY_CONFUSION',
            risk_score: 95,
            confidence: 0.92
        });

        this.updateRiskScore(95);

        await this._delay(3000);

        // Go around issued
        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'Tower',
            transcript: 'Air Canada 759, GO AROUND! GO AROUND!',
            quality: 'clear',
            isDanger: true
        });

        await this._delay(1000);

        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'AC759',
            transcript: 'Going around, Air Canada 759',
            quality: 'clear',
            isDanger: false
        });

        this.updateRiskScore(20);

        alertHandler.addAlert({
            id: Date.now().toString(),
            severity: 'INFO',
            message: 'DISASTER PREVENTED',
            description: 'Go-around executed successfully. Near-miss avoided.',
            affected_aircraft: ['AC759'],
            recommended_actions: ['Resume normal operations'],
            risk_score: 20,
            confidence: 1.0
        });
    }

    /**
     * CTAF Opposite Runway Scenario
     * @private
     */
    /**
     * Build CTAF timeline for playback
     * @private
     */
    _buildCTAFTimeline() {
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

    async _runCTAFOppositeScenario() {
        console.log('Running CTAF opposite runway scenario...');

        // Enable CTAF mode
        document.getElementById('toggle-ctaf').classList.add('active');
        this.runwayView.setCTAFMode(true, '09');

        await this._delay(1000);

        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'Cessna 123',
            transcript: 'Podunk traffic, Cessna 123, 10 miles south, inbound for runway 04L, Podunk',
            quality: 'clear',
            isDanger: false
        });

        this.updateRiskScore(10);

        this.runwayView.updateAircraft([{
            id: 'C123',
            callsign: 'C123',
            position: { x: 0, y: 200 },
            heading: 0,
            runway: '04L',
            distance: 10,
            eta: 180,
            status: 'safe'
        }]);

        await this._delay(3000);

        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'Cherokee 456',
            transcript: 'Podunk traffic, Cherokee 456, entering downwind for runway 04L, Podunk',
            quality: 'clear',
            isDanger: false
        });

        this.updateRiskScore(15);

        this.runwayView.updateAircraft([
            {
                id: 'C123',
                callsign: 'C123',
                position: { x: -50, y: 150 },
                heading: 0,
                runway: '04L',
                distance: 7,
                eta: 150,
                status: 'safe'
            },
            {
                id: 'PA456',
                callsign: 'PA456',
                position: { x: -200, y: -100 },
                heading: 90,
                runway: '04L',
                distance: 5,
                eta: 120,
                status: 'safe'
            }
        ]);

        await this._delay(3000);

        // Opposite runway!
        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'Citation 789',
            transcript: 'Podunk traffic, Citation 789, 8 miles out, straight in approach runway 22R, Podunk',
            quality: 'clear',
            isDanger: true
        });

        this.updateRiskScore(65);

        alertHandler.addAlert({
            id: Date.now().toString(),
            severity: 'CRITICAL',
            message: 'OPPOSITE RUNWAY OPERATIONS DETECTED',
            description: 'Citation 789 announcing runway 22R while traffic using runway 04L',
            affected_aircraft: ['C123', 'PA456', 'CJ789'],
            recommended_actions: [
                'Alert all traffic of opposite runway operations',
                'Advise Citation 789 of runway in use',
                'Monitor for head-on collision risk'
            ],
            pattern_type: 'CTAF_OPPOSITE_RUNWAY',
            risk_score: 85,
            confidence: 0.95
        });

        this.addPattern({
            type: 'CTAF_OPPOSITE_RUNWAY',
            confidence: 0.95,
            description: 'Aircraft operating on opposite ends of same runway without coordination'
        });

        this.runwayView.updateAircraft([
            {
                id: 'C123',
                callsign: 'C123',
                position: { x: -100, y: 100 },
                heading: 0,
                runway: '04L',
                distance: 5,
                eta: 100,
                status: 'caution'
            },
            {
                id: 'PA456',
                callsign: 'PA456',
                position: { x: -150, y: 0 },
                heading: 180,
                runway: '04L',
                distance: 3,
                eta: 80,
                status: 'caution'
            },
            {
                id: 'CJ789',
                callsign: 'CJ789',
                position: { x: 200, y: 0 },
                heading: 270,
                runway: '22R',
                distance: 8,
                eta: 120,
                status: 'danger'
            }
        ]);

        this.runwayView.setCollisionZone(true);

        await this._delay(3000);

        // Resolution
        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'Cessna 123',
            transcript: 'Citation 789, be advised, we have two aircraft in the pattern for runway 04L',
            quality: 'clear',
            isDanger: false
        });

        await this._delay(1500);

        this.addTransmission({
            timestamp: new Date().toISOString(),
            callsign: 'Citation 789',
            transcript: 'Roger that, Citation 789 will circle and enter pattern for runway 04L',
            quality: 'clear',
            isDanger: false
        });

        this.updateRiskScore(25);

        alertHandler.addAlert({
            id: Date.now().toString(),
            severity: 'INFO',
            message: 'CONFLICT RESOLVED',
            description: 'All aircraft now coordinated for runway 04L',
            affected_aircraft: ['CJ789'],
            recommended_actions: ['Continue normal CTAF operations'],
            risk_score: 25,
            confidence: 1.0
        });

        this.runwayView.setCollisionZone(false);
    }

    /**
     * Helper: Delay function
     * @private
     */
    _delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Helper: Convert position from backend format
     * @private
     */
    _convertPosition(position) {
        if (!position) return { x: 0, y: 0 };

        // Simple conversion - in production would use proper coordinate transformation
        const distance = position.distance || 0;
        const direction = position.direction || 'north';

        let x = 0, y = 0;
        switch (direction.toLowerCase()) {
            case 'north': y = -distance * 30; break;
            case 'south': y = distance * 30; break;
            case 'east': x = distance * 30; break;
            case 'west': x = -distance * 30; break;
        }

        return { x, y };
    }

    /**
     * Helper: Calculate heading
     * @private
     */
    _calculateHeading(aircraft) {
        const runway = aircraft.intentions?.runway || '09';
        const runwayHeadings = {
            '09': 90, '27': 270,
            '16': 160, '34': 340
        };
        return runwayHeadings[runway] || 0;
    }

    /**
     * Helper: Estimate ETA
     * @private
     */
    _estimateETA(aircraft) {
        const distance = aircraft.position?.distance || 0;
        return Math.round(distance * 30); // Rough estimate
    }

    /**
     * Helper: Determine aircraft status
     * @private
     */
    _determineAircraftStatus(aircraft) {
        // Simple logic - would be more sophisticated in production
        const distance = aircraft.position?.distance || 0;
        if (distance < 2) return 'danger';
        if (distance < 5) return 'caution';
        return 'safe';
    }

    /**
     * Build Tenerife 1977 timeline for playback
     * Recreates the deadliest aviation accident: Expectation bias + blocked transmission
     */
    _buildTenerifeTimeline() {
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
     * Shows how multiple missed readbacks compound into catastrophic risk
     */
    _buildExpectationBiasTimeline() {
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
     * Shows risk of phonetically similar callsigns causing misaddressed clearances
     */
    _buildSimilarCallsignTimeline() {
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
     * @private
     */
    _buildNormalOperationsTimeline() {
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

// Initialize dashboard when DOM is ready
let dashboard;
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new Dashboard();
    console.log('Aviation Safety Monitor ready');
});
