# Card Maker Constitution
## Core Principles
### I. Print truth
What the final check shows is what gets exported. Preview and export use the same layout code. Export is CMYK; text and QR are vectors.
### II. Scannable first
No visual effect may reduce QR contrast below 4.5:1 or cover its quiet zone. The app decodes every exported QR before offering the file.
### III. The user decides
Models only suggest. Every detected object can be kept, relabelled or replaced.
### IV. Plain UI, known patterns
Stepper flow, visible status, 44px touch targets, pixel units only (no rem, no clamp), Tailwind classes rather than inline styles.
### V. Private by design
Uploads go to our own server only, are never used for training without consent, and are deleted when the session expires. No third-party AI service receives a card.
### VI. Measure before claiming
A model or library is adopted only after it beats the current app on the same test cards, with the numbers recorded.
**Version**: 2.0.0 (proposed) | **Ratified**: pending owner approval | **Last amended**: 2026-12-24
