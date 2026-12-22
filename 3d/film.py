# Render filma: Blender -b 3d/out/hd.blend -P 3d/film.py -- --t 0,1.5 --size 960x540 --s 32 --out DIR [--env auto|polje|studio] [--rendgen]
import bpy,math,sys,os,random,argparse,time
from mathutils import Matrix,Vector as V
A=argparse.ArgumentParser();A.add_argument('--t',default='0');A.add_argument('--size',default='960x540');A.add_argument('--s',type=int,default=32);A.add_argument('--out',default='/tmp');A.add_argument('--env',default='auto');A.add_argument('--rendgen',action='store_true');A.add_argument('--save');A.add_argument('--skip',action='store_true');A.add_argument('--json');A.add_argument('--foto',help='a,l,visina,smjer(1|-1),skretanje,nagib,vfov: pogled s fotografije, bez aviona')
a=A.parse_args(sys.argv[sys.argv.index('--')+1:]);R=os.path.dirname(os.path.abspath(__file__));TX=R+'/../../bazen-3d/assets/textures/'
W,H=map(int,a.size.split('x'));asp=W/H;S=bpy.context.scene;D=bpy.data;random.seed(3)
def seg(t,p,q):x=min(1,max(0,(t-p)/(q-p)));return x*x*(3-2*x)
L=lambda p,q,k:p+(q-p)*k
C3=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));C3i=C3.inverted()
B=lambda v:V((v[0],-v[2],v[1]))
# ---------- kamera (isti ključevi kao timeline.ts) ----------
import re
exec(open(R+'/film_keys.py').read())
def cam_at(t):
    n=len(KEYS);i=next((k for k in range(n-1) if t<=KEYS[k+1][0]),n-2);K=lambda j:KEYS[max(0,min(n-1,j))]
    h1=K(i+1)[0]-K(i)[0];h0=K(i)[0]-K(i-1)[0];h2=K(i+2)[0]-K(i+1)[0];u=max(0,min(1,(t-K(i)[0])/h1));r=[]
    for w in(1,2):
        p0,p1,p2,p3=[K(i+j)[w] for j in(-1,0,1,2)];m1=(p2-p0)/(h0+h1)*h1*.8;m2=(p3-p1)/(h1+h2)*h1*.8;u2,u3=u*u,u**3
        r.append((2*u3-3*u2+1)*p1+(u3-2*u2+u)*m1+(3*u2-2*u3)*p2+(u3-u2)*m2)
    pos,tgt=r;fit=K(i)[3]*(1-u)+K(i+1)[3]*u;k=1+fit*max(0,min(1.5,1.55/asp-1));pos=(pos-tgt)*k+tgt;pos.y=max(.55,pos.y);return pos,tgt
fov_at=lambda t:32+32*seg(t,3.88,4.2)*(1-seg(t,5.08,5.42))
# ---------- objekti ----------
root=D.objects.new('root',None);prop=D.objects.new('prop',None)
for o in(root,prop):S.collection.objects.link(o)
OB=[o for o in D.objects if o.type=='MESH'];skin=lambda n:n.startswith(('skin_','ext_'))
cutv=[];cop={}
def cutmat(m):
    if m.name in cop:return cop[m.name]
    k=m.copy();t=k.node_tree;o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');s=o.inputs[0].links[0].from_socket
    tc=t.nodes.new('ShaderNodeTexCoord');x=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(tc.outputs['Object'],x.inputs[0]);lt=t.nodes.new('ShaderNodeMath');lt.operation='LESS_THAN';t.links.new(x.outputs[0],lt.inputs[0]);lt.inputs[1].default_value=-9;cutv.append(lt.inputs[1])
    tr=t.nodes.new('ShaderNodeBsdfTransparent');mx=t.nodes.new('ShaderNodeMixShader');t.links.new(lt.outputs[0],mx.inputs[0]);t.links.new(s,mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],o.inputs[0]);cop[m.name]=k;return k
