# Beechcraft A24R Sierra N670ML – proceduralni model. X = prema repu, +Y = desno krilo, Z = gore (metri).
import bpy, bmesh, math, sys, os
from mathutils import Vector as V
R=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
C=bpy.context.scene.collection
MATS={'paint':((.9,.87,.78),0,.35),'red':((.58,.012,.02),0,.35),'glass':((.02,.09,.09),0,.05),'alu':((.62,.64,.66),.9,.35),
'steel':((.35,.36,.38),.95,.32),'dark':((.02,.02,.022),.1,.5),'rubber':((.012,.012,.013),0,.85),'engine':((.27,.29,.31),.75,.42),
'exhaust':((.36,.17,.08),.85,.45),'fuel':((.95,.42,.03),0,.35),'seat':((.25,.09,.04),0,.75),'primer':((.36,.46,.2),.25,.55),
'cable':((.95,.72,.1),.4,.4),'panel':((.05,.055,.06),0,.6),'copper':((.75,.32,.12),.9,.3),'white':((.85,.85,.82),0,.4)}
for n,(c,m,r) in MATS.items():
    a=bpy.data.materials.new(n);a.use_nodes=True;b=a.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=r
    a.diffuse_color=(*c,1)
def mk(name,verts,faces,mat,smooth=True,angle=35):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in verts],[],faces);me.validate()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    o=bpy.data.objects.new(name,me);C.objects.link(o);me.materials.append(bpy.data.materials[mat])
    if smooth:
        for p in me.polygons:p.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(angle))
    return o
def join(name,objs):
    for o in bpy.context.selected_objects:o.select_set(False)
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.name=name;o.data.name=name;return o
def loft(name,rings,mat,cap=True,angle=35):
    n=len(rings[0]);vs=[v for r in rings for v in r];f=[]
    for i in range(len(rings)-1):
        for j in range(n):
            k=(j+1)%n;f.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    if cap:f+=[tuple(range(n)),tuple(range((len(rings)-1)*n,len(rings)*n))]
    return mk(name,vs,f,mat,angle=angle)
def frame(d):
    d=d.normalized();u=d.cross(V((0,0,1)))
    if u.length<1e-3:u=d.cross(V((0,1,0)))
    u.normalize();return u,d.cross(u).normalized()
def cyl(p,q,r,mat,r2=None,n=20):
    p,q=V(p),V(q);u,w=frame(q-p);r2=r if r2 is None else r2
    return loft('c',[[c+(u*math.cos(a)+w*math.sin(a))*rr for a in [2*math.pi*i/n for i in range(n)]] for c,rr in((p,r),(q,r2))],mat)
def lathe(p,axis,prof,mat,n=28,cap=True):
    p=V(p);a=V(axis).normalized();u,w=frame(a)
    return loft('l',[[p+a*x+(u*math.cos(t)+w*math.sin(t))*max(r,1e-4) for t in [2*math.pi*i/n for i in range(n)]] for x,r in prof],mat,cap)
def tube(pts,r,mat,n=10,sub=6):
    P=[V(p) for p in pts];Q=[]
    if len(P)>2:
        E=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]
        for i in range(1,len(E)-2):
            a,b,c,d=E[i-1:i+3]
            for s in range(sub):
                t=s/sub;Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        Q.append(P[-1])
    else:Q=P
    rings=[]
    for i,c in enumerate(Q):
        u,w=frame(Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)])
        rings.append([c+(u*math.cos(a)+w*math.sin(a))*r for a in [2*math.pi*k/n for k in range(n)]])
    return loft('t',rings,mat)
