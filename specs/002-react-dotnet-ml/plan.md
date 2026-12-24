# Implementation Plan: React front end, .NET back end, Python models
**Branch**: `002-react-dotnet-ml` | **Date**: 2026-12-24 | **Spec**: ./spec.md

## Summary
A React page, an ASP.NET Core API and a Python model service. The browser keeps the tested layout and QR code and sends finished positions to .NET, which only draws the PDF, so there is one layout implementation.

## Technical Context
**Front end**: React, Vite, Tailwind CSS, react-konva; JavaScript
**API**: ASP.NET Core (.NET 10): uploads, sheets (ClosedXML), jobs, CMYK PDF (library chosen by spike T006)
**Models**: Python, FastAPI, ONNX Runtime; training with scikit-learn and PyTorch
**Storage**: Vercel Blob; no database in version 1
**Hosting**: React on Vercel; .NET API on MonsterASP.NET free (EU, 256 MB RAM, 5 GB); Python model service as a Vercel container (Beta)
**Testing**: xUnit, pytest, Vitest, Playwright
**Constraints**: CPU only; API must fit 256 MB; no lasting files on the model container; API sets CORS for the web app

## Constitution Check
I one layout implementation: pass. II decode check (ZXing.Net) before download: pass. III suggestions only: pass. IV pixel units, Tailwind: pass. V our own services, 1 hour expiry: pass. VI spikes gate each model, the Vercel container and Monster memory: pass.

## Project Structure
```
card-maker/
  web/                 # React
  api/                 # ASP.NET Core
  ml/                  # Python: synth, train, service + Dockerfile
  tests/{cards,e2e}
```
## Flow
upload to Blob -> API asks model service to analyse -> user checks -> clean (blank copy, else LaMa) -> details and layout in browser -> API draws PDF -> decode check -> download
## Complexity Tracking
| Choice | Why | Simpler option rejected |
|---|---|---|
| Two services | Models in Python, API in .NET | ONNX inside .NET: one service, but the owner asked for Python models. Keep as fallback |
