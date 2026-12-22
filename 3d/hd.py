# HD model za renderirani film: Blender -b -P 3d/hd.py  ->  3d/out/hd.blend
import os,math,random
R=os.path.dirname(os.path.abspath(__file__));T=R+'/out/tex/';random.seed(7)
src=open(R+'/build.py').read()
src=src.replace("n=20):\n    p,q=V(p),V(q)","n=36):\n    p,q=V(p),V(q)").replace("mat,n=28,cap=True)","mat,n=64,cap=True)").replace("def tube(pts,r,mat,n=10,sub=6)","def tube(pts,r,mat,n=18,sub=10)").replace("segments=2","segments=4").replace("rng(1.145,7.42,90)","rng(1.145,7.42,180)").replace("rng(0,1.135,16)","rng(0,1.135,40)")
src=src.replace('A=sec(x,48,.012);B=sec(x,48,.055 if x<6.5 else .035);n=48','A=sec(x,160,.012);B=sec(x,160,.055 if x<6.5 else .035);n=160')
head,tail=src.split("# skaliranje na 7,85 m")
NEW=['cast','barrel','castdark','baffle','braid','orange','belt','gasket','blackp','leather','carpet','liner','plastic','gauge','plate','lens','inox','chrome','lampred','lampgreen','knobred','knobblue','webbing','sceet','treadr']
globals()['__file__']=R+'/build.py'
exec(compile(head,'build','exec'),globals())
for n in NEW:
    m=bpy.data.materials.new(n);m.use_nodes=True
def kill(*ns):
    for n in ns:
        o=bpy.data.objects.get(n)
        if o:bpy.data.objects.remove(o,do_unlink=True)
def add(name,objs):
    o=bpy.data.objects.get(name);return join(name,([o] if o else [])+objs)
def quad(p,mat):
    me=bpy.data.meshes.new('q');me.from_pydata([tuple(v) for v in p],[],[(0,1,2,3)]);uv=me.uv_layers.new(name='UVMap')
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=c
    o=bpy.data.objects.new('q',me);C.objects.link(o);me.materials.append(bpy.data.materials[mat]);return o
def bolt(p,d,r=.007,h=.007,mat='steel',washer=True):
    p,d=V(p),V(d).normalized();o=[cyl(p+d*.0015,p+d*(h+.0015),r,mat,n=6),cyl(p+d*h,p+d*(h+.005),r*.55,mat,n=10)]
    if washer:o.append(cyl(p,p+d*.002,r*1.45,mat,n=16))
    return o
def hose(pts,r,mat,ends='alu'):
    P=[V(q) for q in pts];a=(P[1]-P[0]).normalized();b=(P[-1]-P[-2]).normalized()
    return [tube(P,r,mat),cyl(P[0]-a*.004,P[0]+a*.022,r*1.25,ends,n=6),cyl(P[-1]+b*.004,P[-1]-b*.022,r*1.25,ends,n=6)]
def ribbed(pts,r,mat,step=.011):
    # valovito crijevo
    P=[V(q) for q in pts];E=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]];Q=[]
    for i in range(1,len(E)-2):
        a,b,c,d=E[i-1:i+3];n=max(4,int((c-b).length/step*4))
        for s in range(n):
            t=s/n;Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    Q.append(P[-1]);rg=[]
    for i,c in enumerate(Q):
        u,w=frame(Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]);k=r*(1+.075*math.cos(i*math.pi/2))
        rg.append([c+(u*math.cos(a)+w*math.sin(a))*k for a in [2*math.pi*j/24 for j in range(24)]])
    return loft('h',rg,mat,angle=80)
def srect(c,u,v,a,b,e=5,n=40):
    r=[]
    for i in range(n):
        t=2*math.pi*i/n;q,s=math.cos(t),math.sin(t);r.append(c+u*a*math.copysign(abs(q)**(2/e),q)+v*b*math.copysign(abs(s)**(2/e),s))
    return r
AX,AY,AZ=V((1,0,0)),V((0,1,0)),V((0,0,1))
# ================= MOTOR =================
kill('eng_crankcase','eng_starter_ring',*[f'eng_cylinder_{i}' for i in(1,2,3,4)],'eng_ignition','eng_oil_sump','eng_intake','eng_exhaust','eng_oil_filter','int_battery','int_firewall')
cc=[]
# karter: dvije polovice s rebrima i vijcima po razdjelnici
prof=[(-.315,.085,.10),(-.30,.105,.125),(-.20,.112,.142),(.0,.115,.150),(.20,.115,.150),(.30,.112,.145),(.325,.10,.13)]
cc.append(loft('cc',[srect(V((EX+x,0,EZ)),AY,AZ,a,b,4,48) for x,a,b in prof],'cast'))
cc.append(box((EX,0,EZ+.152),(.60,.020,.028),'cast',.004));cc.append(box((EX,0,EZ-.146),(.60,.020,.02),'cast',.004))
for i in range(9):
    x=EX-.28+i*.07
    for s in(-1,1):cc+=bolt((x,s*.010,EZ+.155),(0,s,0),.0065,.006)
for x in(-.21,-.05,.05,.21):
    for s in(-1,1):cc.append(loft('rib',[srect(V((EX+x+d,s*.0,EZ)),AY,AZ,.1175,.1525,4,48) for d in(-.005,.005)],'cast'))
for s in(-1,1):
    for x in(-.13,.13,.0):
        for z in(-.10,.10):cc+=bolt((EX+x,s*.114,EZ+z),(0,s,0),.008,.008)