def box(c,s,mat,bev=.01,rot=None):
    x,y,z=[k/2 for k in s];vs=[V((a*x,b*y,d*z)) for a in(-1,1) for b in(-1,1) for d in(-1,1)]
    o=mk('b',vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mat,False)
    if bev:
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,min(s)*.45),segments=2,affect='EDGES',profile=.5);bm.to_mesh(o.data);bm.free()
        for p in o.data.polygons:p.use_smooth=True
        o.data.set_sharp_from_angle(angle=math.radians(50))
    if rot:
        from mathutils import Euler
        m=Euler(rot).to_matrix()
        for v in o.data.vertices:v.co=m@v.co
    for v in o.data.vertices:v.co+=V(c)
    return o
def pchip(xs,ys):
    n=len(xs);h=[xs[i+1]-xs[i] for i in range(n-1)];d=[(ys[i+1]-ys[i])/h[i] for i in range(n-1)]
    m=[d[0]]+[0 if d[i-1]*d[i]<=0 else 3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]) for i in range(1,n-1)]+[d[-1]]
    def f(x):
        x=min(max(x,xs[0]),xs[-1]);i=max(0,min(n-2,next((k for k in range(n-1) if x<=xs[k+1]),n-2)));t=(x-xs[i])/h[i]
        return (2*t**3-3*t*t+1)*ys[i]+(t**3-2*t*t+t)*h[i]*m[i]+(-2*t**3+3*t*t)*ys[i+1]+(t**3-t*t)*h[i]*m[i+1]
    return f
# ---------- TRUP ----------
ST=[(0,1.52,1.00,.43),(.12,1.60,.87,.50),(.5,1.69,.76,.555),(1.12,1.775,.70,.585),(1.4,1.94,.69,.59),(1.75,2.165,.69,.592),(2.05,2.285,.69,.592),(2.7,2.325,.69,.59),
(3.5,2.255,.70,.565),(4.4,2.09,.75,.495),(5.0,1.955,.835,.42),(6.0,1.735,1.05,.275),(6.8,1.58,1.215,.16),(7.42,1.47,1.33,.055)]
xs=[s[0] for s in ST];top,bot,wid=[pchip(xs,[s[k] for s in ST]) for k in(1,2,3)]
def sec(x,n=72,ins=0,sh=1):
    zt,zb,w=top(x)-ins,bot(x)+ins,wid(x)-ins;k=min(1,max(0,(x-4.2)/2.6));zc=1.22*(1-k)+(zt+zb)/2*k
    zt=zc+(zt-zc)*sh;zb=zc+(zb-zc)*sh;w*=sh;eu=2.75-.55*k;el=3.3-1.1*k;r=[]
    for i in range(n):
        a=2*math.pi*i/n;c,s=math.cos(a),math.sin(a);e=eu if s>=0 else el
        r.append(V((x,w*math.copysign(abs(c)**(2/e),c),zc+(zt-zc if s>=0 else zc-zb)*math.copysign(abs(s)**(2/e),s))))
    return r
X0,X1,Z0,Z1=-.3,8.1,.6,3.0
def sideuv(o):
    me=o.data;uv=me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        left=p.center.y<0
        for li in p.loop_indices:
            c=me.vertices[me.loops[li].vertex_index].co;u=(c.x-X0)/(X1-X0);v=(c.z-Z0)/(Z1-Z0)
            uv.data[li].uv=(u,.5+v/2) if left else (1-u,v/2)
def rng(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]
nose=[]
for dx,s in((-.075,.55),(-.068,.72),(-.05,.86),(-.025,.95)):
    r=sec(0,sh=s)
    for v in r:v.x=dx
    nose.append(r)
