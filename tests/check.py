# /// script
# dependencies = ["mujoco==4.1.0", "scipy==1.18.1"]
# ///
"""Screen sampled poses for gross errors. Quasi-static, no forces inferred."""
import json
import subprocess
import mujoco as mj
import numpy as np
from scipy.spatial import ConvexHull

frames = json.loads(subprocess.check_output(['node','tests/poses.cjs']))
# Winter segment fractions. Each independent mass is placed at its estimated COM.
mass = [.497,.081]+[.1,.0465,.0145,.028,.016,.006]*2
bodies = ''.join(f'<body><freejoint/><geom type="sphere" size=".01" mass="{m}" contype="0" conaffinity="0"/></body>' for m in mass)
model = mj.MjModel.from_xml_string(f'<mujoco><worldbody>{bodies}</worldbody></mujoco>')
state = mj.MjData(model)
worst = {}
angles = {}
for p in frames:
    i = p['i']
    centers = [(np.array(p['root'])+p['chest'])/2, p['head']]
    corners = []
    for j,limb in enumerate(p['limbs']):
        h,k,a,s,e,w,toe = [np.array(limb[key]) for key in ['h','k','a','s','e','w','toe']]
        for start,end,length in [(h,k,43.7),(k,a,43.7),(s,e,30),(e,w,27)]:
            assert abs(np.linalg.norm(end-start)-length)<2.1,(i,p['n'],start,end)
        assert min(a[1],k[1],e[1],w[1],s[1])>=3,(i,p['n'])
        angle = np.degrees(np.arccos(np.clip(np.dot(k-h,a-k)/(np.linalg.norm(k-h)*np.linalg.norm(a-k)),-1,1)))
        angles.setdefault(i,[]).append(angle)
        centers.extend([h+.433*(k-h),k+.433*(a-k),a+6.8*toe,s+.436*(e-s),e+.43*(w-e),w])
        if i in (0,27,31) or (i in (16,20) and (j==0 or i==20 and a[1]<7.5)):
            assert abs(a[1]-(22 if i==16 else 7))<(.6 if i==20 else .01)
            for x in [-4.8,4.8]:
                for z in [-6,20]:
                    corners.append(a[[0,2]]+[toe[2]*x+toe[0]*z,toe[2]*z-toe[0]*x])
    if corners:
        state.qpos.reshape(-1,7)[:,:3]=np.array(centers)/100
        mj.mj_forward(model,state)
        com = state.subtree_com[0,[0,2]]*100
        planes=ConvexHull(corners).equations
        margin = -max(planes[:,:2]@com+planes[:,2])
        worst[p['name']]=min(worst.get(p['name'],999),float(margin))
print(len(frames),'frames. Minimum estimated support margins (cm)',{k:round(v,2) for k,v in worst.items()})
print('Knee flexion (deg)',{i:(round(min(v)),round(max(v))) for i,v in angles.items()})
assert min(worst.values())>=0
assert all(89 < value < 91 for value in angles[1])
assert max(angles[13]) < 6