cc+=[lathe((.20,0,EZ),(-1,0,0),[(-.03,.105),(0,.10),(.012,.088),(.05,.082),(.055,.07),(.075,.068),(.08,.05)],'cast'),cyl((PX+.05,0,EZ),(.16,0,EZ),.044,'inox'),lathe((PX+.05,0,EZ),(1,0,0),[(0,.001),(.0,.082),(.014,.082),(.014,.045)],'inox')]
cc+=sum([bolt((PX+.05,.064*math.cos(a),EZ+.064*math.sin(a)),(-1,0,0),.009,.010) for a in [math.pi/3*i for i in range(6)]],[])
# natpisna pločica, uho za dizanje, regulator elise
cc.append(quad([(EX-.09,-.1185,EZ+.01),(EX-.01,-.1185,EZ+.01),(EX-.01,-.1175,EZ+.05),(EX-.09,-.1175,EZ+.05)],'plate'))
cc+=[box((EX+.02,0,EZ+.185),(.05,.012,.05),'steel',.004),lathe((EX+.02,-.007,EZ+.195),(0,1,0),[(0,.007),(0,.013),(.014,.013),(.014,.007)],'steel',24,False)]
cc+=[lathe((EX+.33,-.055,EZ+.06),(1,0,0),[(0,.034),(.05,.034),(.052,.041),(.06,.041),(.062,.030),(.10,.028),(.105,.012)],'cast',40),tube([(EX+.43,-.055,EZ+.06),(EX+.47,-.09,EZ+.10),(EX+.57,-.14,EZ+.16)],.004,'steel')]
join('eng_crankcase',cc)
# prirubnica + zupčanik pokretača + alternator + remen
st=[]
rg=[];n=149
rr0=[(.112,.05),(.112,.150),(.1145,.1505),(.1315,.1505),(.134,.150),(.134,.05)]
st.append(lathe((0,0,EZ),(1,0,0),rr0,'steel',96))
teeth=[]
vs=[];fs=[]
for i in range(n):
    a=2*math.pi*i/n
    for (da,rad) in((-.008,.150),(-.0045,.1585),(.0045,.1585),(.008,.150)):
        for x in(.114,.132):vs.append(V((x,math.cos(a+da)*rad,EZ+math.sin(a+da)*rad)))
    b=i*8
    for k in range(3):fs.append((b+k*2,b+k*2+1,b+k*2+3,b+k*2+2))
    fs+=[(b,b+2,b+4,b+6),(b+1,b+7,b+5,b+3)]
st.append(mk('teeth',vs,fs,'steel',False))
for i in range(6):
    a=math.pi/3*i+.5;st.append(lathe((.1105,.10*math.cos(a),EZ+.10*math.sin(a)),(1,0,0),[(0,.001),(0,.022),(.001,.022)],'blackp',30))
st.append(lathe((.140,0,EZ),(1,0,0),[(0,.05),(0,.122),(.004,.122),(.009,.112),(.014,.112),(.019,.122),(.023,.122),(.023,.05)],'inox',72))
# pokretač (lijevo dolje) i alternator (desno dolje)
st+=[lathe((.15,.17,EZ-.105),(1,0,0),[(-.02,.012),(-.02,.022),(.0,.022),(.0,.040),(.02,.046),(.07,.046),(.072,.049),(.21,.049),(.212,.045),(.232,.045),(.235,.02)],'blackp',48),box((.24,.17,EZ-.05),(.09,.045,.02),'steel',.004)]+sum([bolt((.385,.17+.034*q,EZ-.105+.03*w),(1,0,0),.005,.006) for q in(-1,1) for w in(-1,1)],[])
st+=[lathe((.155,-.19,EZ-.115),(1,0,0),[(-.012,.018),(-.012,.034),(-.007,.034),(-.003,.026),(.0,.026),(.004,.034),(.009,.034),(.012,.02),(.02,.055),(.03,.066),(.055,.068),(.056,.064),(.095,.064),(.096,.068),(.125,.066),(.14,.05),(.142,.02)],'alu',60)]
for i in range(16):
    a=2*math.pi*i/16;st.append(box((.176,-.19+.045*math.cos(a),EZ-.115+.045*math.sin(a)),(.012,.018,.007),'blackp',.001,None))
bp=[];A0=V((.1515,0,EZ));A1=V((.1515,-.19,EZ-.115));d=(A1-A0).normalized();nn=V((0,-d.z,d.y));
for i in range(25):a=-math.pi/2+math.pi*i/24;bp.append(A1+(d*math.cos(a)+nn*math.sin(a))*.031)
for i in range(37):a=math.pi/2+math.pi*i/36;bp.append(A0+(d*math.cos(a)+nn*math.sin(a))*.118)
belt=[]
for i,c in enumerate(bp):
    t=(bp[(i+1)%len(bp)]-bp[i-1]).normalized();o=V((0,-t.z,t.y));belt.append([c+AX*x+o*y for x,y in((-.0045,.005),(.0045,.005),(.003,-.004),(-.003,-.004))])