cowl=loft('skin_cowl',nose+[sec(x) for x in rng(0,1.135,16)],'paint');sideuv(cowl)
fus=loft('skin_fuselage',[sec(x) for x in rng(1.145,7.42,90)]+[[V((7.47,v.y*.4,1.4+(v.z-1.4)*.4)) for v in sec(7.42)]],'paint');sideuv(fus)
for o in(cowl,fus):o['side']=1
inl=[box((-.055,s*.265,1.36),(.05,.27,.15),'dark',.03) for s in(-1,1)]+[box((-.05,0,1.03),(.06,.24,.10),'dark',.03)]
join('ext_inlets',inl)
join('ext_exhaust_pipe',[tube([(.72,.2,.80),(.80,.21,.68),(.90,.215,.60)],.032,'exhaust')])
# ---------- KRILO ----------
def naca(c,t=.15,m=.02,p=.4,n=26,cut0=0,cut1=1):
    U,L=[],[]
    for i in range(n+1):
        x=cut0+(cut1-cut0)*(1-math.cos(math.pi*i/n))/2
        yt=5*t*(.2969*math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4)
        yc=m/p**2*(2*p*x-x*x) if x<p else m/(1-p)**2*((1-2*p)+2*p*x-x*x)
        U.append((x*c,(yc+yt)*c));L.append((x*c,(yc-yt)*c))
    return U[::-1]+L[1:]
LE,CH,ZR=1.86,1.34,.80;D=math.tan(math.radians(6.5))
def wz(y):return ZR+max(0,abs(y)-.5)*D
def wsec(y,cut0=0,cut1=1,ch=CH,le=LE,t=.15,dz=0):
    tw=math.radians(2)
    return [V((le+x*math.cos(tw)+z*math.sin(tw),y,wz(y)+dz+z-x*math.sin(tw)*1.0+.04)) for x,z in naca(ch,t,cut0=cut0,cut1=cut1)]
def planar(o):
    uv=o.data.uv_layers.new(name='UVMap')
    for l in o.data.loops:
        c=o.data.vertices[l.vertex_index].co;uv.data[l.index].uv=(abs(c.y)/5,(c.x-1.5)/2)
