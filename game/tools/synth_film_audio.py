#!/usr/bin/env python3
"""Synthesize the procedural soundtrack for The Rain Stops Here.

Only the Python standard library is used. The renderer writes a deterministic
48 kHz, 16-bit stereo PCM WAV with an exactly known frame count, then optionally
writes a timing manifest for captions, export checks and editing metadata.
"""

from __future__ import annotations

import argparse
import array
import hashlib
import json
import math
import random
import sys
import wave
from pathlib import Path
from typing import Any

FPS = 24
DEFAULT_DURATION = 350.0
DEFAULT_SAMPLE_RATE = 48000
DEFAULT_SEED = 612
BPM = 72.0
BEAT_SECONDS = 60.0 / BPM
EIGHTH_SECONDS = BEAT_SECONDS / 2.0
BAR_SECONDS = BEAT_SECONDS * 4.0
TAU = math.tau

# Exact chapter-16 film slots. Each is half-open [start, end).
FILM_SLOTS: list[dict[str, Any]] = [
    {"index": 0, "id": "old-seam", "start": 0.0, "end": 6.0, "scene": "station", "score": False, "level": 0.46},
    {"index": 1, "id": "seat-and-flag", "start": 6.0, "end": 12.0, "scene": "station", "score": False, "level": 0.50},
    {"index": 2, "id": "first-evening-wide", "start": 12.0, "end": 20.0, "scene": "station", "score": False, "level": 0.62},
    {"index": 3, "id": "eyes-and-rain", "start": 20.0, "end": 25.0, "scene": "station", "score": False, "level": 0.58},
    {"index": 4, "id": "title", "start": 25.0, "end": 28.0, "scene": "title", "score": False, "level": 0.22},
    {"index": 5, "id": "first-wetting", "start": 28.0, "end": 38.0, "scene": "station", "score": True, "level": 0.58},
    {"index": 6, "id": "pipe-relief", "start": 38.0, "end": 49.0, "scene": "station", "score": True, "level": 0.50},
    {"index": 7, "id": "kettle-and-bowl", "start": 49.0, "end": 60.0, "scene": "station", "score": True, "level": 0.56},
    {"index": 8, "id": "bell-under-water", "start": 60.0, "end": 69.0, "scene": "ward", "score": True, "level": 0.65},
    {"index": 9, "id": "fens-landing", "start": 69.0, "end": 79.0, "scene": "ward", "score": True, "level": 0.58},
    {"index": 10, "id": "home-and-absence", "start": 79.0, "end": 90.0, "scene": "station", "score": True, "level": 0.56},
    {"index": 11, "id": "living-bridge", "start": 90.0, "end": 100.0, "scene": "canopy", "score": True, "level": 0.64},
    {"index": 12, "id": "girder-and-lever", "start": 100.0, "end": 112.0, "scene": "canopy", "score": True, "level": 0.68},
    {"index": 13, "id": "path-changes", "start": 112.0, "end": 122.0, "scene": "canopy", "score": True, "level": 0.35},
    {"index": 14, "id": "procession", "start": 122.0, "end": 132.0, "scene": "canopy", "score": True, "level": 0.62},
    {"index": 15, "id": "flower-cutaway", "start": 132.0, "end": 143.0, "scene": "orchard", "score": True, "level": 0.42},
    {"index": 16, "id": "two-tests", "start": 143.0, "end": 155.0, "scene": "orchard", "score": True, "level": 0.40},
    {"index": 17, "id": "empty-drawers", "start": 155.0, "end": 166.0, "scene": "archiveRoom", "score": False, "level": 0.34},
    {"index": 18, "id": "ordinary-morning", "start": 166.0, "end": 176.0, "scene": "orchard", "score": True, "level": 0.36},
    {"index": 19, "id": "invariant-i", "start": 176.0, "end": 188.0, "scene": "invariant", "score": False, "level": 0.46},
    {"index": 20, "id": "invariant-ii", "start": 188.0, "end": 199.0, "scene": "invariant", "score": False, "level": 0.46},
    {"index": 21, "id": "mis-timed-echo", "start": 199.0, "end": 210.0, "scene": "station", "score": True, "level": 0.52},
    {"index": 22, "id": "far-bank", "start": 210.0, "end": 221.0, "scene": "engine", "score": True, "level": 0.48},
    {"index": 23, "id": "water-becomes-valley", "start": 221.0, "end": 233.0, "scene": "engine", "score": True, "level": 0.58},
    {"index": 24, "id": "levers-turn", "start": 233.0, "end": 245.0, "scene": "engine", "score": True, "level": 0.52},
    {"index": 25, "id": "traveling-wave", "start": 245.0, "end": 257.0, "scene": "engine", "score": True, "level": 0.62},
    {"index": 26, "id": "new-home-old-bench", "start": 257.0, "end": 268.0, "scene": "station", "score": True, "level": 0.56},
    {"index": 27, "id": "six-twelve", "start": 268.0, "end": 280.0, "scene": "station", "score": True, "level": 0.44},
    {"index": 28, "id": "primary-gesture", "start": 280.0, "end": 290.0, "scene": "station", "score": True, "level": 0.52},
    {"index": 29, "id": "the-empty-third", "start": 290.0, "end": 301.0, "scene": "station", "score": True, "level": 0.65},
    {"index": 30, "id": "eyes-soften", "start": 301.0, "end": 311.0, "scene": "station", "score": True, "level": 0.48},
    {"index": 31, "id": "room-remembers", "start": 311.0, "end": 320.0, "scene": "station", "score": True, "level": 0.42},
    {"index": 32, "id": "credit-expedition", "start": 320.0, "end": 326.0, "scene": "title", "score": True, "level": 0.18},
    {"index": 33, "id": "game-and-makers", "start": 326.0, "end": 331.0, "scene": "title", "score": True, "level": 0.16},
    {"index": 34, "id": "subtitle-ticket", "start": 331.0, "end": 335.0, "scene": "title", "score": True, "level": 0.15},
    {"index": 35, "id": "coda", "start": 335.0, "end": 350.0, "scene": "station", "score": True, "level": 0.42},
]

