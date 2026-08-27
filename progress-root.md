# Face Puzzle Progress

## Scope

- Live mirrored camera puzzle, 3×3 tile swapping
- MediaPipe hand landmarks with pinch-to-drag interaction
- Mouse, touch, and keyboard fallbacks
- Responsive Korean-first interface

## Read references

- `oma-frontend/SKILL.md`
- `resources/execution-protocol.md`
- `resources/checklist.md`
- `resources/examples.md`
- `resources/tech-stack.md`
- `resources/tailwind-rules.md`
- `_shared/core/difficulty-guide.md`
- `_shared/core/lessons-learned.md` (Frontend section)
- `_shared/core/clarification-protocol.md`
- `_shared/core/context-budget.md`
- `_shared/core/common-checklist.md`

## Sprints

- [x] Sprint 1: App scaffold and tested puzzle/canvas math
- [x] Sprint 2: Camera canvas and hand tracking
- [x] Sprint 3: Responsive UI and browser verification

## Completion audit

- [x] Identified gesture hysteresis, lost-hand drag, stale keyboard selection, and interrupted-camera gaps
- [x] Added scale-independent pinch math and regression coverage
- [x] Verified real reference-video hand detection and final responsive/browser gates

## Verification corrections

- TypeScript inferred the initial detection cleanup as `() => undefined`; declared the intended `() => void` contract before rerunning checks.
- A Vite hot update briefly ran the new hand-drag effect before its helper update; added an application error boundary and require clean-session evidence for the final gate.
- Camera interruption returned to the retry screen but retained the old elapsed display; reset elapsed time with the rest of the game state.

## Final evidence

- `npm run check`: strict TypeScript, 17 tests, and production build pass
- `npm audit --audit-level=high`: 0 vulnerabilities
- Attached MP4 used as a browser camera stream; MediaPipe detected hands at 2.0–4.5 seconds and rendered the local lime landmark overlay
- Pointer swap, keyboard selection reset, quit/reset, interrupted-camera recovery, and solved-board lock verified in browser
- 320, 768, 1024, and 1440px widths have no document overflow; 844×390 keeps the full camera and start CTA above the fold
- Production preview served application bundle, CSS, favicon, vision bundle, WASM, and hand model with HTTP 200
- Production initial console: 0 errors, 0 warnings; MediaPipe inference: 0 errors and two upstream diagnostic warnings
- Measured contrast ratios range from 7.23:1 to 16.84:1 for primary text/status pairings
