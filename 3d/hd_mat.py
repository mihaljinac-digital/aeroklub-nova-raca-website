# PBR materijali. Pokreće se iz hd.py.
def nt(n):
    m=bpy.data.materials[n];m.use_nodes=True;t=m.node_tree;t.nodes.clear()
    o=t.nodes.new('ShaderNodeOutputMaterial');b=t.nodes.new('ShaderNodeBsdfPrincipled');t.links.new(b.outputs[0],o.inputs[0]);return m,t,b,o
def N(t,k,**kw):
    n=t.nodes.new(k)
    for a,v in kw.items():
        if a.startswith('i_'):n.inputs[a[2:].replace('_',' ')].default_value=v
        else:setattr(n,a,v)
    return n
def noise(t,scale,detail=6,rough=.6,coord=None,stretch=None):
    c=coord or N(t,'ShaderNodeTexCoord').outputs['Object']
    if stretch:
        mp=N(t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;t.links.new(c,mp.inputs[0]);c=mp.outputs[0]
    n=N(t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;n.inputs['Roughness'].default_value=rough;t.links.new(c,n.inputs['Vector']);return n.outputs['Fac']
def ramp(t,f,a,b,ca=(0,0,0,1),cb=(1,1,1,1)):
    r=N(t,'ShaderNodeValToRGB');r.color_ramp.elements[0].position=a;r.color_ramp.elements[1].position=b;r.color_ramp.elements[0].color=ca;r.color_ramp.elements[1].color=cb;t.links.new(f,r.inputs[0]);return r.outputs[0]
def mixc(t,f,a,b,mode='MIX'):
    m=N(t,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for s,v in((m.inputs[0],f),(m.inputs[6],a),(m.inputs[7],b)):
        if hasattr(v,'node'):t.links.new(v,s)
        else:s.default_value=v
    return m.outputs[2]
def rngm(t,f,a,b,c,d):
    m=N(t,'ShaderNodeMapRange');t.links.new(f,m.inputs[0])
    for i,v in enumerate((a,b,c,d)):m.inputs[i+1].default_value=v
    return m.outputs[0]
def bump(t,h,dist,strength=1,nrm=None):
    b=N(t,'ShaderNodeBump');b.inputs['Distance'].default_value=dist;b.inputs['Strength'].default_value=strength;t.links.new(h,b.inputs['Height'])
    if nrm:t.links.new(nrm,b.inputs['Normal'])
    return b.outputs[0]
def ao(t,d=.03):
    a=N(t,'ShaderNodeAmbientOcclusion');a.samples=4;a.inputs['Distance'].default_value=d;return a.outputs['AO']
def simple(n,col,metal=0,rough=.5,var=.12,ns=30,bmp=None,dirt=None,coat=0,aniso=0,stretch=None,dcol=(.03,.022,.015,1)):
    m,t,b,o=nt(n);f=noise(t,ns,stretch=stretch);col=(*col,1);c=mixc(t,rngm(t,f,.3,.7,0,1),tuple(x*.82 for x in col[:3])+(1,),tuple(min(1,x*1.12) for x in col[:3])+(1,))
    if dirt:
        a=ramp(t,ao(t,dirt[0]),.25,.85,(1,1,1,1),(0,0,0,1));f2=noise(t,18);c=mixc(t,rngm(t,N2(t,a,f2),0,1,0,dirt[1]),c,dcol)
    t.links.new(c,b.inputs['Base Color']);b.inputs['Metallic'].default_value=metal;t.links.new(rngm(t,f,.25,.75,max(.02,rough-var),min(1,rough+var)),b.inputs['Roughness'])
    b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.05;b.inputs['Anisotropic'].default_value=aniso
    if bmp:t.links.new(bump(t,noise(t,bmp[0],3,.6),bmp[1]),b.inputs['Normal'])
    return m,t,b,o
def N2(t,a,b):
    m=N(t,'ShaderNodeMath',operation='MULTIPLY');t.links.new(a,m.inputs[0]);t.links.new(b,m.inputs[1]);return m.outputs[0]
def img(t,f,cs='sRGB'):
    i=N(t,'ShaderNodeTexImage');i.image=bpy.data.images.load(R+'/out/tex/'+f,check_existing=True);i.image.colorspace_settings.name=cs;return i.outputs[0]
# lak: narančina kora, prljavština, prašina odozdo
def paintfx(t,b,col,h=None,dist=.0012):
    f=noise(t,2.2,8,.65);streak=noise(t,9,5,.6,stretch=(.25,3,3))
    c=mixc(t,rngm(t,f,.45,.75,0,.10),col,(.50,.44,.33,1));c=mixc(t,rngm(t,streak,.58,.80,0,.14),c,(.16,.13,.10,1))
    a=ramp(t,ao(t,.02),.35,.9,(1,1,1,1),(0,0,0,1));c=mixc(t,rngm(t,a,0,1,0,.30),c,(.05,.04,.03,1))
    t.links.new(c,b.inputs['Base Color']);t.links.new(rngm(t,f,.3,.75,.22,.42),b.inputs['Roughness']);b.inputs['Coat Weight'].default_value=.75;b.inputs['Coat Roughness'].default_value=.06;b.inputs['IOR'].default_value=1.5
    n=bump(t,noise(t,1.6,2,.4),.010,.35)
    if h:n=bump(t,h,dist,1,n)
    t.links.new(n,b.inputs['Normal']);t.links.new(n,b.inputs['Coat Normal']);return c
WH=(.80,.775,.70,1);RD=(.47,.012,.020,1)
m,t,b,o=nt('paint');paintfx(t,b,WH)
m,t,b,o=nt('red');paintfx(t,b,RD)
m,t,b,o=nt('white');paintfx(t,b,(.76,.74,.68,1))
def glassy(t,tint=(.62,.86,.79,1),dust=.05):
    g=N(t,'ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.015;tr=N(t,'ShaderNodeBsdfTransparent');tr.inputs[0].default_value=tint;fw_=N(t,'ShaderNodeLayerWeight');pw=N(t,'ShaderNodeMath',operation='POWER');t.links.new(fw_.outputs['Facing'],pw.inputs[0]);pw.inputs[1].default_value=5;fr_=rngm(t,pw.outputs[0],0,1,.045,.9)
    mx=N(t,'ShaderNodeMixShader');t.links.new(fr_,mx.inputs[0]);t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(g.outputs[0],mx.inputs[2])
    d=N(t,'ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(.6,.6,.55,1);m2=N(t,'ShaderNodeMixShader');t.links.new(rngm(t,noise(t,3,8,.7),.45,.8,0,dust),m2.inputs[0]);t.links.new(mx.outputs[0],m2.inputs[1]);t.links.new(d.outputs[0],m2.inputs[2]);return m2.outputs[0]
mliv=bpy.data.materials.new('livery');m,t,b,o=nt('livery');sl=img(t,'seal.png','Non-Color');gl=img(t,'glass.png','Non-Color')
c=paintfx(t,b,img(t,'livery.png'),img(t,'bump.png','Non-Color'),.0030)
rub=N(t,'ShaderNodeBsdfPrincipled');rub.inputs['Base Color'].default_value=(.018,.018,.018,1);rub.inputs['Roughness'].default_value=.7
m1=N(t,'ShaderNodeMixShader');t.links.new(sl,m1.inputs[0]);t.links.new(b.outputs[0],m1.inputs[1]);t.links.new(rub.outputs[0],m1.inputs[2])
geo=N(t,'ShaderNodeNewGeometry')
m2=N(t,'ShaderNodeMixShader');t.links.new(gl,m2.inputs[0]);t.links.new(m1.outputs[0],m2.inputs[1]);t.links.new(glassy(t),m2.inputs[2]);t.links.new(m2.outputs[0],o.inputs[0])
wm=bpy.data.materials.new('wingp');m,t,b,o=nt('wingp');paintfx(t,b,WH,img(t,'wing_bump.png','Non-Color'),.0026)
m,t,b,o=nt('lens');t.links.new(glassy(t,(.97,.98,.98,1),.02),o.inputs[0])
simple('glass',(.25,.02,.02),0,.05,.02)
A=.02
simple('alu',(.62,.63,.65),1,.34,.12,40,(90,.0004),(A,.8),aniso=.3)
simple('steel',(.46,.46,.46),1,.34,.05,60,None,(A,.8))
simple('inox',(.60,.59,.57),1,.26,.045,40,None,(A,.3),aniso=.4)
simple('chrome',(.78,.78,.79),1,.09,.05,6,None,None)
simple('cast',(.50,.50,.49),.85,.52,.12,22,(420,.0007),(.014,.9))
simple('castdark',(.115,.125,.135),.15,.46,.12,22,(380,.0007),(.014,.8),coat=.15)
simple('engine',(.50,.50,.49),.85,.52,.12,22,(420,.0007),(.014,.9))
simple('barrel',(.085,.085,.09),.45,.50,.12,30,(300,.0004),(.006,.9),dcol=(.05,.026,.012,1))
simple('baffle',(.55,.55,.54),1,.4)
simple('braid',(.45,.45,.44),1,.45,.1,300,(700,.0006))
simple('orange',(.66,.135,.025),0,.62,.08,40,(260,.0005),(.012,.8))
simple('sceet',(.55,.06,.02),0,.62,.08,30,(300,.0006),(.012,.9))
simple('belt',(.014,.014,.014),0,.62);simple('gasket',(.012,.012,.012),0,.75,.08);simple('blackp',(.020,.020,.021),0,.48,.1,30,(260,.0004),(.02,.5),coat=.1,dcol=(.10,.085,.06,1))
simple('dark',(.022,.022,.024),0,.40,.1,20,None,None,coat=.2)
simple('copper',(.80,.42,.20),1,.25,.1,30,None,(A,.6));simple('fuel',(.62,.64,.66),1,.32,.1,10,None,(A,.5),aniso=.5)
simple('primer',(.33,.40,.13),.05,.48,.1,8,None,(.03,.6));simple('cable',(.55,.55,.54),1,.35,.1,200,(900,.0005));simple('panel',(.05,.055,.06),0,.6)
simple('plastic',(.020,.021,.022),0,.42,.06,30,(700,.0002),None);simple('knobred',(.52,.015,.012),0,.3,.05);simple('knobblue',(.015,.06,.32),0,.3,.05)
simple('webbing',(.035,.034,.033),0,.8,.05,80,(900,.0005));simple('carpet',(.055,.030,.020),0,.95,.04,60,(500,.004));simple('liner',(.52,.45,.34),0,.72,.06,10,(320,.0006),(.05,.4))
simple('treadr',(.006,.006,.006),0,.9)
simple('leather',(.24,.085,.030),0,.46,.10,6,(330,.0010),(.03,.7));simple('seat',(.24,.085,.030),0,.46,.10,6,(330,.0010),(.03,.7))
# guma: prašnjava bočnica
m,t,b,o=simple('rubber',(.017,.0165,.016),0,.72,.1,14,(200,.0008),(.02,.8),dcol=(.10,.085,.065,1))
# ispuh: toplinska boja uz prirubnicu, sivosmeđ dalje
m,t,b,o=nt('exhaust');f=noise(t,14,8,.65);g1=N(t,'ShaderNodeSeparateXYZ');t.links.new(N(t,'ShaderNodeTexCoord').outputs['Object'],g1.inputs[0]);h=rngm(t,g1.outputs['Z'],EZ-.30,EZ-.11,0,1)
r=N(t,'ShaderNodeValToRGB');cr=r.color_ramp;cr.elements[0].position=0;cr.elements[0].color=(.20,.15,.115,1);cr.elements[1].position=1;cr.elements[1].color=(.42,.36,.30,1)
for p_,c_ in((.35,(.24,.16,.10,1)),(.55,(.36,.17,.06,1)),(.72,(.20,.09,.13,1)),(.85,(.10,.13,.24,1))):e=cr.elements.new(p_);e.color=c_
ad=N(t,'ShaderNodeMath',operation='ADD');t.links.new(h,ad.inputs[0]);t.links.new(rngm(t,f,.2,.8,-.18,.18),ad.inputs[1]);t.links.new(ad.outputs[0],r.inputs[0])
t.links.new(mixc(t,rngm(t,noise(t,45),.5,.75,0,.55),r.outputs[0],(.16,.085,.045,1)),b.inputs['Base Color']);b.inputs['Metallic'].default_value=.95;t.links.new(rngm(t,f,.25,.75,.28,.58),b.inputs['Roughness']);t.links.new(bump(t,noise(t,150),.0004),b.inputs['Normal'])
# instrumenti lagano svijetle
m,t,b,o=nt('gauge');i=img(t,'panel.png');t.links.new(i,b.inputs['Base Color']);t.links.new(i,b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.55;b.inputs['Roughness'].default_value=.55
m,t,b,o=nt('plate');t.links.new(img(t,'plate.png'),b.inputs['Base Color']);b.inputs['Metallic'].default_value=.7;b.inputs['Roughness'].default_value=.4
# elisa: brušeni aluminij sprijeda, mat crna straga
m,t,b,o=nt('dark') if False else (None,)*4
pm=bpy.data.materials.new('blade');m,t,b,o=nt('blade');gx=N(t,'ShaderNodeNewGeometry');sx=N(t,'ShaderNodeSeparateXYZ');tc=N(t,'ShaderNodeTexCoord');t.links.new(tc.outputs['Normal'],sx.inputs[0]);bk=rngm(t,sx.outputs['X'],-.12,.02,0,1)
f=noise(t,90,3,.5,stretch=(1,1,.02));t.links.new(mixc(t,bk,mixc(t,rngm(t,f,.3,.7,0,1),(.50,.50,.51,1),(.58,.58,.59,1)),(.016,.016,.017,1)),b.inputs['Base Color']);t.links.new(rngm(t,bk,0,1,1,0),b.inputs['Metallic']);t.links.new(rngm(t,f,.3,.7,.26,.36),b.inputs['Roughness']);b.inputs['Anisotropic'].default_value=.5
for n in('skin_cowl','skin_fuselage','skin_fin','skin_rudder','skin_dorsal'):
    d=bpy.data.objects[n].data;d.materials.clear();d.materials.append(mliv)
for S_ in 'LR':
    d=bpy.data.objects['skin_wing_'+S_].data
    for i in range(len(d.materials)):d.materials[i]=wm
o=bpy.data.objects['prop_blades']
for i,m in enumerate(o.data.materials):
    if m.name.startswith('dark'):o.data.materials[i]=pm

# usisi: otvor u poklopcu motora
mc=mliv.copy();mc.name='livery_cowl';bpy.data.objects['skin_cowl'].data.materials[0]=mc;t=mc.node_tree;o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');s0=o.inputs[0].links[0].from_socket
sx=N(t,'ShaderNodeSeparateXYZ');t.links.new(N(t,'ShaderNodeTexCoord').outputs['Object'],sx.inputs[0])
def M(op,a_,b_=0):
    n=N(t,'ShaderNodeMath',operation=op)
    for i,v in enumerate((a_,b_)):
        if hasattr(v,'node'):t.links.new(v,n.inputs[i])
        else:n.inputs[i].default_value=v
    return n.outputs[0]
def hole(y,z,a_,b_):
    q=M('ADD',M('POWER',M('ABSOLUTE',M('DIVIDE',M('SUBTRACT',y,0) if False else M('SUBTRACT',M('ABSOLUTE',sx.outputs[1]),y),a_)),6),M('POWER',M('ABSOLUTE',M('DIVIDE',M('SUBTRACT',sx.outputs[2],z),b_)),6));return M('LESS_THAN',q,1)
hl=M('MULTIPLY',M('MAXIMUM',hole(.265,1.36,.113,.058),hole(0,1.03,.098,.040)),M('LESS_THAN',sx.outputs[0],-2.0))
tr=N(t,'ShaderNodeBsdfTransparent');mh=N(t,'ShaderNodeMixShader');t.links.new(hl,mh.inputs[0]);t.links.new(s0,mh.inputs[1]);t.links.new(tr.outputs[0],mh.inputs[2]);t.links.new(mh.outputs[0],o.inputs[0])

for me in bpy.data.meshes:
    if me.uv_layers:me.uv_layers[0].active_render=True;me.uv_layers.active_index=0