for o in OB:
    if skin(o.name):
        for i,m in enumerate(o.data.materials):
            if m:o.data.materials[i]=cutmat(m)
    o['cx']=sum((v[0] for v in o.bound_box))/8
PIV={'gear_main_L':V((.067,.946,1.78)),'gear_main_R':V((.067,.946,-1.78)),'gear_nose':V((-1.776,.88,0))}
EXP={'eng_crankcase':(0,0,0),'eng_ignition':(.05,.42,0),'eng_oil_sump':(0,-.30,0),'eng_intake':(-.30,-.52,0),'eng_exhaust':(.10,-.62,0),'eng_oil_filter':(.2,.05,0),'eng_starter_ring':(-.42,0,0),'eng_mount':(0,0,0)}
src2=open(R+'/../src/features/aircraft/parts.ts').read()
def blast(n):
    if n.startswith('eng_cylinder_'):return V((0,.02,.5 if int(n[-1])%2 else -.5))
    return V(EXP.get(n,(0,0,0)))
def opn(n):
    v=V((0,0,0))
    if n.startswith(('skin_','ext_')):
        if n in('skin_cowl','ext_inlets','ext_exhaust_pipe'):return V((-1.5,2.0,0))
        if any(q in n for q in('wingbits','wing','flap','aileron','tip','navlight','fuelcap')):return V((.1,1.25,1.7 if n.endswith('_L') else -1.7))
        if any(q in n for q in('fin','rudder','stabil','beacon')):return V((1.1,.9 if 'stab' not in n else .1,0))
        return V((.1,2.25,0))
    if n.endswith('_L'):v.z=1.7
    if n.endswith('_R'):v.z=-1.7
    if 'tank' in n:v.y=.75
    if 'spar' in n:v.y=-.35
    if n.startswith('eng_'):v.x=-1.5
    if 'battery' in n or 'firewall' in n:v.x=-.75
    if 'seats_front' in n:v=V((-.1,1.0,0))
    if 'seats_rear' in n:v=V((.35,1.0,0))
    if any(q in n for q in('panel','yokes','pedals')):v=V((-.35,.8,0))
    if any(q in n for q in('cables','hydraulics','floor')):v.y=-.8
    if 'avionics' in n:v=V((.5,1.1,0))
    if n.startswith('gear_'):v.y=-.75
    if n=='gear_nose':v.x=-.9
    return v
T3=lambda v:Matrix.Translation(v)
RX=lambda q:Matrix.Rotation(q,4,'X');RY=lambda q:Matrix.Rotation(q,4,'Y');RZ=lambda q:Matrix.Rotation(q,4,'Z')
conj=lambda m:C3@m@C3i
# ---------- okoliš ----------
def nodes(m):t=m.node_tree;t.nodes.clear();return t
def tex(t,f,scale,cs='sRGB',rot=0):
    c=t.nodes.new('ShaderNodeNewGeometry');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1/scale,)*3;mp.inputs['Rotation'].default_value=(0,0,rot);i=t.nodes.new('ShaderNodeTexImage');i.image=D.images.load(TX+f,check_existing=True);i.image.colorspace_settings.name=cs;t.links.new(c.outputs['Position'],mp.inputs[0]);t.links.new(mp.outputs[0],i.inputs[0]);return i.outputs[0]
