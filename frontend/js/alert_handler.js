/**
 * Alert Handler
 * Manages alert display, sounds, and filtering
 */

class AlertHandler {
    constructor() {
        this.alerts = [];
        this.alertLog = document.getElementById('alert-log');
        this.alertSound = document.getElementById('alert-sound');
        this.emergencyBanner = document.getElementById('emergency-banner');
        this.emergencyMessage = document.getElementById('emergency-message');
        this.emergencyAction = document.getElementById('emergency-action');
        this.activeAlertCount = document.getElementById('active-alerts');
        this.currentFilter = 'all';

        // Alert severity configuration
        this.severityConfig = {
            INFO: {
                color: '#3b82f6',
                icon: 'ℹ️',
                playSound: false
            },
            WARNING: {
                color: '#f59e0b',
                icon: '⚠️',
                playSound: false
            },
            CRITICAL: {
                color: '#ef4444',
                icon: '🚨',
                playSound: true
            },
            CATASTROPHIC: {
                color: '#dc2626',
                icon: '💀',
                playSound: true
            }
        };

        this._initFilterButtons();
    }

    /**
     * Initialize filter buttons
     * @private
     */
    _initFilterButtons() {
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentFilter = btn.dataset.filter;
                this._renderAlerts();
            });
        });
    }

    /**
     * Add a new alert
     * @param {Object} alert - Alert object from backend
     */
    addAlert(alert) {
        // Add timestamp if not present
        if (!alert.timestamp) {
            alert.timestamp = new Date().toISOString();
        }

        // Add to alerts array
        this.alerts.unshift(alert);

        // Limit to last 50 alerts
        if (this.alerts.length > 50) {
            this.alerts = this.alerts.slice(0, 50);
        }

        // Update alert count
        this._updateAlertCount();

        // Play sound if configured
        if (this.severityConfig[alert.severity]?.playSound) {
            this._playAlertSound();
        }

        // Show emergency banner for catastrophic alerts
        if (alert.severity === 'CATASTROPHIC') {
            this._showEmergencyBanner(alert);
        }

        // Render alerts
        this._renderAlerts();

        // Log to console
        console.log('Alert added:', alert);
    }

    /**
     * Clear all alerts
     */
    clearAlerts() {
        this.alerts = [];
        this._hideEmergencyBanner();
        this._updateAlertCount();
        this._renderAlerts();
    }

    /**
     * Acknowledge an alert
     * @param {string} alertId - Alert ID to acknowledge
     */
    acknowledgeAlert(alertId) {
        const alert = this.alerts.find(a => a.id === alertId);
        if (alert) {
            alert.acknowledged = true;
            this._renderAlerts();

            // Remove emergency banner if this was the catastrophic alert
            if (alert.severity === 'CATASTROPHIC') {
                this._hideEmergencyBanner();
            }
        }
    }

    /**
     * Render alerts to the DOM
     * @private
     */
    _renderAlerts() {
        // Filter alerts
        const filteredAlerts = this.currentFilter === 'all'
            ? this.alerts
            : this.alerts.filter(a => a.severity === this.currentFilter);

        // Clear existing content
        this.alertLog.innerHTML = '';

        if (filteredAlerts.length === 0) {
            this.alertLog.innerHTML = '<div class="no-data">No alerts</div>';
            return;
        }

        // Render each alert
        filteredAlerts.forEach(alert => {
            const alertElement = this._createAlertElement(alert);
            this.alertLog.appendChild(alertElement);
        });
    }

    /**
     * Create alert DOM element
     * @private
     */
    _createAlertElement(alert) {
        const div = document.createElement('div');
        div.className = `alert-item ${alert.severity}`;
        div.dataset.alertId = alert.id;

        const config = this.severityConfig[alert.severity];
        const timestamp = new Date(alert.timestamp);

        div.innerHTML = `
            <div class="alert-header">
                <span class="alert-severity" style="color: ${config.color}">
                    ${config.icon} ${alert.severity}
                </span>
                <span class="alert-time">${timestamp.toLocaleTimeString()}</span>
            </div>
            <div class="alert-message">${alert.message || alert.description || 'No description'}</div>
            ${alert.affected_aircraft && alert.affected_aircraft.length > 0 ? `
                <div class="alert-details">
                    Aircraft: ${alert.affected_aircraft.join(', ')}
                </div>
            ` : ''}
            ${alert.pattern_type ? `
                <div class="alert-details">
                    Pattern: ${alert.pattern_type.replace(/_/g, ' ')}
                </div>
            ` : ''}
            ${alert.risk_score !== undefined ? `
                <div class="alert-details">
                    Risk Score: ${alert.risk_score}/100 | Confidence: ${(alert.confidence * 100).toFixed(0)}%
                </div>
            ` : ''}
            ${alert.recommended_actions && alert.recommended_actions.length > 0 ? `
                <div class="alert-actions" style="border-left-color: ${config.color}">
                    <div class="alert-actions-title">RECOMMENDED ACTIONS:</div>
                    ${alert.recommended_actions.map(action =>
                        `<div class="alert-action-item">→ ${action}</div>`
                    ).join('')}
                </div>
            ` : ''}
            ${!alert.acknowledged ? `
                <button class="btn btn-secondary" style="margin-top: 10px; padding: 6px 12px; font-size: 11px;" onclick="alertHandler.acknowledgeAlert('${alert.id}')">
                    ACKNOWLEDGE
                </button>
            ` : '<div style="color: #10b981; font-size: 11px; margin-top: 10px;">✓ ACKNOWLEDGED</div>'}
        `;

        return div;
    }

    /**
     * Show emergency banner
     * @private
     */
    _showEmergencyBanner(alert) {
        this.emergencyMessage.textContent = alert.message || alert.description || 'CATASTROPHIC ALERT';

        if (alert.recommended_actions && alert.recommended_actions.length > 0) {
            this.emergencyAction.textContent = alert.recommended_actions[0];
        } else {
            this.emergencyAction.textContent = 'IMMEDIATE ACTION REQUIRED';
        }

        this.emergencyBanner.classList.remove('hidden');
        document.body.classList.add('emergency-active');  // Push top-bar down
        document.getElementById('main-container').classList.add('with-emergency');
    }

    /**
     * Hide emergency banner
     * @private
     */
    _hideEmergencyBanner() {
        this.emergencyBanner.classList.add('hidden');
        document.body.classList.remove('emergency-active');  // Remove top-bar push
        document.getElementById('main-container').classList.remove('with-emergency');
    }

    /**
     * Play alert sound
     * @private
     */
    _playAlertSound() {
        // Try to play the alert sound
        // Note: Browser may block autoplay, need user interaction first
        if (this.alertSound) {
            this.alertSound.play().catch(err => {
                console.warn('Could not play alert sound:', err);
                // Fallback to system beep
                this._systemBeep();
            });
        } else {
            this._systemBeep();
        }
    }

    /**
     * System beep fallback
     * @private
     */
    _systemBeep() {
        // Create a short beep using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = 880; // A5 note
            oscillator.type = 'sine';

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (err) {
            console.warn('Could not create beep:', err);
        }
    }

    /**
     * Update alert count display
     * @private
     */
    _updateAlertCount() {
        const unacknowledgedCount = this.alerts.filter(a => !a.acknowledged && !a.resolved).length;
        this.activeAlertCount.textContent = unacknowledgedCount;

        if (unacknowledgedCount > 0) {
            this.activeAlertCount.style.color = '#ef4444';
            this.activeAlertCount.style.background = 'rgba(239, 68, 68, 0.1)';
            this.activeAlertCount.style.borderColor = 'rgba(239, 68, 68, 0.3)';
        } else {
            this.activeAlertCount.style.color = '#10b981';
            this.activeAlertCount.style.background = 'rgba(16, 185, 129, 0.1)';
            this.activeAlertCount.style.borderColor = 'rgba(16, 185, 129, 0.3)';
        }
    }

    /**
     * Get active alerts
     * @returns {Array}
     */
    getActiveAlerts() {
        return this.alerts.filter(a => !a.acknowledged && !a.resolved);
    }

    /**
     * Get alert by ID
     * @param {string} alertId
     * @returns {Object|null}
     */
    getAlert(alertId) {
        return this.alerts.find(a => a.id === alertId) || null;
    }
}

// Export singleton instance
const alertHandler = new AlertHandler();
