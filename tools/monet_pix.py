import sys
from PIL import Image, ImageFilter, ImageEnhance
def build(path, W=192, H=108, k=18, blur=1.0, sat=1.35, con=1.15, mode=True, dither=False):
    im = Image.open(path).convert("RGB")
    im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(con)
    sq = im.resize((H*4, H*4), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))
    out = Image.new("RGB", (W, H))
    so, ss = int(W*0.55), 0.45
    for x in range(W):
        u = (x/so)*ss if x < so else ss + (x-so)/(W-so)*(1-ss)
        sx = int(u*(sq.width-4))
        out.paste(sq.crop((sx, 0, sx+4, sq.height)).resize((1, H), Image.BOX), (x, 0))
    q = out.quantize(colors=k, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG if dither else Image.NONE).convert("RGB")
    if mode: q = q.filter(ImageFilter.ModeFilter(3))
    return q
def runs(q):
    px=q.load(); W,H=q.size; n=0
    for y in range(H):
        p=None
        for x in range(W):
            if px[x,y]!=p: n+=1; p=px[x,y]
    return n
if __name__=="__main__":
    for name,kw in [("a",dict(k=18)),("b",dict(k=20,dither=True)),("c",dict(k=24,blur=0.6,mode=False))]:
        q=build(sys.argv[1],**kw); print(name,runs(q)); q.resize((q.width*5,q.height*5),Image.NEAREST).save(f"m_{name}.png")