exec(open(R+'/film_env.py').read())
# ---------- postava ----------
S.render.engine='CYCLES';p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices()
for d in p.devices:d.use=d.type=='METAL'
S.cycles.device='GPU';S.cycles.samples=a.s;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.03;S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.cycles.denoising_use_gpu=True
S.cycles.max_bounces=8;S.cycles.transparent_max_bounces=16;S.cycles.caustics_reflective=False;S.cycles.caustics_refractive=False;S.cycles.sample_clamp_indirect=6
S.render.resolution_x=W;S.render.resolution_y=H;S.render.resolution_percentage=100;S.render.use_persistent_data=True;S.view_settings.view_transform='AgX'
S.render.image_settings.file_format='PNG'
cam=D.objects.new('cam',D.cameras.new('cam'));S.collection.objects.link(cam);S.camera=cam;cam.data.clip_start=.02;cam.data.clip_end=4000;cam.data.dof.use_dof=True;cam.data.sensor_width=36
def setm(o,m):o.matrix_world=conj(m)
def pose(t):
    fin=t>=7.95;f=max(0,(t-8)/1.4);eng=seg(t,2.72,3.2)*(1-seg(t,4.2,4.4));op=seg(t,5.22,5.68)*(1-seg(t,5.98,6.5));cowl=seg(t,2.25,2.85)*(1-seg(t,5.0,5.08))
    wipe=seg(t,4.70,5.02);back=seg(t,5.13,5.36);cut=(-9 if back>=1 else L(5.4,-3.2,back)) if back>0 else L(-1.1,5.6,wipe) if wipe>0 else -1.1 if 4.08<t<4.8 else -9
    if a.rendgen:cut=99
    for c in cutv:c.default_value=cut
    up=seg(f,.62,.86) if fin else 0;rl=f*f
    RT=T3(V((24-92*rl if fin else 0,15*max(0,(f-.42)/.58)**1.9 if fin else .8*op,0)))@RX(.22*seg(f,.72,1) if fin else 0)@RZ(-.17*seg(f,.36,.52)+.04*seg(f,.8,1) if fin else 0)
    off=seg(t,.8,1.45)*2.4;ld=seg(t,.8,1.45);off=L(off,1.0,seg(t,2.3,2.75));off=L(off,1.5,seg(t,4.2,4.6));off=L(off,2.7,seg(t,5.15,5.55));off=L(off,0,seg(t,6.6,7.15));lift=2.6*seg(t,1.78,2.12)*(1-seg(t,2.3,2.72))
    if fin:off=lift=ld=0
    PM=T3(V((-2.5-off,1.29+lift,0)))@RZ(math.sin(ld*math.pi)*.18)@RY(math.sin(ld*math.pi)*-.75);run=1 if fin else seg(t,7.2,7.6)
    ang=.62+23.92*seg(t,.75,7.2)+t*.6
    for o in OB:
        n=o.name;o.hide_render=False
        if n.startswith('prop_'):continue
        d=blast(n)*eng+opn(n)*op;m=T3(d)
        if n in PIV:
            h=PIV[n];r=(RZ(1.5*max(up,seg(t,2.35,2.8)*(1-seg(t,5.02,5.2)))) if n=='gear_nose' else RX(up*(-1.45 if n.endswith('L') else 1.45)));m=T3(d)@T3(h)@r@T3(-h);o.hide_render=up>.995
        if n in('skin_cowl','ext_inlets'):m=T3(V((-cowl*.5,cowl*4.2,0))+opn(n)*op)@RZ(-.12*cowl);o.hide_render=cowl>.97 or a.rendgen
        if n=='int_firewall':o.hide_render=4.1<t<5.12
        setm(o,RT@m)
    c0=T3(V((2.5,-1.29,0)))
    S.render.use_motion_blur=run>.02 and not a.rendgen;S.render.motion_blur_shutter=1
    for o in OB:
        if o.name.startswith('prop_'):
            o.rotation_mode='QUATERNION';o.animation_data_clear()
            if hasattr(o,'cycles'):o.cycles.motion_steps=2  # bez ovoga propeler ode s osi
            for fr in([i/8 for i in range(17)] if run>.02 else (1,)):
                o.matrix_world=conj(RT@PM@RX(ang+(fr-1)*.24*run)@c0)
                if run>.02:
                    for q in('location','rotation_quaternion'):o.keyframe_insert(q,frame=fr)
    if fin:pos=V((-9.5,1.15,12.5*max(1,min(1.7,1.3/asp))));tg=V((max(-30,min(18,RT.translation.x+1)),1.7+RT.translation.y*.85,0));fov=32
    else:pos,tg=cam_at(t);fov=fov_at(t)
    sh=(.11*(1-seg(t,1.3,1.9))+.17*seg(t,6.9,7.25)+.13*seg(t,2.5,2.9)*(1-seg(t,3.75,4.05))+.09*seg(t,5.2,5.6)*(1-seg(t,6.7,7.1))) if asp>1.05 and not fin else 0
    dy=.13*(1-seg(t,3.95,4.2)*(1-seg(t,5.08,5.35))) if asp<=1.05 and not fin else 0
    c=cam.data;bp,bt=B(pos),B(tg);cam.location=bp;cam.rotation_euler=(bt-bp).to_track_quat('-Z','Y').to_euler();c.sensor_fit='HORIZONTAL' if asp>=1 else 'VERTICAL'
    hf=2*math.atan(math.tan(math.radians(fov)/2)*asp);c.sensor_height=36;c.angle=hf if asp>=1 else math.radians(fov);c.shift_x=-sh*(1 if asp>=1 else asp);c.shift_y=dy*(1/asp if asp>=1 else 1)
    dist=(pos-tg).length;c.dof.focus_distance=max(.35,dist if t<3.9 or t>5.2 else dist*.7);c.dof.aperture_fstop=L(4.0,11,seg(dist,9,2.5))
    flat=0 if fin else seg(t,.85,1.25)*(1-seg(t,6.45,7.0));return flat
