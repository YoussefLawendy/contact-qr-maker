# Feature Specification: Card template filling, batch data and print-safe layout
**Created**: 2026-12-23 · **Status**: Draft · **Input**: owner's seven requests

## User Scenarios & Testing
- **US1 (P1) Keep or replace.** Each detected object has one "Keep on design" switch. Given a logo, when it is switched to keep, it stays and is not replaced.
- **US2 (P1) Safe fit.** All filled content sits at least 80px inside every edge. Given a long email, when it does not fit, every text shrinks by the same ratio.
- **US3 (P1) Blended QR.** The QR circle takes its tint from the card behind it and fades into it, and still decodes.
- **US4 (P2) Logo slot.** A back design with no logo can mark where the logo goes; the mark shows on screen and is never printed.
- **US5 (P2) Excel batch.** A sheet with one person per row fills the card; the user previews any row and exports all.

### Edge Cases
Headers in other wording or Arabic; phone stored as a number (lost + or leading 0); empty cells; a row without a name (no QR); more than 100 rows; no logo detected on the back.

## Requirements
- **FR-001** Sample the design under the QR; disc = light tint of that colour, dots = dark shade, edge feathered outside the quiet zone.
- **FR-002** One switch per detected object; default on for icons and shapes, off for text, logo, QR.
- **FR-003** A logo slot can be added, dragged and sized on any side; an empty slot prints nothing.
- **FR-004** Import .xlsx or .csv, match columns by header name, show the matched columns, step through rows, export all rows into one PDF; offer a sample sheet.
- **FR-005** 80px safe margin on the 240px-per-cm canvas (3.3 mm), shown as a guide, never exported. Dragging cannot cross it.
- **FR-006** Template font sizes are the maximum. Text shrinks to fit its place.
- **FR-007** One shared scale for all text on both sides, so size ratios are preserved; the app says which field caused it.

## Success Criteria
- **SC-001** No content pixel outside the safe area in any export.
- **SC-002** QR decodes from the exported PDF for every test row.
- **SC-003** Text size ratios before and after scaling differ by under 2%.
- **SC-004** Sheet to exported batch takes three actions: upload, check, download.

## UX laws applied
| Law / principle | Where |
|---|---|
| Hick's law | One switch per object; the role list is only needed when replacing |
| Fitts's law | 44px switches, buttons and row arrows |
| Jakob's law | Same four-step stepper, familiar switches and file pickers |
| Gestalt proximity | Each object's thumbnail, switch and role in one row |
| Postel's law | Loose header matching and phone repair |
| Doherty threshold | Progress messages during reading and batch export |
| Visibility of status, error prevention | Safe-area guide, scale notice, column match summary |

## Assumptions
One company logo for the whole batch. Card is 9 x 5 cm unless changed.