m=len(belt);st.append(mk('belt',[v for r in belt for v in r],[(i*4+j,i*4+(j+1)%4,((i+1)%m)*4+(j+1)%4,((i+1)%m)*4+j) for i in range(m) for j in range(4)],'belt'))
st+=[box((.25,-.12,EZ-.10),(.012,.12,.028),'steel',.003,None)]
join('eng_starter_ring',st)
# cilindri
def cylinder(k,s,cx):
    p=[];Y=lambda y:s*y
    p+=[loft('fl',[srect(V((cx,Y(y),EZ)),AX,AZ,.084,.084,7,40) for y in(.112,.126)],'barrel')]
    for i in range(8):
        a=math.pi/4*i+math.pi/8;p+=bolt((cx+.080*math.cos(a),Y(.126),EZ+.080*math.sin(a)),(0,s,0),.0085,.010)
    p.append(cyl((cx,Y(.12),EZ),(cx,Y(.30),EZ),.067,'barrel',n=48))
    for i in range(17):
        y=.140+i*.0092;q=.092 if i>1 else .083;p.append(lathe((cx,Y(y),EZ),(0,s,0),[(0,.066),(.0006,q),(.0024,q),(.003,.066)],'barrel',72,False))
    # glava: rebrasti odljev
    p.append(loft('hd',[srect(V((cx,Y(y),EZ)),AX,AZ,a,b,5,48) for y,a,b in((.296,.076,.076),(.31,.080,.078),(.40,.080,.076),(.412,.074,.070))],'cast'))
    for i in range(13):
        y=.303+i*.0082;t=1-.10*max(0,(i-8)/4)
        p.append(loft('hf',[srect(V((cx,Y(y+d),EZ)),AX,AZ,.106*t*e,.098*t*e,6,56) for d,e in((0,.985),(.0006,1),(.0020,1),(.0026,.985))],'cast'))
    # poklopac klackalica
    p.append(loft('gk',[srect(V((cx,Y(y),EZ+.004)),AX,AZ,.082,.060,5,48) for y in(.418,.4215)],'gasket'))
    p.append(loft('rc',[srect(V((cx,Y(y),EZ+.004)),AX,AZ,a,b,5,48) for y,a,b in((.4215,.083,.061),(.427,.083,.061),(.4275,.076,.054),(.440,.075,.053),(.452,.070,.048),(.459,.060,.038),(.461,.04,.02))],'castdark',angle=50))
    p.append(cyl((cx,Y(.405),EZ+.004),(cx,Y(.420),EZ+.004),.05,'cast'))
    for u,v in((-1,-1),(1,-1),(-1,1),(1,1),(0,1),(0,-1)):p+=bolt((cx+u*.076 if u else cx,Y(.427),EZ+.004+v*(.044 if u else .0565)),(0,s,0),.0055,.005)
    # podizači (cijevi) i svjećice gore/dolje
    for q in(-.032,.032):
        p+=[cyl((cx+q,Y(.115),EZ-.092),(cx+q,Y(.40),EZ-.062),.0105,'inox',n=24),cyl((cx+q,Y(.112),EZ-.0925),(cx+q,Y(.128),EZ-.091),.014,'gasket',n=24)]
    for z in(1,-1):
        b=V((cx-.045,Y(.36),EZ+z*.088));d=V((-.25,s*.12,z)).normalized()
        p+=[cyl(b,b+d*.012,.0125,'steel',n=6),cyl(b+d*.012,b+d*.030,.0088,'inox',n=24),cyl(b+d*.030,b+d*.043,.0105,'steel',n=6),cyl(b+d*.043,b+d*.075,.0082,'braid',n=20)]
    # usisna i ispušna prirubnica
    for q,mm in((.045,'cast'),(-.04,'cast')):
        p.append(loft('pf',[srect(V((cx+q,Y(.352),EZ+z)),AX,AY,.034,.026,3,32) for z in(-.095,-.107)],mm))
        for e in(-1,1):p+=bolt((cx+q+e*.024,Y(.352),EZ-.107),(0,0,-1),.0055,.008,washer=False)
    # brizgaljka
    p+=[cyl((cx+.05,Y(.352),EZ+.085),(cx+.05,Y(.352),EZ+.120),.007,'copper',n=6),cyl((cx+.05,Y(.352),EZ+.100),(cx+.05,Y(.352),EZ+.108),.010,'steel',n=6)]
    return join(f'eng_cylinder_{k+1}',p)
for k,(s,cx) in enumerate(cylpos):cylinder(k,s,cx)
# paljenje: dva magneta, narančasti kabeli, razdjelnik goriva
ig=[]
for s in(-1,1):
    ig+=[lathe((EX+.325,s*.072,EZ+.075),(1,0,0),[(0,.036),(.012,.044),(.045,.044),(.047,.040),(.075,.040),(.076,.046),(.082,.046),(.084,.044),(.112,.042),(.122,.034),(.125,.01)],'blackp',44)]
    for i in range(4):
        a=math.pi/2*i+.6;ig+=bolt((EX+.405,s*.072+.042*math.cos(a),EZ+.075+.042*math.sin(a)),(1,0,0),.004,.004)
    for j,(cs,cx) in enumerate(cylpos):
        z=1 if (cs==s) else -1;a=j*math.pi/2+.3;m0=V((EX+.445,s*.072+.022*math.cos(a),EZ+.075+.022*math.sin(a)));e=V((cx-.045,cs*.36,EZ+z*.088))+V((-.25,cs*.12,z)).normalized()*.073
        ig.append(cyl(m0-AX*.004,m0+AX*.016,.0065,'steel',n=12))
        if z>0:mid=[m0+V((.045,0,.03)),V((EX+.33,cs*.13,EZ+.185+.010*j)),V((max(cx,EX-.02)+.04,cs*(.20+.012*j),EZ+.19+.008*j)),e+V((.0,-cs*.035,.040))]
        else:mid=[m0+V((.05,0,-.03)),V((EX+.36,cs*.15,EZ-.03)),V((EX+.30,cs*.27,EZ-.125-.008*j)),V((cx+.03,cs*.30,EZ-.165-.006*j)),e+V((.0,-cs*.02,-.03))]
        ig.append(tube([m0]+mid+[e],.0042,'orange',14,14))
