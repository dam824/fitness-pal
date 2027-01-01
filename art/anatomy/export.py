"""Extract and pose MakeHuman CC0 shape data. Input sources identified in docs/anatomie.md."""
import os,sys,json,gzip,math
from pathlib import Path
import numpy as np
source=Path(os.getenv("ELAN_MH","/tmp/elan-muscles"))
out=Path('public/anatomy')
points=[]
groups={}
for row in (source/'base.obj').read_text().splitlines():
 if row.startswith('v '):points.append([float(v) for v in row.split()[1:]])
 if row.startswith('g '):faces=groups.setdefault(row.split()[1],[])
 if row.startswith('f '):faces.append([int(token.split('/')[0])-1 for token in row.split()[1:]])
v=np.array(points)
for macro in ['caucasian-male-young','universal-male-young-maxmuscle-averageweight']:
 for row in gzip.open(source/(macro+'.target.gz'),'rt'):
  if row.startswith('#') or not row.strip():continue
  index,*vec=row.split()
  v[int(index)]+=np.array(list(map(float,vec)))
v*=10
body=np.unique(groups['body'])
tights=np.unique(groups['helper-tights'])
v[:,1]-=v[body,1].min()
joints={k:v[np.unique(g)].mean(axis=0) for k,g in groups.items() if k.startswith('joint-')}
rig={k:joints[b['head']['cube_name']] for k,b in json.loads((source/'rig.game_engine.json').read_text()).items()}
weights=json.loads((source/'weights.game_engine.json').read_text())['weights']
if '--info' in sys.argv:
 print('bbox',v[body].min(0),v[body].max(0),len(body),len(tights))
 for k in ('clavicle_l','upperarm_l','lowerarm_l','hand_l','pelvis','thigh_l','calf_l','foot_l','spine_01','neck_01','head'):print(k,rig[k].round(1))
 for name in ('neck_01','upperarm_l','lowerarm_l','pelvis','thigh_l','calf_l','foot_l','spine_01','spine_02','spine_03','head'):
  idx=[i for i,w in weights[name] if w>0.41 and i in body]
  print(name,v[idx].min(0).round(1),v[idx].max(0).round(1))
 print('body',body.max(),'tights',tights.min(),tights.max())
 for y in range(10,184,4):
  sl=v[body][(abs(v[body,1]-y)<2)&(v[body,0]>=0)&(v[body,0]<24)]
  if len(sl):print(y,sl.min(0).round(1),sl.max(0).round(1))
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
def R(axis,angle):return Matrix.Rotation(math.radians(angle),3,axis)
def pose_xyz(source,base,rot,mov):return mov+(rot@(Vector(source)-Vector(base)))
bones=['torso','pelvis','neck','shoulder','arm','forearm','thigh','calf','foot','hand']
n=len(body)
def pose():
 out=np.zeros_like(v)
 count=np.zeros(len(v))
 influence=np.zeros((n,len(bones)))
 axes={}
 for side,s in [('l',1),('r',-1)]:
  shoulder,elbow,wrist=[rig[k+'_'+side] for k in ['upperarm','lowerarm','hand']]
  up=R('Z',-26*s)
  fore=up@R('X',36)
  hand=R('Y',5*s)@fore
  center=Vector(shoulder)
  dst=pose_xyz(elbow,shoulder,up,center)
  distal=pose_xyz(wrist,elbow,fore,dst)
  axes.update({'upperarm_'+side:(shoulder,up,center),'lowerarm_'+side:(elbow,fore,dst),'hand_'+side:(wrist,hand,distal)})
  print('Rest joints:',list(center),list(dst),list(distal))
 for name,pairs in weights.items():
  if not pairs:continue
  bucket='torso'
  if name.startswith(('head','neck')):bucket='neck'
  if name.startswith('clavicle'):bucket='shoulder'
  if name.startswith('upperarm'):bucket='arm'
  if name.startswith('lowerarm'):bucket='forearm'
  if name.startswith(('index','middle','ring','thumb','pinky','hand')):name='hand_'+name[-1];bucket='hand'
  if name.startswith(('ball','foot')):bucket='foot'
  if name.startswith('thigh'):bucket='thigh'
  if name.startswith('calf'):bucket='calf'
  if name=='pelvis':bucket='pelvis'
  for idx,w in pairs:
   if idx<n:influence[idx,bones.index(bucket)]+=w
   if name in axes:out[idx]+=np.array(pose_xyz(v[idx],*axes[name]))*w
   else:out[idx]+=v[idx]*w
   count[idx]+=w
 count[count==0]=1
 return (out/count[:,None])[:n],influence
pts,inf=pose()
faces=groups['body']
neighbors=[set() for p in pts]
for f in faces:
 for i,j in zip(f,f[1:]+f[:1]):neighbors[i].add(j);neighbors[j].add(i)
# Stylised apparel smooths detail and rounds the silhouette.
for t in range(7):
 smooth=(pts[:,1]>150)|(pts[:,1]<12)|((pts[:,1]>76)&(pts[:,1]<97))
 idxs=np.where(smooth | (t==0))[0]
 pts[idxs]=np.array([pts[i]*0.55+pts[list(neighbors[i])].mean(0)*0.45 for i in idxs])
indices=np.array([tri for a,b,c,d in faces for tri in [[a,b,c],[a,c,d]]])
# Precomputed local ambient occlusion, for a soft clay material on mobile.
norms=np.zeros_like(pts)
a,b,c=pts[indices].transpose(1,0,2)
raw=np.cross(b-a,c-a)
for j in range(3):np.add.at(norms,indices[:,j],raw)
norms/=np.maximum(np.linalg.norm(norms,axis=1)[:,None],1e-8)
bvh=BVHTree.FromPolygons(pts.tolist(),indices.tolist(),all_triangles=True)
occlusion=[]
golden=math.pi*(3-math.sqrt(5))
dirs=[]
for t in range(64):
 z=(t+.5)/64
 d=math.sqrt(1-z*z)
 dirs.append(Vector((math.cos(golden*t)*d,math.sin(golden*t)*d,z)))
for pos,norm in zip(pts,norms):
 normal=Vector(norm)
 rot=normal.to_track_quat('Z','Y')
 orig=Vector(pos)+normal*.12
 shade=0.
 for dr in dirs:
  _,_,_,dist=bvh.ray_cast(orig,rot@dr,11)
  if dist!=None:shade+=(1.-dist/11)*dr.z*2/len(dirs)
 occlusion.append(1-shade)
print('ambient',min(occlusion),max(occlusion),'index',indices.max(),len(pts))
# Binary layout in LE. Position in centimètres, ambient occlusion, bone weights, indices.
with open(out/'atlas.bin','wb') as f:
 np.array([n,indices.size],dtype='<u4').tofile(f)
 np.rint(pts*128).astype('<i2').tofile(f)
 np.clip(np.array(occlusion)*255,0,255).astype('u1').tofile(f)
 np.rint(inf*255).astype('u1').tofile(f)
 indices.astype('<u2').tofile(f)
