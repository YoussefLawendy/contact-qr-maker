# Data model
- Template { id, widthCm, heightCm, sides: { front, back? } }
- Side { imageId, blankId?, detections[] }
- Detection { id, box:{x,y,w,h}, role, confidence, text?, keep }
- Style { fontId?, sizes{role:px}, weights{role}, linked, qr{widthCm,shape,style,dots,eyes,fg,bg,fill} }
- Person { name, title, company, phone, email, address, web }
- Job { id, type: analyse|clean|export, state: queued|running|done|failed, progress, result?, error? }
