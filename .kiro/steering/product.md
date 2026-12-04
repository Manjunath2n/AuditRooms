# AuditRooms — Steering Guide

## Product Goal
AuditRooms is a horror-themed automated website auditing game built for Kiroween 2026. Users enter any public URL (or pick 1 of 3 presets). A Python backend runs 4 automated engineering tests, and the user explores 4 dark first-person rooms in the browser to collect 4 keys. Real website vulnerabilities spawn jump-scare monsters with procedural horror audio; inspecting a monster reveals the exact code fix.

## Tech Stack & Constraints
- Backend: Python 3.11+, FastAPI, httpx (async), beautifulsoup4, pytest. Zero paid APIs, zero LLM calls.
- Frontend: Next.js (App Router) + Tailwind CSS + Three.js (lightweight first-person 3D corridors with BoxGeometry, FogExp2, SpotLight flashlight, and 2D billboard Sprites for monsters/keys).
- Audio: Pure Web Audio API synthesized horror sounds (heartbeat, metallic screech, static, whispers). Zero external MP3 files.
- All automated scanner rules must have pytest unit tests.