for s,S in((-1,'L'),(1,'R')):
    a=loft('w',[wsec(s*y,0,.76) for y in(.40,.9,1.8,2.7,3.6,4.62)],'paint')
    b=loft('w2',[wsec(s*y,.76,1) for y in(.40,.585)],'paint');planar(join('skin_wing_'+S,[a,b]))
    loft('skin_flap_'+S,[wsec(s*y,.768,1) for y in(.60,1.5,2.52)],'paint')
    loft('skin_aileron_'+S,[wsec(s*y,.768,1) for y in(2.545,3.5,4.60)],'paint')
    tip=[]
    for i in range(11):
        a=math.pi/2*i/10;y=4.625+.365*math.sin(a);k=max(.03,math.cos(a))
        c=CH*(.45+.55*k);tip.append(wsec(s*y,ch=c,le=LE+.05*(1-k)+(CH-c)*.42,t=.15*k/(.45+.55*k)+.004))
    loft('skin_tip_'+S,tip,'red')
    box((LE+.12,s*4.80,wz(4.8)+.075),(.10,.05,.035),'glass',.015).name='ext_navlight_'+S
    # unutrašnjost krila
    p=[]
    for y in rng(.62,4.6,13):
        r=wsec(s*y,.02,.74);r2=[v.copy() for v in r];cx=LE+.5;cz=wz(y)+.05
        for v in r2:v.x=cx+(v.x-cx)*.965;v.z=cz+(v.z-cz)*.86
        n=len(r2);inner=[V((cx+(v.x-cx)*.80,v.y,cz+(v.z-cz)*.62)) for v in r2]
        p.append(mk('r',r2+inner,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],'primer'))
    join('int_ribs_'+S,p)
    sp=[]
    for xx,h in((LE+.44,.145),(LE+.96,.085)):
        q=[]
        for y in(.02,4.6):
            z=wz(y)+.055-(xx-LE)*.03;q.append([V((xx-.03,s*y,z-h/2)),V((xx+.03,s*y,z-h/2)),V((xx+.03,s*y,z-h/2+.014)),V((xx+.007,s*y,z-h/2+.014)),V((xx+.007,s*y,z+h/2-.014)),V((xx+.03,s*y,z+h/2-.014)),V((xx+.03,s*y,z+h/2)),V((xx-.03,s*y,z+h/2)),V((xx-.03,s*y,z+h/2-.014)),V((xx-.007,s*y,z+h/2-.014)),V((xx-.007,s*y,z-h/2+.014)),V((xx-.03,s*y,z-h/2+.014))])
        sp.append(loft('s',q,'primer'))
    join('int_spar_'+S,sp)
    ft=[]
    for y in(.72,1.0,1.5,1.92):
        r=wsec(s*y,.04,.30);cx=LE+.23;cz=wz(y)+.05;ft.append([V((cx+(v.x-cx)*.86,v.y,cz+(v.z-cz)*.74)) for v in r])
    T=loft('int_tank_'+S,ft,'fuel');cap=cyl((LE+.24,s*1.75,wz(1.75)+.12),(LE+.24,s*1.75,wz(1.75)+.152),.045,'steel');join('int_tank_'+S,[T,cap])
    cyl((LE+.24,s*1.75,wz(1.75)+.135),(LE+.24,s*1.75,wz(1.75)+.160),.05,'steel').name='ext_fuelcap_'+S
    # glavni stajni trap (vučna ruka)
    gx,gy=2.52,s*1.78;zt=wz(1.78);g=[cyl((gx-.02,gy,zt+.02),(gx+.02,gy,.44),.045,'white'),cyl((gx+.02,gy,.46),(gx+.03,gy,.40),.058,'steel'),
     tube([(gx+.02,gy,.43),(gx+.10,gy,.30),(gx+.13,gy,.19)],.032,'white'),cyl((gx-.05,gy,.60),(gx+.115,gy,.24),.024,'steel'),cyl((gx,gy,.52),(gx-.02,gy-s*.42,zt-.0),.02,'steel'),
     box((gx+.02,gy+s*.085,.60),(.34,.012,.40),'paint',.004,(s*.10,0,0)),cyl((gx+.13,gy-.075*s,.19),(gx+.13,gy+.10*s,.19),.02,'steel')]
    prof=lambda R,w:[(-w*.5,R*.55),(-w*.52,R*.78),(-w*.40,R*.94),(-w*.18,R),(w*.18,R),(w*.40,R*.94),(w*.52,R*.78),(w*.5,R*.55)]
    g+=[lathe((gx+.13,gy+s*.10,.19),(0,1,0),prof(.215,.155),'rubber',36,False),lathe((gx+.13,gy+s*.10,.19),(0,1,0),[(-.06,.05),(-.065,.118),(-.03,.12),(.03,.12),(.065,.118),(.06,.05)],'alu',24)]
    join('gear_main_'+S,g)
prof=lambda R,w:[(-w*.5,R*.55),(-w*.52,R*.78),(-w*.40,R*.94),(-w*.18,R),(w*.18,R),(w*.40,R*.94),(w*.52,R*.78),(w*.5,R*.55)]
nx=.60;ng=[cyl((nx,0,.86),(nx-.02,0,.50),.05,'white'),cyl((nx-.02,0,.52),(nx-.025,0,.42),.034,'steel'),tube([(nx-.025,-.09,.42),(nx-.0,-.09,.30),(nx+.05,-.09,.165)],.02,'white'),tube([(nx-.025,.09,.42),(nx-.0,.09,.30),(nx+.05,.09,.165)],.02,'white'),cyl((nx-.025,-.1,.42),(nx-.025,.1,.42),.025,'white'),cyl((nx+.05,-.11,.165),(nx+.05,.11,.165),.014,'steel'),
 lathe((nx+.05,0,.165),(0,1,0),prof(.178,.13),'rubber',36,False),lathe((nx+.05,0,.165),(0,1,0),[(-.05,.03),(-.055,.095),(.055,.095),(.05,.03)],'alu',24),cyl((nx+.0,0,.66),(nx+.32,0,.82),.018,'steel')]
