import bpy,sys,math,os
from mathutils import Vector as V
R=os.path.dirname(os.path.abspath(__file__));bpy.ops.wm.open_mainfile(filepath=R+'/out/n670ml.blend')
S=bpy.context.scene;S.render.engine='BLENDER_EEVEE';S.render.resolution_x=1200;S.render.resolution_y=560;S.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.55,.7,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7
l=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));l.data.energy=3.2;l.rotation_euler=(.8,.25,.4);S.collection.objects.link(l)
m=bpy.data.materials.new('livery');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];mixn=nt.nodes.new('ShaderNodeMix');mixn.data_type='RGBA'
a=nt.nodes.new('ShaderNodeTexImage');a.image=bpy.data.images.load(R+'/out/livery.png');g=nt.nodes.new('ShaderNodeTexImage');g.image=bpy.data.images.load(R+'/../public/models/glass.png')
nt.links.new(g.outputs[0],mixn.inputs[0]);nt.links.new(a.outputs[0],mixn.inputs[6]);mixn.inputs[7].default_value=(.02,.10,.11,1);nt.links.new(mixn.outputs[2],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.3
for n in('skin_cowl','skin_fuselage','skin_fin','skin_rudder','skin_dorsal'):bpy.data.objects[n].data.materials[0]=m
c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));S.collection.objects.link(c);S.camera=c
def shot(n,p,t,lens):
    c.location=p;c.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler();c.data.lens=lens;S.render.filepath=R+'/out/'+n+'.png';bpy.ops.render.render(write_still=True)
shot('lijevo',(-4.0,-13.5,1.5),(1.25,0,1.35),52);shot('sprijeda',(-13,-7,2.0),(.6,0,1.2),50);shot('desno',(6.5,14,1.4),(1.2,0,1.35),54)
for o in bpy.data.objects:
    if o.name.startswith('skin_'):o.hide_render=True
shot('iznutra',(-7,-8,4),(.6,0,1.1),42);shot('motor',(-4.2,-2.3,2.1),(-1.95,0,1.2),50)
