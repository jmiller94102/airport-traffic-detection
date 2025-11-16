/**
 * Flight Track Visualization
 * Renders GPS flight tracks from avionics data on canvas
 */

class FlightTrackVisualizer {
    constructor(canvasId, options = {}) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');

        this.options = {
            backgroundColor: '#1a1a2e',
            trackColor: '#00ff88',
            aircraftColor: '#ff6b35',
            waypointColor: '#f7b731',
            gridColor: 'rgba(255, 255, 255, 0.1)',
            textColor: '#ffffff',
            eventColors: {
                takeoff: '#00ff00',
                landing: '#ff0000',
                turn: '#ffaa00',
                climb: '#0088ff',
                descent: '#ff8800'
            },
            ...options
        };

        this.flightData = [];
        this.events = [];
        this.transcriptions = [];
        this.bounds = null;
        this.scale = 1;
        this.centerLat = 0;
        this.centerLon = 0;
        this.padding = 50;

        // Playback controls
        this.currentIndex = 0;
        this.isPlaying = false;
        this.playbackSpeed = 1;

        // Audio player
        this.audio = null;
        this.audioLoaded = false;
        this.flightStartTime = null;

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.draw();
    }

    /**
     * Load flight data from avionics parser output
     */
    loadFlightData(data, events = []) {
        // Filter points with valid GPS
        this.flightData = data.filter(p => p.latitude !== null && p.longitude !== null);
        this.events = events;

        if (this.flightData.length === 0) {
            console.warn('No GPS data available in flight track');
            return;
        }

        // Store flight start time for audio sync
        if (this.flightData[0].timestamp) {
            this.flightStartTime = new Date(this.flightData[0].timestamp);
        }

        // Calculate bounds
        const lats = this.flightData.map(p => p.latitude);
        const lons = this.flightData.map(p => p.longitude);

        this.bounds = {
            minLat: Math.min(...lats),
            maxLat: Math.max(...lats),
            minLon: Math.min(...lons),
            maxLon: Math.max(...lons)
        };

        this.centerLat = (this.bounds.minLat + this.bounds.maxLat) / 2;
        this.centerLon = (this.bounds.minLon + this.bounds.maxLon) / 2;

        // Calculate scale to fit data
        const latRange = this.bounds.maxLat - this.bounds.minLat;
        const lonRange = this.bounds.maxLon - this.bounds.minLon;

        const availableWidth = this.width - 2 * this.padding;
        const availableHeight = this.height - 2 * this.padding;

        const latPixelsPerDegree = availableHeight / latRange;
        const lonPixelsPerDegree = availableWidth / lonRange;

        this.scale = Math.min(latPixelsPerDegree, lonPixelsPerDegree);

        console.log(`Loaded ${this.flightData.length} GPS points`);
        console.log(`Bounds: ${this.bounds.minLat.toFixed(4)}°N to ${this.bounds.maxLat.toFixed(4)}°N`);
        console.log(`        ${this.bounds.minLon.toFixed(4)}°W to ${this.bounds.maxLon.toFixed(4)}°W`);

        this.currentIndex = 0;
        this.draw();
    }

    /**
     * Load audio file for synchronized playback
     */
    loadAudio(audioUrl) {
        console.log(`Loading audio: ${audioUrl}`);
        this.audio = new Audio(audioUrl);
        this.audio.preload = 'auto';

        this.audio.addEventListener('loadeddata', () => {
            this.audioLoaded = true;
            console.log(`✅ Audio loaded: ${this.audio.duration.toFixed(1)}s`);
        });

        this.audio.addEventListener('error', (e) => {
            console.error('❌ Audio load error:', e);
        });
    }

    /**
     * Load transcriptions for synchronized display
     */
    loadTranscriptions(transcriptions) {
        this.transcriptions = transcriptions;
        console.log(`Loaded ${transcriptions.length} transcriptions`);
    }

    /**
     * Get current transcription based on flight time
     */
    getCurrentTranscription() {
        if (!this.flightData[this.currentIndex] || !this.transcriptions.length) {
            return null;
        }

        const currentPoint = this.flightData[this.currentIndex];
        const currentTime = new Date(currentPoint.timestamp);

        // Find transcription at current time
        return this.transcriptions.find(t => {
            const transTime = new Date(t.timestamp);
            const transEnd = new Date(transTime.getTime() + t.duration * 1000);
            return currentTime >= transTime && currentTime < transEnd;
        });
    }

    /**
     * Convert lat/lon to canvas coordinates
     */
    latLonToCanvas(lat, lon) {
        const x = this.width / 2 + (lon - this.centerLon) * this.scale;
        const y = this.height / 2 - (lat - this.centerLat) * this.scale;  // Negative: canvas Y increases downward
        return { x, y };
    }

    /**
     * Draw the complete visualization
     */
    draw() {
        // Clear canvas
        this.ctx.fillStyle = this.options.backgroundColor;
        this.ctx.fillRect(0, 0, this.width, this.height);

        if (this.flightData.length === 0) {
            this.drawNoData();
            return;
        }

        // Draw grid
        this.drawGrid();

        // Draw complete flight path (faded)
        this.drawFlightPath();

        // Draw events
        this.drawEvents();

        // Draw current position
        if (this.currentIndex < this.flightData.length) {
            this.drawCurrentPosition();
        }

        // Draw info panel
        this.drawInfoPanel();
    }

    drawNoData() {
        this.ctx.fillStyle = this.options.textColor;
        this.ctx.font = '18px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('No GPS data available', this.width / 2, this.height / 2);
    }

    drawGrid() {
        this.ctx.strokeStyle = this.options.gridColor;
        this.ctx.lineWidth = 1;

        // Draw center crosshairs
        this.ctx.beginPath();
        this.ctx.moveTo(this.width / 2, 0);
        this.ctx.lineTo(this.width / 2, this.height);
        this.ctx.moveTo(0, this.height / 2);
        this.ctx.lineTo(this.width, this.height / 2);
        this.ctx.stroke();

        // Draw coordinate labels
        this.ctx.fillStyle = this.options.textColor;
        this.ctx.font = '12px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${this.centerLat.toFixed(4)}°N, ${Math.abs(this.centerLon).toFixed(4)}°W`,
                         this.width / 2, this.height - 10);
    }

    drawFlightPath() {
        if (this.flightData.length < 2) return;

        this.ctx.strokeStyle = this.options.trackColor;
        this.ctx.lineWidth = 2;
        this.ctx.globalAlpha = 0.6;

        this.ctx.beginPath();

        for (let i = 0; i <= Math.min(this.currentIndex, this.flightData.length - 1); i++) {
            const point = this.flightData[i];
            const pos = this.latLonToCanvas(point.latitude, point.longitude);

            if (i === 0) {
                this.ctx.moveTo(pos.x, pos.y);
            } else {
                this.ctx.lineTo(pos.x, pos.y);
            }
        }

        this.ctx.stroke();
        this.ctx.globalAlpha = 1.0;

        // Draw start marker
        const start = this.latLonToCanvas(this.flightData[0].latitude, this.flightData[0].longitude);
        this.ctx.fillStyle = '#00ff00';
        this.ctx.beginPath();
        this.ctx.arc(start.x, start.y, 6, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = this.options.textColor;
        this.ctx.font = '12px Arial';
        this.ctx.fillText('START', start.x, start.y - 10);

        // Draw end marker if we've reached it
        if (this.currentIndex >= this.flightData.length - 1) {
            const end = this.latLonToCanvas(
                this.flightData[this.flightData.length - 1].latitude,
                this.flightData[this.flightData.length - 1].longitude
            );
            this.ctx.fillStyle = '#ff0000';
            this.ctx.beginPath();
            this.ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.fillStyle = this.options.textColor;
            this.ctx.fillText('END', end.x, end.y - 10);
        }
    }

    drawEvents() {
        this.events.forEach(event => {
            // Find closest data point to event time
            const eventPoint = this.flightData.find(p => p.timestamp === event.time);
            if (!eventPoint || !eventPoint.latitude) return;

            const pos = this.latLonToCanvas(eventPoint.latitude, eventPoint.longitude);
            const color = this.options.eventColors[event.type] || '#ffff00';

            // Draw event marker
            this.ctx.fillStyle = color;
            this.ctx.globalAlpha = 0.7;
            this.ctx.beginPath();
            this.ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.globalAlpha = 1.0;
        });
    }

    drawCurrentPosition() {
        const current = this.flightData[this.currentIndex];
        if (!current || !current.latitude) return;

        const pos = this.latLonToCanvas(current.latitude, current.longitude);

        // Draw aircraft icon
        this.ctx.save();
        this.ctx.translate(pos.x, pos.y);

        // Rotate to heading (if available)
        if (current.heading !== null) {
            const rotation = (90 - current.heading) * Math.PI / 180;
            this.ctx.rotate(rotation);
        }

        // Draw aircraft triangle
        this.ctx.fillStyle = this.options.aircraftColor;
        this.ctx.beginPath();
        this.ctx.moveTo(0, -10);      // nose
        this.ctx.lineTo(-6, 10);       // left wing
        this.ctx.lineTo(6, 10);        // right wing
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.restore();

        // Draw velocity vector if speed > 0
        if (current.ground_speed && current.ground_speed > 5 && current.track !== null) {
            const vectorLength = Math.min(current.ground_speed * 0.5, 50);
            const trackRad = current.track * Math.PI / 180;

            const endX = pos.x + vectorLength * Math.sin(trackRad);
            const endY = pos.y - vectorLength * Math.cos(trackRad);

            this.ctx.strokeStyle = '#00ffff';
            this.ctx.lineWidth = 2;
            this.ctx.globalAlpha = 0.6;
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x, pos.y);
            this.ctx.lineTo(endX, endY);
            this.ctx.stroke();
            this.ctx.globalAlpha = 1.0;
        }
    }

    drawInfoPanel() {
        if (this.currentIndex >= this.flightData.length) return;

        const current = this.flightData[this.currentIndex];

        // Draw info box
        const panelX = 10;
        const panelY = 10;
        const panelWidth = 280;
        const panelHeight = 160;

        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(panelX, panelY, panelWidth, panelHeight);

        this.ctx.strokeStyle = this.options.trackColor;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);

        // Draw info text
        this.ctx.fillStyle = this.options.textColor;
        this.ctx.font = '14px monospace';
        this.ctx.textAlign = 'left';

        let y = panelY + 25;
        const lineHeight = 20;

        this.ctx.fillText(`Time: ${current.timestamp.split(' ')[1]}`, panelX + 10, y);
        y += lineHeight;

        this.ctx.fillText(`Lat: ${current.latitude?.toFixed(6) || 'N/A'}°`, panelX + 10, y);
        y += lineHeight;

        this.ctx.fillText(`Lon: ${current.longitude?.toFixed(6) || 'N/A'}°`, panelX + 10, y);
        y += lineHeight;

        this.ctx.fillText(`Alt: ${current.altitude?.toFixed(0) || 'N/A'} ft`, panelX + 10, y);
        y += lineHeight;

        this.ctx.fillText(`GS: ${current.ground_speed?.toFixed(0) || 'N/A'} kt`, panelX + 10, y);
        y += lineHeight;

        const vspd = current.vertical_speed;
        const vspdStr = vspd !== null ? `${vspd >= 0 ? '+' : ''}${vspd.toFixed(0)}` : 'N/A';
        this.ctx.fillText(`VS: ${vspdStr} fpm`, panelX + 10, y);
        y += lineHeight;

        this.ctx.fillText(`HDG: ${current.heading?.toFixed(0) || 'N/A'}°`, panelX + 10, y);

        // Draw progress bar
        const progressY = panelY + panelHeight + 10;
        const progressWidth = panelWidth;
        const progressHeight = 20;

        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(panelX, progressY, progressWidth, progressHeight);

        const progress = this.currentIndex / (this.flightData.length - 1);
        this.ctx.fillStyle = this.options.trackColor;
        this.ctx.fillRect(panelX, progressY, progressWidth * progress, progressHeight);

        this.ctx.strokeStyle = this.options.trackColor;
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(panelX, progressY, progressWidth, progressHeight);

        this.ctx.fillStyle = this.options.textColor;
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${this.currentIndex + 1} / ${this.flightData.length}`,
                         panelX + progressWidth / 2, progressY + 15);
    }

    /**
     * Playback controls
     */
    play() {
        this.isPlaying = true;

        // Start audio if loaded
        if (this.audio && this.audioLoaded) {
            this.audio.play().catch(e => console.error('Audio play error:', e));
        }

        this.animate();
    }

    pause() {
        this.isPlaying = false;

        // Pause audio
        if (this.audio) {
            this.audio.pause();
        }
    }

    reset() {
        this.currentIndex = 0;
        this.isPlaying = false;

        // Reset audio
        if (this.audio) {
            this.audio.currentTime = 0;
            this.audio.pause();
        }

        this.draw();
    }

    setSpeed(speed) {
        this.playbackSpeed = speed;

        // Update audio playback rate
        if (this.audio) {
            this.audio.playbackRate = speed;
        }
    }

    seekTo(index) {
        this.currentIndex = Math.max(0, Math.min(index, this.flightData.length - 1));

        // Sync audio to current time
        this.syncAudio();

        this.draw();
    }

    /**
     * Sync audio to current flight position
     */
    syncAudio() {
        if (!this.audio || !this.flightStartTime || !this.flightData[this.currentIndex]) {
            return;
        }

        const currentPoint = this.flightData[this.currentIndex];
        const currentTime = new Date(currentPoint.timestamp);
        const elapsedSeconds = (currentTime - this.flightStartTime) / 1000;

        // Only seek if significantly out of sync (>1 second)
        if (Math.abs(this.audio.currentTime - elapsedSeconds) > 1.0) {
            this.audio.currentTime = Math.max(0, elapsedSeconds);
        }
    }

    animate() {
        if (!this.isPlaying) return;

        this.currentIndex += this.playbackSpeed;

        if (this.currentIndex >= this.flightData.length) {
            this.currentIndex = this.flightData.length - 1;
            this.isPlaying = false;

            // Stop audio
            if (this.audio) {
                this.audio.pause();
            }
        }

        // Sync audio periodically
        if (Math.floor(this.currentIndex) % 10 === 0) {
            this.syncAudio();
        }

        this.draw();

        if (this.isPlaying) {
            requestAnimationFrame(() => this.animate());
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FlightTrackVisualizer;
}
