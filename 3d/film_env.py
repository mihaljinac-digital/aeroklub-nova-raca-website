# Okoliš: aerodromsko polje u zlatnom satu i studio u bojama poglavlja. Uključuje se u film.py.
import numpy as np
rs=np.random.default_rng(5)
POLJE=D.collections.new('polje');STUDIO=D.collections.new('studio')
for c in(POLJE,STUDIO):S.collection.children.link(c)
def mesh(name,vs,fs,mat,col):
    me=D.meshes.new(name);me.from_pydata([tuple(map(float,v)) for v in vs],[],fs);o=D.objects.new(name,me);col.objects.link(o)
    if mat:me.materials.append(mat)
    return o
def mat(n):m=D.materials.new(n);m.use_nodes=True;return m,nodes(m)
def nd(t,k,**kw):
    n=t.nodes.new(k)
    for q,v in kw.items():setattr(n,q,v)
    return n
def nz(t,sc,det=6,ro=.6,vec=None):
    n=nd(t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=ro
    t.links.new(vec or nd(t,'ShaderNodeNewGeometry').outputs['Position'],n.inputs['Vector']);return n.outputs['Fac']
def mr(t,f,p,q,r=0,s=1,smooth=True):
    n=nd(t,'ShaderNodeMapRange',interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR');t.links.new(f,n.inputs[0])
    for i,v in enumerate((p,q,r,s)):n.inputs[i+1].default_value=v
    return n.outputs[0]
def mth(t,op,p,q=None):
    n=nd(t,'ShaderNodeMath',operation=op)
    for i,v in enumerate((p,q)):
        if v is None:continue
        if hasattr(v,'node'):t.links.new(v,n.inputs[i])
        else:n.inputs[i].default_value=v
    return n.outputs[0]
def mx(t,f,p,q,mode='MIX'):
    n=nd(t,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for s,v in((n.inputs[0],f),(n.inputs[6],p),(n.inputs[7],q)):
        if hasattr(v,'node'):t.links.new(v,s)
        else:s.default_value=v
    return n.outputs[2]
# --- nebo ---
AZ=math.radians(295-57.6);SUNV=V((-math.cos(AZ),math.sin(AZ),0));EL=math.radians(15);sund=V((SUNV.x*math.cos(EL),SUNV.y*math.cos(EL),math.sin(EL)))
wo=D.worlds.new('nebo');wo.use_nodes=True;t=nodes(wo);ou=nd(t,'ShaderNodeOutputWorld');bg=nd(t,'ShaderNodeBackground');t.links.new(bg.outputs[0],ou.inputs[0])
sky=nd(t,'ShaderNodeTexSky');sky.sky_type='MULTIPLE_SCATTERING';sky.sun_disc=False;sky.sun_elevation=math.radians(13);sky.sun_rotation=math.atan2(sund.x,sund.y);sky.altitude=120;sky.aerosol_density=1.6
ge=nd(t,'ShaderNodeTexCoord');sp=nd(t,'ShaderNodeSeparateXYZ');t.links.new(ge.outputs['Generated'],sp.inputs[0])
def cloud(ox,oy,sc,det):
    z=mth(t,'ADD',mth(t,'MAXIMUM',sp.outputs[2],0.),.09);cb=nd(t,'ShaderNodeCombineXYZ');t.links.new(mth(t,'ADD',mth(t,'DIVIDE',sp.outputs[0],z),ox),cb.inputs[0]);t.links.new(mth(t,'ADD',mth(t,'MULTIPLY',mth(t,'DIVIDE',sp.outputs[1],z),1.25),oy),cb.inputs[1]);cb.inputs[2].default_value=3.7
    n=nd(t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=.56;n.inputs['Distortion'].default_value=.25;t.links.new(cb.outputs[0],n.inputs['Vector']);return n.outputs['Fac']
d1=cloud(0,0,.42,12);d2=cloud(sund.x*.30,sund.y*.30,.42,5);cov=mr(t,d1,.50,.66);lit=mr(t,mth(t,'SUBTRACT',d1,d2),-.05,.10)
cc_=mx(t,lit,(.115,.105,.145,1),(1.05,.84,.66,1));fadeh=mr(t,sp.outputs[2],.015,.12)
base=mx(t,1.0,sky.outputs[0],(.105,.105,.105,1),'MULTIPLY');haz=mx(t,mr(t,sp.outputs[2],-.02,.20),(.66,.52,.42,1),(0,0,0,1));base=mx(t,.42,base,haz,'ADD')
t.links.new(mx(t,mth(t,'MULTIPLY',mth(t,'MULTIPLY',cov,fadeh),.90),base,cc_),bg.inputs[0]);bg.inputs[1].default_value=1.0
sun=D.objects.new('sunce',D.lights.new('sunce','SUN'));sun.data.energy=5.6;sun.data.angle=math.radians(.9);sun.data.color=(1,.74,.50);sun.rotation_euler=sund.to_track_quat('Z','Y').to_euler();POLJE.objects.link(sun)
# --- tlo: tlocrt piste 05/23 po mjeri. a = PX-x (metri od praga 05), l = y (desno) ---
import json
PX=6.0;OT=R+'/out/tex/';PL=json.load(open(OT+'tlocrt.json'));XY=lambda a,l:(PX-a,l)
m,t=mat('tlo');ou=nd(t,'ShaderNodeOutputMaterial');b=nd(t,'ShaderNodeBsdfPrincipled');t.links.new(b.outputs[0],ou.inputs[0]);gp=nd(t,'ShaderNodeNewGeometry').outputs['Position'];xy=nd(t,'ShaderNodeSeparateXYZ');t.links.new(gp,xy.inputs[0])
aa=mth(t,'SUBTRACT',PX,xy.outputs[0]);ll=xy.outputs[1];ay=mth(t,'ABSOLUTE',ll)
def im(f,vec,cs='sRGB',ext='REPEAT'):
    i=nd(t,'ShaderNodeTexImage',extension=ext);i.image=D.images.load(OT+f,check_existing=True);i.image.colorspace_settings.name=cs;t.links.new(vec,i.inputs[0]);return i.outputs[0]
def loc(a0,w,l0,h,jit=0,js=2.2):
    c=nd(t,'ShaderNodeCombineXYZ');p_,q_=aa,ll
    if jit:
        f=nd(t,'ShaderNodeTexNoise');f.inputs['Scale'].default_value=js;f.inputs['Detail'].default_value=8;f.inputs['Roughness'].default_value=.72;t.links.new(gp,f.inputs['Vector']);z=nd(t,'ShaderNodeSeparateColor');t.links.new(f.outputs['Color'],z.inputs[0]);p_=mth(t,'ADD',p_,mth(t,'MULTIPLY',mth(t,'SUBTRACT',z.outputs[0],.5),jit));q_=mth(t,'ADD',q_,mth(t,'MULTIPLY',mth(t,'SUBTRACT',z.outputs[1],.5),jit))
    t.links.new(mth(t,'DIVIDE',mth(t,'SUBTRACT',p_,a0),w),c.inputs[0]);t.links.new(mth(t,'DIVIDE',mth(t,'SUBTRACT',q_,l0),h),c.inputs[1]);return c.outputs[0]
def ch(c,i):
    z=nd(t,'ShaderNodeSeparateColor');t.links.new(c,z.inputs[0]);return z.outputs[i]
def surf(f,size,rot=0,cs='sRGB'):
    mp=nd(t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(1/size,)*3;mp.inputs['Rotation'].default_value=(0,0,rot);t.links.new(gp,mp.inputs[0]);return im(f,mp.outputs[0],cs)
M=lambda f,j=0,js=2.2:im(f,loc(-60,180,-40,80,j,js),'Non-Color','CLIP')
pnt=ch(M('m_boja.png',.035,14),0);old=ch(M('m_staro.png',1.1),1);new=ch(M('m_novo.png',.12,6),2)
far=im('m_23.png',loc(555,60,-30,60,.5),'Non-Color','CLIP');mid=mth(t,'MULTIPLY',mr(t,mth(t,'ADD',ay,mth(t,'MULTIPLY',mth(t,'SUBTRACT',nz(t,1.3,8,.7),.5),1.1)),5.1,4.95),mth(t,'MULTIPLY',mr(t,aa,118,119),mr(t,aa,561,560)))
dm=mth(t,'FLOORED_MODULO',mth(t,'SUBTRACT',aa,32.2),48.4);dsh=mth(t,'MULTIPLY',mth(t,'MULTIPLY',mr(t,ay,.16,.145),mr(t,dm,29.41,29.39)),mth(t,'MULTIPLY',mr(t,aa,119,120),mr(t,aa,561,560)))
old=mth(t,'MAXIMUM',mth(t,'MAXIMUM',old,mid),ch(far,1));pnt=mth(t,'MAXIMUM',mth(t,'MAXIMUM',pnt,dsh),ch(far,0))
# stara podloga: beton-asfalt s oblutcima (fotografija), mrlje, šav uz sredinu, trava u pukotinama
so=mx(t,mr(t,nz(t,.7,5),.42,.58),surf('staro.png',1.6),surf('staro.png',1.6,2.1));so=mx(t,1,so,mx(t,mr(t,nz(t,.16,8,.7),.3,.7),(1.12,1.05,.95,1),(1.50,1.41,1.25,1)),'MULTIPLY');so=mx(t,mr(t,nz(t,.42,10,.74),.60,.78,0,.55),so,(.075,.068,.060,1))
seam=mth(t,'MULTIPLY',mr(t,mth(t,'ABSOLUTE',mth(t,'SUBTRACT',mth(t,'ADD',ll,mth(t,'MULTIPLY',mth(t,'SUBTRACT',nz(t,.8,4),.5),.25)),-1.45)),.05,.01),mr(t,nz(t,.5,6),.45,.6));so=mx(t,mth(t,'MULTIPLY',seam,.7),so,(.07,.075,.035,1))
# platforma lijevo od praga: tamne uljne mrlje i pojasi suhe trave
apr=mth(t,'MULTIPLY',mr(t,aa,-.8,-2.),mr(t,ll,-5.2,-6.));st=nd(t,'ShaderNodeMapping');st.inputs['Scale'].default_value=(.9,.28,1);st.inputs['Rotation'].default_value=(0,0,-.35);t.links.new(gp,st.inputs[0])
def nst(sc,w):
    n_=nd(t,'ShaderNodeTexNoise');n_.inputs['Scale'].default_value=sc;n_.inputs['Detail'].default_value=9;n_.inputs['Roughness'].default_value=.7;t.links.new(st.outputs[0],n_.inputs['Vector']);n_.noise_dimensions='4D';n_.inputs['W'].default_value=w;return n_.outputs[0]
so=mx(t,mth(t,'MULTIPLY',apr,mr(t,nst(.9,1.),.57,.68,0,.75)),so,(.040,.038,.038,1));so=mx(t,mth(t,'MULTIPLY',apr,mr(t,nst(.7,7.),.61,.70,0,.7)),so,(.13,.095,.040,1))
# novi asfalt: tamniji, prašnjavi tragovi vožnje
sn=mx(t,mr(t,nz(t,.8,5),.42,.58),surf('novo.png',1.05),surf('novo.png',1.05,1.7));sn=mx(t,1,sn,mx(t,mr(t,nz(t,.25,8,.7),.35,.68),(.92,.88,.84,1),(1.55,1.45,1.30,1)),'MULTIPLY')
arcv=mth(t,'ABSOLUTE',mth(t,'SUBTRACT',mth(t,'ADD',ll,mth(t,'MULTIPLY',mth(t,'POWER',mth(t,'ADD',aa,1.),2.),-.0008)),.97));sn=mx(t,mth(t,'MULTIPLY',mth(t,'MULTIPLY',mr(t,arcv,.13,.03),mr(t,nz(t,1.2,8),.35,.6)),.45),sn,(.20,.18,.155,1))
wh=(.90,.89,.865,1);chip=mr(t,surf('staro_h.png',1.6,0,'Non-Color'),.06,.20);pn=mth(t,'MULTIPLY',pnt,mx(t,new,mr(t,chip,0,1,.80,1),(.985,.985,.985,1)))
gr=mx(t,mr(t,nz(t,.12,8,.7),.35,.65),tex(t,'grass/diff.jpg',2.0),tex(t,'grass/diff.jpg',3.1,rot=1.1));gr=mx(t,.62,gr,mx(t,mr(t,nz(t,.05,6),.38,.64),(.040,.086,.014,1),(.080,.115,.026,1)))
gr=mx(t,1,gr,mx(t,mr(t,nz(t,26,6,.75),.36,.62),(.42,.46,.40,1),(1.30,1.28,1.15,1)),'MULTIPLY')
ok=im('m_okolo.png',loc(-120,420,-90,180,.5,1.),'Non-Color','CLIP');crt=ch(im('m_crta.png',loc(-120,420,-90,180),'Non-Color','CLIP'),0)
bare=mx(t,mr(t,nz(t,3,8,.7),.3,.7),(.20,.150,.095,1),(.34,.27,.185,1));gr=mx(t,ch(ok,2),gr,bare);gr=mx(t,ch(ok,1),gr,mx(t,.5,bare,surf('staro.png',1.6)));gr=mx(t,ch(ok,0),gr,mx(t,crt,mx(t,1,surf('novo.png',1.05),(3.2,3.1,3.0,1),'MULTIPLY'),(.6,.6,.58,1)))
c_=mx(t,new,mx(t,old,gr,so),sn);t.links.new(mx(t,pn,c_,wh),b.inputs['Base Color']);b.inputs['Specular IOR Level'].default_value=.35;t.links.new(mr(t,new,0,1,.92,.78),b.inputs['Roughness'])
hh=mx(t,new,mx(t,old,tex(t,'grass/disp.jpg',2.0,'Non-Color'),surf('staro_h.png',1.6,0,'Non-Color')),surf('novo_h.png',1.05,0,'Non-Color'));bu=nd(t,'ShaderNodeBump');t.links.new(mr(t,new,0,1,.008,.0035),bu.inputs['Distance']);bu.inputs['Strength'].default_value=.8;t.links.new(mx(t,mth(t,'MULTIPLY',pnt,.6),hh,(.5,.5,.5,1)),bu.inputs['Height']);t.links.new(bu.outputs[0],b.inputs['Normal'])
mesh('tlo',[(-1500,-1500,0),(1500,-1500,0),(1500,1500,0),(-1500,1500,0)],[(0,1,2,3)],m,POLJE)
def inpoly(P,poly):
    q=np.array(poly);x,y=P[:,0],P[:,1];r=np.zeros(len(P),bool);j=len(q)-1
    for i in range(len(q)):
        c=((q[i,1]>y)!=(q[j,1]>y))&(x<(q[j,0]-q[i,0])*(y-q[i,1])/(q[j,1]-q[i,1]+1e-12)+q[i,0]);r^=c;j=i
    return r
def dline(P,ln):
    r=np.full(len(P),1e9)
    for p_,q_ in zip(ln[:-1],ln[1:]):
        p_,q_=np.array(p_),np.array(q_);d=q_-p_;u=np.clip(((P-p_)@d)/(d@d),0,1);r=np.minimum(r,np.linalg.norm(P-p_-u[:,None]*d,axis=1))
    return r
def sideof(P,ln):
    # + = desno od linije (gledano u smjeru rasta a)
    q=np.array(sorted(ln));return P[:,1]-np.interp(P[:,0],q[:,0],q[:,1])
# --- trava: busenovi vlati, raspršeni instancama ---
m,t=mat('vlat');ou=nd(t,'ShaderNodeOutputMaterial');b=nd(t,'ShaderNodeBsdfPrincipled');oi=nd(t,'ShaderNodeObjectInfo');cr=nd(t,'ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(.040,.095,.013,1);cr.color_ramp.elements[1].color=(.24,.22,.07,1);q=cr.color_ramp.elements.new(.62);q.color=(.080,.135,.024,1);t.links.new(oi.outputs['Random'],cr.inputs[0]);t.links.new(cr.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.55
tl=nd(t,'ShaderNodeBsdfTranslucent');t.links.new(cr.outputs[0],tl.inputs[0]);ms=nd(t,'ShaderNodeMixShader');ms.inputs[0].default_value=.35;t.links.new(b.outputs[0],ms.inputs[1]);t.links.new(tl.outputs[0],ms.inputs[2]);t.links.new(ms.outputs[0],ou.inputs[0]);mv=m
GR=D.collections.new('busenovi')
for k in range(6):
    vs=[];fs=[]
    for i in range(70 if k<5 else 26):
        r=.17*math.sqrt(rs.random());an=rs.random()*6.283;h=(.06+.10*rs.random())*(1 if k<4 else 1.7+rs.random());ben=(.2+.6*rs.random())*h;da=rs.random()*6.283;w=.0018+.0020*rs.random();x0,y0=r*math.cos(an),r*math.sin(an);px_,py_=-math.sin(da)*w,math.cos(da)*w;n0=len(vs)
        for j in range(5):
            u=j/4;cx_=x0+math.cos(da)*ben*u*u;cy_=y0+math.sin(da)*ben*u*u;z=h*(u-.18*u*u);tp=1-u**2*.95;vs+=[(cx_-px_*tp,cy_-py_*tp,z),(cx_+px_*tp,cy_+py_*tp,z)]
        fs+=[(n0+2*j,n0+2*j+1,n0+2*j+3,n0+2*j+2) for j in range(4)]
    o=mesh(f'busen{k}',vs,fs,mv,GR)
def setr(n,lo,hi):
    e=[i for i in n.inputs if i.enabled and i.name in('Min','Max')];e[0].default_value=lo;e[1].default_value=hi
outr=lambda n:next(q for q in n.outputs if q.enabled)
def scatter(name,pts,col,smin,smax,colto):
    # jedna mreža točaka + geometry nodes instance
    me=D.meshes.new(name);me.from_pydata(pts,[],[]);o=D.objects.new(name,me);colto.objects.link(o);ng=D.node_groups.new(name,'GeometryNodeTree');ng.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry');ng.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    n=ng.nodes;i=n.new('NodeGroupInput');u=n.new('NodeGroupOutput');ip=n.new('GeometryNodeInstanceOnPoints');ci=n.new('GeometryNodeCollectionInfo');ci.inputs[0].default_value=col;ci.inputs[1].default_value=True;ci.inputs[2].default_value=True
    rr_=n.new('FunctionNodeRandomValue');rr_.data_type='FLOAT_VECTOR';setr(rr_,(-.08,-.08,0),(.08,.08,6.283));rv=n.new('FunctionNodeRandomValue');rv.data_type='FLOAT';setr(rv,smin,smax)
    k=ng.links;k.new(i.outputs[0],ip.inputs['Points']);k.new(ci.outputs[0],ip.inputs['Instance']);ip.inputs['Pick Instance'].default_value=True;k.new(outr(rr_),ip.inputs['Rotation']);k.new(outr(rv),ip.inputs['Scale']);k.new(ip.outputs[0],u.inputs[0]);o.modifiers.new('g','NODES').node_group=ng;return o
al=[]
for n_,a0,a1,l0,l1 in((130000,-30,44,-20,20),(90000,-60,130,-34,46),(120000,120,600,-32,42)):al.append(np.stack([rs.uniform(a0,a1,n_),rs.uniform(l0,l1,n_)],1))
al=np.concatenate(al);nzv=.35*np.sin(al[:,0]*2.1+np.sin(al[:,1]*3.))+.25*np.sin(al[:,1]*2.7+al[:,0]*4.3)
hard=(inpoly(al,PL['apron'])|((np.abs(al[:,1])<5.05+nzv*.35)&(al[:,0]>-1)))
rub=hard&(rs.random(len(al))<.0012)&~inpoly(al,PL['novo'])&(np.abs(al[:,0])>1.2)&~((al[:,0]>10)&(al[:,0]<18))&(np.abs(al[:,1])>.4);keep=(~hard|rub)&(dline(al,PL['road'])>4.2)&(dline(al,PL['track'])>1.7)&(sideof(al,PL['kukL'])>0)&(sideof(al,PL['hedge'])<9)
scatter('trava',[(PX-a,l,0.) for a,l in al[keep&~rub].tolist()],GR,.4,.95,POLJE);scatter('travke',[(PX-a,l,-.01) for a,l in al[rub].tolist()],GR,.18,.5,POLJE)
# kukuruz (kao na slikama iz kolovoza) i živica
KU=D.collections.new('kukuruz');m,t=mat('kuk');ou=nd(t,'ShaderNodeOutputMaterial');b=nd(t,'ShaderNodeBsdfPrincipled');oi=nd(t,'ShaderNodeObjectInfo');sz=nd(t,'ShaderNodeSeparateXYZ');t.links.new(nd(t,'ShaderNodeTexCoord').outputs['Object'],sz.inputs[0]);cl=mx(t,mr(t,sz.outputs[2],.3,1.3),(.24,.17,.07,1),mx(t,oi.outputs['Random'],(.060,.115,.020,1),(.17,.165,.045,1)));t.links.new(cl,b.inputs['Base Color']);b.inputs['Roughness'].default_value=.5;tl=nd(t,'ShaderNodeBsdfTranslucent');t.links.new(cl,tl.inputs[0]);ms=nd(t,'ShaderNodeMixShader');ms.inputs[0].default_value=.3;t.links.new(b.outputs[0],ms.inputs[1]);t.links.new(tl.outputs[0],ms.inputs[2]);t.links.new(ms.outputs[0],ou.inputs[0])
for k in range(4):
    vs=[(-.012,0,0),(.012,0,0),(.008,0,2.3),(-.008,0,2.3),(0,-.012,0),(0,.012,0),(0,.008,2.3),(0,-.008,2.3)];fs=[(0,1,2,3),(4,5,6,7)]
    for i in range(12):
        z0=.35+i*.155;an=i*math.pi+rs.normal()*.5;ln=.75-.03*abs(i-6);n0=len(vs)
        for j in range(6):
            u=j/5;r=ln*u*(1-.15*u);z=z0+.42*u-.75*u*u;w=.038*(1-u**3);dx,dy=math.cos(an),math.sin(an);vs+=[(dx*r-dy*w,dy*r+dx*w,z),(dx*r+dy*w,dy*r-dx*w,z)]
        fs+=[(n0+2*j,n0+2*j+1,n0+2*j+3,n0+2*j+2) for j in range(5)]
    for i in range(6):
        an=i*1.05;n0=len(vs);vs+=[(0,0,2.25),(.01,0,2.25),(.13*math.cos(an),.13*math.sin(an),2.62)];fs.append((n0,n0+1,n0+2))
    mesh(f'kuk{k}',vs,fs,m,KU)
def rows(ln,sg,depth,step,a0,a1):
    # redovi paralelni s rubom njive
    q=np.array(sorted(ln));o=[]
    for r in np.arange(.4,depth,.72):
        a=np.arange(a0,a1,step)+rs.normal(size=int(np.ceil((a1-a0)/step)))*.04;l=np.interp(a,q[:,0],q[:,1])+sg*r*1.05+rs.normal(size=len(a))*.04;o.append(np.stack([a,l],1))
    return np.concatenate(o)
ck=np.concatenate([rows(PL['kukL'],-1,14,.24,-45,170),rows(PL['kukL'],-1,8,.6,170,500)]);ck=ck[dline(ck,PL['road'])>7.5]
# preko ceste: rub njive je okomit na pistu pa se redovi računaju po l
q=np.array(sorted(PL['kukJ'],key=lambda v:v[1]))
for r in np.arange(.4,16,.72):
    l=np.arange(-110,120,.24);a_=np.interp(l,q[:,1],q[:,0])-r*1.1+rs.normal(size=len(l))*.04;ck=np.concatenate([ck,np.stack([a_,l+rs.normal(size=len(l))*.04],1)])
pj=rows(sorted(PL['polje'][1:]),1,9,.34,-14,330);pj=pj[dline(pj,PL['road'])>7];ck=np.concatenate([ck,pj])
scatter('kukuruzi',[(PX-a,l,0.) for a,l in ck.tolist()],KU,.82,1.08,POLJE)
# --- drveće: deblo, grane i lišće ---
m,t=mat('list');ou=nd(t,'ShaderNodeOutputMaterial');b=nd(t,'ShaderNodeBsdfPrincipled');oi=nd(t,'ShaderNodeObjectInfo');cr=nd(t,'ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(.016,.032,.008,1);cr.color_ramp.elements[1].color=(.095,.070,.020,1);t.links.new(oi.outputs['Random'],cr.inputs[0]);cl=mx(t,mr(t,nz(t,1.5),.3,.7),cr.outputs[0],(.055,.075,.016,1));t.links.new(cl,b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6;tl=nd(t,'ShaderNodeBsdfTranslucent');t.links.new(cl,tl.inputs[0]);ms=nd(t,'ShaderNodeMixShader');ms.inputs[0].default_value=.35;t.links.new(b.outputs[0],ms.inputs[1]);t.links.new(tl.outputs[0],ms.inputs[2]);t.links.new(ms.outputs[0],ou.inputs[0]);ml=m
m,t=mat('kora');ou=nd(t,'ShaderNodeOutputMaterial');b=nd(t,'ShaderNodeBsdfPrincipled');b.inputs['Base Color'].default_value=(.045,.032,.022,1);b.inputs['Roughness'].default_value=.9;t.links.new(b.outputs[0],ou.inputs[0]);mk_=m
TR=D.collections.new('stabla')
for k in range(6):
    hgt=8+5*rs.random();wd=(2.6+1.6*rs.random()) if k<4 else 3.2;low=.18 if k<4 else .02;hgt=hgt if k<4 else 3.4;bl=[]
    for i in range(62):
        u=rs.random();zc=hgt*(low+.12+(1-low-.18)*u);rm=wd*math.sin(math.pi*min(1,.18+.80*(1-u)**.8))**.8;an=rs.random()*6.283;rd=rm*rs.random()**.5*.78;bl.append((rd*math.cos(an),rd*math.sin(an),zc,(.75+.85*rs.random())*(1 if k<4 else .7)))
    n=26000;bi=rs.integers(0,len(bl),n);bb=np.array(bl)[bi];dv=rs.normal(size=(n,3));dv/=np.linalg.norm(dv,axis=1)[:,None];c_=bb[:,:3]+dv*bb[:,3:4]*(rs.random(n)**.35)[:,None]*np.array([1.25,1.25,.85]);u_=rs.normal(size=(n,3));u_/=np.linalg.norm(u_,axis=1)[:,None];v_=np.cross(u_,dv);v_/=np.linalg.norm(v_,axis=1)[:,None]+1e-6;z_=(.07+.07*rs.random(n))[:,None]
    vs=np.stack([c_-u_*z_,c_+v_*z_*.55,c_+u_*z_,c_-v_*z_*.55],1).reshape(-1,3);fs=np.arange(4*n).reshape(-1,4).tolist();me=D.meshes.new(f'stablo{k}');base_=len(vs);vl=vs.tolist()
    for j in range(8):
        for z,r in((0,.20),(hgt*.75,.06)):vl.append((r*math.cos(j*.785),r*math.sin(j*.785),z))
    for j in range(8):fs.append((base_+2*j,base_+2*((j+1)%8),base_+2*((j+1)%8)+1,base_+2*j+1))
    me.from_pydata(vl,[],fs);me.materials.append(ml);me.materials.append(mk_)
    for p_ in me.polygons[-8:]:p_.material_index=1
    TR.objects.link(D.objects.new(f'stablo{k}',me))
tp=[];gz=[]
def along(ln,step,jit,off=0):
    o=[]
    for p_,q_ in zip(ln[:-1],ln[1:]):
        p_,q_=np.array(p_,float),np.array(q_,float);d=q_-p_;L_=np.linalg.norm(d);nn_=max(1,int(L_/step));w=np.array([-d[1],d[0]])/L_
        for i in range(nn_):o.append(p_+d*((i+rs.random())/nn_)+w*(off+rs.normal()*jit))
    return o
# rub šume i drvoredi očitani sa satelitske snimke (x,y pregledne snimke, 1,33 m po točki, prag 05 u 795,437)
g2=lambda x,y:(((x-795)*.844-(y-437)*.536)*1.33,((x-795)*.536+(y-437)*.844)*1.33)
SU=[g2(*v) for v in((1900,40),(1568,235),(1300,395),(1060,535),(945,600),(900,640),(815,605),(700,660),(540,720),(430,790),(300,900))]
for r in range(9):
    for v in along(SU,2.9,3.0,0):tp.append((PX-float(v[0]),float(v[1]+r*6+abs(rs.normal())*2),-.3))
for v in along([g2(*q) for q in((430,150),(440,290),(470,500),(500,700))],9,2):gz.append((PX-float(v[0]),float(v[1]),-.2))
for v in along([g2(*q) for q in((580,300),(760,195),(1060,0),(1400,-210))],10,2.5):gz.append((PX-float(v[0]),float(v[1]),-.2))
for v in along([g2(*q) for q in((1400,0),(1568,125),(1900,360))],11,4):gz.append((PX-float(v[0]),float(v[1]),-.2))
scatter('suma',tp,TR,1.6,2.15,POLJE);scatter('drvoredi',gz,TR,.6,1.1,POLJE)
HG=D.collections.new('grmlje')
for k in(4,5):HG.objects.link(D.objects[f'stablo{k}'])
# niska živica uz jarak: trska i grmlje u nakupinama s prazninama
gust=lambda a:math.sin(a*.21)+math.sin(a*.083+1)
hv=[(PX-float(v[0]),float(v[1]),-.25) for o_ in(-1,.8) for v in along(PL['hedge'],2.2,.9,o_) if gust(v[0])+rs.normal()*.4>.1];scatter('zivica',hv,HG,.28,.62,POLJE)
tv=[(PX-float(v[0]),float(v[1]),-.05) for o_ in np.linspace(-2.4,2.4,9) for v in along(PL['hedge'],.38,.35,o_) if v[0]<330 and gust(v[0])+rs.normal()*.5>-.9];scatter('trska',tv,GR,3.5,9.,POLJE)
# brežuljak s šumom u daljini
m,t=mat('brdo');ou=nd(t,'ShaderNodeOutputMaterial');b=nd(t,'ShaderNodeBsdfDiffuse');t.links.new(mx(t,mr(t,nz(t,.09,8,.75),.35,.65),(.022,.042,.022,1),(.055,.075,.035,1)),b.inputs[0]);hz=nd(t,'ShaderNodeEmission');hz.inputs[0].default_value=(.34,.42,.50,1);hz.inputs[1].default_value=.55;ms=nd(t,'ShaderNodeMixShader');ms.inputs[0].default_value=.38;t.links.new(b.outputs[0],ms.inputs[1]);t.links.new(hz.outputs[0],ms.inputs[2]);t.links.new(ms.outputs[0],ou.inputs[0])
vs=[];fs=[];nn=360
for i in range(nn+1):
    an=2*math.pi*i/nn;hz_=13+5*math.sin(an*3+1)+4*math.sin(an*7+.4)+2*math.sin(an*17)+rs.random()*.8
    for r,z in((760,-2),(860,hz_*.6),(980,hz_),(1150,hz_*.8)):vs.append((r*math.cos(an),r*math.sin(an),z))
fs=[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(nn) for j in range(3)];mesh('brda',vs,fs,m,POLJE)
# --- studio: beskrajna pozadina u boji poglavlja, veliki softboxi ---
m,t=mat('pozadina');ou=nd(t,'ShaderNodeOutputMaterial');b=nd(t,'ShaderNodeBsdfPrincipled');b.inputs['Roughness'].default_value=1;b.inputs['Specular IOR Level'].default_value=0;t.links.new(b.outputs[0],ou.inputs[0]);SB=b.inputs['Base Color'];em=b.inputs['Emission Color'];b.inputs['Emission Strength'].default_value=.42
prf=[(0,0)]+[(r,0) for r in(10,20,26)]+[(26+12*math.sin(q),12-12*math.cos(q)) for q in np.linspace(.15,math.pi/2,14)]+[(38,40)];vs=[];fs=[];nn=96
for i in range(nn):
    for r,z in prf:vs.append((r*math.cos(2*math.pi*i/nn),r*math.sin(2*math.pi*i/nn),z))
k=len(prf)
for i in range(nn):
    for j in range(k-1):fs.append((i*k+j,((i+1)%nn)*k+j,((i+1)%nn)*k+j+1,i*k+j+1))
o=mesh('cyc',vs,fs,m,STUDIO)
for p_ in o.data.polygons:p_.use_smooth=True
SL=[]
def soft(n,loc,to,sx_,sy_,e,col=(1,1,1)):
    l=D.lights.new(n,'AREA');l.shape='RECTANGLE';l.size=sx_;l.size_y=sy_;l.energy=e;l.color=col;o=D.objects.new(n,l);o.location=loc;o.rotation_euler=(V(loc)-V(to)).to_track_quat('Z','Y').to_euler();STUDIO.objects.link(o);SL.append((l,e));o.visible_camera=False
soft('gore',(0,0,11),(0,0,0),22,12,1250);soft('kljuc',(-9,-11,7),(-.5,0,1.2),6,5,560,(1,.95,.88));soft('rub',(6,12,6),(0,0,1.3),9,3,760,(.86,.93,1));soft('nos',(-14,3,3.5),(-2,0,1.2),3,5,170);soft('kabina',(-.2,0,2.2),(-.5,0,1.2),.7,.5,9,(1,.93,.84));soft('rep',(1.6,0,1.95),(1.6,0,1),1.2,.35,8,(.9,.95,1))
ws=D.worlds.new('studio');ws.use_nodes=True;ws.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,.9,1);ws.node_tree.nodes['Background'].inputs[1].default_value=.12
def hexl(h):return [((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in(int(h[i:i+2],16)/255 for i in(1,3,5))]
BANDS=[(0,'#bfa679'),(1.45,'#bfa679'),(1.76,'#8c0b13'),(3.85,'#8c0b13'),(4.15,'#0c1f38'),(5.12,'#0c1f38'),(5.45,'#bfa679'),(10,'#bfa679')]
SKB=[(n_.inputs[k_],n_.inputs[k_].default_value) for m_ in D.materials if m_.use_nodes and m_.name.split('.')[0] in('livery','livery_cowl','wingp','paint','red','white') for n_ in m_.node_tree.nodes if n_.type=='BSDF_PRINCIPLED' for k_ in('Coat Weight','Specular IOR Level')]
def setenv(env,t):
    f=env=='polje';POLJE.hide_render=not f;STUDIO.hide_render=f;S.world=wo if f else ws
    i=next(k for k in range(len(BANDS)-1) if t<=BANDS[k+1][0]);u=seg(t,BANDS[i][0],BANDS[i+1][0]);c=[L(p_,q_,u) for p_,q_ in zip(hexl(BANDS[i][1]),hexl(BANDS[i+1][1]))]
    for l,e in SL:
        if l.name in('kabina','rep'):l.energy=e*seg(t,4.1,4.35)*(1-seg(t,5.05,5.2))
    SB.default_value=(*c,1);em.default_value=(*c,1);S.view_settings.look='AgX - Medium High Contrast' if f else 'AgX - Medium High Contrast';S.view_settings.exposure=.15 if f else .25
