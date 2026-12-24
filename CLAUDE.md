# Contact QR Maker (rebuild)
Business card template filler: React (web/), ASP.NET Core .NET 10 (api/), Python models (ml/).
Plan and tasks: specs/002-react-dotnet-ml/. Principles: .specify/memory/constitution.md (proposed).
legacy/index.html is the working single-page app. The React version must behave like it.

## Rules
- JavaScript, not TypeScript. Pixel units only (no rem, no clamp). Tailwind classes, not inline var() styles.
- Never commit or push without the owner saying yes. The old GitHub repo is public.
- Card images and sheets hold phone numbers and emails: keep them out of git.

## Done
T001, T013, T014: a card image goes React -> .NET -> Python and returns labelled lines.
T007: layout, sizes, fonts, QR and colours are in web/src/core; `npm test` in web/ compares them with legacy/index.html.

## Next
1. Check tools on this Windows PC: node -v (22+), dotnet --list-sdks (10.x), python --version (3.13 or 3.14).
   Install only what is missing. Visual Studio Build Tools are not required.
2. ml: create a venv, pip install -r requirements.txt, python train.py, uvicorn service:app --port 8001
3. api: dotnet run --urls http://localhost:5000     web: npm install && npm run dev
4. Confirm an upload on http://localhost:5173 lists labelled lines.
5. T009 needs T007 only: React steps 1 to 4 and preview, on top of web/src/core.