SILENCE_RANGES = [
    {"id": "cold-open", "start": 0.0, "end": 25.0, "reason": "The opening waits in location sound."},
    {"id": "spare-drawers", "start": 155.0, "end": 166.0, "reason": "No score under the empty drawers."},
    {"id": "invariant-i", "start": 176.0, "end": 188.0, "reason": "The Invariant plays its own fixed sound."},
    {"id": "invariant-ii", "start": 188.0, "end": 199.0, "reason": "The Invariant laugh and room sound stay unadorned."},
]

MOTIFS: dict[str, dict[str, Any]] = {
    "watch": {
        "instrument": "muted-brass",
        "notes": [(62, 3), (69, 1), (65, 2), (None, 2)],
    },
    "house": {
        "instrument": "felt-keys",
        "notes": [(65, 1), (64, 1), (62, 4), (57, 2)],
    },
    "herd": {
        "instrument": "reed-drum",
        "notes": [(50, 2), (52, 1), (57, 2), (55, 1), (50, 2)],
    },
    "flower": {
        "instrument": "bowed-string",
        "notes": [(69, 4), (70, 1), (64, 3), (None, 8)],
    },
    "answer": {
        "instrument": "water-harmonic",
        "notes": [(None, 3), (74, 1), (69, 2), (72, 2)],
    },
}

SCENE_BRIGHTNESS: dict[str, tuple[float, float]] = {
    # (how much low-passed noise to use, low-pass coefficient)
    "station": (0.62, 0.18),
    "ward": (0.76, 0.12),
    "canopy": (0.47, 0.22),
    "lungworks": (0.92, 0.08),
    "salt": (0.16, 0.52),
    "orchard": (0.56, 0.20),
    "engine": (0.96, 0.07),
    "sound": (0.78, 0.12),
    "northIce": (0.35, 0.28),
    "southCoast": (0.78, 0.12),
    "invariant": (0.90, 0.07),
    "archiveRoom": (0.90, 0.07),
    "title": (0.70, 0.15),
}

NOTE_RECIPES: dict[str, tuple[float, float, float]] = {
    # attack seconds, release seconds, decay exponent
    "muted-brass": (0.008, 0.36, 1.30),
    "felt-keys": (0.018, 0.46, 1.80),
    "reed-drum": (0.025, 0.30, 1.55),
    "bowed-string": (0.45, 0.55, 0.70),
    "water-harmonic": (0.06, 0.48, 1.25),
    "pedal": (0.70, 1.20, 0.42),
}

# Layer tuple: delay, duration, start Hz, end Hz, gain, kind, pan offset
SFX_LAYERS: dict[str, list[tuple[float, float, float, float, float, str, float]]] = {
    "step": [(0.0, 0.075, 86, 48, 0.055, "sine", 0.0), (0.0, 0.07, 180, 90, 0.022, "noise", 0.0)],
    "water": [(0.0, 0.55, 650, 1020, 0.07, "noise", 0.0), (0.0, 0.18, 430, 610, 0.032, "sine", 0.02), (0.13, 0.13, 760, 540, 0.018, "sine", -0.03)],
    "cup": [(0.0, 0.17, 760, 510, 0.075, "triangle", 0.0), (0.0, 0.045, 1800, 1200, 0.026, "noise", 0.0)],
    "pick": [(0.0, 0.13, 320, 230, 0.065, "triangle", 0.0), (0.0, 0.05, 1700, 1300, 0.025, "noise", 0.0)],
    "strike": [(0.0, 0.43, 980, 810, 0.075, "sine", 0.0), (0.0, 0.2, 1960, 1620, 0.027, "sine", 0.0), (0.0, 0.055, 2400, 2200, 0.032, "noise", 0.0)],
    "chime": [(0.0, 0.68, 880, 880, 0.065, "sine", 0.0), (0.025, 0.56, 1320, 1320, 0.027, "sine", 0.1), (0.04, 0.42, 1760, 1760, 0.014, "sine", -0.1)],
    "bell": [(0.0, 1.12, 294, 294, 0.075, "sine", 0.0), (0.0, 0.9, 441, 441, 0.036, "sine", 0.03), (0.015, 0.72, 588, 588, 0.024, "sine", -0.03)],
    "flag": [(0.0, 0.45, 360, 460, 0.065, "noise", 0.0), (0.0, 0.26, 245, 185, 0.024, "triangle", 0.0)],
    "save": [(0.0, 0.1, 610, 660, 0.055, "triangle", 0.0), (0.07, 0.04, 1500, 1100, 0.027, "noise", 0.0)],
    "click": [(0.0, 0.038, 1200, 900, 0.044, "noise", 0.0), (0.0, 0.045, 540, 260, 0.024, "square", 0.0)],
    "confirm": [(0.0, 0.11, 523.25, 523.25, 0.05, "sine", -0.08), (0.09, 0.17, 783.99, 783.99, 0.05, "sine", 0.08)],
    "cancel": [(0.0, 0.17, 392, 247, 0.05, "triangle", 0.0)],
    "harvest": [(0.0, 0.19, 255, 440, 0.055, "triangle", 0.0), (0.0, 0.1, 950, 520, 0.04, "noise", 0.0)],
    "plant": [(0.0, 0.17, 150, 92, 0.05, "sine", 0.0), (0.0, 0.15, 420, 180, 0.052, "noise", 0.0)],
    "door": [(0.0, 0.3, 230, 125, 0.065, "noise", 0.0), (0.0, 0.32, 96, 68, 0.045, "triangle", 0.0)],
    "wave": [(0.0, 0.82, 540, 250, 0.075, "noise", 0.0), (0.0, 0.6, 182, 120, 0.026, "sine", 0.0)],
    "pipe": [(0.0, 0.25, 142, 128, 0.075, "triangle", 0.0), (0.0, 0.2, 284, 260, 0.026, "sine", 0.0), (0.095, 0.22, 136, 122, 0.05, "triangle", 0.0)],
    "laugh": [(0.0, 0.15, 392, 330, 0.06, "sine", 0.0), (0.19, 0.25, 349, 294, 0.055, "sine", 0.02), (0.195, 0.12, 698, 588, 0.011, "sine", 0.02)],
    "kettle": [(0.0, 1.3, 680, 890, 0.04, "sine", 0.0), (0.14, 0.9, 1360, 1770, 0.012, "sine", 0.05), (0.2, 1.0, 2100, 1900, 0.027, "noise", -0.05)],
    "splash": [(0.0, 0.38, 1050, 380, 0.075, "noise", 0.0), (0.0, 0.25, 255, 118, 0.045, "sine", 0.0)],
    "bird": [(0.0, 0.075, 1480, 2050, 0.047, "sine", 0.0), (0.125, 0.09, 1880, 1320, 0.04, "sine", 0.04), (0.27, 0.07, 1640, 2250, 0.035, "sine", -0.03)],
    "message": [(0.0, 0.16, 520, 620, 0.05, "triangle", -0.06), (0.12, 0.2, 660, 720, 0.04, "triangle", 0.06)],
    "warning": [(0.0, 0.14, 190, 190, 0.047, "square", 0.0), (0.16, 0.14, 242, 242, 0.044, "square", 0.0), (0.02, 0.38, 300, 260, 0.028, "noise", 0.0)],
    "fail": [(0.0, 0.3, 228, 128, 0.05, "sine", 0.0), (0.0, 0.18, 300, 170, 0.03, "noise", 0.0)],
}


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def midi_to_frequency(midi: int | float) -> float:
    return 440.0 * (2.0 ** ((float(midi) - 69.0) / 12.0))


