"""End-to-end API + real Faster Whisper transcription test for VoiceDoc AI."""

import json
import sys
import time
import urllib.request
from pathlib import Path

BASE_URL = "http://localhost:8005"
SAMPLE_WAV = Path(__file__).parent / "sample_dictation.wav"


def http_get(path: str) -> dict:
    with urllib.request.urlopen(f"{BASE_URL}{path}", timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def http_post_json(path: str, payload: dict) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def http_post_file(path: str, file_path: Path) -> dict:
    boundary = "----VoiceDocTestBoundary"
    file_bytes = file_path.read_bytes()
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{file_path.name}"\r\n'
        f"Content-Type: audio/wav\r\n\r\n"
    ).encode("utf-8") + file_bytes + f"\r\n--{boundary}--\r\n".encode("utf-8")

    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    print("1. Checking backend health...")
    health = http_get("/api/health")
    assert health["status"] == "ok", f"Unexpected health: {health}"

    print("2. Waiting for Whisper model to be ready...")
    for _ in range(60):
        ms = http_get("/api/model-status")
        if ms["status"] == "ready":
            print(f"   Model ready: {ms['model']} ({ms['device']}, {ms['computeType']})")
            break
        if ms["status"] == "error":
            raise RuntimeError(f"Model error: {ms}")
        time.sleep(3)
    else:
        raise TimeoutError("Whisper model did not become ready in time")

    print("3. Checking templates...")
    tpls = http_get("/api/templates")
    assert any(t["id"] == "abdomen-pelvis" for t in tpls["templates"])

    if not SAMPLE_WAV.exists():
        raise FileNotFoundError(f"Missing {SAMPLE_WAV}. Run generate_sample_audio.ps1 first.")

    print(f"4. Transcribing synthetic voice audio ({SAMPLE_WAV.name}) via Faster Whisper...")
    tr = http_post_file("/api/transcribe", SAMPLE_WAV)
    transcript = tr["rawText"]
    print(f"   Whisper output: {transcript}")
    assert len(transcript) > 50, "Transcript too short"

    print("5. Processing transcript in Smart Dictation mode...")
    proc = http_post_json(
        "/api/process-transcript",
        {
            "transcript": transcript,
            "templateId": "abdomen-pelvis",
            "mode": "smart",
            "activeSection": None,
            "commandMode": False,
        },
    )
    print("   Extracted placeholders:", json.dumps(proc["placeholders"], indent=2))
    print("   Section texts:", json.dumps(proc["sectionTexts"], indent=2))
    print("   Unmatched:", proc["unmatchedText"])
    print("   Warnings:", proc["warnings"])

    ph = proc["placeholders"]
    assert ph.get("liverSize") == "13.3", f"Expected liverSize 13.3, got {ph}"
    assert ph.get("spleenSize") == "8.4", f"Expected spleenSize 8.4, got {ph}"
    assert ph.get("rightKidneyLength") == "10", f"Expected rightKidneyLength 10, got {ph}"
    assert ph.get("rightKidneyWidth") == "4.3", f"Expected rightKidneyWidth 4.3, got {ph}"
    assert ph.get("leftKidneyLength") == "10.2", f"Expected leftKidneyLength 10.2, got {ph}"
    assert ph.get("leftKidneyWidth") == "4.9", f"Expected leftKidneyWidth 4.9, got {ph}"
    assert ph.get("prostateVolume") == "19", f"Expected prostateVolume 19, got {ph}"
    assert "liver" in proc["sectionTexts"], "Expected 'Portal vein is normal' in liver"
    assert "gallbladder" in proc["sectionTexts"], "Expected gallbladder text"
    assert "pancreas" in proc["sectionTexts"], "Expected pancreas text"
    assert "impression" in proc["sectionTexts"], "Expected impression text"

    print("ALL WHISPER E2E API CHECKS PASSED!")


if __name__ == "__main__":
    main()
