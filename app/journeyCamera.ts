// Scroll progress (0..1) -> camera for the walk through the Al Maskan house.
// Rooms sit 36 m apart along +z. Each of the first five rooms has three keyframes (arrive, dwell,
// leave); the last room (tower) ends with a spiral up through the cove rings.
// The camera also accepts a free-look offset (yaw/pitch) added on top of the path orientation.
export const CL=36;
export const NR=6;
export type Vec3=[number,number,number];
export type Cam={pos:Vec3;f:Vec3;r:Vec3;u:Vec3};
type K={t:number;p:Vec3;yaw:number;pitch:number};

// Progress at which room i is in each phase.
export const roomT=(i:number,phase:'arrive'|'dwell'|'leave')=>(i+(phase==='arrive'?0.10:phase==='dwell'?0.52:0.90))/NR;
export const FINALE_START=(5+0.40)/NR; // tower: spiral begins here

// [local x, y, z, yaw, pitch] for arrive / dwell / leave in rooms 0-4
const TABLE:number[][][]=[
  [[0,1.7,-9.5,0,0.05],[-1.5,1.7,1.0,0.45,0.62],[0,1.7,12.5,0,0.05]],     // hall
  [[0,1.7,-7.5,0,0.08],[0,1.7,1.5,-0.25,1.0],[0,1.7,12.0,0,0.05]],        // salon
  [[0,1.7,-8.2,0,0.1],[0,1.7,-3.0,0.3,1.0],[0,1.7,12.0,0,0.04]],          // rotunda
  [[0,1.7,-11.0,0,0.05],[0,1.7,0.5,0,0.5],[0,1.7,14.0,0,0.04]],           // lounge
  [[0,1.7,-11.5,0,0.03],[0,1.7,-0.5,1.3,0.12],[0,1.7,14.0,0,0.04]],       // gallery
];

const keys:K[]=[];
for(let i=0;i<5;i++){
  (['arrive','dwell','leave'] as const).forEach((ph,j)=>{
    const r=TABLE[i][j];
    keys.push({t:roomT(i,ph),p:[r[0],r[1],i*CL+r[2]],yaw:r[3],pitch:r[4]});
  });
}
// tower: arrive and walk to the centre
keys.push({t:roomT(5,'arrive'),p:[0,1.7,5*CL-10.5],yaw:0,pitch:0.05});
keys.push({t:FINALE_START,p:[0,1.7,5*CL-0.5],yaw:0,pitch:0.3});

const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sm=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const norm=(v:number[]):Vec3=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
const cross=(a:number[],b:number[]):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

// Catmull-Rom through the keyframes (non-uniform times), applied to x,y,z,yaw,pitch.
function vals(k:K):number[]{return [k.p[0],k.p[1],k.p[2],k.yaw,k.pitch]}
function path(s:number):number[]{
  if(s<=keys[0].t)return vals(keys[0]);
  const last=keys.length-1;
  if(s>=keys[last].t)return vals(keys[last]);
  let i=0;while(i<last-1&&s>keys[i+1].t)i++;
  const k0=keys[Math.max(0,i-1)],k1=keys[i],k2=keys[i+1],k3=keys[Math.min(last,i+2)];
  const u=sm(0,1,(s-k1.t)/(k2.t-k1.t)); // eased within the segment so the walk slows into each stop
  const a=vals(k0),b=vals(k1),c=vals(k2),d=vals(k3);
  return b.map((_,n)=>{
    const m1=(c[n]-a[n])*0.5,m2=(d[n]-b[n])*0.5;
    const u2=u*u,u3=u2*u;
    return (2*u3-3*u2+1)*b[n]+(u3-2*u2+u)*m1+(-2*u3+3*u2)*c[n]+(u3-u2)*m2;
  });
}

export function cameraAt(s:number,yawOff=0,pitchOff=0):Cam{
  let x:number,y:number,z:number,yaw:number,pitch:number;
  if(s<=FINALE_START){
    [x,y,z,yaw,pitch]=path(s);
  }else{
    // tower finale: rise through the centre while spiralling round the cove rings
    const c=sm(FINALE_START,0.985,s);
    const rho=0.55*Math.sin(Math.PI*c);
    const phi=Math.PI*2*1.2*c;
    x=rho*Math.cos(phi);
    z=5*CL-0.5+rho*Math.sin(phi)+0.5*(1-c);
    y=1.7+11.2*c;
    pitch=0.3+1.2*sm(FINALE_START,FINALE_START+0.045,s);
    yaw=c*Math.PI*2*1.6;
  }
  yaw+=yawOff;
  pitch=clamp(pitch+pitchOff,-1.45,1.5);
  const f=norm([Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)]);
  const r=norm(cross(f,[0,1,0]));
  const u=cross(r,f);
  return {pos:[x,y,z],f,r,u};
}

// yaw/pitch (relative to the path orientation at progress s) that point the camera at world point P
export function lookAtOffsets(s:number,P:Vec3):{yaw:number;pitch:number}{
  const c0=cameraAt(s,0,0);
  const dx=P[0]-c0.pos[0],dy=P[1]-c0.pos[1],dz=P[2]-c0.pos[2];
  const yawT=Math.atan2(dx,dz),pitchT=Math.atan2(dy,Math.hypot(dx,dz));
  const yaw0=Math.atan2(c0.f[0],c0.f[2]),pitch0=Math.asin(c0.f[1]);
  let dyaw=yawT-yaw0;
  while(dyaw>Math.PI)dyaw-=Math.PI*2;
  while(dyaw<-Math.PI)dyaw+=Math.PI*2;
  return {yaw:dyaw,pitch:pitchT-pitch0};
}

// World point -> CSS pixel position (null when behind the camera)
export function project(cam:Cam,P:Vec3,focal:number,w:number,h:number):{x:number;y:number;z:number}|null{
  const v=[P[0]-cam.pos[0],P[1]-cam.pos[1],P[2]-cam.pos[2]];
  const z=v[0]*cam.f[0]+v[1]*cam.f[1]+v[2]*cam.f[2];
  if(z<=0.3)return null;
  const xr=v[0]*cam.r[0]+v[1]*cam.r[1]+v[2]*cam.r[2];
  const yu=v[0]*cam.u[0]+v[1]*cam.u[1]+v[2]*cam.u[2];
  return {x:w/2+(focal*xr/z)*h,y:h/2-(focal*yu/z)*h,z};
}