def overlaps_silence(start: float, end: float) -> bool:
    return any(start < r["end"] - 1e-9 and end > r["start"] + 1e-9 for r in SILENCE_RANGES)


def slot_at(time_seconds: float) -> dict[str, Any] | None:
    for slot in FILM_SLOTS:
        if slot["start"] <= time_seconds < slot["end"]:
            return slot
    return None


def clipped_slots(duration: float) -> list[dict[str, Any]]:
    if abs(duration - DEFAULT_DURATION) < 1e-9:
        return FILM_SLOTS
    result: list[dict[str, Any]] = []
    for slot in FILM_SLOTS:
        if slot["start"] >= duration:
            break
        clipped = dict(slot)
        clipped["end"] = min(float(slot["end"]), duration)
        result.append(clipped)
    return result


def normalized_facts(raw: dict[str, Any] | None) -> dict[str, Any]:
    source = raw if isinstance(raw, dict) else {}
    keys = [
        "wave", "farRespondent", "flagAction", "plantCause", "waterPolicy",
        "archiveDecision", "service", "householdCount", "season", "released",
    ]
    result: dict[str, Any] = {}
    for key in keys:
        if key not in source:
            continue
        value = source[key]
        if isinstance(value, (str, int, float, bool)):
            result[key] = value
    if "replied" in source and "wave" not in result:
        result["wave"] = bool(source["replied"])
    return result


def note_phrase(motif_id: str, start: float, velocity: float, pan: float, transpose: int = 0) -> list[dict[str, Any]]:
    """Build a plain note list matching offline-score.js's motif contract."""
    if motif_id == "converge":
        out: list[dict[str, Any]] = [{
            "motif": "converge",
            "instrument": "pedal",
            "midi": 38,
            "frequency": midi_to_frequency(38),
            "start": start,
            "end": start + BAR_SECONDS * 6.15,
            "duration": BAR_SECONDS * 6.15,
            "velocity": velocity * 0.32,
            "pan": 0.0,
        }]
        out += note_phrase("watch", start, velocity * 0.86, pan - 0.28)
        out += note_phrase("house", start + BAR_SECONDS, velocity * 0.76, pan + 0.26)
        out += note_phrase("herd", start + BAR_SECONDS * 2, velocity * 0.72, pan - 0.08)
        out += note_phrase("flower", start + BAR_SECONDS * 4, velocity * 0.70, pan + 0.12)
        out += note_phrase("answer", start + BAR_SECONDS * 7, velocity * 0.76, pan + 0.32)
        out.sort(key=lambda n: (n["start"], n["motif"], n["midi"]))
        return out

    motif = MOTIFS[motif_id]
    cursor = float(start)
    out = []
    for midi, eighths in motif["notes"]:
        duration = eighths * EIGHTH_SECONDS
        if midi is not None:
            pitch = int(midi) + transpose
            out.append({
                "motif": motif_id,
                "instrument": motif["instrument"],
                "midi": pitch,
                "frequency": midi_to_frequency(pitch),
                "start": cursor,
                "end": cursor + duration,
                "duration": duration,
                "velocity": velocity,
                "pan": clamp(pan, -1.0, 1.0),
            })
        cursor += duration
    return out