join('gear_nose',ng)
# ---------- REP ----------
def fsec(x0,x1,z,t):
    c=x1-x0;return [V((x0+x,y,z)) for x,y in naca(c,t,m=0,p=.4,n=14)]
lead=pchip([1.40,1.70,1.80,1.95,2.2,2.95],[5.9,5.9,6.25,6.60,6.80,7.33])
hinge=lambda z:7.10+(z-1.5)*.245
trail=lambda z:7.44+(z-1.5)*.30
fz=[1.50,1.62,1.72,1.80,1.87,1.95,2.05,2.2,2.4,2.6,2.8,2.93]
fin=[]
for z in fz:
    a,h=lead(z),hinge(z);w=max(.012,.052*(1-(z-1.5)*.25));n=14;L=[]
    for i in range(n+1):
        k=(i/n)**1.5;L.append(V((a+(h-a)*k,-w*min(1,(k*2.2)**.6),z)))
    fin.append(L+[V((v.x,-v.y,v.z)) for v in L[:0:-1]])
f=loft('skin_fin',fin,'paint');sideuv(f)
rud=[]
for z in fz:
    h,t=hinge(z)+.012,trail(z);w=max(.012,.05*(1-(z-1.5)*.25));rud.append([V((h,-w,z)),V((h+(t-h)*.5,-w*.58,z)),V((t,-.004,z)),V((t,.004,z)),V((h+(t-h)*.5,w*.58,z)),V((h,w,z))])
sideuv(loft('skin_rudder',rud,'paint',angle=50))
dors=[[V((x,-.03*k,top(x)-.05)),V((x,-.012,top(x)+h)),V((x,.012,top(x)+h)),V((x,.03*k,top(x)-.05))] for x,k,h in((4.55,.3,-.01),(5.0,.7,.0),(5.5,1,.03),(6.0,1.2,.075),(6.5,1.4,.13))]
sideuv(loft('skin_dorsal',dors,'paint'))
def ssec(y):
    k=abs(y)/1.63;tipk=1 if k<.93 else math.sqrt(max(.02,1-((k-.93)/.071)**2));c=.74*(.6+.4*tipk)
    return [V((6.98+(.74-c)*.6+x,y,1.42+z)) for x,z in naca(c,.10*(.4+.6*tipk),m=0,p=.4,n=16)]
loft('skin_stabilator',[ssec(y) for y in(-1.63,-1.61,-1.57,-1.5,-1,-.1,.1,1,1.5,1.57,1.61,1.63)],'paint')
join('ext_beacon',[cyl((7.42,0,2.92),(7.42,0,2.97),.045,'white'),lathe((7.42,0,2.97),(0,0,1),[(0,.045),(.05,.042),(.08,.025),(.09,.001)],'red',18)])
join('ext_antennas',[cyl((2.85,.0,2.30),(3.28,.0,2.68),.008,'white',.003,8),cyl((4.25,.0,2.10),(4.68,0,2.47),.008,'white',.003,8),box((2.55,0,2.345),(.10,.05,.07),'white',.02),cyl((7.45,-.45,2.86),(7.40,.45,2.86),.004,'steel',n=6),box((3.6,0,.67),(.14,.02,.1),'white',.008)])
# ---------- ELISA ----------
PZ=1.29;PX=-.16
sp=lathe((-.31,0,PZ),(1,0,0),[(.235*(1-math.cos(math.pi/2*i/12)),.142*math.sin(math.pi/2*i/12)+.001) for i in range(13)]+[(.24,.12)],'white',36);sp.name='prop_spinner'
bl=[]
for s in(-1,1):
    rg=[]
    for i in range(15):
        r=.10+.85*i/14;k=i/14;c=.085+.075*math.sin(math.pi*min(1,k*1.05)**.8)*(1 if k<.96 else .6);tw=math.radians(58-42*k**.7);th=.05*(1-k)**1.2+.011
        ring=[]
        for j in range(16):
            a=2*math.pi*j/16;u,w=c/2*math.cos(a),th/2*math.sin(a);ring.append(V((PX+u*math.sin(tw)+w*math.cos(tw),s*(u*math.cos(tw)-w*math.sin(tw)),PZ+s*r)))
        rg.append(ring)
    bl.append(loft('bl',rg,'dark'));bl.append(loft('tipstripe',[[PXv+(PXv-V((PX,0,PZ))).normalized()*0 for PXv in q] for q in [[V((PX+(v.x-PX)*1.08,v.y*1.03,v.z)) for v in rg[12]],[V((PX+(v.x-PX)*1.08,v.y*1.03,v.z)) for v in rg[13]]]],'white'))
