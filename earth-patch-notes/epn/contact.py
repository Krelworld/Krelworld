"""Contact sheet of raw art: python3 -m epn.contact <out.png> <files...>"""
import sys; from PIL import Image, ImageDraw
def sheet(files,out,cols=0,H=640):
    ims=[Image.open(f).convert('RGBA') for f in files]; row=[];x=y=rh=0;pos=[]
    for im in ims:
        s=max(1,round(min(320,H)/im.height)) if im.height<300 else 1
        im=im.resize((im.width*s,im.height*s),0)
        if x+im.width>1900:x=0;y+=rh+18;rh=0
        pos.append((im,x,y));x+=im.width+8;rh=max(rh,im.height)
    c=Image.new('RGB',(1900,y+rh+18),'#7a8694');d=ImageDraw.Draw(c)
    for (im,x,y),f in zip(pos,files):c.paste(im,(x,y),im);d.text((x,y+im.height+2),f.split('/')[-1][:-4],fill='white')
    c.save(out)
if __name__=='__main__':sheet(sys.argv[2:],sys.argv[1])