def build_default_timeline(duration: float, seed: int, facts: dict[str, Any]) -> dict[str, Any]:
    """Self-contained equivalent of scoreTimeline() for standalone CLI use."""
    events: list[dict[str, Any]] = []

    def push(record: dict[str, Any]) -> None:
        start = max(0.0, float(record["start"]))
        end = min(duration, float(record.get("end", start + float(record.get("duration", 0.0)))))
        if end - start <= 1e-9:
            return
        rec = dict(record)
        rec["id"] = f"aud-{len(events):05d}"
        rec.update(start=round(start, 6), end=round(end, 6), duration=round(end - start, 6))
        events.append(rec)

    for slot in FILM_SLOTS:
        if slot["start"] >= duration:
            continue
        push({
            "type": "ambience",
            "category": "location",
            "scene": slot["scene"],
            "slot": slot["id"],
            "start": slot["start"],
            "end": min(slot["end"], duration),
            "level": slot["level"],
            "silentScore": not slot["score"],
        })

    score_plan = [
        ("watch", 28.8, 0.36, -0.18, 0), ("house", 36.0, 0.30, 0.20, 0),
        ("watch", 41.2, 0.34, 0.10, 0), ("house", 51.8, 0.32, -0.20, 0),
        ("watch", 62.2, 0.33, 0.16, 0), ("house", 72.2, 0.29, -0.16, 0),
        ("watch", 82.0, 0.32, 0.20, 0), ("herd", 91.4, 0.44, -0.12, 0),
        ("herd", 103.0, 0.38, 0.16, -2), ("watch", 114.2, 0.34, -0.08, 0),
        ("herd", 121.3, 0.33, 0.12, 0), ("flower", 133.0, 0.46, 0.08, 0),
        ("watch", 144.6, 0.25, -0.22, 0), ("watch", 168.2, 0.32, 0.20, 0),
        ("watch", 201.2, 0.38, -0.18, 0), ("house", 211.4, 0.34, 0.20, 0),
        ("converge", 223.2, 0.43, 0.0, 0), ("herd", 248.2, 0.35, -0.10, 0),
        ("converge", 260.2, 0.46, 0.0, 0),
    ]
    replied = bool(facts.get("wave")) or facts.get("farRespondent") not in (None, "", "none")
    if replied:
        score_plan.append(("answer", 289.0, 0.48, 0.32, 0))
    else:
        score_plan.append(("watch", 291.0, 0.31, 0.16, 0))
    score_plan += [
        ("house", 304.2, 0.35, -0.15, 0), ("watch", 313.2, 0.27, 0.14, 0),
        ("house", 323.4, 0.34, -0.08, 0), ("watch", 329.0, 0.26, 0.10, 0),
    ]
    if facts.get("flagAction") == "rest":
        score_plan.append(("house", 337.0, 0.29, 0.10, 0))
    elif replied:
        score_plan.append(("answer", 337.0, 0.31, 0.28, 0))
    else:
        score_plan.append(("house", 337.0, 0.27, 0.10, 0))

    for motif, start, velocity, pan, transpose in score_plan:
        if start >= duration:
            continue
        for note in note_phrase(motif, start, velocity, pan, transpose):
            if note["start"] < 0 or note["end"] > duration + 1e-6:
                continue
            if overlaps_silence(note["start"], note["end"]):
                continue
            push({
                "type": "note",
                "category": "score",
                "role": "shared-pedal" if note["instrument"] == "pedal" else "melody",
                **note,
                "seed": (seed + int(start * 100) * 131) & 0xFFFFFFFF,
            })

    plant_cause = str(facts.get("plantCause", "cup"))
    archive_decision = str(facts.get("archiveDecision", "tend"))
    sfx_plan: list[tuple[str, float, float, float, float, dict[str, Any]]] = [
        ("flag", 1.6, 0.9, 0.34, -0.20, {"caption": "Cloth catches the wind."}),
        ("chime", 4.7, 0.22, 0.25, 0.42, {"caption": "A distant signal clacks.", "direction": "far right"}),
        ("water" if plant_cause == "gutter" else "cup", 28.3, 1.2, 0.62, -0.10, {
            "caption": "Water runs clear through the gutter." if plant_cause == "gutter" else "Water tips from the clay cup.",
        }),
        ("pipe", 39.5, 0.42, 0.52, 0.15, {"caption": "A long pipe knocks against the platform."}),
        ("pipe", 42.0, 0.30, 0.36, -0.15, {}),
        ("kettle", 50.0, 1.6, 0.55, 0.18, {"caption": "The kettle begins to sing."}),
        ("splash", 54.2, 0.30, 0.28, 0.05, {"caption": "A bowl drips."}),
        ("bell", 61.1, 1.5, 0.62, -0.45, {"caption": "A bell rings beyond the flooded wall.", "direction": "left"}),
        ("water", 66.2, 1.0, 0.42, 0.15, {}),
        ("click", 74.0, 0.12, 0.34, -0.08, {"caption": "A pebble is set on wet stone."}),
        ("click", 76.4, 0.12, 0.33, 0.06, {}),
        ("warning", 101.0, 0.8, 0.54, -0.20, {"caption": "A service girder begins to move."}),
        ("pipe", 114.1, 0.6, 0.48, 0.18, {"caption": "A counterweight rises."}),
        ("step", 123.0, 0.38, 0.28, -0.05, {}),
        ("bird", 133.5, 0.8, 0.30, 0.32, {}),
        ("click", 146.0, 0.22, 0.26, 0.06, {"caption": "A brush touches the flower."}),
        ("chime", 151.2, 0.45, 0.26, -0.12, {}),
        ("click", 155.35, 0.7, 0.52, 0.04, {"caption": "A small drawer slides open."}),
        ("click", 158.2, 0.55, 0.48, -0.04, {"caption": "A second drawer."}),
        ("door", 161.4, 1.1, 0.42, 0.0, {"caption": "Hundreds of quiet drawers."}),
        ("plant" if archive_decision == "plant" else "water", 166.9, 1.25, 0.46, -0.05, {
            "caption": "A new seed is planted beside the empty stand." if archive_decision == "plant" else "Water touches the living flower.",
        }),
        ("bird", 170.3, 0.7, 0.25, 0.30, {}),
        ("bird", 176.5, 0.55, 0.34, 0.26, {"caption": "A small bird lands outside the glass.", "scene": "invariant"}),
        ("step", 177.9, 0.28, 0.22, 0.26, {"caption": "Two hops on the sill.", "scene": "invariant"}),
        ("water", 181.8, 0.35, 0.30, -0.12, {"caption": "A single drop falls from the sill.", "scene": "invariant"}),
        ("bird", 186.4, 0.42, 0.24, 0.24, {"scene": "invariant"}),
        ("laugh", 189.8, 0.84, 0.56, 0.34, {
            "caption": "A soft two-note laugh sounds beyond the door.", "direction": "right", "scene": "invariant",
        }),
        ("water", 194.2, 0.28, 0.24, -0.16, {"scene": "invariant"}),
        ("click", 200.0, 0.28, 0.44, -0.06, {"caption": "The two-contact bench catches."}),
        ("click", 207.0, 0.30, 0.38, 0.08, {"caption": "The corrected reply returns."}),
        ("chime", 208.7, 0.40, 0.30, 0.12, {}),
        ("water", 210.8, 0.9, 0.40, -0.15, {}),
        ("bell", 218.2, 1.2, 0.32, 0.34, {}),
        ("water", 222.4, 1.4, 0.58, 0.0, {"caption": "The miniature valley fills with moving water."}),
        ("pipe", 226.0, 0.45, 0.44, 0.20, {}),
        ("pipe", 234.0, 0.75, 0.50, -0.22, {"caption": "A pressure sleeve flexes."}),
        ("wave", 240.2, 1.4, 0.48, 0.04, {"caption": "Air leaves every pipe at once."}),
        ("water", 246.2, 2.0, 0.52, 0.0, {"caption": "Water moves through the household channel."}),
        ("bird", 255.0, 0.55, 0.25, 0.28, {}),
        ("door", 260.4, 0.85, 0.36, -0.24, {"caption": "A foreground door opens."}),
        ("cup", 268.8, 0.38, 0.32, 0.08, {}),
        ("chime", 274.2, 0.48, 0.25, 0.12, {}),
        ("flag", 280.6, 1.2, 0.48, -0.12, {"caption": "A hand lifts the stitched cloth."}),
        ("flag", 288.5, 0.8, 0.25, 0.16, {"caption": "The wind worries the loose end."}),
    ]
    if replied:
        sfx_plan.append(("chime", 294.7, 0.7, 0.36, 0.46, {"caption": "A far shape waves back.", "direction": "far right"}))
    else:
        sfx_plan.append(("cup", 294.6, 0.35, 0.22, 0.05, {"caption": "A cup settles on a warm surface."}))
    if facts.get("released") is True:
        sfx_plan.append(("click", 301.6, 0.18, 0.58, -0.34, {"caption": "The railway latch releases."}))
    sfx_plan += [
        ("splash", 312.1, 0.32, 0.30, 0.10, {"caption": "A bowl slides along the table."}),
        ("water", 336.4, 1.1, 0.32, -0.18, {}),
        ("water", 342.2, 0.9, 0.26, 0.14, {}),
    ]
    for name, start, sfx_duration, intensity, pan, extra in sfx_plan:
        if start >= duration:
            continue
        push({
            "type": "sfx",
            "category": "location",
            "name": name,
            "start": start,
            "end": min(duration, start + sfx_duration),
            "intensity": intensity,
            "pan": pan,
            "scene": extra.get("scene", (slot_at(start) or {}).get("scene", "station")),
            "caption": extra.get("caption"),
            "direction": extra.get("direction"),
            "seed": (seed + int(start * 1000) + sum(ord(c) for c in name)) & 0xFFFFFFFF,
        })

    events.sort(key=lambda e: (e["start"], e["end"], e["id"]))
    return {
        "schema": "rain-film-audio-timeline-v1",
        "duration": duration,
        "sampleRate": DEFAULT_SAMPLE_RATE,
        "fps": FPS,
        "bpm": BPM,
        "seed": seed,
        "facts": facts,
        "silenceRanges": SILENCE_RANGES,
        "slots": clipped_slots(duration),
        "events": events,
    }