sp=V((EX-.02,0,EZ+.215));ig+=[lathe(sp-AZ*.03,(0,0,1),[(0,.012),(.012,.012),(.014,.034),(.022,.036),(.030,.034),(.040,.022),(.046,.008)],'inox',40)]
for s,cx in cylpos:
    e=V((cx+.05,s*.352,EZ+.121));o=V((math.copysign(.022,cx-EX),s*.022,-.012));ig.append(tube([sp+o,sp+o*2.2,V(((sp.x+cx)/2+.03,s*.17,EZ+.20)),e+V((0,-s*.03,.03)),e],.0021,'inox',10,14))
ig.append(tube([sp+V((0,0,.010)),sp+V((.05,.01,.02)),V((EX+.22,.03,EZ+.20)),V((EX+.36,.01,EZ+.16)),V((EX+.40,.02,EZ+.0))],.0075,'orange',16,12))
join('eng_ignition',ig)
# korito ulja
os_=[loft('su',[srect(V((EX+.0,0,EZ+z)),AX,AY,a,b,5,56) for z,a,b in((-.150,.285,.115),(-.162,.285,.115),(-.164,.268,.104),(-.215,.262,.102),(-.262,.24,.088),(-.272,.21,.07))],'castdark')]
for i in range(8):
    for s in(-1,1):os_+=bolt((EX-.245+i*.07,s*.109,EZ-.162),(0,0,-1),.0055,.006)
for x in(-.16,-.08,0,.08,.16):os_.append(box((EX+x,0,EZ-.215),(.006,.215,.085),'castdark',.002))
os_+=[lathe((EX+.13,.05,EZ-.27),(0,0,-1),[(0,.018),(.012,.018),(.013,.012),(.03,.012)],'copper',6),cyl((EX-.10,.10,EZ-.15),(EX-.20,.20,EZ+.10),.0095,'inox'),lathe((EX-.20,.20,EZ+.10),(-.35,.35,.85),[(0,.013),(.004,.016),(.028,.016),(.03,.010)],'knobred',24)]
join('eng_oil_sump',os_)
# usis: cijevi, servo, kutija filtra, crijevo
it=[]
for s,cx in cylpos:
    it.append(tube([(EX+(cx-EX)*.5,.075*s,EZ-.245),(EX+(cx-EX)*.8,.17*s,EZ-.262),(cx+.045,.29*s,EZ-.235),(cx+.045,.345*s,EZ-.175),(cx+.045,.352*s,EZ-.107)],.0225,'inox',28,14))
    it+=[cyl((cx+.045,.352*s,EZ-.108),(cx+.045,.352*s,EZ-.118),.030,'steel'),lathe((EX+(cx-EX)*.5,.085*s,EZ-.247),(0,s,-.1),[(0,.027),(.0,.028),(.03,.028),(.03,.024)],'gasket',36)]
it+=[loft('sv',[srect(V((EX-.02,0,EZ+z)),AX,AY,a,b,4,40) for z,a,b in((-.272,.06,.06),(-.282,.06,.06),(-.284,.045,.045),(-.335,.045,.045),(-.337,.058,.058),(-.345,.058,.058))],'cast'),box((EX+.04,.03,EZ-.31),(.05,.05,.04),'alu',.006),cyl((EX-.02,-.045,EZ-.31),(EX-.02,-.075,EZ-.31),.006,'steel'),box((EX-.02,-.078,EZ-.302),(.012,.005,.045),'steel',.002)]
it+=[box((EX-.20,0,EZ-.335),(.20,.20,.075),'blackp',.014),box((EX-.20,0,EZ-.297),(.206,.206,.006),'steel',.002),ribbed([(EX-.29,0,EZ-.33),(.16,.0,EZ-.31),(.07,0,EZ-.285),(.0,0,EZ-.262)],.046,'sceet')]
for x in(-.09,.09):
    for y in(-.09,.09):it+=bolt((EX-.20+x,y,EZ-.294),(0,0,1),.005,.004)
join('eng_intake',it)
# ispuh: četiri cijevi, obujmice, prigušivač
ex=[]
for s,cx in cylpos:
    b=V((cx-.04,s*.352,EZ-.107));back=cx>EX
    ex.append(tube([b,b+V((.002,s*.006,-.05)),b+V((.05,s*.004,-.12)),V((cx+(.10 if back else .17),s*(.315 if back else .345),EZ-.265)),V((.74 if back else .69,s*(.255 if back else .29),EZ-.315)),V((.80,s*(.20 if back else .235),EZ-.345))],.0235,'exhaust',28,16))
    ex.append(lathe(b,(0,0,-1),[(-.001,.024),(-.001,.036),(.006,.036),(.006,.024)],'inox',36))
    c=b+V((.03,s*.006,-.095));ex.append(lathe(c,(.4,0,-.9),[(-.008,.0255),(-.008,.028),(.008,.028),(.008,.0255)],'steel',36))
