/**
 * ATC-Style Runway Visualization using Canvas API
 * Renders radar-like view with aircraft icons and proper scaling
 */

class RunwayView {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.aircraft = [];
        // Realistic runway configuration (like KBOS Boston Logan)
        // Runways use magnetic headings: 04L/22R (040°/220°), 04R/22L (040°/220°)
        // and 09/27 (090°/270°), 15L/33R (150°/330°), 15R/33L (150°/330°)
        this.runways = [
            { id: '04L', opposite: '22R', angle: 40, length: 10083 }, // feet - Primary runway
            { id: '15R', opposite: '33L', angle: 150, length: 7861 }  // feet - Crosswind runway
        ];

        // Simple taxiway network (parallel to runways)
        this.taxiways = [
            {
                id: 'A',
                type: 'taxiway',
                points: [
                    { x: -420, y: 100 },   // Southwest parallel to runway 04L/22R
                    { x: 420, y: -100 }    // Northeast
                ]
            },
            {
                id: 'B',
                type: 'taxiway',
                points: [
                    { x: -320, y: 220 },  // Parallel to 15R/33L (southwest side)
                    { x: 220, y: -320 }
                ]
            },
            {
                id: 'C',  // Taxiway Charlie - parallel to runway, southwest side
                type: 'taxiway',
                points: [
                    { x: -350, y: 150 },   // Southwest end
                    { x: 350, y: -150 }    // Northeast end (parallel to runway 04L/22R)
                ]
            }
        ];
        this.showInfrastructure = true;  // Toggle for taxiway visibility

        this.showCollisionZone = false;
        this.collisionPoint = null;
        this.isCTAFMode = false;
        this.consensusRunway = null;

        // Zoom and scale (nautical miles)
        this.zoomLevel = 2; // 2 NM radius (tighter zoom for better airport detail)
        this.pixelsPerNM = 100; // Adjust based on zoom
        this.basePixelsPerNM = null; // Will be set in resize()

        // Colors (ATC radar style)
        this.colors = {
            background: '#0a0a0a',
            grid: 'rgba(16, 185, 129, 0.1)',
            gridMajor: 'rgba(16, 185, 129, 0.2)',
            runway: '#374151',
            runwayLine: '#ffffff',
            runwayText: '#10b981',
            safe: '#10b981',
            caution: '#f59e0b',
            danger: '#ef4444',
            collision: '#dc2626',
            trail: 'rgba(16, 185, 129, 0.3)'
        };

        // Airport center (runway intersection)
        this.centerX = 0;
        this.centerY = 0;