def load_timeline(path: str) -> dict[str, Any]:
    with open(path, "r", encoding="utf-8") as handle:
        timeline = json.load(handle)
    if not isinstance(timeline, dict) or not isinstance(timeline.get("events"), list):
        raise ValueError("Timeline JSON must contain an events array.")
    return timeline


def _pan_gains(pan: float) -> tuple[float, float]:
    # Equal-power panning, normalized so centre is 1.0 on both channels.
    theta = (clamp(pan, -1.0, 1.0) + 1.0) * math.pi * 0.25
    return math.cos(theta) * math.sqrt(2.0), math.sin(theta) * math.sqrt(2.0)


def _envelope(t: float, duration: float, attack: float, release: float, decay: float) -> float:
    if t < 0 or t >= duration:
        return 0.0
    if t < attack:
        env = t / max(attack, 1e-5)
    elif t >= duration - release:
        env = max(0.0, (duration - t) / max(release, 1e-5))
    else:
        env = 1.0
    # Sparse notes should decay immediately enough to leave air around them.
    env *= math.exp(-decay * t / max(duration, 0.08))
    return clamp(env, 0.0, 1.0)


def add_oscillator(
    mix: array.array,
    sample_rate: int,
    total_frames: int,
    start: float,
    duration: float,
    f0: float,
    f1: float,
    amplitude: float,
    pan: float,
    kind: str,
    attack: float,
    release: float,
    decay: float = 0.0,
    seed: int = 0,
) -> None:
    """Mix one deterministic synthesized layer into the interleaved int32 mix."""
    if duration <= 0 or amplitude <= 0:
        return
    first = max(0, int(round(start * sample_rate)))
    last = min(total_frames, int(round((start + duration) * sample_rate)))
    count = last - first
    if count <= 0:
        return
    gl, gr = _pan_gains(pan)
    peak = amplitude * 32767.0
    f0 = max(12.0, float(f0))
    f1 = max(12.0, float(f1))
    inv_sr = 1.0 / sample_rate
    inv_count = 1.0 / max(1, count - 1)
    attack_s = max(0.002, min(attack, duration * 0.48))
    release_s = max(0.006, min(release, max(0.006, duration - attack_s)))
    rng = random.Random(seed ^ 0x51F15E)
    noise_cache = [rng.uniform(-1.0, 1.0) for _ in range(64)] if kind == "noise" else None
    phase = 0.0
    prev_noise = 0.0
    lp_noise = 0.0
    for local in range(count):
        frac = local * inv_count
        freq = f0 * ((f1 / f0) ** frac)
        t = local * inv_sr
        phase += TAU * freq * inv_sr
        if phase > TAU * 1_000_000:
            phase %= TAU
        if kind == "noise":
            raw = noise_cache[(local + seed) & 63] if noise_cache else 0.0
            # Sparse control-rate random values smoothed into a softened noise bed.
            lp_noise += 0.18 * (raw - lp_noise)
            sample = lp_noise * 0.72 + raw * 0.28
        elif kind == "triangle":
            p = (phase / TAU) % 1.0
            sample = 4.0 * abs(p - 0.5) - 1.0
        elif kind == "square":
            sample = 1.0 if math.sin(phase) >= 0 else -1.0
            sample = sample * 0.7 + math.sin(phase * 3.0) * 0.12
        elif kind == "saw":
            p = (phase / TAU) % 1.0
            sample = 2.0 * p - 1.0
        else:
            sample = math.sin(phase)
        env = _envelope(t, duration, attack_s, release_s, decay)
        if kind == "noise":
            # A quick fade at both ends prevents click artifacts in short bursts.
            if local < 40:
                env *= local / 40.0
            if count - local < 80:
                env *= (count - local) / 80.0
        value = sample * env * peak
        idx = (first + local) * 2
        mix[idx] += int(value * gl)
        mix[idx + 1] += int(value * gr)