ex+=[lathe((.835,-.30,EZ-.355),(0,1,0),[(0,.03),(.004,.058),(.012,.066),(.018,.066),(.020,.063),(.57,.063),(.572,.066),(.582,.066),(.59,.058),(.594,.03)],'exhaust',56)]
for y in(-.2,-.05,.1,.22):ex.append(lathe((.835,y,EZ-.355),(0,1,0),[(-.006,.063),(-.006,.0665),(.006,.0665),(.006,.063)],'inox',56))
ex+=[tube([(.835,.2,EZ-.41),(.85,.205,.80),(.86,.21,.74)],.031,'exhaust',28),ribbed([(.86,-.18,EZ-.30),(.92,-.20,EZ-.20),(1.02,-.22,EZ-.10),(1.10,-.22,EZ-.06)],.030,'sceet')]
join('eng_exhaust',ex)
# filtar ulja, hladnjak ulja, crijeva
of=[lathe((EX+.33,.0,EZ-.055),(1,0,0),[(0,.030),(.004,.040),(.012,.042),(.10,.042),(.112,.038),(.116,.018),(.128,.018),(.130,.006)],'orange',48),box((EX+.335,0,EZ-.055),(.03,.11,.11),'cast',.012),box((EX+.36,-.09,EZ-.10),(.08,.07,.07),'cast',.012)]
oc=V((1.03,.20,EZ+.12))
of+=[box(oc+V((0,0,.078)),(.055,.19,.018),'alu',.004),box(oc-V((0,0,.078)),(.055,.19,.018),'alu',.004)]+[box(oc+V((0,-.09+.0098*i,0)),(.05,.0018,.145),'alu',0) for i in range(19)]+[box(oc+V((0,0,-.06+.02*i)),(.048,.186,.004),'alu',0) for i in range(7)]
of+=hose([(EX+.36,.05,EZ-.05),(EX+.44,.11,EZ-.09),(1.03,.17,EZ-.05),(1.03,.14,EZ+.035)],.0125,'orange')+hose([(EX+.36,-.05,EZ-.03),(EX+.46,-.02,EZ+.06),(1.0,.10,EZ+.26),(1.03,.25,EZ+.24),(1.03,.26,EZ+.21)],.0125,'orange')
join('eng_oil_filter',of)
# nosač motora s gumenim ležajevima i vijcima
mm=[]
for s in(-1,1):
    for z,Y,Zz in((.12,.36,1.58),(-.12,.36,.98)):
        q=V((.835,s*.135,EZ+z));w=V((fw,s*Y,Zz))
        mm+=[lathe(q-AX*.03,(1,0,0),[(0,.016),(.0,.034),(.018,.036),(.022,.028),(.034,.028),(.038,.036),(.056,.034),(.056,.016)],'gasket',36),box(q-V((.01,s*.03,0)),(.035,.06,.045),'cast',.008)]+bolt(q+AX*.027,(1,0,0),.010,.010)+bolt(w-AX*.012,(-1,0,0),.010,.010)
        mm+=[lathe(w,(-1,0,0),[(-.002,.03),(.010,.03),(.012,.016)],'white',28)]
        for t in((s*.36,1.58),(s*.36,.98)):mm.append(cyl(q+AX*.024,(fw-.006,t[0],t[1]),.0105,'white',n=24))
kill('eng_mount');join('eng_mount',mm)
# vatrozid, akumulator, instalacije
fwz=[loft('fw',[[V((x,v.y,v.z)) for v in sec(1.14,ins=.02)] for x in(1.115,1.13)],'inox')]
rim=sec(1.14,ins=.034)
for i in range(0,72,1):fwz+= [lathe((1.1155,rim[i].y,rim[i].z),(-1,0,0),[(0,.0045),(.0018,.0035),(.0025,.001)],'steel',10)]
fwz+=[box((1.105,.02,1.62),(.02,.10,.06),'alu',.004),box((1.10,-.06,1.55),(.03,.06,.05),'blackp',.005)]
for y,z in((.05,1.44),(-.05,1.42),(-.12,1.50),(.12,1.10),(-.20,1.12)):fwz+=[lathe((1.114,y,z),(-1,0,0),[(0,.022),(.004,.022),(.006,.012),(.016,.011)],'gasket',24)]
fwz+=[tube([(1.10,-.12,1.50),(1.05,-.13,1.51),(.98,-.06,1.50),(.92,.0,1.42),(EX+.44,-.03,1.38)],.0045,'blackp'),tube([(1.10,.05,1.44),(1.04,.05,1.46),(.98,.02,1.36),(EX+.02,-.08,1.0)],.0045,'steel'),tube([(1.10,-.05,1.42),(1.03,-.07,1.44),(.96,-.10,1.30),(.62,-.13,1.18),(.30,-.18,1.20)],.006,'knobred')]
join('int_firewall',fwz)
join('int_battery',[box((1.00,-.29,1.36),(.15,.19,.17),'blackp',.008),box((1.00,-.29,1.455),(.156,.196,.024),'blackp',.006),box((1.00,-.29,1.27),(.17,.21,.012),'alu',.003),cyl((1.0,-.34,1.467),(1.0,-.34,1.485),.010,'copper'),cyl((1.0,-.24,1.467),(1.0,-.24,1.485),.010,'copper'),tube([(1.0,-.34,1.485),(.99,-.35,1.51),(1.05,-.34,1.54),(1.10,-.30,1.52)],.0075,'knobred'),tube([(1.0,-.24,1.485),(1.02,-.22,1.51),(1.08,-.20,1.50),(1.11,-.20,1.46)],.0075,'blackp')]+[lathe((.97+.03*i,-.29,1.467),(0,0,1),[(0,.010),(.004,.010),(.005,.004)],'gasket',20) for i in range(3)])
# hladnjački limovi (baffle) iza motora
join('ext_baffle_tmp',[box((.0,0,0),(.01,.01,.01),'baffle',0)]);kill('ext_baffle_tmp')
# ================= KABINA =================
kill('int_panel','int_yokes','int_pedals','int_seats_front','int_seats_rear','int_floor')
pn=[box((1.595,0,1.60),(.05,1.05,.37),'plastic',.012),quad([(1.6215,-.52,1.42),(1.6215,.52,1.42),(1.6215,.52,1.78),(1.6215,-.52,1.78)],'gauge')]
RY=[(-.42,1.695),(-.315,1.695),(-.21,1.695),(-.42,1.59),(-.315,1.59),(-.21,1.59),(-.10,1.695),(-.10,1.59),(.27,1.70),(.37,1.70),(.46,1.70)]
for y,z in RY:
    pn.append(lathe((1.6215,y,z),(1,0,0),[(0,.0445),(0,.051),(.004,.0505),(.007,.047),(.005,.0435),(.0,.043)],'plastic',56,False))
    pn.append(lathe((1.6245,y,z),(1,0,0),[(0,.0002),(0,.0435)],'lens',40,False))
    for a in(.785,2.356,3.927,5.498):pn.append(lathe((1.6215,y+.056*math.cos(a),z+.056*math.sin(a)),(1,0,0),[(0,.0042),(.0016,.0036),(.002,.001)],'steel',14))