        this._initCanvas();
        this.render();
    }

    _initCanvas() {
        // Set canvas to fill container
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.ctx.scale(dpr, dpr);

        // Store logical dimensions
        this.width = rect.width;
        this.height = rect.height;

        // Center point
        this.centerX = this.width / 2;
        this.centerY = this.height / 2;

        // Calculate pixels per nautical mile based on canvas size
        this.pixelsPerNM = Math.min(this.width, this.height) / (this.zoomLevel * 2);

        // Set base scale if not already set (for position scaling)
        if (this.basePixelsPerNM === null) {
            this.basePixelsPerNM = this.pixelsPerNM;
        }
    }

    /**
     * Update aircraft positions
     * @param {Array} aircraft - Array of aircraft objects
     */
    updateAircraft(aircraft) {
        this.aircraft = aircraft;
        this.render();
    }

    /**
     * Show collision zone
     */
    setCollisionZone(show, point = null) {
        this.showCollisionZone = show;
        if (point) {
            this.collisionPoint = point;
        }
        this.render();
    }

    /**
     * Set CTAF mode
     */
    setCTAFMode(enabled, consensusRunway = null) {
        this.isCTAFMode = enabled;
        this.consensusRunway = consensusRunway;
        this.render();
    }

    /**
     * Set zoom level (in nautical miles)
     */
    setZoom(zoomLevel) {
        this.zoomLevel = zoomLevel;
        this.pixelsPerNM = Math.min(this.width, this.height) / (this.zoomLevel * 2);
        this.render();

        // Update zoom display
        const zoomDisplay = document.getElementById('zoom-level');
        if (zoomDisplay) {
            zoomDisplay.textContent = `${zoomLevel} NM`;
        }
    }

    /**
     * Get current scale factor relative to base scale
     * @returns {number} Scale factor
     * @private
     */
    _getScaleFactor() {
        if (!this.basePixelsPerNM) return 1;
        return this.pixelsPerNM / this.basePixelsPerNM;
    }

    /**
     * Main render function
     */
    render() {
        // Clear canvas
        this.ctx.fillStyle = this.colors.background;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Draw radar grid
        this._drawRadarGrid();

        // Draw range rings
        this._drawRangeRings();

        // Draw taxiways and airport infrastructure (before runways for proper Z-order)
        this._drawTaxiways();

        // Draw runways
        this._drawRunways();

        // Draw collision zone if active
        if (this.showCollisionZone) {
            this._drawCollisionZone();
        }

        // Draw CTAF indicator
        if (this.isCTAFMode) {
            this._drawCTAFIndicator();
        }

        // Draw aircraft with icons
        this.aircraft.forEach(ac => this._drawAircraft(ac));

        // Draw compass rose
        this._drawCompassRose();
    }

    /**
     * Draw radar grid (like ATC radar)
     * @private
     */
    _drawRadarGrid() {
        this.ctx.strokeStyle = this.colors.grid;
        this.ctx.lineWidth = 0.5;

        // Vertical lines
        const spacing = this.pixelsPerNM;
        for (let x = this.centerX % spacing; x < this.width; x += spacing) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }

        // Horizontal lines
        for (let y = this.centerY % spacing; y < this.height; y += spacing) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }

        // Center crosshairs
        this.ctx.strokeStyle = this.colors.gridMajor;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(this.centerX, 0);
        this.ctx.lineTo(this.centerX, this.height);
        this.ctx.moveTo(0, this.centerY);
        this.ctx.lineTo(this.width, this.centerY);
        this.ctx.stroke();
    }

    /**
     * Draw range rings
     * @private
     */
    _drawRangeRings() {
        this.ctx.strokeStyle = this.colors.gridMajor;
        this.ctx.lineWidth = 1;

        for (let i = 1; i <= this.zoomLevel; i++) {
            const radius = i * this.pixelsPerNM;
            this.ctx.beginPath();
            this.ctx.arc(this.centerX, this.centerY, radius, 0, Math.PI * 2);
            this.ctx.stroke();

            // Ring labels
            this.ctx.font = '10px Courier New';
            this.ctx.fillStyle = '#6b7280';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`${i} NM`, this.centerX, this.centerY - radius + 12);
        }
    }

    /**
     * Draw taxiways and airport infrastructure
     * @private
     */
    _drawTaxiways() {
        if (!this.showInfrastructure) return;

        this.ctx.save();

        const scale = this._getScaleFactor();

        this.taxiways.forEach(taxiway => {
            if (taxiway.type === 'taxiway') {
                // Draw taxiway centerline (gray dashed line)
                this.ctx.strokeStyle = '#6b7280';  // Medium gray
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([15, 10]);
                this.ctx.globalAlpha = 0.4;

                this.ctx.beginPath();
                this.ctx.moveTo(
                    this.centerX + taxiway.points[0].x * scale,
                    this.centerY + taxiway.points[0].y * scale
                );
                this.ctx.lineTo(
                    this.centerX + taxiway.points[1].x * scale,
                    this.centerY + taxiway.points[1].y * scale
                );
                this.ctx.stroke();

                // Taxiway identifier label
                const midX = (taxiway.points[0].x + taxiway.points[1].x) / 2 * scale;
                const midY = (taxiway.points[0].y + taxiway.points[1].y) / 2 * scale;

                this.ctx.setLineDash([]);  // Solid for text
                this.ctx.globalAlpha = 0.6;
                this.ctx.font = 'bold 11px Courier New';
                this.ctx.fillStyle = '#9ca3af';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';

                // Add small background for readability
                const textWidth = this.ctx.measureText(taxiway.id).width;
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
                this.ctx.fillRect(
                    this.centerX + midX - textWidth / 2 - 3,
                    this.centerY + midY - 7,
                    textWidth + 6,
                    14
                );

                this.ctx.fillStyle = '#9ca3af';
                this.ctx.fillText(
                    taxiway.id,
                    this.centerX + midX,
                    this.centerY + midY
                );

            } else if (taxiway.type === 'apron') {
                // Draw apron area (lighter gray filled circle)
                this.ctx.fillStyle = 'rgba(75, 85, 99, 0.12)';
                this.ctx.globalAlpha = 0.5;
                this.ctx.beginPath();
                this.ctx.arc(
                    this.centerX + taxiway.center.x,
                    this.centerY + taxiway.center.y,
                    taxiway.radius,
                    0,
                    Math.PI * 2
                );
                this.ctx.fill();

                // Apron outline
                this.ctx.strokeStyle = '#6b7280';
                this.ctx.lineWidth = 1;
                this.ctx.globalAlpha = 0.3;
                this.ctx.setLineDash([10, 5]);
                this.ctx.stroke();
            }
        });

        // Reset context state
        this.ctx.setLineDash([]);
        this.ctx.globalAlpha = 1;
        this.ctx.restore();
    }

    /**
     * Draw runways with realistic markings
     * @private
     */
    _drawRunways() {
        const runwayWidth = 150; // feet (wider for visibility)
        const runwayWidthPx = (runwayWidth / 6076) * this.pixelsPerNM;

        // Draw each runway at its proper angle
        this.runways.forEach(runway => {
            const runwayLengthNM = runway.length / 6076; // Convert feet to NM
            const runwayLengthPx = runwayLengthNM * this.pixelsPerNM;

            this._drawRunwayWithMarkings(
                this.centerX,
                this.centerY,
                runwayLengthPx,
                runwayWidthPx,
                runway.angle,
                runway.id,
                runway.opposite
            );
        });
    }

    /**
     * Draw a single runway with realistic markings at any angle
     * @param {number} centerX - Center X coordinate
     * @param {number} centerY - Center Y coordinate
     * @param {number} length - Runway length in pixels
     * @param {number} width - Runway width in pixels
     * @param {number} angle - Magnetic heading in degrees (0-360)
     * @param {string} label1 - Runway ID (e.g., "04L")
     * @param {string} label2 - Opposite end ID (e.g., "22R")
     * @private
     */
    _drawRunwayWithMarkings(centerX, centerY, length, width, angle, label1, label2) {
        this.ctx.save();

        // Translate to runway center
        this.ctx.translate(centerX, centerY);

        // Rotate to runway heading (convert to radians, adjust for canvas coordinate system)
        // Canvas: 0° = East, 90° = South
        // Aviation: 0° = North, 90° = East
        const angleRad = (angle - 90) * Math.PI / 180;
        this.ctx.rotate(angleRad);

        // Now we're in a rotated coordinate system centered on the runway
        // The runway extends from -length/2 to +length/2 along the X axis
        // and from -width/2 to +width/2 along the Y axis

        const halfLength = length / 2;
        const halfWidth = width / 2;

        // Main runway surface
        this.ctx.fillStyle = '#2d3748';
        this.ctx.fillRect(-halfLength, -halfWidth, length, width);

        // Runway outline
        this.ctx.strokeStyle = '#1a202c';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(-halfLength, -halfWidth, length, width);

        // Gray outer border (similar to real runway markings)
        this.ctx.strokeStyle = '#718096';  // Medium gray
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(-halfLength - 3, -halfWidth - 3, length + 6, width + 6);

        // Centerline dashes
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([20, 15]);
        this.ctx.beginPath();
        this.ctx.moveTo(-halfLength, 0);
        this.ctx.lineTo(halfLength, 0);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        // Threshold markings (white bars at runway ends)
        this.ctx.fillStyle = '#ffffff';
        const barWidth = width * 0.15;
        const barLength = 8;
        const barSpacing = width * 0.12;

        // Threshold at label1 end (left side)
        for (let i = -2; i <= 2; i++) {
            this.ctx.fillRect(-halfLength + 15, i * barSpacing, barLength, barWidth);
        }

        // Threshold at label2 end (right side)
        for (let i = -2; i <= 2; i++) {
            this.ctx.fillRect(halfLength - 15 - barLength, i * barSpacing, barLength, barWidth);
        }

        // Touchdown zone markings (aim point markers)
        const touchdownSize = 10;
        const touchdownPos = halfLength * 0.3; // 30% from threshold

        // Left touchdown zone
        for (let side = -1; side <= 1; side += 2) {
            this.ctx.fillRect(-touchdownPos - touchdownSize/2, side * halfWidth * 0.4, touchdownSize, touchdownSize);
            this.ctx.fillRect(touchdownPos - touchdownSize/2, side * halfWidth * 0.4, touchdownSize, touchdownSize);
        }

        // Runway numbers on the surface
        this.ctx.font = 'bold 18px Courier New';
        this.ctx.fillStyle = '#ffffff';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        // Label 1 (left end)
        this.ctx.fillText(label1, -halfLength + 50, 0);

        // Label 2 (right end) - needs rotation
        this.ctx.save();
        this.ctx.translate(halfLength - 50, 0);
        this.ctx.rotate(Math.PI); // Flip 180° so it reads correctly from that end
        this.ctx.fillText(label2, 0, 0);
        this.ctx.restore();

        // Restore the coordinate system for external labels
        this.ctx.restore();

        // Runway designation labels (outside runway) - draw in original coordinate system
        this.ctx.save();
        this.ctx.font = 'bold 14px Courier New';
        this.ctx.fillStyle = this.colors.runwayText;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        // Calculate positions for external labels
        const labelDist = length / 2 + 50;
        const labelAngle1 = (angle - 90) * Math.PI / 180;
        const labelAngle2 = (angle + 90) * Math.PI / 180;

        // Label 1 position
        const label1X = centerX + Math.cos(labelAngle1) * labelDist;
        const label1Y = centerY + Math.sin(labelAngle1) * labelDist;

        // Label 2 position
        const label2X = centerX + Math.cos(labelAngle2) * labelDist;
        const label2Y = centerY + Math.sin(labelAngle2) * labelDist;

        this.ctx.fillText(`RWY ${label1}`, label1X, label1Y);
        this.ctx.fillText(`RWY ${label2}`, label2X, label2Y);

        this.ctx.restore();
    }

    /**
     * Draw collision zone
     * @private
     */
    _drawCollisionZone() {
        const radius = 1.0 * this.pixelsPerNM; // 1.0 NM collision zone
        const scale = this._getScaleFactor();
        const x = this.collisionPoint ? this.centerX + this.collisionPoint.x * scale : this.centerX;
        const y = this.collisionPoint ? this.centerY + this.collisionPoint.y * scale : this.centerY;

        const time = Date.now() / 500;
        const pulse = Math.sin(time) * 0.3 + 0.7;

        this.ctx.strokeStyle = this.colors.collision;
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([10, 5]);
        this.ctx.globalAlpha = pulse;
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.fillStyle = `rgba(220, 38, 38, ${0.1 * pulse})`;
        this.ctx.fill();
        this.ctx.globalAlpha = 1;

        this.ctx.font = 'bold 12px Courier New';
        this.ctx.fillStyle = this.colors.collision;
        this.ctx.textAlign = 'center';
        this.ctx.fillText('COLLISION ZONE', x, y);
    }

    /**
     * Draw CTAF indicator
     * @private
     */
    _drawCTAFIndicator() {
        const x = this.width - 100;
        const y = 30;

        this.ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
        this.ctx.strokeStyle = this.colors.safe;
        this.ctx.lineWidth = 2;
        this.ctx.fillRect(x - 60, y - 12, 120, 24);
        this.ctx.strokeRect(x - 60, y - 12, 120, 24);

        this.ctx.font = 'bold 11px Courier New';
        this.ctx.fillStyle = this.colors.safe;
        this.ctx.textAlign = 'center';
        this.ctx.fillText('CTAF MODE', x, y + 4);
    }

    /**
     * Draw individual aircraft with airplane icon
     * @private
     */
    _drawAircraft(aircraft) {
        const { position, callsign, heading, status, distance, eta, runway, speed, altitude, type } = aircraft;

        // Convert position to canvas coordinates with scaling
        const scale = this._getScaleFactor();
        const x = this.centerX + position.x * scale;
        const y = this.centerY + position.y * scale;

        // Get color based on status
        const color = this.colors[status] || this.colors.safe;

        // Draw airplane icon (triangle pointing in heading direction)
        this.ctx.save();
        this.ctx.translate(x, y);
        // Convert aviation heading to canvas rotation
        // Aviation: 0° = North (up), measured clockwise from North
        // Canvas: Y-axis points DOWN, X-axis points RIGHT
        // Canvas rotation: angle measured clockwise from +X (east)
        // Aircraft is drawn with nose at (0, -Y), pointing UP in unrotated state
        //
        // Aviation to Canvas mapping:
        // Aviation 0° (N/up) → need nose to point up → canvas angle -90° (or 270°)
        // Aviation 90° (E/right) → need nose to point right → canvas angle 0°
        // Aviation 180° (S/down) → need nose to point down → canvas angle 90°
        // Aviation 270° (W/left) → need nose to point left → canvas angle 180°
        //
        // The formula aviation - 90° works for angles, but let me verify with 220°:
        // Aviation 220° → canvas 130° → this should point down-right, but we want down-left!
        //
        // Let me try: 90 - heading (counter-clockwise from East instead)
        const headingRad = ((90 - heading) * Math.PI) / 180;
        this.ctx.rotate(headingRad);

        // Aircraft icon (realistic top-down airplane view)
        const size = 22;  // Larger for detailed airplane
        this.ctx.fillStyle = color;
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2.5;

        // Draw airplane body (fuselage)
        this.ctx.beginPath();

        // Nose cone
        this.ctx.moveTo(0, -size * 0.9);

        // Right side of fuselage
        this.ctx.lineTo(size * 0.15, -size * 0.7);  // Nose to cockpit
        this.ctx.lineTo(size * 0.15, size * 0.3);   // Cockpit to tail

        // Right tail/stabilizer
        this.ctx.lineTo(size * 0.35, size * 0.5);   // Tail wing tip
        this.ctx.lineTo(size * 0.15, size * 0.6);   // Back to fuselage
        this.ctx.lineTo(size * 0.12, size * 0.85);  // Vertical stabilizer
        this.ctx.lineTo(0, size * 0.9);              // Tail end center
        this.ctx.lineTo(-size * 0.12, size * 0.85); // Other side vertical stabilizer
        this.ctx.lineTo(-size * 0.15, size * 0.6);  // Back to fuselage

        // Left tail/stabilizer
        this.ctx.lineTo(-size * 0.35, size * 0.5);  // Tail wing tip
        this.ctx.lineTo(-size * 0.15, size * 0.3);  // Back to fuselage

        // Left side of fuselage
        this.ctx.lineTo(-size * 0.15, -size * 0.7); // Tail to cockpit

        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // Draw wings (separate path for better definition)
        this.ctx.beginPath();

        // Right wing
        this.ctx.moveTo(size * 0.15, -size * 0.2);  // Wing root (fuselage)
        this.ctx.lineTo(size * 0.95, -size * 0.05); // Wing tip
        this.ctx.lineTo(size * 0.9, size * 0.1);    // Trailing edge tip
        this.ctx.lineTo(size * 0.15, 0);            // Trailing edge root
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.beginPath();
        // Left wing
        this.ctx.moveTo(-size * 0.15, -size * 0.2); // Wing root (fuselage)
        this.ctx.lineTo(-size * 0.95, -size * 0.05);// Wing tip
        this.ctx.lineTo(-size * 0.9, size * 0.1);   // Trailing edge tip
        this.ctx.lineTo(-size * 0.15, 0);           // Trailing edge root
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // Glow effect
        this.ctx.shadowColor = color;
        this.ctx.shadowBlur = status === 'danger' ? 15 : 10;
        this.ctx.globalAlpha = 0.6;
        this.ctx.fill();
        this.ctx.globalAlpha = 1;
        this.ctx.shadowBlur = 0;

        this.ctx.restore();

        // Data tag (multi-line professional ATC-style display)
        const tagX = x + 25;  // Increased offset for larger airplane icon
        const tagY = y - 15;
        const lineHeight = 13;  // Spacing between lines

        // Semi-transparent background for readability
        this.ctx.shadowBlur = 0;
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        const tagWidth = 110;
        const tagHeight = 60;
        this.ctx.fillRect(tagX - 3, tagY - 12, tagWidth, tagHeight);

        // Add text shadow for visibility
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        this.ctx.shadowBlur = 4;
        this.ctx.textAlign = 'left';

        // Line 1: Callsign (bold, larger, color-coded)
        this.ctx.font = 'bold 12px Courier New';
        this.ctx.fillStyle = color;
        this.ctx.fillText(callsign, tagX, tagY);

        // Line 2: Aircraft type and speed
        this.ctx.font = '10px Courier New';
        this.ctx.fillStyle = '#e5e7eb';  // Light gray
        const line2 = `${type || 'UNKN'} ${speed !== undefined ? speed + 'kt' : '---'}`;
        this.ctx.fillText(line2, tagX, tagY + lineHeight);

        // Line 3: Altitude
        this.ctx.fillStyle = '#d1d5db';  // Slightly darker gray
        const altitudeText = altitude !== undefined ?
            `${altitude.toLocaleString()}ft` : '---';
        this.ctx.fillText(altitudeText, tagX, tagY + lineHeight * 2);

        // Line 4: Distance, Runway, ETA
        this.ctx.font = '9px Courier New';
        this.ctx.fillStyle = '#9ca3af';  // Standard gray
        this.ctx.fillText(`${distance.toFixed(1)}NM RWY${runway} ${eta}s`, tagX, tagY + lineHeight * 3);

        this.ctx.shadowBlur = 0;

        // Draw velocity vector (projected path) - professional ATC-style
        if (distance > 0.05 || (speed && speed > 10)) {  // Show for moving or approaching aircraft
            // Vector length scales with speed: faster aircraft have longer vectors
            // Typical speeds: 60-90 kts (slow GA), 130-160 kts (approach speed), 250+ kts (cruise)
            const baseLength = speed && speed > 10 ? speed * 0.8 : distance * 35;
            const vectorLength = Math.min(baseLength, 200);  // Max 200px

            // Calculate nose position (aircraft nose is at (0, -size * 0.9) in rotated coords)
            // In rotated space: nose at (0, -size*0.9), which is "up" in the aircraft's frame
            // We need to transform this to canvas coordinates
            const noseOffsetInRotatedSpace = -size * 0.9;  // Negative Y in rotated space
            const vectorHeadingRad = ((90 - heading) * Math.PI) / 180;

            // Transform rotated coordinates (0, -size*0.9) to canvas coordinates
            // After rotation by headingRad, point (0, y) becomes:
            // x' = 0 * cos(θ) - y * sin(θ) = -y * sin(θ)
            // y' = 0 * sin(θ) + y * cos(θ) = y * cos(θ)
            const noseX = x - noseOffsetInRotatedSpace * Math.sin(vectorHeadingRad);
            const noseY = y + noseOffsetInRotatedSpace * Math.cos(vectorHeadingRad);

            // End point of velocity vector - extends from nose in same direction
            // The nose direction is the same as the offset direction
            const endX = noseX - noseOffsetInRotatedSpace * Math.sin(vectorHeadingRad) * (vectorLength / (size * 0.9));
            const endY = noseY + noseOffsetInRotatedSpace * Math.cos(vectorHeadingRad) * (vectorLength / (size * 0.9));

            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 3;  // Thicker (was 2.5)

            // Solid line for moving aircraft, dashed for slow/stationary
            const isMoving = speed && speed > 30;
            if (!isMoving) {
                this.ctx.setLineDash([10, 8]);  // Dashed for slow aircraft
            }

            this.ctx.globalAlpha = 0.85;  // Slightly more opaque
            this.ctx.beginPath();
            this.ctx.moveTo(noseX, noseY);
            this.ctx.lineTo(endX, endY);
            this.ctx.stroke();

            // Reset
            this.ctx.setLineDash([]);
            this.ctx.globalAlpha = 1;
        }

        // Pulsing ring for danger status
        if (status === 'danger') {
            const time = Date.now() / 300;
            const pulse = Math.sin(time) * 0.4 + 0.6;
            this.ctx.globalAlpha = pulse;
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(x, y, 20, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.globalAlpha = 1;
        }
    }

    /**
     * Draw compass rose
     * @private
     */
    _drawCompassRose() {
        const x = 60;
        const y = 60;
        const radius = 35;

        // Outer circle
        this.ctx.strokeStyle = this.colors.gridMajor;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.stroke();

        // Cardinal directions
        this.ctx.font = 'bold 12px Courier New';
        this.ctx.fillStyle = '#10b981';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        this.ctx.fillText('N', x, y - radius - 12);
        this.ctx.fillText('E', x + radius + 12, y);
        this.ctx.fillText('S', x, y + radius + 12);
        this.ctx.fillText('W', x - radius - 12, y);

        // North indicator
        this.ctx.fillStyle = this.colors.safe;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - radius + 5);
        this.ctx.lineTo(x - 5, y - radius + 15);
        this.ctx.lineTo(x + 5, y - radius + 15);
        this.ctx.closePath();
        this.ctx.fill();
    }

    /**
     * Resize canvas
     */
    resize() {
        this._initCanvas();
        this.render();
    }
}
