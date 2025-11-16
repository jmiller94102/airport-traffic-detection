"""
Avionics API
Simple Flask API to serve parsed avionics data
"""

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
import os
import sys
import json

# Add parent directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../..'))

from src.core.avionics_parser import AvionicsParser, analyze_flight_file

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend

# Path to avionics data
AVIONICS_DATA_DIR = os.path.join(os.path.dirname(__file__), '../../aviontics/data')


@app.route('/api/flights', methods=['GET'])
def list_flights():
    """List available flight data files"""
    flights = []

    if os.path.exists(AVIONICS_DATA_DIR):
        for filename in os.listdir(AVIONICS_DATA_DIR):
            if filename.endswith('.csv'):
                filepath = os.path.join(AVIONICS_DATA_DIR, filename)
                flights.append({
                    'filename': filename,
                    'path': filepath
                })

    return jsonify({'flights': flights})


@app.route('/api/flight/<filename>', methods=['GET'])
def get_flight_data(filename):
    """Get parsed flight data"""
    filepath = os.path.join(AVIONICS_DATA_DIR, filename)

    if not os.path.exists(filepath):
        return jsonify({'error': 'Flight file not found'}), 404

    try:
        parser = AvionicsParser(filepath)
        parser.parse()
        events = parser.detect_events()
        stats = parser.get_statistics()
        gps_track = parser.get_gps_track()

        # Convert to JSON-serializable format
        track_data = [
            {
                'timestamp': p.timestamp,
                'latitude': p.latitude,
                'longitude': p.longitude,
                'altitude': p.altitude,
                'ground_speed': p.ground_speed,
                'vertical_speed': p.vertical_speed,
                'heading': p.heading,
                'track': p.track,
                'indicated_airspeed': p.indicated_airspeed
            }
            for p in gps_track
        ]

        events_data = [
            {
                'type': e.event_type,
                'time': e.timestamp,
                'description': e.description,
                'metadata': e.metadata
            }
            for e in events
        ]

        return jsonify({
            'filename': filename,
            'statistics': stats,
            'track': track_data,
            'events': events_data
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/flight/<filename>/analysis', methods=['GET'])
def get_flight_analysis(filename):
    """Get quick flight analysis"""
    filepath = os.path.join(AVIONICS_DATA_DIR, filename)

    if not os.path.exists(filepath):
        return jsonify({'error': 'Flight file not found'}), 404

    try:
        analysis = analyze_flight_file(filepath)
        return jsonify(analysis)

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/flight/<filename>/transcription', methods=['GET'])
def get_flight_transcription(filename):
    """Get audio transcription for flight"""
    # Map CSV filename to transcription filename
    base_name = filename.replace('.csv', '')
    transcription_path = os.path.join(AVIONICS_DATA_DIR, f'transcription_{base_name.split("_")[-1]}.json')

    if not os.path.exists(transcription_path):
        return jsonify({'error': 'Transcription not found', 'path': transcription_path}), 404

    try:
        with open(transcription_path, 'r') as f:
            transcription_data = json.load(f)

        return jsonify(transcription_data)

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/')
def index():
    """Serve API info"""
    return jsonify({
        'name': 'Aviation Safety Monitor - Avionics API',
        'version': '1.0',
        'endpoints': [
            '/api/flights - List available flights',
            '/api/flight/<filename> - Get full flight data',
            '/api/flight/<filename>/analysis - Get flight analysis'
        ]
    })


if __name__ == '__main__':
    print("=" * 60)
    print("Aviation Safety Monitor - Avionics API")
    print("=" * 60)
    print(f"Data directory: {AVIONICS_DATA_DIR}")
    print("API running on http://localhost:5001")
    print("=" * 60)

    app.run(debug=True, port=5001)
