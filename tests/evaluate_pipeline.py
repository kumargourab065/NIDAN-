"""Local AI evaluation script: placeholder accuracy, section accuracy, and Whisper WER."""

import json
import re
import urllib.request
from pathlib import Path

BASE_URL = "http://localhost:8005"
EVAL_CASES = Path(__file__).parent / "eval_cases.json"
SAMPLE_WAV = Path(__file__).parent / "sample_dictation.wav"
REFERENCE_TEXT = (
    "liver measures 13.3 cm portal vein is normal gallbladder is partially contracted "
    "pancreas shows fatty infiltration spleen measures 8.4 cm right kidney measures 10 "
    "by 4.3 cm left kidney measures 10.2 by 4.9 cm prostate volume is 19 cc impression "
    "grade-i fatty liver"
)


def _normalize(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+(?:[.-][a-z0-9]+)*", text.lower())


def compute_wer(reference: str, hypothesis: str) -> float:
    """Compute Word Error Rate (WER) using Levenshtein distance on normalized tokens."""
    ref = _normalize(reference)
    hyp = _normalize(hypothesis)
    if not ref:
        return 0.0
    dp = [[0] * (len(hyp) + 1) for _ in range(len(ref) + 1)]
    for i in range(len(ref) + 1):
        dp[i][0] = i
    for j in range(len(hyp) + 1):
        dp[0][j] = j
    for i in range(1, len(ref) + 1):
        for j in range(1, len(hyp) + 1):
            cost = 0 if ref[i - 1] == hyp[j - 1] else 1
            dp[i][j] = min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    return round((dp[len(ref)][len(hyp)] / len(ref)) * 100, 2)


def post_json(path: str, payload: dict) -> dict:
    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def post_audio(path: str, wav_path: Path) -> dict:
    boundary = "----EvalBoundary"
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{wav_path.name}"\r\n'
        f"Content-Type: audio/wav\r\n\r\n"
    ).encode("utf-8") + wav_path.read_bytes() + f"\r\n--{boundary}--\r\n".encode("utf-8")
    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    cases = json.loads(EVAL_CASES.read_text(encoding="utf-8"))
    ph_total = ph_ok = 0
    sec_total = sec_ok = 0

    print("=== 1. Extraction & Section Routing Evaluation ===")
    for c in cases:
        res = post_json(
            "/api/verify-and-refactor",
            {"transcript": c["transcript"], "templateId": c["templateId"]},
        )
        got_ph = res.get("placeholders", {})
        got_sec = set(res.get("sectionTexts", {}).keys())

        case_ok = True
        for k, expected in c["expectedPlaceholders"].items():
            ph_total += 1
            if str(got_ph.get(k)) == str(expected):
                ph_ok += 1
            else:
                case_ok = False
                print(f"  [MISS PH] {c['name']}: {k} expected={expected} got={got_ph.get(k)}")

        for s in c["expectedSections"]:
            sec_total += 1
            if s in got_sec:
                sec_ok += 1
            else:
                case_ok = False
                print(f"  [MISS SEC] {c['name']}: section '{s}' missing (got {sorted(got_sec)})")

        status = "PASS" if case_ok else "FAIL"
        print(f"  [{status}] {c['name']} (model={res.get('model')})")

    print(f"\nPlaceholder Accuracy: {ph_ok}/{ph_total} ({round(ph_ok / max(ph_total, 1) * 100, 1)}%)")
    print(f"Section Accuracy:     {sec_ok}/{sec_total} ({round(sec_ok / max(sec_total, 1) * 100, 1)}%)")

    if SAMPLE_WAV.exists():
        print("\n=== 2. Whisper Transcription WER Benchmark ===")
        tr = post_audio("/api/transcribe", SAMPLE_WAV)
        hyp = tr.get("rawText", "")
        wer = compute_wer(REFERENCE_TEXT, hyp)
        print(f"  Output: {hyp}")
        print(f"  WER:    {wer}%")

    print("\n=== 3. Backend AI Metrics (/api/ai-metrics) ===")
    with urllib.request.urlopen(f"{BASE_URL}/api/ai-metrics", timeout=10) as resp:
        print(json.dumps(json.loads(resp.read().decode("utf-8")), indent=2))


if __name__ == "__main__":
    main()
