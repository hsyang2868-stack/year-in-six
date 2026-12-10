"""Build a share card from the project's own example cover; no student data."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'video/.deps'))
from PIL import Image,ImageDraw,ImageFont,ImageOps
canvas=Image.new('RGB',(1200,630),'#f7f4ec');draw=ImageDraw.Draw(canvas)
def font(size,weight=650):
 face=ImageFont.truetype(str(ROOT/'public/assets/NotoSansKR.ttf'),size);face.set_variation_by_axes([weight]);return face
draw.text((64,70),'올해의 나',font=font(66),fill='#294b3d')
draw.text((66,170),'여섯 장의 기억',font=font(40),fill='#294b3d')
draw.text((66,285),'초등 고학년의 한 해 회고 앨범',font=font(27,450),fill='#626e66')
draw.text((66,345),'표지 2장 + 기억 사진 6장',font=font(29,500),fill='#294b3d')
draw.text((66,405),'나의 이야기를 8쪽 PDF로',font=font(29,500),fill='#294b3d')
draw.text((66,545),'예시 그림 사용',font=font(20,450),fill='#626e66')
with Image.open(ROOT/'screenshots/2026-12-10-final-review.jpg') as image:
 cover=image.crop((458,699,868,1109));cover=ImageOps.contain(cover,(450,450));canvas.paste(cover,(700,90))
canvas.save(ROOT/'public/assets/share-preview.jpg',quality=92)
