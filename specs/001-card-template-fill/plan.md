# Implementation Plan: 001-card-template-fill
**Spec**: ./spec.md
## Technical Context
Single static page (HTML, CSS, vanilla JS, pixel units). qrcode-generator and ExcelJS from jsDelivr. No server. Tests: Playwright, ZXing, pdftoppm.
## Constitution Check
Print truth, scannable first, user decides, known patterns, private by default: pass.
## Design
- QR: average the clean design under the code; tint = 90% white mix; dot = same hue darkened to 6:1 against white. Disc is baked into the raster with a radial feather from 0.52D to 0.64D; dots stay vector.
- Keep: `item.keep`; kept items are neither erased nor redrawn.
- Slot: item `{role:"logo", slot:true}`: no erase; dashed guide on screen only.
- Safe area: SAFE=80. Positions clamp to it.
- Scale: k = min(1, available/needed) over every text of both sides; size = template size x k. Multi-line fields wrap before counting.
- Batch: rows -> form values -> render; PDF writer takes a list of (side,row) pages; limit 200 rows.