os.makedirs(a.out,exist_ok=True)
def go(t,env,path):
    if a.skip and os.path.exists(path):return
    setenv(env,t);S.render.filepath=path;S.frame_set(1);z=time.time();bpy.ops.render.render(write_still=True);print('FRAME',t,env,round(time.time()-z,1),flush=True)
TS=[float(x) for x in a.t.split(',')]
if a.foto:TS=[]
if a.json:
    # projicirani položaji dijelova za oznake, prelazak miša i rendgen
    import json
    from bpy_extras.object_utils import world_to_camera_view as w2c
    PT=[(m[1],m[2]) for m in re.finditer(r'id: "([\w-]+)".*?match: /(.+?)/',src2)];J={'t':TS,'parts':{k:[] for k,_ in PT}}
    for t in TS:
        pose(t);bpy.context.view_layer.update()
        for k,rx in PT:
            best=None
            for o in OB:
                if not re.search(rx,o.name) or o.hide_render:continue
                q=[w2c(S,cam,o.matrix_world@V(c)) for c in o.bound_box];z=min(v.z for v in q)
                if z<.05:continue
                b=[min(v.x for v in q),1-max(v.y for v in q),max(v.x for v in q),1-min(v.y for v in q)]
                if best is None or z<best[0]:best=(z,b)
            J['parts'][k].append([round(v,4) for v in best[1]]+[round(best[0],2)] if best else 0)
    json.dump(J,open(a.json,'w'),separators=(',',':'));TS=[]
for t in TS:
    fl=pose(t);b=f'{a.out}/{"x" if a.rendgen else "f"}{t:07.4f}'
    if a.env!='auto':go(t,a.env,f'{b}.png')
    elif fl<=0:go(t,'polje',f'{b}.png')
    elif fl>=1:go(t,'studio',f'{b}.png')
    else:go(t,'polje',f'{b}.p.png');go(t,'studio',f'{b}.s.png')
if a.foto:
    q=[float(v) for v in a.foto.split(',')];pose(0)
    for o in OB:o.hide_render=True
    cam.location=(6-q[0],q[1],q[2]);yaw=math.radians(q[4]);d=V((-q[3]*math.cos(yaw),q[3]*math.sin(yaw),-math.tan(math.radians(q[5]))));cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler();c=cam.data;c.shift_x=c.shift_y=0;c.dof.use_dof=False;vf=math.radians(q[6]);c.angle=2*math.atan(math.tan(vf/2)*asp) if asp>=1 else vf
    go(0,'polje',a.out+'/foto.png')
if a.save:bpy.ops.wm.save_as_mainfile(filepath=a.save)