join('prop_blades',bl)
# ---------- MOTOR Lycoming IO-360 (4 cilindra, bokser) ----------
EX,EZ=.52,PZ
join('eng_crankcase',[box((EX,0,EZ),(.62,.23,.30),'engine',.05),cyl((PX+.08,0,EZ),(EX-.28,0,EZ),.052,'steel'),lathe((.20,0,EZ),(-1,0,0),[(0,.11),(.06,.08),(.10,.06)],'engine'),box((EX,0,EZ+.155),(.54,.05,.03),'engine',.008)]+[cyl((EX+dx,s*.05,EZ+.13),(EX+dx,s*.05,EZ+.17),.011,'steel',n=8) for dx in(-.24,-.12,0,.12,.24) for s in(-1,1)])
join('eng_starter_ring',[lathe((.115,0,EZ),(1,0,0),[(0,.05),(.0,.155),(.022,.155),(.022,.05)],'steel',48),cyl((.15,.17,EZ-.10),(.40,.17,EZ-.10),.045,'dark'),cyl((.16,-.19,EZ-.10),(.33,-.19,EZ-.10),.062,'alu')])
cylpos=[(-1,EX-.13),(1,EX-.17),(-1,EX+.17),(1,EX+.13)]
for k,(s,cx) in enumerate(cylpos):
    p=[cyl((cx,s*.10,EZ),(cx,s*.40,EZ),.066,'engine',n=28),lathe((cx,s*.105,EZ),(0,s,0),[(0,.09),(.02,.09)],'steel')]
    for i in range(13):
        y=.145+i*.0145;p.append(lathe((cx,s*y,EZ),(0,s,0),[(0,.066),(0,.092),(.005,.092),(.005,.066)],'alu',28))
    for i in range(7):
        y=.335+i*.0155;p.append(box((cx,s*y,EZ),(.205,.0065,.185),'alu',0))
    p+=[box((cx,s*.385,EZ),(.165,.11,.145),'engine',.02),box((cx,s*.452,EZ),(.15,.030,.13),'dark',.012),cyl((cx,s*.39,EZ+.07),(cx,s*.40,EZ+.135),.014,'white',n=10),cyl((cx,s*.39,EZ-.07),(cx,s*.40,EZ-.125),.014,'white',n=10)]
    p+=[cyl((cx+q,s*.12,EZ+.055+.02),(cx+q,s*.36,EZ+.095),.009,'steel',n=8) for q in(-.03,.03)]
    join(f'eng_cylinder_{k+1}',p)