def add_note(mix: array.array, sample_rate: int, total_frames: int, note: dict[str, Any], seed: int) -> None:
    instrument = str(note.get("instrument", "muted-brass"))
    start = float(note["start"])
    duration = max(0.06, float(note.get("duration", float(note["end"]) - start)))
    frequency = float(note.get("frequency") or midi_to_frequency(note["midi"]))
    velocity = float(note.get("velocity", 0.4))
    pan = float(note.get("pan", 0.0))
    amplitude = clamp(velocity * 0.112, 0.002, 0.14)
    attack, release, decay = NOTE_RECIPES.get(instrument, NOTE_RECIPES["muted-brass"])
    attack = min(attack, duration * 0.44)
    release = min(release, max(0.02, duration - attack))
    gl, gr = _pan_gains(pan)
    first = max(0, int(round(start * sample_rate)))
    last = min(total_frames, int(round((start + duration) * sample_rate)))
    count = last - first
    if count <= 0:
        return
    peak = amplitude * 32767.0
    inv_sr = 1.0 / sample_rate
    inv_count = 1.0 / max(1, count - 1)
    for local in range(count):
        frac = local * inv_count
        t = local * inv_sr
        env = _envelope(t, duration, attack, release, decay)
        if instrument == "muted-brass":
            ph = TAU * frequency * t
            sample = math.sin(ph) * 0.78 + math.sin(ph * 2.001 + 0.13) * 0.22
        elif instrument == "felt-keys":
            ph = TAU * frequency * t
            sample = math.sin(ph) * 0.76 + math.sin(ph * 1.5) * 0.20 + math.sin(ph * 2.0) * 0.05
        elif instrument == "reed-drum":
            ph = TAU * frequency * t
            sample = math.sin(ph) * 0.70 + math.sin(ph * 2.0) * 0.23 + math.sin(ph * 3.0) * 0.07
            if local < int(0.035 * sample_rate):
                click_env = 1.0 - local / max(1, int(0.035 * sample_rate))
                sample += math.sin((local + seed) * 12.9898) * 0.32 * click_env
        elif instrument == "bowed-string":
            ph = TAU * frequency * t
            # Soft saw-like harmonic stack, not an unbandlimited raw sawtooth.
            sample = (
                math.sin(ph) * 0.52
                + math.sin(ph * 1.003 + 0.2) * 0.26
                + math.sin(ph * 2.004) * 0.14
                + math.sin(ph * 3.006) * 0.08
            )
        elif instrument == "water-harmonic":
            ph = TAU * frequency * t
            sample = math.sin(ph) * 0.82 + math.sin(ph * 2.01) * 0.17
        elif instrument == "pedal":
            ph = TAU * frequency * t
            sample = math.sin(ph) * 0.86 + math.sin(ph * 1.5) * 0.14
        else:
            sample = math.sin(TAU * frequency * t)
        value = sample * env * peak
        idx = (first + local) * 2
        mix[idx] += int(value * gl)
        mix[idx + 1] += int(value * gr)


def add_sfx(mix: array.array, sample_rate: int, total_frames: int, event: dict[str, Any]) -> None:
    name = str(event.get("name", ""))
    layers = SFX_LAYERS.get(name, [(0.0, 0.14, 330, 280, 0.045, "triangle", 0.0)])
    start = float(event["start"])
    intensity = clamp(float(event.get("intensity", 0.6)), 0.02, 1.5)
    pan = float(event.get("pan", 0.0))
    seed = int(event.get("seed", 1)) & 0xFFFFFFFF
    for index, (delay, duration, f0, f1, gain, kind, pan_offset) in enumerate(layers):
        attack = 0.035 if name in ("kettle", "wave", "flag") else 0.006
        release = min(duration * 0.55, 0.55)
        decay = 0.0 if kind == "noise" else 0.9
        add_oscillator(
            mix,
            sample_rate,
            total_frames,
            start + delay,
            duration,
            f0,
            f1,
            gain * intensity,
            clamp(pan + pan_offset, -1.0, 1.0),
            kind,
            attack,
            release,
            decay,
            seed + index * 977,
        )


