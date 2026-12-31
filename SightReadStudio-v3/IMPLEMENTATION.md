# SightRead Studio v3.0.3
Separate major version. Original v2 at https://nirav2000.github.io/SightReadStudio/ is not changed, including its data key, assets and service worker. v3 is at https://nirav2000.github.io/SightReadStudio-v3/ and uses a separate storage namespace and PWA scope.

## Original proposal acceptance checklist

| Idea | Implementation | Validation |
|---|---|---|
| Learn mode | Wait for correct key(s), optional hint, skip, feedback, first attempt retained | Logic + UI |
| Fluency | Horizontal staff scroll, gold playhead, count-in, metronome, real-time provisional green/amber/red marks, current note accuracy, average timing offset and rhythm | Logic + UI |
| Actual sight reading | Conventional sheet music, fresh passage fingerprint, 30s preparation, one timed attempt with no live corrections; practice retry separately | Logic + UI |
| Note recognition | Exact MIDI number, independent treble/bass, middle C/high C/low C and G/F landmarks, adjacent notes and octave growth | Regression |
| Interval recognition | Repeats, steps, skips, larger leaps; generated drills and individual interval evidence | Regression |
| Rhythm | Crotchets, minims, semibreves, quavers, semiquavers, dotted rhythms, rests, 2/4, 3/4, 4/4 and 6/8; onset and available release scoring | Regression |
| Fingering | Suggested finger numbers, hand positions/position changes and simple crossing patterns; faded when established in adaptive mode; human observations | Human validation required |
| Two hands | Separate, alternating and simultaneous staves; timing and pitch per written staff | Regression; physical hand usage cannot be inferred |
| Patterns | Rule-generated scale shapes, triads, arpeggio-like phrases, controlled intervals | Regression |
| Reading ahead | Fluency cursor, continuation after errors, score-only first reads, continuity and hesitation measures | Regression |
| Expression | Dynamics, articulation, phrasing/position prompts, velocity comparisons, sustain pedal counts, duration ratio where releases available; self/parent observations | Device/human validation required |
| Mastery map | Both clefs independently, all keyboard natural-note locations/octaves; key-signature and rhythmic/interval evidence; colour and sample counts | Regression |
| Adaptive mastery | Heuristic weighted selection, weak/due/new targets, unlock adjacent notes after ≥6 observations, recent ≥85% independent and ≥80% quick correct; separate retention checks | Regression |
| Difficulty | Ten stages, manual or adaptive control, expansion of note range, interval size, tempo, hands, keys, length, fingering demands, two successive successful unseen assessments to advance | Regression |
| Unlimited generation | Deterministic seeded original phrases without runtime AI, duplicate fingerprint checking, variable note range to whole-keyboard map, 1–16 bars, 30–160 BPM | 240 configurations in automated test |
| Accuracy | Correct pitch/octave and timing separately; missed and extra notes, available hold duration and onset offset | Regression |
| Independence | Hints and first attempt captured; guided retries do not erase mistakes; unknown physical technique not automatically scored | Regression |
| Retention | Review scheduling at 1/7/30 days; separate delayed observation metrics | Regression |
| Transfer | Novel score fingerprint and previously encountered concept, no same-passage repetition credit | Regression |
| Daily 5 minute session | Review, weaknesses, new skill, unseen passage; completion history and separate profiles | Logic + UI |
| Learner profiles | Adult/child IDs separate; display names device-local; JSON/CSV backups and merge (v2 is untouched) | Local isolation |
| Firebase | Opt-in existing family authentication; owner-only path, immutable row IDs, shared evidence transport, explicit guest import; no rules change | Integration available, actual account/second-device verification pending |
| Learning SDK | Shared versioned module, per account/learner practice events and session summaries; local-first fallback | Integration available, online verification pending |
| App Monitor | Unique v3 ID; opt-in shared tracker and auto-discovered root folder, no piano history in tracker | Owner opt-in pending |
| Connection | Web MIDI, existing native iPad companion protocol, input choice, last note, timing offset, note-on/off/velocity/sustain; onscreen and computer keyboard fallback | Synthetic data verified; physical Yamaha/Casio/iPad pending |
| PWA | Separate v3 manifest, icon and service worker | Static validation; install on real iPad pending |

## Important interpretation
- Mastery and stage labels are training heuristics, not validated psychological measures or official ABRSM grade equivalences. Begin from an individual baseline; Grade 3 is a target, not a claim.
- Standard MIDI reports keys and key motion; finger identity, actual hand choice, posture, phrasing and absolute loudness are not automatically verified. Suggested fingering must be checked with the teacher when changing keys or positions.
- Timing uses a fixed count-in clock, with optional positive latency compensation. Very late notes beyond the alignment window count as misses/extra. Touchscreen practice is not proof of real two-handed piano competence.
- 1, 7 and 30 day checks measure delay from recorded initial exposure; intervening practice is not excluded. The app displays measured rather than invented scores. 
- Firebase connection is optional and only writes after authenticated owner sync or deliberate guest import. No private learner names, scores or credentials are published. Existing rules forbid other accounts reading/writing family progress. No data migration from v2 occurs.
- Native bridge protocol is supported, but the old installed companion may still load its bundled v2 page. Test the actual device and update its companion routing if necessary.
- Generated exercises are original educational practice fragments. No published songs are reconstructed.
- Source validation: node --check all modules; node --test tests/core.test.mjs. Physical MIDI, authenticated server sync, iPad installation and full browser visual QA are separate checks.

## Links
- [v3](https://nirav2000.github.io/SightReadStudio-v3/)
- [Original complete v2](https://nirav2000.github.io/SightReadStudio/)
- [Piano connection](https://nirav2000.github.io/SightReadStudio-v3/#connect)
- [First-read assessment](https://nirav2000.github.io/SightReadStudio-v3/#assessment)

## 3.0.1 release polish
- Added a non-recording synthetic example at [Scored demo](https://nirav2000.github.io/SightReadStudio-v3/#demo) showing green correct notes, red missing note, amber late note and the gold current-position highlight. No learner evidence is saved.
- Added clickable individual key-signature mastery and targeted rhythm/interval/key reviews, including six/seven sharps and flats. Retention is attributed only when an earlier observation exists and at least one day has elapsed.
- Added archived score review for new completed passages, preserving original notation and scoring (before v3.0.1 only summary data is available).
- Removed inactive hint/skip controls from continuous fluency mode. 
- Independently verified v3 home, generated scrolling score, count-in and abandon, mastery map, hidden first-read preview and 30-second preparation, profile/cloud settings, Learning SDK online connection, and the original v2 link in the live browser. Physical instruments and signed-in Firebase sync remain unverified.

## 3.0.2 release reliability
- Version-qualified module and style URLs and service-worker cache to prevent a stale browser mixing releases.
- Ensures targeted rest examples always contain a rest; interval-target practice does not override target with a randomly selected weak note.

## 3.0.3 musical polish
- Compound 6/8 metre now counts two dotted-crotchet pulses per bar.
- Globally nearest onset alignment prevents an earlier missed repeated pitch from stealing a later correct onset.
- Individually clickable sharp and flat mastery maps, with exact enharmonic keyboard checking and adaptive introduction.