join('eng_ignition',[tube([(EX+.38,.06*s,EZ+.10),(EX+.22,.10*s,EZ+.22),(cx,.26*s,EZ+.21),(cx,.40*s,EZ+.135)],.0065,'copper',8) for s,cx in cylpos]+[cyl((EX+.30,s*.07,EZ+.08),(EX+.43,s*.07,EZ+.08),.05,'dark') for s in(-1,1)])
join('eng_oil_sump',[box((EX,0,EZ-.215),(.50,.24,.13),'engine',.03),cyl((EX+.05,0,EZ-.27),(EX+.05,0,EZ-.33),.045,'alu')])
join('eng_intake',[tube([(EX,.05*s,EZ-.27),(EX+(cx-EX)*.6,.17*s,EZ-.27),(cx,.31*s,EZ-.20),(cx,.36*s,EZ-.08)],.024,'alu') for s,cx in cylpos]+[box((EX-.20,0,EZ-.315),(.22,.17,.08),'dark',.02),tube([(.02,0,1.04),(.15,0,1.02),(.28,0,.985)],.05,'dark')])
join('eng_exhaust',[tube([(cx+.05,.40*s,EZ-.06),(cx+.06,.42*s,EZ-.17),(cx+.09,.36*s,EZ-.27),(.82,.26*s,EZ-.36)],.024,'exhaust') for s,cx in cylpos]+[cyl((.72,-.27,EZ-.37),(.72,.27,EZ-.37),.062,'exhaust'),cyl((.72,-.28,EZ-.37),(.72,-.27,EZ-.37),.05,'exhaust'),tube([(.72,.2,EZ-.40),(.76,.205,.82),(.80,.21,.74)],.032,'exhaust')])
join('eng_oil_filter',[cyl((EX+.32,-.02,EZ-.04),(EX+.47,-.02,EZ-.04),.042,'red'),box((EX+.36,0,EZ-.14),(.10,.16,.12),'engine',.02)])
mt=[];fw=1.10
for a,b in [((.80,s*.12,EZ+z),(fw,s*Y,Zz)) for s in(-1,1) for z,Y,Zz in((.12,.34,1.58),(-.14,.36,.96),(.12,.36,.96),(-.14,.34,1.58))]:mt.append(cyl(a,b,.013,'steel',n=10))
join('eng_mount',mt)
join('int_battery',[box((.98,-.30,1.40),(.16,.18,.20),'dark',.012),cyl((.98,-.34,1.50),(.98,-.34,1.53),.012,'copper',n=10),cyl((.98,-.26,1.50),(.98,-.26,1.53),.012,'copper',n=10)])
r=[[V((x,v.y,v.z)) for v in sec(1.14,ins=.02)] for x in(1.115,1.13)];loft('int_firewall',r,'steel')
# ---------- KABINA ----------
join('int_panel',[box((1.60,0,1.60),(.05,1.04,.36),'panel',.03),box((1.50,0,1.78),(.26,1.06,.03),'dark',.012,(0,-.1,0))]+[lathe((1.626,y,z),(1,0,0),[(0,.043),(.008,.043),(.008,.036),(.004,.034),(.004,.001)],'white' if (i%2) else 'steel',20) for i,(y,z) in enumerate([(-.42,1.68),(-.31,1.68),(-.20,1.68),(-.42,1.57),(-.31,1.57),(-.20,1.57),(.28,1.68),(.39,1.68),(.28,1.57),(.39,1.57)])]+[box((1.632,.03,z),(.02,.20,.045),'dark',.005) for z in(1.70,1.64,1.58,1.52)])
yk=[]
for y in(-.30,.30):
    yk+=[cyl((1.62,y,1.46),(1.80,y,1.46),.014,'steel',n=12),tube([(1.80,y-.15,1.55),(1.80,y-.14,1.45),(1.80,y,1.43),(1.80,y+.14,1.45),(1.80,y+.15,1.55)],.014,'dark')]
