# Tasks: React front end, .NET back end, Python models
Format: `[ID] [P?] [Story] Description`.

## Phase 1: Setup
- [x] T001 Create web (React), api (ASP.NET Core), ml (Python); upload-to-result path tested locally
- [ ] T002 [P] Hello-world api on MonsterASP.NET and ml container on Vercel; record memory, cold start, upload limit
- [ ] T003 [P] Collect 50 real cards with permission and mark them (owner)

## Phase 2: Spikes
- [ ] T004 [P] [US3] Arabic reading model on real cards
- [ ] T005 [P] [US4] LaMa quality and CPU time
- [ ] T006 [P] [US2] PDFsharp vs QuestPDF: CMYK, uploaded font, Arabic

## Phase 3: US1 parity
- [x] T007 [US1] Move layout, fit, QR and colour code into web/src/core with tests
- [ ] T008 [US1] Upload and sheet routes with limits; Blob storage
- [ ] T009 [US1] React steps 1 to 4 and preview
- [ ] T010 [US1] Parity tests on the existing cards

## Phase 4: US2 export
- [ ] T011 [US2] .NET vector CMYK PDF, one stored background
- [ ] T012 [US2] Progress, decode check, time 100 rows

## Phase 5: US3 models
- [x] T013 [US3] Field-role model: synthetic data, training, evaluation (ml/synth.py, ml/train.py)
- [x] T014 [US3] Model service with Latin text reading (ml/service.py)
- [ ] T015 [US3] Better company, title and address data; retrain with the real cards
- [ ] T016 [US3] Add Arabic reading (after T004)
- [ ] T017 [US3] Detector for logo, icon, QR (needs GPU)
- [ ] T018 [US3] Evaluate on held-out real cards against SC-005

## Phase 6: US4, US5
- [ ] T019 [US4] LaMa endpoint if T005 passes
- [ ] T020 [US5] Saved templates (needs consent)

## Phase 7: Release
- [ ] T021 Expiry, rate limit, errors, accessibility, deploy

## Dependencies
T002 before T008; T006 before T011; T007 before T009 and T011; T003 before T015 and T018.
