/**
 * WebSocket Client for Aviation Safety Monitor
 * Handles real-time communication with FastAPI backend
 */

class WebSocketClient {
    constructor() {
        this.ws = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 3000;
        this.isConnecting = false;
        this.currentAirport = 'KBOS';
        this.callbacks = {
            onConnect: [],
            onDisconnect: [],
            onAlert: [],
            onStateUpdate: [],
            onTransmissionProcessed: [],
            onError: []
        };
    }

    /**
     * Connect to WebSocket server
     * @param {string} airportCode - Airport code to subscribe to
     * @param {string} host - WebSocket host (default: localhost:8000)
     */
    connect(airportCode = 'KBOS', host = 'ws://localhost:8000') {
        if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
            console.log('Already connected or connecting');
            return;
        }

        this.isConnecting = true;
        this.currentAirport = airportCode;
        const wsUrl = `${host}/ws/${airportCode}`;

        console.log(`Connecting to WebSocket: ${wsUrl}`);

        try {
            this.ws = new WebSocket(wsUrl);

            this.ws.onopen = () => {
                console.log('WebSocket connected');
                this.isConnecting = false;
                this.reconnectAttempts = 0;
                this._trigger('onConnect', { airport: airportCode });

                // Subscribe to airport
                this.send({
                    type: 'subscribe_airport',
                    airport_code: airportCode
                });
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this._handleMessage(data);
                } catch (error) {
                    console.error('Error parsing message:', error, event.data);
                }
            };

            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this._trigger('onError', { error: error.message || 'Connection error' });
            };

            this.ws.onclose = (event) => {
                console.log('WebSocket closed:', event.code, event.reason);
                this.isConnecting = false;
                this._trigger('onDisconnect', { code: event.code, reason: event.reason });

                // Attempt to reconnect
                if (this.reconnectAttempts < this.maxReconnectAttempts) {
                    this.reconnectAttempts++;
                    console.log(`Reconnecting in ${this.reconnectDelay / 1000}s (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
                    setTimeout(() => this.connect(airportCode, host), this.reconnectDelay);
                } else {
                    console.error('Max reconnection attempts reached');
                }
            };
        } catch (error) {
            console.error('Failed to create WebSocket:', error);
            this.isConnecting = false;
            this._trigger('onError', { error: error.message });
        }
    }

    /**
     * Disconnect from WebSocket server
     */
    disconnect() {
        if (this.ws) {
            this.reconnectAttempts = this.maxReconnectAttempts; // Prevent reconnection
            this.ws.close(1000, 'User disconnected');
            this.ws = null;
        }
    }

    /**
     * Send a message to the server
     * @param {Object} message - Message object to send
     */
    send(message) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
            return true;
        } else {
            console.error('WebSocket is not connected');
            return false;
        }
    }

    /**
     * Submit a transmission for analysis
     * @param {Object} transmission - Transmission object
     */
    submitTransmission(transmission) {
        return this.send({
            type: 'submit_transmission',
            transmission: transmission
        });
    }

    /**
     * Handle incoming messages from server
     * @private
     */
    _handleMessage(data) {
        console.log('Received message:', data);

        switch (data.type) {
            case 'alert':
                this._trigger('onAlert', data.alert);
                break;

            case 'state_update':
                this._trigger('onStateUpdate', data.state);
                break;

            case 'transmission_processed':
                this._trigger('onTransmissionProcessed', {
                    transmission_id: data.transmission_id,
                    risk_score: data.risk_score
                });
                break;

            case 'error':
                console.error('Server error:', data.error);
                this._trigger('onError', { error: data.error });
                break;

            default:
                console.warn('Unknown message type:', data.type);
        }
    }

    /**
     * Register a callback for an event
     * @param {string} event - Event name (onConnect, onDisconnect, etc.)
     * @param {Function} callback - Callback function
     */
    on(event, callback) {
        if (this.callbacks[event]) {
            this.callbacks[event].push(callback);
        } else {
            console.warn(`Unknown event: ${event}`);
        }
    }

    /**
     * Trigger callbacks for an event
     * @private
     */
    _trigger(event, data) {
        if (this.callbacks[event]) {
            this.callbacks[event].forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in ${event} callback:`, error);
                }
            });
        }
    }

    /**
     * Check if WebSocket is connected
     * @returns {boolean}
     */
    isConnected() {
        return this.ws && this.ws.readyState === WebSocket.OPEN;
    }

    /**
     * Get connection state
     * @returns {string}
     */
    getState() {
        if (!this.ws) return 'DISCONNECTED';
        switch (this.ws.readyState) {
            case WebSocket.CONNECTING: return 'CONNECTING';
            case WebSocket.OPEN: return 'CONNECTED';
            case WebSocket.CLOSING: return 'CLOSING';
            case WebSocket.CLOSED: return 'DISCONNECTED';
            default: return 'UNKNOWN';
        }
    }
}

// Export singleton instance
const wsClient = new WebSocketClient();