join('int_yokes',yk)
join('int_pedals',[box((1.36,y,1.0),(.03,.09,.14),'steel',.01,(0,-.35,0)) for y in(-.38,-.24,.24,.38)]+[box((1.75,0,1.20),(.20,.16,.22),'panel',.03)]+[cyl((1.70,dy,1.32),(1.80,dy,1.40),.008,'steel',n=8) for dy in(-.04,0,.04)]+[lathe((1.80,dy,1.40),(.8,0,.6),[(-.015,.004),(-.01,.018),(.01,.018),(.015,.004)],m,12) for dy,m in((-.04,'dark'),(0,'copper'),(.04,'red'))])
def seat(x,y,w=.46):
    return [box((x,y,1.13),(.48,w,.13),'seat',.05),box((x+.27,y,1.46),(.13,w*.96,.62),'seat',.055,(0,.20,0)),box((x+.36,y,1.86),(.09,.25,.15),'seat',.035,(0,.2,0)),box((x,y,1.02),(.40,w*.8,.09),'steel',.02)]
join('int_seats_front',seat(2.18,-.27)+seat(2.18,.27))
join('int_seats_rear',seat(3.10,-.25,.44)+seat(3.10,.25,.44))
join('int_floor',[box((2.6,0,.955),(2.7,.98,.02),'alu',.004)])
# ---------- KONSTRUKCIJA TRUPA ----------
fr=[]
for x in(1.95,2.7,3.35,3.98,4.6,5.05,5.45,5.9,6.3,6.75,7.15):
    A=sec(x,48,.012);B=sec(x,48,.055 if x<6.5 else .035);n=48
    for d in(-.008,.008):
        fr.append(mk('fr',[v+V((d,0,0)) for v in A]+[v+V((d,0,0)) for v in B],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],'primer'))
    fr.append(mk('fe',[v+V((-.008,0,0)) for v in B]+[v+V((.008,0,0)) for v in B],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],'primer'))
join('int_frames',fr)
st=[]
for i in(4,10,14,22,26,32,38,42,50,54,58,66,70):
    st.append(tube([sec(x,72,.018)[i] for x in rng(4.0 if 4<i<32 else 1.2,7.2,14)],.007,'primer',6,1))
join('int_stringers',st)
join('int_cables',[tube([(1.75,s*.05,.99),(3.5,s*.06,.95),(5.2,s*.08,1.12),(6.6,s*.06,1.36),(7.12,s*.12,1.45)],.007,'cable',6) for s in(-1,1)]+[tube([(1.8,s*.1,1.0),(2.62,s*.35,.93),(2.80,s*1.5,wz(1.5)+.06),(2.85,s*3.4,wz(3.4)+.06)],.006,'cable',6) for s in(-1,1)])
join('int_hydraulics',[box((4.25,.12,1.03),(.24,.14,.15),'steel',.02),cyl((4.18,.12,1.10),(4.18,.12,1.24),.05,'alu')]+[tube([(4.2,.12,.98),(3.2,s*.3,.92),(2.6,s*.7,.86),(2.52,s*1.4,wz(1.4)+.04)],.008,'copper',6) for s in(-1,1)])
join('int_avionics',[box((4.95,-.05,1.18),(.26,.24,.12),'dark',.01),box((4.95,-.05,1.31),(.22,.20,.10),'white',.01)])
# skaliranje na 7,85 m
objs=[o for o in bpy.data.objects if o.type=='MESH']
mn=min(v.co.x for o in objs for v in o.data.vertices);mx=max(v.co.x for o in objs for v in o.data.vertices)
print('LEN',mx-mn,'SPAN',max(v.co.y for o in objs for v in o.data.vertices)*2,'TRI',sum(len(p.vertices)-2 for o in objs for p in o.data.polygons))
K=7.85/(mx-mn)
for o in objs:
    g=o.name.startswith('gear');c0=(min(v.co.x for v in o.data.vertices)+max(v.co.x for v in o.data.vertices))/2
    for v in o.data.vertices:v.co.x=((c0-2.45)*K+v.co.x-c0) if g else (v.co.x-2.45)*K
bpy.ops.wm.save_as_mainfile(filepath=R+'/out/n670ml.blend')
bpy.ops.export_scene.gltf(filepath=R+'/out/n670ml_raw.glb',export_format='GLB',export_apply=True,export_yup=True,export_texcoords=True,export_normals=True)