for y,z in((-.455,1.655),(-.245,1.655),(-.455,1.55),(-.28,1.55),(-.135,1.55),(-.135,1.655)):pn.append(lathe((1.622,y,z),(1,0,0),[(0,.007),(.010,.0065),(.012,.004)],'plastic',20))
for z in(1.744,1.696,1.648):
    pn.append(box((1.624,.080,z),(.010,.198,.045),'plastic',.004))
    for y in(-.002,.162):pn.append(lathe((1.628,y,z),(1,0,0),[(0,.0105),(.006,.0105),(.007,.0075),(.016,.007),(.017,.003)],'steel',28))
    pn.append(quad([(1.6293,-.015+.0,z-.021),(1.6293,.175,z-.021),(1.6293,.175,z+.021),(1.6293,-.015,z+.021)],'gauge'))
    q=pn[-1].data.uv_layers[0].data;v0=(z+.021-.042-1.42)/.36;v1=(z+.021-1.42)/.36
    for i,(u,v) in enumerate(((.4856,v0),(.6683,v0),(.6683,v1),(.4856,v1))):q[i].uv=(u,v)
for i in range(8):pn+=[box((1.628,-.47+i*.047,1.487),(.012,.020,.030),'knobred' if i==0 else 'plastic',.003,None),box((1.633,-.47+i*.047,1.494),(.010,.014,.012),'white',.002)]
# komande gasa, koraka i smjese
for y,mat in((-.035,'plastic'),(.01,'knobblue'),(.055,'knobred')):pn+=[cyl((1.62,y,1.535),(1.70,y,1.535),.0055,'chrome'),lathe((1.70,y,1.535),(1,0,0),[(0,.007),(.006,.016),(.020,.019),(.030,.016),(.034,.004)],mat,32)]
# štitnik ploče
gs=[]
for i in range(15):
    x=1.30+.34*i/14;gs.append([V((x,y,1.812-.018*(abs(y)/.5)**3+(.010 if 0<i<14 else -.004)-(x-1.45)**2*.18)) for y in rng(-.53,.53,30)]+[V((x,y,1.792-.018*(abs(y)/.5)**3-(x-1.45)**2*.18)) for y in rng(.53,-.53,30)])
pn.append(loft('gs',gs,'blackp',angle=60));pn.append(tube([(1.645,y,1.798-.018*(abs(y)/.5)**3) for y in rng(-.52,.52,14)],.012,'leather'))
pn+=[lathe((1.46,0,1.80),(0,0,1),[(0,.03),(.012,.03),(.018,.018)],'plastic',30),box((1.47,0,1.848),(.055,.062,.055),'plastic',.012),lathe((1.499,0,1.848),(1,0,0),[(0,.0002),(0,.022)],'lens',24,False)]
join('int_panel',pn)
yk=[]
for y in(-.315,.30):
    yk+=[cyl((1.62,y,1.475),(1.84,y,1.475),.0125,'chrome'),lathe((1.62,y,1.475),(1,0,0),[(0,.026),(.012,.024),(.016,.015)],'plastic',30),box((1.855,y,1.475),(.035,.075,.055),'plastic',.014),box((1.8735,y,1.475),(.004,.045,.022),'steel',.003)]
    yk.append(tube([(1.86,y-.150,1.590),(1.858,y-.152,1.545),(1.855,y-.135,1.490),(1.855,y-.07,1.470),(1.855,y,1.470),(1.855,y+.07,1.470),(1.855,y+.135,1.490),(1.858,y+.152,1.545),(1.86,y+.150,1.590)],.0145,'plastic',24,10))
    for q in(-1,1):yk+=[lathe((1.86,y+q*.150,1.588),(0,0,1),[(0,.0145),(.006,.0135),(.010,.007)],'plastic',24)]
    yk.append(lathe((1.846,y-.150,1.578),(-1,0,0),[(0,.007),(.005,.006)],'knobred',18))
