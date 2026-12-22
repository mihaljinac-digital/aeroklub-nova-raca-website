# Prave podloge iz fotografija kluba: ispravljanje perspektive tla u bešavne pločice. python s numpy+PIL+scipy
import numpy as np,sys
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
F='../aeroklub-materijali/facebook/ankr_';O='3d/out/tex/'
def rect(fid,hor,f,hc,d0,x0,size,name,px=1024,lift=1.0):
    im=np.asarray(Image.open(F+fid+'.jpg').convert('RGB')).astype(float)/255;H,W=im.shape[:2]
    d=d0+size*(1-(np.arange(px)+.5)/px);x=x0+size*((np.arange(px)+.5)/px);D,X=np.meshgrid(d,x,indexing='ij')
    ys=hor+f*hc/D;xs=W/2+f*X/D;assert ys.max()<H and xs.min()>0 and xs.max()<W,(ys.max(),H,xs.min(),xs.max(),W)
    t=np.stack([map_coordinates(im[...,c],[ys,xs],order=1) for c in range(3)],-1)
    lo=np.stack([gaussian_filter(t[...,c],px/7,mode='reflect') for c in range(3)],-1);t=np.clip(t-lo+lo.mean((0,1)),0,1)
    # bešavno: pretapanje s pomaknutom kopijom na rubovima
    r=np.roll(t,(px//2,px//2),(0,1));e=np.abs(np.linspace(-1,1,px));w=np.clip((np.maximum(*np.meshgrid(e,e))-.62)/.3,0,1)[...,None];w=w*w*(3-2*w);t=t*(1-w)+r*w
    Image.fromarray((np.clip(t*lift,0,1)*255).astype('uint8')).save(O+name+'.png')
    g=t.mean(-1);h=gaussian_filter(g,.8,mode='wrap')-gaussian_filter(g,14,mode='wrap');h=np.clip(.5+h/(6*h.std()),0,1);Image.fromarray((h*255).astype('uint8')).save(O+name+'_h.png');print(name,(t.mean((0,1))*255).round())
rect('10235043182041076',906,1560,1.55,2.35,-.8,1.6,'staro')      # platforma i stara pista
rect('10228931167564534',892,1560,1.55,3.25,-1.15,1.05,'novo')         # novi asfalt
