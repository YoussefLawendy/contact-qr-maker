# Contact QR Maker (rebuild)
Run these in three terminals:

    cd ml  && pip install -r requirements.txt && python train.py && uvicorn service:app --port 8001
    cd api && dotnet run --urls http://localhost:5000
    cd web && npm install && npm run dev

Then open http://localhost:5173.
