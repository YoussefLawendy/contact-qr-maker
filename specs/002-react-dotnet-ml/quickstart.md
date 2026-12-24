# Quickstart (once built)
cd ml && pip install -r requirements.txt && python train.py && uvicorn service:app --port 8001
cd api && dotnet run
cd web && npm install && npm run dev
dotnet test && pytest ml && npm --prefix web test