def add_ambience(mix: array.array, sample_rate: int, total_frames: int, timeline: dict[str, Any], seed: int) -> None:
    """Add continuous, scene-shaped stereo noise with smooth block envelopes."""
    rng = random.Random((seed ^ 0x5A17C0DE) & 0xFFFFFFFF)
    raw = rng.randbytes(total_frames * 4)  # 16-bit interleaved stereo, generated in C
    noise = array.array("h")
    noise.frombytes(raw)
    if sys.byteorder != "little":
        noise.byteswap()
    del raw

    ambience_events = [e for e in timeline.get("events", []) if e.get("type") == "ambience"]
    ambience_events.sort(key=lambda e: (float(e["start"]), float(e["end"])))
    block_frames = max(240, int(round(sample_rate * 0.05)))
    block_count = (total_frames + block_frames - 1) // block_frames
    gains: list[float] = []
    low_mix: list[float] = []
    alphas: list[float] = []
    event_index = 0
    previous_gain = 0.0
    for block in range(block_count):
        t = (block * block_frames) / sample_rate
        while event_index + 1 < len(ambience_events) and float(ambience_events[event_index]["end"]) <= t + 1e-9:
            event_index += 1
        current = ambience_events[event_index] if event_index < len(ambience_events) else None
        if current and float(current["start"]) <= t < float(current["end"]):
            scene = str(current.get("scene", "station"))
            level = float(current.get("level", 0.5))
        else:
            scene = "station"
            level = 0.35
        lmixt, alpha = SCENE_BRIGHTNESS.get(scene, SCENE_BRIGHTNESS["station"])
        # A gentle sinusoidal swell keeps the noise bed alive without a rhythm.
        swell = 0.9 + 0.1 * math.sin((t / 17.0) * TAU + 0.4) + 0.04 * math.sin((t / 4.7) * TAU)
        target = level * 0.062 * swell
        # Smooth across roughly a second so district transitions never click.
        if block == 0:
            previous_gain = target * 0.32
        else:
            previous_gain += (target - previous_gain) * 0.24
        gains.append(previous_gain)
        low_mix.append(lmixt)
        alphas.append(alpha)

    lp_l = 0.0
    lp_r = 0.0
    idx = 0
    for block in range(block_count):
        frames_this = min(block_frames, total_frames - block * block_frames)
        g = gains[block] / 32768.0
        mix_low = low_mix[block]
        alpha = alphas[block]
        high_mix = 1.0 - mix_low
        end = idx + frames_this * 2
        while idx < end:
            xl = noise[idx]
            xr = noise[idx + 1]
            lp_l += alpha * (xl - lp_l)
            lp_r += alpha * (xr - lp_r)
            mix[idx] += int((high_mix * xl + mix_low * lp_l) * g)
            mix[idx + 1] += int((high_mix * xr + mix_low * lp_r) * g)
            idx += 2
    del noise


def render_audio(
    timeline: dict[str, Any],
    duration: float,
    sample_rate: int,
    seed: int,
) -> tuple[array.array, dict[str, Any]]:
    total_frames = int(round(duration * sample_rate))
    total_samples = total_frames * 2
    if array.array("i").itemsize != 4:
        raise RuntimeError("This renderer requires 32-bit array('i') integers.")
    mix = array.array("i", [0]) * total_samples

    add_ambience(mix, sample_rate, total_frames, timeline, seed)

    note_events: list[dict[str, Any]] = []
    sfx_events: list[dict[str, Any]] = []
    for event in timeline.get("events", []):
        event_type = event.get("type")
        if event_type == "note":
            start = float(event["start"])
            end = float(event["end"])
            if start < 0 or end > duration + 1e-6 or end <= start:
                continue
            if overlaps_silence(start, end):
                raise ValueError(f"Score note {event.get('id')} overlaps a required score-silence window.")
            add_note(mix, sample_rate, total_frames, event, int(event.get("seed", seed)) & 0xFFFFFFFF)
            note_events.append({
                "start": round(start, 6),
                "end": round(end, 6),
                "motif": event.get("motif"),
                "instrument": event.get("instrument"),
                "midi": event.get("midi"),
                "velocity": round(float(event.get("velocity", 0.0)), 5),
                "pan": round(float(event.get("pan", 0.0)), 4),
            })
        elif event_type == "sfx":
            start = float(event["start"])
            if start >= duration:
                continue
            sfx = dict(event)
            sfx["end"] = min(duration, float(event["end"]))
            sfx["duration"] = sfx["end"] - start
            add_sfx(mix, sample_rate, total_frames, sfx)
            sfx_events.append({
                "start": round(start, 6),
                "end": round(float(sfx["end"]), 6),
                "name": sfx.get("name"),
                "intensity": round(float(sfx.get("intensity", 0.6)), 4),
                "pan": round(float(sfx.get("pan", 0.0)), 4),
                "caption": sfx.get("caption"),
                "direction": sfx.get("direction"),
                "scene": sfx.get("scene"),
                "category": sfx.get("category", "location"),
            })

    # Bring the mix up to a useful listening level using a conservative RMS
    # target. Rare peaks pass through a smooth algebraic ceiling below -1 dBFS;
    # ordinary passages stay linear and the silence windows stay silent.
    peak = 0
    sum_squares = 0.0
    for value in mix:
        magnitude = -value if value < 0 else value
        if magnitude > peak:
            peak = magnitude
        sum_squares += value * value
    target_peak = 32767.0 * (10.0 ** (-1.0 / 20.0))  # 29204.3
    rms_before = math.sqrt(sum_squares / max(1, total_samples)) / 32768.0
    target_rms = 10.0 ** (-19.0 / 20.0)
    scale = target_rms / rms_before if rms_before > 1e-9 else 1.0
    scale = clamp(scale, 0.05, 16.0)

    ceiling = int(math.floor(((2.0 ** 15) - 1) * (10.0 ** (-1.0 / 20.0))))  # 29204
    knee = int(ceiling * 0.62)
    ceiling_span = max(1, ceiling - knee)
    output = array.array("h", [0]) * total_samples
    out_peak = 0
    out_sum_squares = 0.0
    # The smooth shoulder maps any excess into [0, ceiling) without clipping:
    #   mapped = knee + span * (d*(d+2)/(d+1)^2), d >= 0.
    # It is linear below the knee and asymptotically approaches the ceiling.
    for index, value in enumerate(mix):
        scaled = value * scale
        magnitude = -scaled if scaled < 0 else scaled
        if magnitude > knee:
            ratio = (magnitude - knee) / ceiling_span
            mapped = knee + ceiling_span * (ratio * (ratio + 2.0) / ((ratio + 1.0) ** 2))
            scaled = -mapped if scaled < 0 else mapped
        sample_value = int(round(scaled))
        if sample_value > ceiling:
            sample_value = ceiling
        elif sample_value < -ceiling:
            sample_value = -ceiling
        output[index] = sample_value
        sample_magnitude = -sample_value if sample_value < 0 else sample_value
        if sample_magnitude > out_peak:
            out_peak = sample_magnitude
        out_sum_squares += sample_value * sample_value
    if sys.byteorder != "little":
        output.byteswap()
    measured_peak = out_peak
    rms_after = math.sqrt(out_sum_squares / max(1, total_samples)) / 32768.0
    manifest = {
        "schema": "rain-film-audio-render-v1",
        "sourceTimelineSchema": timeline.get("schema"),
        "duration": duration,
        "sampleRate": sample_rate,
        "channels": 2,
        "sampleFrames": total_frames,
        "stereoSamples": total_samples,
        "bitDepth": 16,
        "seed": seed,
        "normalization": {
            "applied": abs(scale - 1.0) > 1e-6,
            "method": "RMS target gain with smooth algebraic ceiling below -1 dBFS",
            "scale": round(scale, 8),
            "rmsTargetDbFS": -19.0,
            "rmsBeforeDbFS": round(20.0 * math.log10(max(rms_before, 1e-9)), 4),
            "rmsAfterDbFS": round(20.0 * math.log10(max(rms_after, 1e-9)), 4),
            "softCeilingInt16": ceiling,
            "softKneeInt16": knee,
            "peakInt16": measured_peak,
            "targetCeilingDbFS": -1.0,
            "measuredPeakDbFS": round(20.0 * math.log10(max(1, measured_peak) / 32767.0), 4),
        },
        "scoreSilenceRanges": SILENCE_RANGES,
        "slots": timeline.get("slots", clipped_slots(duration)),
        "scoreEvents": note_events,
        "sfxEvents": sfx_events,
        "captions": [
            {
                "start": event["start"],
                "end": event["end"],
                "text": event["caption"],
                "direction": event.get("direction"),
                "sound": event.get("name"),
            }
            for event in sfx_events
            if event.get("caption")
        ],
        "locationSoundRemainsInScoreSilence": True,
        "voiceCues": {
            "spokenTakesIncluded": False,
            "note": "No recorded performances were supplied; the four optional voice windows stay as witnessed actions and location sound.",
        },
    }
    return output, manifest


