# Research (checked 2026-12-24)
| Need | Decision | Why / risk | Source |
|---|---|---|---|
| Host .NET | MonsterASP.NET free (owner's choice) | 256 MB RAM, 5 GB, EU only, no guarantees | https://www.monsterasp.net/ASP.NET-Freehosting/ |
| Host Python models | Vercel container (Beta) | Measured peak 729 MB, so not on Monster free; Hobby plan is non-commercial | https://vercel.com/docs/functions/runtimes/container |
| Read text | RapidOCR (PaddleOCR models, ONNX) now; add the Arabic PP-OCRv5 model | Current package reads Latin and Chinese only | https://huggingface.co/mxaln/docscanner-ocr |
| Field roles | Own model: character n-grams + position, logistic regression | Built in ml/; synthetic training only | - |
| Logo, icon, QR | D-FINE nano, fine-tuned | Apache-2.0; needs GPU and real cards | https://github.com/Peterande/D-FINE |
| Remove content | LaMa ONNX | CPU time unmeasured | https://huggingface.co/sapienkit/LaMa-ONNX |
| CMYK PDF | Spike PDFsharp against QuestPDF | PDFsharp has CMYK but no Arabic letter shaping; QuestPDF shapes Arabic, is free under USD 1M revenue, CMYK to be confirmed | https://www.pdfsharp.net/wiki/PDFsharpFAQ.ashx , https://questpdf.com/pricing.html |

## Field model, first run
Synthetic test with words not seen in training: 85.6% overall. Name, phone, email, web over 99% F1; address 93%; title 74%; other 54%; company 53%.
Two real card images: 11 of 13 lines right; both wrong lines were an address read as a title.
