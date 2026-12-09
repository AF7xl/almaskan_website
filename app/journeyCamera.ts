// Scroll progress (0..1) -> camera for the house fly-through.
// 0.00-0.30  walk forward into the spacious hall, looking at the decorative ceiling
// 0.18-0.50  tilt up to look straight at the stepped ceiling and cove lights
// 0.42-0.97  rise through the centre of the tray tunnel while spiralling round the cove rings
export type Cam = {pos:[number,number,number];f:[number,number,number];r:[number,number,number];u:[number,number,number]};

const sm=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const norm=(v:number[]):[number,number,number]=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
const cross=(a:number[],b:number[]):[number,number,number]=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

export function cameraAt(s:number):Cam{
  const a=sm(0,0.30,s), b=sm(0.18,0.50,s), c=sm(0.42,0.97,s);
  const zBase=-5.8+5.4*a;
  const rho=0.55*Math.sin(Math.PI*c);
  const phi=Math.PI*2*1.2*c;
  const x=rho*Math.cos(phi);
  const z=zBase+rho*Math.sin(phi);
  const y=1.7+1.5*b+9.4*c;
  const pitch=0.10+1.38*b;
  const yaw=c*Math.PI*2*1.6;
  const f=norm([Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)]);
  const r=norm(cross(f,[0,1,0]));
  const u=cross(r,f);
  return {pos:[x,y,z],f,r,u};
}
