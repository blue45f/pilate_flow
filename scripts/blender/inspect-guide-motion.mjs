/** Offline continuity and clearance checks. These measurements are rig QA, not posture scores. */
import { writeFile } from 'node:fs/promises';
import { withStudioGuide } from './export-guide-frames.mjs';

const minus = (a,b) => a.map((n,i) => n-b[i]);
const length = (a) => Math.hypot(...a);
const dot = (a,b) => a.reduce((v,x,i)=>v+x*b[i],0);
const mix = (a,b,t) => a.map((x,i)=>x+(b[i]-x)*t);
const angle = (a,b) => 180/Math.PI*Math.acos(Math.max(-1, Math.min(1, dot(a,b)/Math.max(.000001,length(a)*length(b)))));
const distance = (p,a,b) => {
  const axis=minus(b,a);
  const t=Math.max(0, Math.min(1,dot(minus(p,a),axis)/Math.max(1e-9,dot(axis,axis))));
  return length(minus(p,mix(a,b,t)));
};
const frames = Number(process.argv[3] ?? 100);
const thresholds = { folded: 151, crossTorso: 0.056, elbowStep: .045, wristAngle: 95, boneStep: 30, calfStep: 30, throughThigh: .042, throughHead: .071, wristStep: .06 };
await withStudioGuide(async ({server,skin,asset,resolveStudio3DGuide})=>{
  const { ALL_INTERNALIZED_BY_ID } = await server.ssrLoadModule('/src/data/completePilatesSpecialtyRepertoire.ts');
  const { sampleStudio3DMotionRig } = await server.ssrLoadModule('/src/utils/studio3dMotionTrack.ts');
  const { ALL_DEDICATED_3D_EXERCISE_IDS, hasSeparateReturnPath } = await server.ssrLoadModule('/src/data/universal3dExerciseRigs.ts');
  const q = new Float32Array(asset.jointCount*4);
  const previous = new Float32Array(q.length);
  const joints = asset.jointNames.map((name,i)=>[name,i]).filter(([n])=>/UpperArm|Forearm|Hand|Thigh|Shin|Foot/.test(n));
  const results=[];
  for (const [id,ex] of ALL_INTERNALIZED_BY_ID) {
    if (process.argv[4] && !id.match(process.argv[4])) continue;
    const metrics = {};
    function record(key,v,i,side) {
      if (!Number.isFinite(v)) throw new Error(id+' / '+key+' / '+i);
      const low = key.startsWith('through') || key === 'crossTorso';
      const prev = metrics[key]?.value ?? thresholds[key];
      if (low ? v<prev : v>prev) metrics[key]={value:v, frame:i, side};
    }
    let last;
    const lastFrame = hasSeparateReturnPath(ex) ? 2 * frames : frames;
    for(let i=0;i<=lastFrame;++i) {
      const returning = i > frames;
      const rig=sampleStudio3DMotionRig(ex, returning ? (2*frames - i)/frames : i/frames, returning);
      const g=resolveStudio3DGuide(rig,undefined,1,ex.apparatus,ex.headrest);
      skin.computeRetargetedBoneMatrices(asset,g,undefined,q);
      if (i) for(const [name,j] of joints) {
        const p=j*4;
        const cos=Math.abs(q[p]*previous[p]+q[p+1]*previous[p+1]+q[p+2]*previous[p+2]+q[p+3]*previous[p+3]);
        record(/Arm|Forearm|Hand/.test(name)?'boneStep':'calfStep',360/Math.PI*Math.acos(Math.min(1,cos)),i,name);
      }
      previous.set(q);
      for(const s of ['l','r']) {
        const elbow=g[s+'Elb'], wrist=g[s+'Wr'], shoulder=g[s+'Sh'];
        const fore=minus(wrist,elbow);
        record('folded',angle(minus(elbow,shoulder),fore),i,s);
        if(g[s+'HandForward'])record('wristAngle',angle(fore,g[s+'HandForward']),i,s);
        if(last) {
          record('elbowStep',length(minus(last[s+'Elb'],elbow)),i,s);
          record('wristStep',length(minus(last[s+'Wr'],wrist)),i,s);
        }
        record('throughHead',Math.min(distance(g.headPos,elbow,wrist),distance(g.headPos,elbow,shoulder)),i,s);
        for(const p of [elbow, mix(elbow,wrist,.5),wrist,mix(shoulder,elbow,.6)]) {
          record('crossTorso',Math.min(distance(p,g.chest,g.spineMid),distance(p,g.spineMid,g.pelvis)),i,s);
          record('throughThigh',Math.min(distance(p,g.lHip,g.lKnee),distance(p,g.rHip,g.rKnee)),i,s);
        }
      }
      last=g;
    }
    if(Object.keys(metrics).length)results.push({id, name:ex.nameKo, scope:ALL_DEDICATED_3D_EXERCISE_IDS.includes(id)?'dedicated':'family', metrics});
  }
  for (const key of Object.keys(thresholds)){
    const flagged=results.filter(row=>row.metrics[key]);
    console.log(key,flagged.length,flagged.filter(row=>row.scope==='dedicated').length,flagged.slice(0,3).map(row=>[row.id,row.metrics[key].value.toFixed(3)]));
  }
  if(process.argv[2])await writeFile(process.argv[2],JSON.stringify({frames,thresholds,results},null,2));
});
