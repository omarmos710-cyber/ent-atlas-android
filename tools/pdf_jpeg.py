# Re-encode Flate RGB images in PDFs as JPEG (q85), matching the older Chromium output size.
import sys,io,pikepdf
from pikepdf import PdfImage,Name
from PIL import Image
for fn in sys.argv[1:]:
  pdf=pikepdf.open(fn,allow_overwriting_input=True);n=0
  for obj in pdf.objects:
    if isinstance(obj,pikepdf.Stream) and obj.get('/Subtype')==Name.Image and obj.get('/Filter')==Name.FlateDecode and '/SMask' not in obj and obj.get('/BitsPerComponent')==8:
      try: im=PdfImage(obj).as_pil_image()
      except Exception: continue
      if im.mode not in('RGB','L'): continue
      b=io.BytesIO(); im.save(b,'JPEG',quality=85); 
      obj.write(b.getvalue(),filter=Name.DCTDecode); 
      if im.mode=='RGB': obj.ColorSpace=Name.DeviceRGB
      else: obj.ColorSpace=Name.DeviceGray
      for k in ('/DecodeParms',):
        if k in obj: del obj[k]
      n+=1
  pdf.save(fn,compress_streams=True); print(fn.split('/')[-1],n)