join('int_yokes',yk)
pd=[]
for y in(-.40,-.24,.22,.38):pd+=[box((1.36,y,1.02),(.018,.085,.125),'alu',.008,(0,-.35,0)),cyl((1.36,y,1.08),(1.30,y,1.30),.008,'steel')]+[box((1.372,y,.99+.02*i),(.008,.075,.005),'gasket',.001) for i in range(5)]
pd+=[loft('co',[srect(V((1.80,0,z)),AX,AY,a,b,5,40) for z,a,b in((.96,.18,.085),(1.12,.175,.08),(1.16,.165,.075),(1.17,.15,.06))],'plastic'),lathe((1.86,0,1.165),(0,0,1),[(0,.055),(.004,.055),(.004,.05)],'steel',40),box((1.86,-.0,1.175),(.12,.012,.02),'knobred',.004)]
# trim kotač
pd.append(lathe((1.72,.030,1.17),(0,1,0),[(-.012,.055),(-.012,.068),(-.009,.071),(.009,.071),(.012,.068),(.012,.055)],'plastic',48))
join('int_pedals',pd)
def cushion(c,u,v,w,a,b,th,mat='leather',ch=5):
    # tapecirani jastuk s uzdužnim kanalima: a po u, b po v, debljina th po w
    N,M=64,40;vs=[];f=[]
    for side in(1,-1):
        for i in range(N+1):
            for j in range(M+1):
                s,t=2*i/N-1,2*j/M-1;ss=math.sin(s*math.pi/2);tt=math.sin(t*math.pi/2);e=max(0,(1-abs(ss)**6)*(1-abs(tt)**6))**.32
                inner=abs(tt)<.74 and abs(ss)<.84;gr=0
                if side>0:
                    if abs(tt)<.72:gr=.010*math.exp(-((((ss+1)/2*ch)%1-.5)/.5)**2*0)*0+(-.007*math.exp(-((min(((ss+1)/2*ch)%1,1-((ss+1)/2*ch)%1))/.09)**2) if abs(ss)<.86 else 0)
                    gr+=-.010*math.exp(-((abs(tt)-.74)/.03)**2)
                vs.append(c+u*(a*ss)+v*(b*tt)+w*(side*th*e+gr*min(1,max(0,(e-.55)/.3))+(.012*(1-ss*ss)*(1-tt*tt) if side>0 else 0)))
    K=(N+1)*(M+1)
    for q in(0,1):
        for i in range(N):
            for j in range(M):
                a0=q*K+i*(M+1)+j;fc=(a0,a0+1,a0+M+2,a0+M+1);f.append(fc if q else fc[::-1])
    o=mk('cu',vs,f,mat,angle=75);return o
def seat(x,y,w=.47):
    lean=.24;bu=V((math.sin(lean),0,math.cos(lean)));bn=V((-math.cos(lean),0,math.sin(lean)));o=[]
    o.append(cushion(V((x,y,1.16)),V((1,0,.06)).normalized(),AY,AZ,.245,w/2,.058))
    o.append(cushion(V((x+.285,y,1.47)),bu,AY,bn,.31,w/2*.97,.055))
    hc=V((x+.40,y,1.875));o.append(cushion(hc,bu,AY,bn,.075,.135,.042,ch=1))
    for q in(-.05,.05):o.append(cyl(V((x+.345,y+q,1.72)),V((x+.385,y+q,1.83)),.006,'chrome'))
    o+=[box((x,y,1.085),(.46,w*.9,.035),'plastic',.012)]
    for q in(-1,1):o+=[box((x,y+q*w*.36,.985),(.56,.03,.018),'alu',.003),cyl((x-.18,y+q*w*.36,.99),(x-.14,y+q*w*.36,1.08),.011,'steel'),cyl((x+.18,y+q*w*.36,.99),(x+.16,y+q*w*.36,1.08),.011,'steel')]
    # pojas
    for q in(-1,1):o.append(loft('wb',[[p+V((d,0,e)) for d,e in((-.022,-.001),(.022,-.001),(.022,.001),(-.022,.001))] for p in[V((x+.17,y+q*w*.52,1.06)),V((x+.14,y+q*w*.47,1.18)),V((x+.08,y+q*w*.28,1.236)),V((x+.04,y+q*w*.06,1.242))]],'webbing'))
    o+=[box((x+.04,y,1.248),(.05,.06,.014),'chrome',.004)]
    return o
join('int_seats_front',seat(2.18,-.265)+seat(2.18,.265));join('int_seats_rear',seat(3.10,-.25,.45)+seat(3.10,.25,.45))
join('int_floor',[box((2.6,0,.955),(2.7,.98,.02),'carpet',.004)])
# unutarnja obloga: donji bok i strop; pripada oplati pa nestaje s njom
def liner(i0,i1,mat):
    xsn=rng(1.18,4.45,60);rg=[[sec(x,72,.022)[i%72] for i in range(i0,i1+1)] for x in xsn];m=i1-i0+1
    return mk('ln',[v for r in rg for v in r],[(a*m+b,a*m+b+1,(a+1)*m+b+1,(a+1)*m+b) for a in range(len(rg)-1) for b in range(m-1)],mat,angle=80)
join('skin_liner',[liner(-14,3,'liner'),liner(33,50,'liner')])
def ceil():
    xsn=rng(2.10,4.45,40);rg=[[sec(x,72,.022)[i] for i in range(12,25)] for x in xsn];m=13
    return mk('cl',[v for r in rg for v in r],[(a*m+b,a*m+b+1,(a+1)*m+b+1,(a+1)*m+b) for a in range(len(rg)-1) for b in range(m-1)],'liner',angle=80)
