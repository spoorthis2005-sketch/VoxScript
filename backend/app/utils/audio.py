import os
import subprocess
import tempfile


def merge_transcript(previous: str, incoming: str) -> str:
    """Merge overlapping chunk transcripts by trimming the longest suffix/prefix overlap."""
    if not previous:
        return incoming.strip()
    if not incoming:
        return previous
    left = previous.lower().split()
    right = incoming.lower().split()
    max_overlap = min(len(left), len(right))
    overlap = 0
    for size in range(max_overlap, 0, -1):
        if left[-size:] == right[:size]:
            overlap = size
            break
    incoming_words = incoming.strip().split()
    if overlap:
        incoming_words = incoming_words[overlap:]
    return (previous.strip() + " " + " ".join(incoming_words)).strip()


def decode_audio_to_wav(raw: bytes, suffix: str = ".webm") -> str:
    if len(raw) < 100:
        raise ValueError("Audio chunk is too small")
    fd, input_path = tempfile.mkstemp(suffix=suffix)
    os.close(fd)
    fd, output_path = tempfile.mkstemp(suffix=".wav")
    os.close(fd)
    try:
        with open(input_path, "wb") as file:
            file.write(raw)
        result = subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", input_path, "-ar", "16000", "-ac", "1", output_path],
            capture_output=True,
            timeout=30,
            check=False,
        )
        if result.returncode != 0:
            raise ValueError("Unsupported or invalid audio data")
        if os.path.getsize(output_path) < 100:
            raise ValueError("Decoded audio is empty")
        os.unlink(input_path)
        return output_path
    except Exception:
        if os.path.exists(input_path):
            os.unlink(input_path)
        if os.path.exists(output_path):
            os.unlink(output_path)
        raise
