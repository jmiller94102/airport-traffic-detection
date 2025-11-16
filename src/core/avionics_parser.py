"""
Avionics Data Parser
Parses Garmin avionics CSV logs to extract flight data and detect events
"""

import csv
import math
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime


@dataclass
class FlightPoint:
    """Single data point from avionics log"""
    timestamp: str
    latitude: Optional[float]
    longitude: Optional[float]
    altitude: Optional[float]  # feet indicated
    ground_speed: Optional[float]  # knots
    vertical_speed: Optional[float]  # feet per minute
    heading: Optional[float]  # degrees magnetic
    track: Optional[float]  # degrees true
    indicated_airspeed: Optional[float]  # knots


@dataclass
class FlightEvent:
    """Detected flight event"""
    event_type: str  # 'takeoff', 'landing', 'turn', 'climb', 'descent'
    timestamp: str
    description: str
    metadata: Dict


class AvionicsParser:
    """Parser for Garmin avionics CSV data"""

    def __init__(self, filepath: str):
        self.filepath = filepath
        self.data: List[FlightPoint] = []
        self.events: List[FlightEvent] = []

    def parse(self) -> List[FlightPoint]:
        """Parse CSV file and return flight data points"""
        with open(self.filepath, 'r') as f:
            # Skip comment lines and collect data lines
            lines = []
            for line in f:
                if not line.startswith('#'):
                    lines.append(line)

            if not lines:
                return self.data

            # CSV has extra spaces in headers, use skipinitialspace
            reader = csv.DictReader(lines, skipinitialspace=True)

            for row in reader:
                # Skip rows without date
                date_val = row.get('Lcl Date', '').strip()
                if not date_val or len(date_val) < 8:
                    continue

                try:
                    point = FlightPoint(
                        timestamp=f"{date_val} {row.get('Lcl Time', '').strip()}",
                        latitude=self._safe_float(row.get('Latitude', '')),
                        longitude=self._safe_float(row.get('Longitude', '')),
                        altitude=self._safe_float(row.get('AltInd', '')),
                        ground_speed=self._safe_float(row.get('GndSpd', '')),
                        vertical_speed=self._safe_float(row.get('VSpd', '')),
                        heading=self._safe_float(row.get('HDG', '')),
                        track=self._safe_float(row.get('TRK', '')),
                        indicated_airspeed=self._safe_float(row.get('IAS', ''))
                    )
                    self.data.append(point)
                except Exception as e:
                    # Skip malformed rows
                    continue

        return self.data

    def _safe_float(self, value: str) -> Optional[float]:
        """Safely convert string to float, return None if invalid"""
        try:
            val = value.strip()
            if not val:
                return None
            return float(val)
        except ValueError:
            return None

    def detect_events(self) -> List[FlightEvent]:
        """Detect flight events from parsed data"""
        if not self.data:
            self.parse()

        self.events = []

        # Detect takeoff
        self._detect_takeoff()

        # Detect landing
        self._detect_landing()

        # Detect significant turns
        self._detect_turns()

        # Detect climb/descent phases
        self._detect_climb_descent()

        return self.events

    def _detect_takeoff(self):
        """Detect takeoff event"""
        for i in range(1, min(len(self.data), 500)):
            prev = self.data[i-1]
            curr = self.data[i]

            if (prev.ground_speed is not None and curr.ground_speed is not None and
                curr.vertical_speed is not None):

                # Takeoff: speed increases from <25kt to >45kt with positive climb
                if prev.ground_speed < 25 and curr.ground_speed > 45 and curr.vertical_speed > 300:
                    self.events.append(FlightEvent(
                        event_type='takeoff',
                        timestamp=curr.timestamp,
                        description=f"Takeoff detected - {curr.ground_speed:.0f} kt, {curr.vertical_speed:.0f} fpm climb",
                        metadata={
                            'ground_speed': curr.ground_speed,
                            'vertical_speed': curr.vertical_speed,
                            'heading': curr.heading
                        }
                    ))
                    break

    def _detect_landing(self):
        """Detect landing event"""
        # Look for sustained descent followed by low speed on ground
        for i in range(len(self.data) - 100, len(self.data)):
            if i < 1:
                continue

            curr = self.data[i]
            prev = self.data[i-1]

            if (curr.ground_speed is not None and prev.ground_speed is not None and
                curr.vertical_speed is not None):

                # Landing: transition from descent to low groundspeed
                if (prev.ground_speed > 40 and curr.ground_speed < 25 and
                    prev.vertical_speed is not None and prev.vertical_speed < -200):

                    self.events.append(FlightEvent(
                        event_type='landing',
                        timestamp=curr.timestamp,
                        description=f"Landing detected - {prev.vertical_speed:.0f} fpm descent",
                        metadata={
                            'final_descent_rate': prev.vertical_speed,
                            'ground_speed': curr.ground_speed,
                            'heading': curr.heading
                        }
                    ))
                    break

    def _detect_turns(self, threshold: float = 40.0):
        """Detect significant heading changes"""
        gps_data = [p for p in self.data if p.latitude is not None and p.heading is not None]

        for i in range(1, len(gps_data)):
            prev = gps_data[i-1]
            curr = gps_data[i]

            if prev.heading is None or curr.heading is None:
                continue

            # Calculate heading change (handle 360-degree wraparound)
            hdg_diff = abs(curr.heading - prev.heading)
            if hdg_diff > 180:
                hdg_diff = 360 - hdg_diff

            if hdg_diff > threshold:
                direction = "right" if (curr.heading - prev.heading) % 360 < 180 else "left"

                self.events.append(FlightEvent(
                    event_type='turn',
                    timestamp=curr.timestamp,
                    description=f"{hdg_diff:.0f}° turn {direction} to heading {curr.heading:.0f}°",
                    metadata={
                        'heading_change': hdg_diff,
                        'new_heading': curr.heading,
                        'direction': direction
                    }
                ))

    def _detect_climb_descent(self):
        """Detect sustained climb and descent phases"""
        climb_threshold = 500  # fpm
        descent_threshold = -500  # fpm

        in_climb = False
        in_descent = False
        climb_start = None
        descent_start = None

        for point in self.data:
            if point.vertical_speed is None:
                continue

            # Detect climb start
            if not in_climb and point.vertical_speed > climb_threshold:
                in_climb = True
                climb_start = point

            # Detect climb end
            elif in_climb and point.vertical_speed < climb_threshold / 2:
                if climb_start:
                    self.events.append(FlightEvent(
                        event_type='climb',
                        timestamp=climb_start.timestamp,
                        description=f"Climb phase started - {point.vertical_speed:.0f} fpm",
                        metadata={
                            'vertical_speed': climb_start.vertical_speed,
                            'altitude': climb_start.altitude
                        }
                    ))
                in_climb = False
                climb_start = None

            # Detect descent start
            if not in_descent and point.vertical_speed < descent_threshold:
                in_descent = True
                descent_start = point

            # Detect descent end
            elif in_descent and point.vertical_speed > descent_threshold / 2:
                if descent_start:
                    self.events.append(FlightEvent(
                        event_type='descent',
                        timestamp=descent_start.timestamp,
                        description=f"Descent phase started - {descent_start.vertical_speed:.0f} fpm",
                        metadata={
                            'vertical_speed': descent_start.vertical_speed,
                            'altitude': descent_start.altitude
                        }
                    ))
                in_descent = False
                descent_start = None

    def get_gps_track(self) -> List[FlightPoint]:
        """Get only data points with valid GPS coordinates"""
        return [p for p in self.data if p.latitude is not None and p.longitude is not None]

    def get_bounds(self) -> Optional[Tuple[float, float, float, float]]:
        """Get bounding box of flight track (min_lat, max_lat, min_lon, max_lon)"""
        gps_data = self.get_gps_track()
        if not gps_data:
            return None

        lats = [p.latitude for p in gps_data]
        lons = [p.longitude for p in gps_data]

        return (min(lats), max(lats), min(lons), max(lons))

    def get_statistics(self) -> Dict:
        """Get flight statistics"""
        if not self.data:
            return {}

        gps_data = self.get_gps_track()

        # Max values
        max_alt = max((p.altitude for p in self.data if p.altitude is not None), default=None)
        max_spd = max((p.ground_speed for p in self.data if p.ground_speed is not None), default=None)

        # GPS coverage
        gps_coverage = len(gps_data) / len(self.data) * 100 if self.data else 0

        stats = {
            'total_points': len(self.data),
            'gps_points': len(gps_data),
            'gps_coverage_percent': gps_coverage,
            'max_altitude': max_alt,
            'max_ground_speed': max_spd,
            'duration_seconds': len(self.data),  # Assuming 1Hz sampling
            'events_detected': len(self.events)
        }

        # Add bounds if GPS available
        bounds = self.get_bounds()
        if bounds:
            stats['bounds'] = {
                'min_lat': bounds[0],
                'max_lat': bounds[1],
                'min_lon': bounds[2],
                'max_lon': bounds[3]
            }

        return stats


def analyze_flight_file(filepath: str) -> Dict:
    """Quick analysis of a flight file"""
    parser = AvionicsParser(filepath)
    parser.parse()
    events = parser.detect_events()
    stats = parser.get_statistics()

    return {
        'statistics': stats,
        'events': [
            {
                'type': e.event_type,
                'time': e.timestamp,
                'description': e.description,
                'metadata': e.metadata
            }
            for e in events
        ],
        'gps_track_available': len(parser.get_gps_track()) > 0
    }


if __name__ == "__main__":
    # Test with KHAF data
    import sys
    import json

    if len(sys.argv) > 1:
        filepath = sys.argv[1]
    else:
        filepath = "/Users/johnney-fivemiller/PythonLearning/hackathons/11-2025-project/flight-traffic-detection/aviontics/data/log_240505_132633_KHAF.csv"

    result = analyze_flight_file(filepath)
    print(json.dumps(result, indent=2))
