// Fragment shader for the "walk through the Al Maskan house" experience.
// Six connected rooms sit in a row along +z (36 m apart) and are joined by short corridors:
//   0 Hall            – tray ceilings with hidden LED cove, chandelier, marble, walnut, daylight
//   1 Salon           – coffered & moulded ceiling with medallion
//   2 Rotunda         – dome with concentric curved coves
//   3 Lounge          – curved cove lines + slim black AC grilles
//   4 Gallery         – lit niches, fluted panelling, pilasters, cornices
//   5 Tower           – nested trays rising into a glowing dome (finale)
// Everything is a signed-distance field (no meshes). Only the room the ray is currently in is
// evaluated, and steps are clamped at room boundaries, so cost stays low.
export const VERT = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uPos;
uniform vec3 uF;
uniform vec3 uR;
uniform vec3 uU;
uniform float uFocal;
uniform float uProg;

#define CL 36.0
const vec3 WARM = vec3(1.0, 0.72, 0.42);

// ---------------------------------------------------------------- helpers
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdRB(vec3 p, vec3 b, float r){ return sdBox(p, b - r) - r; }
float cyl(vec3 p, float r, float h){ vec2 d = vec2(length(p.xz) - r, abs(p.y) - h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
float tor(vec3 p, float R, float r){ return length(vec2(length(p.xz) - R, p.y)) - r; }
float rrect(vec2 p, vec2 e, float r){ vec2 q = abs(p) - e + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float extr(vec3 p, float f, float h){ vec2 w = vec2(f, abs(p.y - 0.5 * h) - 0.5 * h); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)); }
// corridor joining rooms: from |z| = z0 to the cell boundary at 18
float neckIns(vec3 q, float z0, float dz){
  float zc = dz * (z0 + 18.0) * 0.5;
  float hl = (18.0 - z0) * 0.5 + 0.02;
  return sdBox(q - vec3(0.0, 1.75, zc), vec3(2.5, 1.75, hl));
}
float lines(float x, float period, float w){ float d = abs(fract(x / period + 0.5) - 0.5) * period; return smoothstep(w, w * 0.3, d); }
vec3 marble(vec2 p, vec3 a, vec3 b){
  float v = noise(p * 0.55) * 0.6 + noise(p * 2.3 + 5.0) * 0.25;
  float vein = smoothstep(0.035, 0.0, abs(noise(p * 0.9 + 3.0) - 0.5));
  return mix(a, b, v) * (1.0 - 0.2 * vein);
}

// ================================================================ ROOM 0  HALL
float fp0a(vec3 q){ return rrect(q.xz, vec2(11.0, 11.5), 0.8); }
float fp0b(vec3 q){ return rrect(q.xz, vec2(8.7, 9.0), 1.4); }
float fp0c(vec3 q){ return rrect(q.xz, vec2(6.2, 6.4), 2.2); }
float fp0d(vec3 q){ return rrect(q.xz, vec2(3.6, 3.8), 3.4); }
float ins0(vec3 q){
  float a = extr(q, fp0a(q), 7.0);
  a = min(a, extr(q, fp0b(q), 7.9));
  a = min(a, extr(q, fp0c(q), 8.6));
  a = min(a, extr(q, fp0d(q), 9.2));
  return min(a, neckIns(q, 10.7, 1.0));
}
vec2 cov0(vec3 q){
  float d1 = length(vec2(abs(fp0b(q) - 0.16), q.y - 6.96)) - 0.035;
  float d2 = length(vec2(abs(fp0c(q) - 0.16), q.y - 7.86)) - 0.035;
  float d3 = length(vec2(abs(fp0d(q) - 0.16), q.y - 8.56)) - 0.035;
  return vec2(min(d1, min(d2, d3)), exp(-d1 * 0.75) + exp(-d2 * 0.75) + exp(-d3 * 0.75));
}
vec2 obj0(vec3 q){
  vec2 r = vec2(1e5, 0.0);
  float d = tor(q - vec3(0.0, 7.0, 0.0), 1.15, 0.17);
  d = min(d, tor(q - vec3(0.0, 6.45, 0.0), 0.85, 0.15));
  d = min(d, tor(q - vec3(0.0, 5.9, 0.0), 0.55, 0.13));
  d = min(d, cyl(q - vec3(0.0, 8.1, 0.0), 0.04, 1.0));
  d = min(d, length(q - vec3(0.0, 5.45, 0.0)) - 0.22);
  if(d < r.x) r = vec2(d, 9.0);
  d = sdRB(q - vec3(-6.2, 0.42, -4.5), vec3(2.4, 0.42, 0.95), 0.2);
  d = min(d, sdRB(q - vec3(-6.2, 1.0, -5.25), vec3(2.4, 0.55, 0.2), 0.15));
  d = min(d, sdRB(q - vec3(5.0, 0.42, 5.0), vec3(0.95, 0.42, 2.4), 0.2));
  d = min(d, sdRB(q - vec3(5.75, 1.0, 5.0), vec3(0.2, 0.55, 2.4), 0.15));
  d = min(d, sdRB(q - vec3(3.2, 0.4, -2.0), vec3(0.8, 0.4, 0.8), 0.25));
  d = min(d, sdRB(q - vec3(-2.8, 0.4, 3.5), vec3(0.8, 0.4, 0.8), 0.25));
  if(d < r.x) r = vec2(d, 1.0);
  d = min(cyl(q - vec3(0.0, 0.012, 0.0), 4.3, 0.012), sdBox(q - vec3(-6.2, 0.012, -3.0), vec3(3.2, 0.012, 2.4)));
  d = min(d, sdBox(q - vec3(5.0, 0.012, 5.0), vec3(2.6, 0.012, 3.2)));
  if(d < r.x) r = vec2(d, 2.0);
  d = min(cyl(q - vec3(0.0, 0.4, 0.0), 1.0, 0.04), cyl(q - vec3(0.0, 0.2, 0.0), 0.25, 0.2));
  if(d < r.x) r = vec2(d, 3.0);
  return r;
}

// ================================================================ ROOM 1  SALON (coffers)
float ins1(vec3 q){
  float a = sdBox(q - vec3(0.0, 2.6, 0.0), vec3(9.0, 2.6, 9.5));
  vec2 g = mod(q.xz + 1.6, 3.2) - 1.6;
  float rc = sdBox(vec3(g.x, q.y - 5.35, g.y), vec3(1.15, 0.3, 1.15));
  rc = max(max(rc, sdBox(q - vec3(0.0, 5.35, 0.0), vec3(8.8, 1.0, 9.2))), -(length(q.xz) - 4.2));
  a = min(a, rc);
  a = min(a, cyl(q - vec3(0.0, 5.45, 0.0), 3.6, 0.45));
  a = min(a, cyl(q - vec3(0.0, 5.9, 0.0), 1.9, 0.9));
  a = min(a, neckIns(q, 8.7, 1.0));
  return min(a, neckIns(q, 8.7, -1.0));
}
vec2 cov1(vec3 q){
  vec2 g = mod(q.xz + 1.6, 3.2) - 1.6;
  float cr = length(q.xz);
  float dc = length(vec2(abs(rrect(g, vec2(1.0), 0.12)), q.y - 5.58)) - 0.03;
  float w = smoothstep(4.0, 4.4, cr);
  float d2 = length(vec2(abs(cr - 3.45), q.y - 5.86)) - 0.035;
  float d3 = length(vec2(abs(cr - 1.75), q.y - 6.66)) - 0.035;
  float md = min(d2, d3);
  if(w > 0.5) md = min(md, dc);
  return vec2(md, exp(-d2 * 0.9) + exp(-d3 * 0.9) + w * exp(-dc * 1.1));
}
vec2 obj1(vec3 q){
  vec2 r = vec2(1e5, 0.0);
  float d = tor(q - vec3(0.0, 6.3, 0.0), 1.45, 0.2);
  d = min(d, tor(q - vec3(0.0, 5.7, 0.0), 1.1, 0.17));
  d = min(d, tor(q - vec3(0.0, 5.1, 0.0), 0.75, 0.14));
  d = min(d, cyl(q - vec3(0.0, 7.4, 0.0), 0.04, 0.5));
  d = min(d, length(q - vec3(0.0, 4.7, 0.0)) - 0.26);
  if(d < r.x) r = vec2(d, 9.0);
  d = sdRB(q - vec3(-6.4, 0.42, 0.0), vec3(0.95, 0.42, 2.3), 0.2);
  d = min(d, sdRB(q - vec3(6.4, 0.42, 0.0), vec3(0.95, 0.42, 2.3), 0.2));
  d = min(d, sdRB(q - vec3(-7.15, 1.0, 0.0), vec3(0.2, 0.55, 2.3), 0.15));
  d = min(d, sdRB(q - vec3(7.15, 1.0, 0.0), vec3(0.2, 0.55, 2.3), 0.15));
  if(d < r.x) r = vec2(d, 1.0);
  d = cyl(q - vec3(0.0, 0.012, 0.0), 4.0, 0.012);
  if(d < r.x) r = vec2(d, 2.0);
  d = min(cyl(q - vec3(0.0, 0.7, 0.0), 1.2, 0.04), cyl(q - vec3(0.0, 0.35, 0.0), 0.3, 0.35));
  if(d < r.x) r = vec2(d, 3.0);
  return r;
}

// ================================================================ ROOM 2  ROTUNDA (dome)
float ins2(vec3 q){
  // round room whose ceiling is a shallow dome: sphere (R 12.8) cut by the 10 m cylinder and the floor
  float a = max(max(length(q - vec3(0.0, -3.8, 0.0)) - 12.8, length(q.xz) - 10.0), -q.y);
  a = min(a, cyl(q - vec3(0.0, 9.4, 0.0), 2.2, 0.6));
  a = min(a, tor(q - vec3(0.0, 8.48, 0.0), 3.6, 0.22));
  a = min(a, tor(q - vec3(0.0, 7.28, 0.0), 6.4, 0.22));
  a = min(a, tor(q - vec3(0.0, 5.5, 0.0), 8.8, 0.22));
  a = min(a, neckIns(q, 9.2, 1.0));
  return min(a, neckIns(q, 9.2, -1.0));
}
vec2 cov2(vec3 q){
  float cr = length(q.xz);
  float d1 = length(vec2(abs(cr - 3.6), q.y - 8.67)) - 0.03;
  float d2 = length(vec2(abs(cr - 6.4), q.y - 7.47)) - 0.03;
  float d3 = length(vec2(abs(cr - 8.8), q.y - 5.69)) - 0.03;
  float d4 = length(vec2(abs(cr - 1.9), q.y - 9.97)) - 0.03;
  return vec2(min(min(d1, d2), min(d3, d4)), exp(-d1 * 0.8) + exp(-d2 * 0.8) + exp(-d3 * 0.8) + exp(-d4 * 0.8));
}
vec2 obj2(vec3 q){
  vec2 r = vec2(1e5, 0.0);
  float d = tor(q - vec3(0.0, 7.5, 0.0), 1.3, 0.18);
  d = min(d, tor(q - vec3(0.0, 6.8, 0.0), 1.0, 0.15));
  d = min(d, tor(q - vec3(0.0, 6.1, 0.0), 0.7, 0.13));
  d = min(d, cyl(q - vec3(0.0, 8.8, 0.0), 0.04, 1.1));
  d = min(d, length(q - vec3(0.0, 5.7, 0.0)) - 0.24);
  if(d < r.x) r = vec2(d, 9.0);
  d = max(abs(length(q.xz) - 6.6) - 0.6, abs(q.y - 0.25) - 0.25);
  d = max(d, -(q.z + 9.0));
  if(d < r.x) r = vec2(d, 1.0);
  d = cyl(q - vec3(0.0, 0.012, 0.0), 4.5, 0.012);
  if(d < r.x) r = vec2(d, 2.0);
  d = min(cyl(q - vec3(0.0, 0.46, 0.0), 0.8, 0.04), cyl(q - vec3(0.0, 0.22, 0.0), 0.2, 0.22));
  if(d < r.x) r = vec2(d, 3.0);
  return r;
}

// ================================================================ ROOM 3  LOUNGE (curved coves + black grilles)
float wv3(float z){ return 0.9 * sin(z * 0.42) + 0.35 * sin(z * 0.91 + 1.0); }
float fp3a(vec3 q){ return max((abs(q.x) - (3.4 + wv3(q.z))) * 0.8, abs(q.z) - 12.5); }
float fp3b(vec3 q){ return max((abs(q.x) - (1.4 + 0.7 * sin(q.z * 0.42 + 0.8))) * 0.8, abs(q.z) - 12.5); }
float ins3(vec3 q){
  float a = sdBox(q - vec3(0.0, 2.2, 0.0), vec3(8.0, 2.2, 12.5));
  a = min(a, extr(q, fp3a(q), 5.7));
  a = min(a, extr(q, fp3b(q), 6.8));
  a = min(a, neckIns(q, 12.0, 1.0));
  return min(a, neckIns(q, 12.0, -1.0));
}
vec2 cov3(vec3 q){
  float d1 = length(vec2(abs(fp3a(q) - 0.16), q.y - 4.36)) - 0.035;
  float d2 = length(vec2(abs(fp3b(q) - 0.16), q.y - 5.66)) - 0.035;
  float d3 = length(vec2(abs(abs(q.x) - 7.55), q.y - 0.14)) - 0.03;
  return vec2(min(d1, min(d2, d3)), 1.3 * (exp(-d1 * 0.9) + exp(-d2 * 0.9)) + 0.6 * exp(-d3 * 1.4));
}
vec2 obj3(vec3 q){
  vec2 r = vec2(1e5, 0.0);
  float d = sdRB(q - vec3(-5.2, 0.4, -3.0), vec3(1.0, 0.4, 2.6), 0.22);
  d = min(d, sdRB(q - vec3(5.2, 0.4, 4.0), vec3(1.0, 0.4, 2.6), 0.22));
  d = min(d, sdRB(q - vec3(-5.9, 0.95, -3.0), vec3(0.25, 0.55, 2.6), 0.15));
  d = min(d, sdRB(q - vec3(5.9, 0.95, 4.0), vec3(0.25, 0.55, 2.6), 0.15));
  if(d < r.x) r = vec2(d, 1.0);
  d = min(sdBox(q - vec3(0.0, 0.012, -1.0), vec3(3.0, 0.012, 4.0)), sdBox(q - vec3(0.0, 0.012, 7.0), vec3(2.6, 0.012, 3.0)));
  if(d < r.x) r = vec2(d, 2.0);
  d = sdRB(q - vec3(0.0, 0.3, 7.0), vec3(1.1, 0.3, 0.6), 0.1);
  if(d < r.x) r = vec2(d, 4.0);
  // hanging light bars
  d = min(sdRB(q - vec3(-1.4, 3.3, -6.0), vec3(0.04, 0.04, 1.4), 0.03), sdRB(q - vec3(1.4, 3.3, 2.0), vec3(0.04, 0.04, 1.4), 0.03));
  if(d < r.x) r = vec2(d, 6.0);
  return r;
}

// ================================================================ ROOM 4  GALLERY (niches, pilasters, cornices)
float ins4(vec3 q){
  float a = sdBox(q - vec3(0.0, 2.4, 0.0), vec3(7.0, 2.4, 13.0));
  float pz = mod(q.z + 2.2, 4.4) - 2.2;
  float nic = max(sdBox(vec3(abs(q.x) - 7.4, q.y - 2.3, pz), vec3(0.5, 1.6, 1.0)), abs(q.z) - 11.6);
  a = min(a, nic);
  a = min(a, extr(q, max(abs(q.x) - 3.4, abs(q.z) - 12.4), 5.7));
  a = min(a, neckIns(q, 12.2, 1.0));
  return min(a, neckIns(q, 12.2, -1.0));
}
vec2 cov4(vec3 q){
  float pz = mod(q.z + 2.2, 4.4) - 2.2;
  float dn = max(sdBox(vec3(abs(q.x) - 7.4, q.y - 2.3, pz), vec3(0.5, 1.6, 1.0)), abs(q.z) - 11.6);
  float f = max(abs(q.x) - 3.4, abs(q.z) - 12.4);
  float d1 = length(vec2(abs(f - 0.16), q.y - 4.76)) - 0.035;
  float d2 = length(vec2(abs(abs(q.x) - 6.35), q.y - 4.8)) - 0.03;
  return vec2(min(d1, d2), exp(-d1 * 0.9) + exp(-d2 * 0.9) + 1.4 * exp(-max(dn, 0.0) * 1.3));
}
vec2 obj4(vec3 q){
  vec2 r = vec2(1e5, 0.0);
  float pz2 = mod(q.z, 4.4) - 2.2;
  float d = max(sdBox(vec3(abs(q.x) - 6.85, q.y - 2.3, pz2), vec3(0.15, 2.3, 0.28)), abs(q.z) - 12.0);
  if(d < r.x) r = vec2(d, 7.0);
  d = min(sdBox(vec3(abs(q.x) - 6.8, q.y - 4.55, q.z), vec3(0.22, 0.25, 13.0)), sdBox(vec3(abs(q.x) - 6.9, q.y - 0.15, q.z), vec3(0.1, 0.15, 13.0)));
  d = min(d, sdBox(vec3(abs(q.x) - 6.62, q.y - 4.35, q.z), vec3(0.14, 0.12, 13.0)));
  if(d < r.x) r = vec2(d, 8.0);
  d = min(sdRB(q - vec3(0.0, 0.28, 0.0), vec3(0.55, 0.28, 2.2), 0.14), cyl(q - vec3(0.0, 0.6, 7.0), 0.28, 0.6));
  d = min(d, cyl(q - vec3(0.0, 0.6, -7.0), 0.28, 0.6));
  if(d < r.x) r = vec2(d, 1.0);
  return r;
}

// ================================================================ ROOM 5  TOWER (finale)
float foot5(vec2 p, float k){
  float s = 1.0 - 0.112 * k;
  float t = k / 7.0;
  vec2 e = vec2(mix(9.0 * s, 6.5 * s, t * t), 6.5 * s);
  return rrect(p, e, min(e.x, e.y) * mix(0.10, 1.0, pow(t, 1.5)));
}
float hK5(float k){ return 4.2 + 1.35 * k; }
float ins5(vec3 q){
  float m = 1e5;
  for(int i = 0; i < 8; i++){
    float k = float(i);
    float h = hK5(k);
    vec2 w = vec2(foot5(q.xz, k), abs(q.y - 0.5 * h) - 0.5 * h);
    m = min(m, min(max(w.x, w.y), 0.0) + length(max(w, 0.0)));
  }
  return min(m, neckIns(q, 5.8, -1.0));
}
vec2 cov5(vec3 q){
  float md = 1e5, L = 0.0;
  for(int i = 1; i < 8; i++){
    float k = float(i);
    float d = length(vec2(abs(foot5(q.xz, k) - 0.16), q.y - (hK5(k - 1.0) - 0.04))) - 0.035;
    md = min(md, d);
    L += exp(-d * 1.6);
  }
  return vec2(md, 1.4 * L);
}

// ================================================================ dispatch
float insAll(int i, vec3 q){
  if(i == 0) return ins0(q);
  if(i == 1) return ins1(q);
  if(i == 2) return ins2(q);
  if(i == 3) return ins3(q);
  if(i == 4) return ins4(q);
  return ins5(q);
}
vec2 objAll(int i, vec3 q){
  if(i == 0) return obj0(q);
  if(i == 1) return obj1(q);
  if(i == 2) return obj2(q);
  if(i == 3) return obj3(q);
  if(i == 4) return obj4(q);
  return vec2(1e5, 0.0);
}
vec2 covAll(int i, vec3 q){
  if(i == 0) return cov0(q);
  if(i == 1) return cov1(q);
  if(i == 2) return cov2(q);
  if(i == 3) return cov3(q);
  if(i == 4) return cov4(q);
  return cov5(q);
}
float roomEnd(int i){
  if(i == 0) return 11.5;
  if(i == 1) return 9.5;
  if(i == 2) return 10.0;
  if(i == 3) return 12.5;
  if(i == 4) return 13.0;
  return 6.5;
}
vec2 mapRoom(int i, vec3 q){
  vec2 o = objAll(i, q);
  float a = -insAll(i, q);
  return a < o.x ? vec2(a, 0.0) : o;
}
vec2 mapAt(vec3 p){
  float c = floor(p.z / CL + 0.5);
  int ii = int(clamp(c, 0.0, 5.0) + 0.5);
  return mapRoom(ii, vec3(p.x, p.y, p.z - c * CL));
}

void march(vec3 ro, vec3 rd, int lim, out float tt, out float mat){
  tt = 0.05;
  mat = -1.0;
  for(int s = 0; s < 84; s++){
    if(s >= lim) break;
    vec3 p = ro + rd * tt;
    float c = floor(p.z / CL + 0.5);
    int ii = int(clamp(c, 0.0, 5.0) + 0.5);
    vec2 h = mapRoom(ii, vec3(p.x, p.y, p.z - c * CL));
    if(h.x < 0.0022 * tt + 0.0008){ mat = h.y; break; }
    float tb = 1e5;
    if(rd.z > 1e-4) tb = ((c + 0.5) * CL - p.z) / rd.z;
    else if(rd.z < -1e-4) tb = ((c - 0.5) * CL - p.z) / rd.z;
    tt += min(h.x * 0.97, tb + 0.003);
    if(tt > 90.0) break;
  }
}

vec3 calcNormal(vec3 p){
  vec2 e = vec2(1.0, -1.0) * 0.0035;
  return normalize(e.xyy * mapAt(p + e.xyy).x + e.yyx * mapAt(p + e.yyx).x +
                   e.yxy * mapAt(p + e.yxy).x + e.xxx * mapAt(p + e.xxx).x);
}

// ================================================================ materials & lighting
// Architecture albedo per room. Sets emissive (daylight windows, etc.) through 'em'.
vec3 archAlbedo(int ri, vec3 q, vec3 n, out float em){
  em = 0.0;
  vec3 white = vec3(0.93, 0.91, 0.87);
  float rz = roomEnd(ri);
  bool corridor = abs(q.z) > rz + 0.2 && abs(q.x) < 2.7;
  bool floorp = n.y > 0.9 && q.y < 0.06;
  bool ceilp = n.y < -0.9;
  if(corridor){
    if(floorp) return marble(q.xz, vec3(0.78, 0.73, 0.66), vec3(0.9, 0.86, 0.79));
    return white * 0.95;
  }
  if(ri == 0){
    if(floorp){
      vec3 a = marble(q.xz, vec3(0.76, 0.71, 0.63), vec3(0.91, 0.87, 0.8));
      float g = max(lines(q.x, 5.5, 0.03), lines(q.z, 5.5, 0.03));
      return mix(a, vec3(0.7, 0.52, 0.27), g * 0.5);
    }
    if(ceilp) return white;
    if(n.x > 0.9 && q.x < -10.3){
      // tall windows with mullions: bright daylight
      bool win = q.y > 0.5 && q.y < 6.3 && abs(q.z) < 9.5;
      if(win){
        float mull = max(lines(q.z, 3.0, 0.06), lines(q.y - 3.45, 20.0, 0.07));
        vec3 sky = mix(vec3(0.55, 0.68, 0.45), vec3(0.78, 0.9, 1.0), smoothstep(0.5, 6.0, q.y));
        em = 1.0 - mull;
        return mix(sky, vec3(0.05), mull);
      }
      return white * 0.9;
    }
    if(n.x < -0.9 && q.x > 10.3){
      float slat = 0.75 + 0.25 * smoothstep(0.1, 0.5, abs(fract(q.z * 2.4) - 0.5));
      float pil = lines(q.z, 5.5, 0.55);
      vec3 wood = vec3(0.30, 0.18, 0.10) * slat;
      return mix(wood, vec3(0.88, 0.85, 0.8), pil) * (q.y > 6.4 ? 1.8 : 1.0);
    }
    if(abs(n.z) > 0.9 && abs(q.z) > 10.8){
      float panel = lines(q.x, 5.5, 0.04) * step(0.8, q.y) * step(q.y, 6.2);
      return mix(vec3(0.9, 0.87, 0.82), vec3(0.8, 0.62, 0.34), panel * 0.7);
    }
    return white * 0.97;
  }
  if(ri == 1){
    if(floorp){
      vec2 d = vec2(q.x + q.z, q.x - q.z) / 1.6;
      float ck = mod(floor(d.x) + floor(d.y), 2.0);
      vec3 a = mix(vec3(0.86, 0.81, 0.72), vec3(0.50, 0.43, 0.37), ck);
      float ring = smoothstep(0.05, 0.0, abs(length(q.xz) - 4.3));
      return mix(a, vec3(0.8, 0.6, 0.3), ring);
    }
    if(ceilp){
      vec2 g = mod(q.xz + 1.6, 3.2) - 1.6;
      float fr = abs(rrect(g, vec2(1.2), 0.15));
      float bevel = smoothstep(0.02, 0.2, fr);
      return white * (0.9 + 0.1 * bevel);
    }
    // painted panel walls with gold frames and wainscot
    float pf = abs(fract((q.x * abs(n.z) + q.z * abs(n.x)) / 3.2 + 0.5) - 0.5) * 3.2;
    float frame = smoothstep(0.03, 0.0, abs(pf - 1.25)) * step(0.9, q.y) * step(q.y, 4.4);
    vec3 w = q.y < 0.9 ? vec3(0.78, 0.72, 0.62) : vec3(0.92, 0.89, 0.84);
    float sc = length(vec2(pf - 0.0, q.y - 2.4));
    em = smoothstep(0.2, 0.08, sc) * 1.4;
    return mix(w, vec3(0.82, 0.64, 0.34), frame * 0.8) + em * 0.3;
  }
  if(ri == 2){
    float cr = length(q.xz);
    if(floorp){
      float ang = atan(q.z, q.x);
      float sec = mod(floor(ang * 12.0 / 6.2831853 + 12.0), 2.0);
      vec3 a = mix(vec3(0.88, 0.84, 0.76), vec3(0.62, 0.55, 0.47), sec * step(cr, 8.5));
      a = mix(a, vec3(0.8, 0.6, 0.3), smoothstep(0.05, 0.0, abs(cr - 8.6)) + smoothstep(0.05, 0.0, abs(cr - 5.0)));
      return a;
    }
    if(q.y < 4.2 && cr > 9.4){
      float ang = atan(q.z, q.x) * 6.0 / 6.2831853;
      float s = fract(ang + 0.5);
      bool win = s > 0.28 && s < 0.72 && q.y > 0.7 && q.y < 3.9;
      if(win){
        float mull = lines(q.y - 2.3, 20.0, 0.06);
        em = (1.0 - mull);
        return mix(mix(vec3(0.6, 0.7, 0.5), vec3(0.8, 0.9, 1.0), q.y / 4.0), vec3(0.05), mull);
      }
      return mix(vec3(0.9, 0.87, 0.82), vec3(0.85, 0.83, 0.8), step(0.5, abs(s - 0.5)));
    }
    if(q.y > 9.7){ em = 1.6; return vec3(1.0, 0.9, 0.7); }
    return white;
  }
  if(ri == 3){
    if(floorp) return marble(q.xz, vec3(0.10, 0.09, 0.085), vec3(0.2, 0.18, 0.16)) + vec3(0.8, 0.6, 0.3) * 0.5 * lines(q.z, 3.0, 0.02);
    if(ceilp){
      float f1 = fp3a(q);
      // slim black air-conditioning grille following the curved cove, plus a straight slot overhead
      float g1 = smoothstep(0.1, 0.0, abs(f1 - 0.72) - 0.1);
      float slat = smoothstep(0.3, 0.7, abs(fract(q.z * 9.0) - 0.5));
      float g2 = q.y > 6.5 ? smoothstep(0.02, 0.0, abs(q.x) - 0.13) : 0.0;
      float blk = max(g1, g2);
      return mix(white * 0.88, vec3(0.025) * (0.6 + 0.8 * slat), blk);
    }
    float slatw = 0.78 + 0.22 * smoothstep(0.1, 0.5, abs(fract(q.z * 2.0 + q.x * 0.0) - 0.5));
    vec3 wood = vec3(0.19, 0.115, 0.07) * slatw;
    if(q.y > 4.3) wood = white * 0.85;
    return wood + vec3(0.8, 0.6, 0.3) * 0.35 * lines(q.y, 1.4, 0.012) * step(q.y, 4.2);
  }
  if(ri == 4){
    if(floorp){
      vec3 a = marble(q.xz, vec3(0.8, 0.75, 0.67), vec3(0.92, 0.88, 0.81));
      return mix(a, vec3(0.4, 0.34, 0.28), smoothstep(0.1, 0.0, abs(abs(q.x) - 3.9) - 0.12));
    }
    if(ceilp) return white;
    if(abs(q.x) > 6.0 && q.y < 4.3){
      float slat = 0.8 + 0.2 * smoothstep(0.1, 0.5, abs(fract(q.z * 3.0) - 0.5));
      vec3 wood = vec3(0.30, 0.18, 0.10) * slat;
      if(abs(q.x) > 7.8 && abs(n.x) > 0.9){ em = 0.7; return vec3(1.0, 0.85, 0.6); }
      return wood;
    }
    return white * 0.95;
  }
  // tower
  if(floorp) return marble(q.xz, vec3(0.1, 0.09, 0.085), vec3(0.24, 0.22, 0.2));
  if(ceilp){
    float rd2 = length(q.xz);
    if(q.y > 13.4){ em = (1.7 + 0.3 * sin(rd2 * 14.0)) * exp(-rd2 * 0.5); return vec3(1.0, 0.92, 0.8); }
    return vec3(0.62, 0.58, 0.52);
  }
  return vec3(0.7, 0.65, 0.58);
}

vec3 matColor(float mat, vec3 q, out float em){
  em = 0.0;
  if(mat < 1.5) return vec3(0.84, 0.79, 0.70);                 // cream fabric
  if(mat < 2.5) return vec3(0.68, 0.63, 0.56) * (0.85 + 0.15 * noise(q.xz * 6.0));  // rug
  if(mat < 3.5) return vec3(0.62, 0.46, 0.24);                 // gold
  if(mat < 4.5) return vec3(0.18, 0.11, 0.07);                 // dark wood
  if(mat < 6.5){ em = 1.3; return vec3(1.0, 0.82, 0.55); }     // warm emissive
  if(mat < 7.5) return vec3(0.88, 0.85, 0.80);                 // marble pilaster
  if(mat < 8.5) return vec3(0.93, 0.91, 0.87);                 // white trim
  em = 1.5; return vec3(1.0, 0.88, 0.65);                      // crystal chandelier
}

vec3 shade(int ri, vec3 q, vec3 n, float mat, float tt){
  float em;
  vec3 alb = mat < 0.5 ? archAlbedo(ri, q, n, em) : matColor(mat, q, em);
  // natural wood grain on walnut / timber surfaces
  if(alb.r > alb.b * 1.55 && alb.r < 0.55 && alb.r > 0.08) alb *= 0.74 + 0.5 * noise(vec2((q.z + q.x) * 38.0, q.y * 2.5)) + 0.08 * noise(vec2((q.z - q.x) * 150.0, q.y * 9.0));
  vec2 cv = covAll(ri, q);
  float L = cv.y;
  float rz = roomEnd(ri);
  // corridor cove lines on both sides of every doorway
  float gate = smoothstep(rz - 0.4, rz + 0.4, abs(q.z));
  float dC = length(vec2(abs(abs(q.x) - 2.2), q.y - 3.42)) - 0.03;
  float md = cv.x;
  if(gate > 0.5 && abs(q.x) < 3.0){ md = min(md, dC); }
  L += gate * 1.2 * exp(-dC * 1.5);

  vec3 amb = vec3(0.04);
  float gain = 0.6;
  vec3 extra = vec3(0.0);
  if(ri == 0){
    amb = vec3(0.23, 0.215, 0.195);
    gain = 0.5;
    extra = vec3(0.9, 0.95, 1.0) * 0.55 * exp(-(q.x + 11.0) * 0.1) * smoothstep(-0.3, 0.7, n.x)
          + WARM * 0.5 * exp(-length(q - vec3(0.0, 6.2, 0.0)) * 0.22);
  } else if(ri == 1){
    amb = vec3(0.19, 0.175, 0.155);
    gain = 0.45;
    extra = WARM * 0.7 * exp(-length(q - vec3(0.0, 5.4, 0.0)) * 0.2);
  } else if(ri == 2){
    amb = vec3(0.16, 0.145, 0.13);
    gain = 0.5;
    extra = WARM * 0.5 * exp(-length(q - vec3(0.0, 6.6, 0.0)) * 0.2);
  } else if(ri == 3){
    amb = vec3(0.07, 0.065, 0.06);
    gain = 0.75;
  } else if(ri == 4){
    amb = vec3(0.15, 0.14, 0.125);
    gain = 0.42;
  } else {
    amb = vec3(0.05, 0.045, 0.04);
    gain = 0.62;
  }
  if(gate > 0.5) amb = max(amb, vec3(0.16, 0.15, 0.13));
  amb *= 0.8;
  bool wallS = abs(n.y) < 0.4;
  if(wallS){
    amb *= 0.45 + 0.55 * smoothstep(0.2, 4.6, q.y);          // light washes down from the coves and fades towards the floor
    if(mat < 0.5 && ri != 3 && min(alb.r, min(alb.g, alb.b)) > 0.72) alb = mix(alb, vec3(0.60, 0.53, 0.45), 0.5); // greige wall finish instead of pure white
  }

  vec3 col = alb * (amb + WARM * L * gain + extra) + WARM * em * (mat < 0.5 ? 0.0 : 1.0);
  if(mat < 0.5) col += alb * em * 0.8;
  // recessed downlights in the ceilings and the pools of light they throw on the floor
  if(mat < 0.5 && ri != 2 && ri != 5){
    vec2 gs = vec2(3.0, 3.2);
    vec2 cell = mod(q.xz + gs * 0.5, gs) - gs * 0.5;
    float dl = length(cell);
    if(n.y < -0.85 && q.y > 2.9){
      col += vec3(1.0, 0.93, 0.80) * (smoothstep(0.11, 0.05, dl) * 3.4 + exp(-dl * dl * 55.0) * 0.45);
    } else if(n.y > 0.9 && q.y < 0.06){
      col += WARM * (ri == 3 ? 0.32 : 0.2) * exp(-dl * dl * 0.85) * alb;
    }
  }
  // crisp cove strip lines painted on the architecture
  if(mat < 0.5){
    float w = 0.010 + 0.0022 * tt;
    float line = smoothstep(w * 2.6, w * 0.3, md);
    col += WARM * line * 2.6 + vec3(1.0, 0.86, 0.62) * smoothstep(w, 0.0, md) * 1.1;
    // soft bloom halo around the glowing coves
    col += WARM * 0.32 * exp(-md * 7.0) * (0.35 + 0.65 * clamp(-n.y, 0.0, 1.0));
    // dark walnut trim hugging the cove edge on ceilings, as in the reference interiors
    if(n.y < -0.5){
      float trim = smoothstep(w * 3.2, w * 4.4, md) * (1.0 - smoothstep(w * 8.0, w * 9.4, md));
      col = mix(col, vec3(0.20, 0.115, 0.06) * (0.55 + 0.45 * L), trim * 0.85);
    }
  }
  return col;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 rd = normalize(uF * uFocal + uR * uv.x + uU * uv.y);
  float t, mat;
  march(uPos, rd, 84, t, mat);
  vec3 col = vec3(0.0);
  if(mat > -0.5){
    vec3 p = uPos + rd * t;
    float c = floor(p.z / CL + 0.5);
    int ri = int(clamp(c, 0.0, 5.0) + 0.5);
    vec3 q = vec3(p.x, p.y, p.z - c * CL);
    vec3 n = calcNormal(p);
    col = shade(ri, q, n, mat, t);
    // fine plaster / surface grain so walls and ceilings do not look perfectly synthetic
    col *= 1.0 + 0.05 * (noise(p.xz * 13.0 + p.y * 9.0) - 0.5) + 0.03 * (noise(p.zx * 47.0 + p.y * 31.0) - 0.5);
    // 4-tap ambient occlusion: soft contact shadows in corners, under furniture and behind cornices
    float aoSum = 0.0, aoW = 1.0;
    for(int i = 1; i <= 4; i++){
      float hh = 0.16 * float(i);
      aoSum += (hh - mapAt(p + n * hh).x) * aoW;
      aoW *= 0.68;
    }
    float occl = clamp(1.0 - 1.35 * aoSum, 0.0, 1.0);
    col *= 0.38 + 0.62 * occl;
    // polished floor: one reflected bounce
    if(mat < 0.5 && n.y > 0.9 && q.y < 0.06){
      vec3 rr = reflect(rd, n);
      float t2, m2;
      march(p + n * 0.02, rr, 44, t2, m2);
      vec3 rc = vec3(0.0);
      if(m2 > -0.5){
        vec3 p2 = p + n * 0.02 + rr * t2;
        float c2 = floor(p2.z / CL + 0.5);
        int r2 = int(clamp(c2, 0.0, 5.0) + 0.5);
        rc = shade(r2, vec3(p2.x, p2.y, p2.z - c2 * CL), calcNormal(p2), m2, t2 + t);
      }
      float fres = (ri == 3 ? 0.46 : 0.25) + 0.45 * pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 4.0);
      col = mix(col, rc, fres);
    }
    col = mix(col, vec3(0.5, 0.42, 0.34) * 0.4, 1.0 - exp(-t * 0.006));
  }
  float lumG = dot(col, vec3(0.299, 0.587, 0.114));
  col *= mix(vec3(0.92, 0.98, 1.08), vec3(1.08, 1.0, 0.89), smoothstep(0.05, 0.6, lumG));
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));
  col *= 1.0 - 0.38 * dot(uv, uv);
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * (2.0 / 255.0);
  gl_FragColor = vec4(col, 1.0);
}
`;
