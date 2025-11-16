"""
Audio Transcription Module
Transcribes cockpit/ATC audio using Azure OpenAI Whisper and syncs with flight data
"""

import os
import json
from pathlib import Path
from typing import List, Dict, Optional
from dataclasses import dataclass
from datetime import datetime, timedelta
from openai import AzureOpenAI
from dotenv import load_dotenv

# Load environment variables
load_dotenv()


@dataclass
class Transcription:
    """Single transcription segment with timestamp"""
    start_time: float  # seconds from start
    end_time: float
    text: str
    confidence: Optional[float] = None
    speaker: Optional[str] = None  # 'pilot', 'atc', 'unknown'


class AudioTranscriber:
    """Transcribe aviation audio using Azure OpenAI Whisper"""

    def __init__(self):
        """Initialize Azure OpenAI client"""
        self.client = AzureOpenAI(
            api_key=os.getenv("AZURE_OPENAI_API_KEY"),
            api_version=os.getenv("AZURE_OPENAI_API_VERSION"),
            azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT")
        )
        self.deployment = os.getenv("AZURE_OPENAI_WHISPER_DEPLOYMENT", "whisper")
        self.transcriptions: List[Transcription] = []

    def transcribe_audio_file(self, audio_path: str, language: str = "en") -> List[Transcription]:
        """
        Transcribe audio file using Azure Whisper

        Args:
            audio_path: Path to audio file (m4a, mp3, wav, etc.)
            language: Language code (default: en)

        Returns:
            List of Transcription objects with timestamps
        """
        print(f"📝 Transcribing audio: {audio_path}")
        print(f"🔧 Using Azure Whisper deployment: {self.deployment}")

        # Check file exists
        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        # Get file size
        file_size = os.path.getsize(audio_path)
        file_size_mb = file_size / (1024 * 1024)
        print(f"📦 File size: {file_size_mb:.2f} MB")

        # Azure Whisper API has a 25MB limit, but we can process it directly
        # if it's under that. For larger files, we'd need to chunk.
        if file_size_mb > 25:
            print("⚠️  File is >25MB, using chunked transcription...")
            return self._transcribe_large_file(audio_path, language)

        try:
            # Open audio file
            with open(audio_path, "rb") as audio_file:
                print("🎙️  Uploading to Azure Whisper API...")

                # Call Azure Whisper API with timestamp granularity
                result = self.client.audio.transcriptions.create(
                    model=self.deployment,
                    file=audio_file,
                    language=language,
                    response_format="verbose_json",  # Get timestamps
                    timestamp_granularities=["segment"]  # Get segment-level timestamps
                )

                print(f"✅ Transcription complete!")
                print(f"📊 Duration: {result.duration:.2f} seconds")

                # Parse segments into Transcription objects
                transcriptions = []

                if hasattr(result, 'segments') and result.segments:
                    for segment in result.segments:
                        # Segment is an object, not a dict
                        transcriptions.append(Transcription(
                            start_time=segment.start,
                            end_time=segment.end,
                            text=segment.text.strip(),
                            confidence=getattr(segment, 'avg_logprob', None)
                        ))
                else:
                    # Fallback: single transcription without timestamps
                    transcriptions.append(Transcription(
                        start_time=0.0,
                        end_time=result.duration if hasattr(result, 'duration') else 0.0,
                        text=result.text.strip()
                    ))

                self.transcriptions = transcriptions
                print(f"🎯 Extracted {len(transcriptions)} segments")

                return transcriptions

        except Exception as e:
            print(f"❌ Error transcribing audio: {e}")
            raise

    def _transcribe_large_file(self, audio_path: str, language: str) -> List[Transcription]:
        """
        Transcribe large audio file by chunking
        (For files >25MB, split into chunks)
        """
        # TODO: Implement chunking for large files
        # For now, just raise an error
        raise NotImplementedError(
            "Files >25MB require chunking. "
            "Please split the audio file or use ffmpeg to compress it first."
        )

    def sync_with_flight_data(
        self,
        flight_start_time: str,  # e.g., "2024-05-05 13:26:33"
        audio_start_offset: float = 0.0  # If audio starts before/after flight data
    ) -> List[Dict]:
        """
        Sync transcriptions with flight timeline

        Args:
            flight_start_time: Start time of flight data (ISO format string)
            audio_start_offset: Offset in seconds if audio doesn't start at flight start

        Returns:
            List of transcriptions with absolute timestamps
        """
        if not self.transcriptions:
            print("⚠️  No transcriptions to sync")
            return []

        # Parse flight start time
        try:
            flight_start = datetime.strptime(flight_start_time, "%Y-%m-%d %H:%M:%S")
        except ValueError:
            # Try without seconds
            flight_start = datetime.strptime(flight_start_time, "%Y-%m-%d %H:%M")

        synced_transcriptions = []

        for trans in self.transcriptions:
            # Calculate absolute timestamp
            abs_time = flight_start + timedelta(seconds=trans.start_time + audio_start_offset)

            synced_transcriptions.append({
                'timestamp': abs_time.strftime("%Y-%m-%d %H:%M:%S"),
                'relative_time': trans.start_time,
                'duration': trans.end_time - trans.start_time,
                'text': trans.text,
                'confidence': trans.confidence,
                'speaker': trans.speaker or 'unknown'
            })

        return synced_transcriptions

    def save_transcription(self, output_path: str, include_sync: bool = False, flight_start_time: str = None):
        """
        Save transcription to JSON file

        Args:
            output_path: Path to save JSON
            include_sync: Include synced timestamps
            flight_start_time: Start time for syncing (if include_sync=True)
        """
        data = {
            'total_segments': len(self.transcriptions),
            'transcriptions': []
        }

        if include_sync and flight_start_time:
            data['transcriptions'] = self.sync_with_flight_data(flight_start_time)
        else:
            data['transcriptions'] = [
                {
                    'start_time': t.start_time,
                    'end_time': t.end_time,
                    'duration': t.end_time - t.start_time,
                    'text': t.text,
                    'confidence': t.confidence,
                    'speaker': t.speaker or 'unknown'
                }
                for t in self.transcriptions
            ]

        with open(output_path, 'w') as f:
            json.dump(data, f, indent=2)

        print(f"💾 Saved transcription to: {output_path}")

    def identify_speakers(self):
        """
        Identify speakers (pilot vs ATC) using heuristics

        Aviation communication patterns:
        - ATC: "N12345, runway 27, cleared for takeoff"
        - Pilot: "Cleared for takeoff runway 27, N12345"
        """
        atc_keywords = [
            'cleared', 'runway', 'hold short', 'contact', 'frequency',
            'squawk', 'altitude', 'heading', 'turn', 'descend', 'climb'
        ]

        pilot_keywords = [
            'roger', 'wilco', 'affirm', 'negative', 'ready', 'with you'
        ]

        for trans in self.transcriptions:
            text_lower = trans.text.lower()

            # Simple heuristic
            atc_score = sum(1 for kw in atc_keywords if kw in text_lower)
            pilot_score = sum(1 for kw in pilot_keywords if kw in text_lower)

            if atc_score > pilot_score:
                trans.speaker = 'atc'
            elif pilot_score > atc_score:
                trans.speaker = 'pilot'
            else:
                trans.speaker = 'unknown'


