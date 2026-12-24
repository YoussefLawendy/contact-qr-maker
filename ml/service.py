"""Model service the .NET API calls:  uvicorn service:app --port 8001"""
import io, joblib, numpy as np
from fastapi import FastAPI, HTTPException, UploadFile
from PIL import Image, ImageOps
from rapidocr_onnxruntime import RapidOCR

app, ocr, roles = FastAPI(), RapidOCR(), joblib.load("role_model.joblib")

def analyse_image(img):
    W, H = img.size
    result, _ = ocr(np.array(img)[:, :, ::-1])
    lines = []
    for quad, text, score in result or []:
        xs, ys = [p[0] for p in quad], [p[1] for p in quad]
        lines.append({"text": text, "box": [round(min(xs)), round(min(ys)), round(max(xs) - min(xs)), round(max(ys) - min(ys))], "readScore": round(float(score), 3)})
    if not lines: return []
    top = max(l["box"][3] for l in lines)
    feats = [{"text": l["text"], "h": l["box"][3] / top, "x": l["box"][0] / W, "y": (l["box"][1] + l["box"][3] / 2) / H} for l in lines]
    for line, p in zip(lines, roles.predict_proba(feats)):
        i = int(p.argmax()); line["role"], line["confidence"] = str(roles.classes_[i]), round(float(p[i]), 3)
    return lines

@app.post("/analyse")
async def analyse(file: UploadFile):
    data = await file.read(15 * 1024 * 1024 + 1)
    if len(data) > 15 * 1024 * 1024: raise HTTPException(413, "Image is over 15 MB")
    try: img = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    except Exception: raise HTTPException(415, "Not a readable image")
    return {"width": img.width, "height": img.height, "lines": analyse_image(img)}
