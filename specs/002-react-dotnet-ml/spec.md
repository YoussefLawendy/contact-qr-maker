# Feature Specification: React front end, .NET back end, Python models
**Branch**: `002-react-dotnet-ml` | **Created**: 2026-12-24 | **Status**: Draft
**Input**: react, machine learning for every AI part, better performance; then "we will use .net instead of nodejs", "make model with python"; publish on Vercel

## User Scenarios & Testing
### US1 (P1) Same product, new stack
The four steps and every current feature work in the React app: blank-copy upload, keep switches, logo slot, font ZIP, size and weight controls, default sizes (name 144, position 80, contacts 64 px), QR 1.3 cm, shapes, dot and eye styles, colours, Excel/CSV batch, CMYK PDF.
**Test**: the existing test cards give the same or better result than the current page.
### US2 (P1) Fast batch export
Given 100 rows, the PDF is built on the server with a progress bar, and the page stays usable.
### US3 (P1) Own models read the card
Given a card image, our server finds text, logo, icons and QR and suggests a role for each. Arabic and English text are read.
### US4 (P2) Clean removal
Given no blank copy, removed content is filled by an inpainting model without visible blur patches. A blank copy, when given, always wins.
### US5 (P3) Reusable template
A checked template can be saved and reopened without detection running again.

### Edge Cases
Arabic text direction and letter joining; corrupted or huge files; a ZIP with many font files; server busy or restarted during a batch; a model failing to load (manual labelling still works).

## Requirements
- **FR-001** Feature parity with the current page (US1 list).
- **FR-002** Uploads: images up to 15 MB, ZIP up to 25 MB, type checked by content; ZIP entries limited in count and unpacked size.
- **FR-003** Analyse, clean and export run off the request thread, with progress.
- **FR-004** Each detection carries a box, a role and a confidence; low confidence is flagged for the user.
- **FR-005** PDF: background stored once, text as embedded-font vectors, QR as vectors, CMYK.
- **FR-006** Preview and PDF line positions differ by no more than 2 px on the 2160 x 1200 canvas.
- **FR-007** Session files are deleted after 1 hour.

## Key Entities
Template (sides, size, blank copies), Detection (box, role, confidence, keep), Style (font, sizes, weights, colours, QR), Person (one data row), Job (state, progress, result).

## Success Criteria
- **SC-001** Card analysed in 5 s or less on the chosen server (today about 3 s in the browser, built-in reader, test machine).
- **SC-002** 100 people, fronts plus one shared back, exported in 10 s or less.
- **SC-003** Slider changes redraw within 16 ms.
- **SC-004** QR decodes from every exported page.
- **SC-005** At least 95% of content boxes found on a held-out set of 50 real cards, with role accuracy of at least 90%.

## Assumptions
JavaScript, not TypeScript. One company at a time, no accounts in version 1. The server runs on CPU. Hosting is Vercel.
