# HTTP API
| Method and path | Body | Returns |
|---|---|---|
| POST /api/templates | images, optional blank copies | { templateId, jobId } |
| POST /api/fonts | ZIP or font files | { fontId, weights[] } |
| POST /api/sheets | xlsx or csv | { columns, people[] } |
| GET /api/jobs/:id | - | Job |
| GET /api/templates/:id | - | Template with detections |
| PATCH /api/templates/:id | detections | Template |
| POST /api/exports | templateId, pages[] with positions from the browser | { jobId } |
| GET /api/exports/:jobId/file | - | PDF |
Errors: { error: { code, message } } with 400, 404, 413, 415 or 500.

## Model service (internal)
POST /analyse (image file) -> { width, height, lines[{ text, box, role, confidence, readScore }] }