join('skin_headliner',[ceil()])
# ================= VANJSKI DETALJI =================
kill('ext_inlets')
def scoop(y,z,a,b,d=.10):
    o=[loft('in',[srect(V((x,y,z)),AY,AZ,a*k,b*k,6,48) for x,k in((-.060,1.09),(-.072,1.08),(-.076,1.03),(-.070,1.0),(-.03,.97),(d,.93))],'paint',cap=False)]
    return o
join('ext_inlets',scoop(-.265,1.36,.115,.060)+scoop(.265,1.36,.115,.060)+scoop(0,1.03,.10,.042)+[lathe((-.070,.0,1.14),(-1,0,0),[(-.03,.046),(.002,.046),(.004,.040),(-.002,.038)],'chrome',44,False),lathe((-.070,0,1.14),(-1,0,0),[(0,.0002),(.0,.039)],'lens',44,False)])
ez=[]
for x,h in((.40,.05),):pass
ez+=[lathe((2.42,-.592*1.0,1.62),(0,-1,0),[(0,.012),(.01,.010)],'chrome',20)] if False else []
ez+=[cyl((2.02,-.40,2.215),(2.16,-.42,2.235),.0035,'steel',n=8),box((3.35,-.02,.688),(.10,.006,.06),'white',.002),tube([(2.75,-2.9,wz(2.9)-.05),(2.75,-2.9,wz(2.9)-.12),(2.62,-2.9,wz(2.9)-.135)],.007,'inox')]
add('ext_antennas',ez)
for s in(-1,1):
    ez=[]
    for y in(2.8,3.4,4.0,4.5):ez.append(cyl((LE+CH-.01,s*y,wz(y)+.015),(LE+CH+.10,s*y,wz(y)+.010),.0018,'blackp',n=6))
    for y in(.8,1.6,2.4,2.8,3.6,4.4):ez.append(box((LE+CH*.765,s*y,wz(y)-.028),(.10,.012,.030),'white',.004))
    ez.append(box((LE+.40,s*1.0,wz(1.0)+.135),(.20,.20,.004),'treadr',.001,(0,.03,0)))
    join('ext_wingbits_'+('L' if s<0 else 'R'),ez)
# gume: utori, bočni natpis, kapa, kočnice
for S_,s in(('L',-1),('R',1)):
    gx,gy=2.52,s*1.78;c=V((gx+.13,gy+s*.10,.19));o=[]
    for q in(-.045,-.015,.015,.045):o.append(lathe(c+AY*q,(0,1,0),[(-.0035,.2152),(-.0035,.2168),(.0035,.2168),(.0035,.2152)],'treadr',72,False))
    o+=[lathe(c+AY*s*.055,(0,s,0),[(0,.095),(.008,.098),(.012,.092),(.012,.045),(.022,.040),(.024,.012)],'alu',44)]+sum([bolt(c+V((.07*math.cos(a),s*.067,.07*math.sin(a))),(0,s,0),.006,.006) for a in [math.pi/3*i for i in range(6)]],[])
    o+=[lathe(c-AY*s*.05,(0,-s,0),[(0,.02),(0,.10),(.008,.10),(.008,.02)],'inox',56),box(c+V((.07,-s*.058,-.05)),(.06,.05,.07),'castdark',.008),tube([c+V((.07,-s*.06,-.02)),c+V((.02,-s*.09,.08)),V((gx+.05,gy-s*.03,.50)),V((gx-.03,gy-s*.04,.80))],.005,'gasket')]
    o+=[box((gx-.03,gy+s*.02,.56),(.02,.07,.03),'steel',.004),lathe((gx,gy,.50),(0,0,-1),[(0,.060),(.02,.060),(.024,.048)],'cast',36)]
    add('gear_main_'+S_,o)
c=V((nx+.05,0,.165));add('gear_nose',[lathe(c+AY*q,(0,1,0),[(-.003,.1782),(-.003,.1797),(.003,.1797),(.003,.1782)],'treadr',72,False) for q in(-.035,0,.035)]+[lathe(c+AY*s*.05,(0,s,0),[(0,.078),(.006,.08),(.010,.03),(.02,.026),(.022,.006)],'alu',40) for s in(-1,1)]+[box((nx+.045,0,.47),(.07,.03,.03),'steel',.006),box((nx+.06,0,.40),(.06,.05,.022),'steel',.006)])
for o in bpy.data.objects:
    if o.name=='prop_spinner':o.data.materials.clear();o.data.materials.append(bpy.data.materials['chrome'])
add('prop_spinner',[lathe((-.075,0,PZ),(1,0,0),[(0,.1445),(.004,.146),(.010,.146),(.012,.13)],'chrome',72)]+sum([[lathe((-.085,.1425*math.cos(a),PZ+.1425*math.sin(a)),(0,math.cos(a),math.sin(a)),[(0,.004),(.0015,.003)],'steel',10)] for a in [math.pi/8*i for i in range(16)]],[]))
exec(compile("# skaliranje"+tail.split("bpy.ops.export_scene")[0].replace("/out/n670ml.blend","/out/hd_raw.blend"),'scale','exec'),globals())
exec(compile(open(R+'/hd_mat.py').read(),'hd_mat','exec'),globals())
bpy.ops.wm.save_as_mainfile(filepath=R+'/out/hd.blend')