def write_wav(path: Path, pcm: array.array, sample_rate: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as handle:
        handle.setnchannels(2)
        handle.setsampwidth(2)
        handle.setframerate(sample_rate)
        handle.setnframes(len(pcm) // 2)
        handle.writeframes(pcm.tobytes())


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Synthesize The Rain Stops Here film soundtrack.")
    parser.add_argument("--out", required=True, help="Destination WAV path.")
    parser.add_argument("--duration", type=float, default=DEFAULT_DURATION, help="Duration in seconds (default 350).")
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED, help="Deterministic unsigned seed (default 612).")
    parser.add_argument("--facts", help="Optional JSON path containing journey facts.")
    parser.add_argument("--timeline", help="Optional timeline JSON from offline-score.js scoreTimeline().")
    parser.add_argument("--sample-rate", type=int, default=DEFAULT_SAMPLE_RATE, help="Sample rate (default 48000).")
    parser.add_argument("--manifest", help="Optional timing/provenance manifest JSON path.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if not math.isfinite(args.duration) or args.duration <= 0 or args.duration > 3600:
        raise SystemExit("--duration must be finite, positive and no more than 3600 seconds.")
    if args.sample_rate < 8000 or args.sample_rate > 192000:
        raise SystemExit("--sample-rate must be between 8000 and 192000.")
    seed = args.seed & 0xFFFFFFFF
    facts: dict[str, Any] = {}
    if args.facts:
        with open(args.facts, "r", encoding="utf-8") as handle:
            facts = normalized_facts(json.load(handle))
    if args.timeline:
        timeline = load_timeline(args.timeline)
        effective_duration = min(args.duration, float(timeline.get("duration", args.duration)))
    else:
        timeline = build_default_timeline(args.duration, seed, facts)
        effective_duration = args.duration

    pcm, manifest = render_audio(timeline, effective_duration, args.sample_rate, seed)
    out_path = Path(args.out)
    write_wav(out_path, pcm, args.sample_rate)
    digest = hashlib.sha256(out_path.read_bytes()).hexdigest()
    manifest["output"] = {
        "file": out_path.name,
        "bytes": out_path.stat().st_size,
        "sha256": digest,
    }
    if args.manifest:
        manifest_path = Path(args.manifest)
        manifest_path.parent.mkdir(parents=True, exist_ok=True)
        with open(manifest_path, "w", encoding="utf-8") as handle:
            json.dump(manifest, handle, indent=2, ensure_ascii=False)
            handle.write("\n")
    print(json.dumps({
        "ok": True,
        "out": str(out_path),
        "duration": effective_duration,
        "sampleRate": args.sample_rate,
        "sampleFrames": manifest["sampleFrames"],
        "scoreEvents": len(manifest["scoreEvents"]),
        "sfxEvents": len(manifest["sfxEvents"]),
        "peakInt16": manifest["normalization"]["peakInt16"],
        "bytes": out_path.stat().st_size,
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