def transcribe_khaf_flight():
    """Example: Transcribe the KHAF flight audio"""

    # Paths
    audio_path = "/Users/johnney-fivemiller/PythonLearning/hackathons/11-2025-project/flight-traffic-detection/aviontics/cirrus_data/drive-download-20251115T222444Z-1-001/audio_log240505_132633_KHAF.m4a"
    output_path = "/Users/johnney-fivemiller/PythonLearning/hackathons/11-2025-project/flight-traffic-detection/aviontics/data/transcription_KHAF.json"

    # Flight start time from the CSV data
    flight_start_time = "2024-05-05 13:26:33"

    print("=" * 60)
    print("🎙️  KHAF Flight Audio Transcription")
    print("=" * 60)
    print()

    # Initialize transcriber
    transcriber = AudioTranscriber()

    # Transcribe
    transcriptions = transcriber.transcribe_audio_file(audio_path)

    # Identify speakers
    print("\n🔍 Identifying speakers...")
    transcriber.identify_speakers()

    # Sync with flight data
    print(f"\n⏰ Syncing with flight timeline (start: {flight_start_time})...")
    synced = transcriber.sync_with_flight_data(flight_start_time)

    # Save
    transcriber.save_transcription(output_path, include_sync=True, flight_start_time=flight_start_time)

    # Print summary
    print("\n" + "=" * 60)
    print("📊 TRANSCRIPTION SUMMARY")
    print("=" * 60)
    print(f"Total segments: {len(transcriptions)}")
    print(f"\nFirst 5 transmissions:")
    for i, trans in enumerate(synced[:5], 1):
        print(f"\n{i}. [{trans['timestamp']}] ({trans['speaker'].upper()})")
        print(f"   {trans['text']}")

    return transcriptions, synced


if __name__ == "__main__":
    transcribe_khaf_flight()
