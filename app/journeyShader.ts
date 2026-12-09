// Fragment shader for the scroll-driven "enter the house, fly up through the cove light" scene.
// The whole room is a signed-distance field (no meshes, no libraries): a spacious hall whose
// ceiling is a stack of nested trays (8 tiers) that rise and turn from a rectangle into a circle.
// Each tray edge carries a glowing cove-light strip. The camera path is driven by scroll (uProg).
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

#define N 8
const float H0 = 4.2;   // height of the main room ceiling
const float DH = 1.35;  // each tray rises this much

float hK(float k){ return H0 + DH * k; }

// Footprint of tray k: rounded rectangle that shrinks and becomes a circle at the top.
float foot(vec2 p, float k){
  float s = 1.0 - 0.112 * k;
  float t = k / 7.0;
  vec2 e = vec2(mix(9.0 * s, 6.5 * s, t * t), 6.5 * s);
  float rr = min(e.x, e.y) * mix(0.10, 1.0, pow(t, 1.5));
  vec2 q = abs(p) - e + rr;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
}

// Interior volume of tray k (extruded from the floor up to its ceiling height).
float ext(vec3 p, float k){
  float h = hK(k);
  vec2 w = vec2(foot(p.xz, k), abs(p.y - 0.5 * h) - 0.5 * h);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0));
}

// Distance to the room's solid surfaces (valid from inside; conservative).
float room(vec3 p){
  float m = 1e5;
  for(int i = 0; i < N; i++){ m = min(m, ext(p, float(i))); }
  return -m;
}

float sdRB(vec3 p, vec3 b, float r){
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float cyl(vec3 p, float r, float h){
  vec2 d = vec2(length(p.xz) - r, abs(p.y) - h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

// Furniture. Returns (distance, material id).
vec2 objs(vec3 p){
  // everything sits below 2.15m: far above, return a safe lower bound and skip the work
  if(p.y > 2.4) return vec2(p.y - 2.15, 0.0);
  vec2 r = vec2(1e5, 0.0);
  float d;
  // sofa: seat, back, arms
  d = sdRB(p - vec3(0.0, 0.40, 4.2), vec3(2.7, 0.40, 0.62), 0.16);
  d = min(d, sdRB(p - vec3(0.0, 1.0, 4.72), vec3(2.7, 0.52, 0.16), 0.14));
  d = min(d, sdRB(p - vec3(2.62, 0.72, 4.25), vec3(0.2, 0.34, 0.62), 0.1));
  d = min(d, sdRB(p - vec3(-2.62, 0.72, 4.25), vec3(0.2, 0.34, 0.62), 0.1));
  if(d < r.x) r = vec2(d, 1.0);
  // rug
  d = cyl(p - vec3(0.0, 0.012, 1.3), 3.3, 0.012);
  if(d < r.x) r = vec2(d, 2.0);
  // coffee table (top + pedestal)
  d = min(cyl(p - vec3(0.0, 0.46, 1.3), 0.9, 0.03), cyl(p - vec3(0.0, 0.22, 1.3), 0.22, 0.22));
  if(d < r.x) r = vec2(d, 3.0);
  // poufs
  d = min(cyl(p - vec3(3.7, 0.26, 1.7), 0.5, 0.26), cyl(p - vec3(-3.7, 0.26, 1.7), 0.5, 0.26));
  if(d < r.x) r = vec2(d, 4.0);
  // floor lamps: pole + glowing shade
  d = min(cyl(p - vec3(6.6, 0.8, 4.4), 0.03, 0.8), cyl(p - vec3(-6.6, 0.8, 4.4), 0.03, 0.8));
  if(d < r.x) r = vec2(d, 5.0);
  d = min(cyl(p - vec3(6.6, 1.78, 4.4), 0.3, 0.3), cyl(p - vec3(-6.6, 1.78, 4.4), 0.3, 0.3));
  if(d < r.x) r = vec2(d, 6.0);
  return r;
}

vec2 scene(vec3 p){
  float r = room(p);
  vec2 o = objs(p);
  return r < o.x ? vec2(r, 0.0) : o;
}

// Distance to the cove-light strip that runs around tray k (on the ledge, just outside the tray wall).
float stripD(vec3 p, float k){
  float f = foot(p.xz, k);
  return length(vec2(abs(f - 0.16), p.y - (hK(k - 1.0) - 0.04))) - 0.035;
}

// Distance to the soft toe-kick light along the base of the walls.
float baseD(vec3 p){
  float f = foot(p.xz, 0.0);
  return length(vec2(abs(f + 0.2), p.y - 0.12)) - 0.025;
}

// Visible glow of all strips (used while marching the ray).
float glowAt(vec3 p){
  float g = 0.0;
  for(int i = 1; i < N; i++){
    float d = stripD(p, float(i));
    g += 1.0 / (1.0 + d * d * 700.0) + 0.05 / (1.0 + d * d * 6.0);
  }
  float b = baseD(p);
  g += 0.3 / (1.0 + b * b * 700.0) + 0.02 / (1.0 + b * b * 6.0);
  return g;
}

// Light received by a surface point from the cove strips.
float lightAt(vec3 p){
  float L = 0.0;
  for(int i = 1; i < N; i++){
    float d = stripD(p, float(i));
    L += 1.4 * exp(-d * 2.3);
  }
  L += 0.6 * exp(-baseD(p) * 2.2);
  return L;
}

vec3 calcNormal(vec3 p){
  vec2 e = vec2(1.0, -1.0) * 0.0035;
  return normalize(e.xyy * scene(p + e.xyy).x + e.yyx * scene(p + e.yyx).x +
                   e.yxy * scene(p + e.yxy).x + e.xxx * scene(p + e.xxx).x);
}

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

const vec3 GOLD = vec3(1.0, 0.70, 0.38);

// Surface colour + lighting (no reflections).
vec3 shade(vec3 p, vec3 n, float id, float tt){
  float L = lightAt(p);
  vec3 alb;
  float emissive = 0.0;
  if(id < 0.5){
    if(n.y > 0.9 && p.y < 0.05){
      // polished dark marble with gold inlay grid
      float v = noise(p.xz * 0.9) * 0.6 + noise(p.xz * 3.1 + 7.0) * 0.3;
      float vein = smoothstep(0.03, 0.0, abs(noise(p.xz * 1.4) - 0.5));
      alb = mix(vec3(0.13, 0.115, 0.10), vec3(0.30, 0.27, 0.23), v) + vein * 0.12;
      vec2 g = abs(fract(p.xz / 3.0 + 0.5) - 0.5);
      alb = mix(alb, vec3(0.75, 0.55, 0.28), smoothstep(0.006, 0.0, min(g.x, g.y)) * 0.55);
    } else if(n.y < -0.9){
      // gypsum ceiling with a subtle decorative dentil pattern
      float a = atan(p.z, p.x);
      float dent = smoothstep(0.35, 0.5, abs(fract(a * 7.0 + p.y) - 0.5));
      alb = vec3(0.60, 0.56, 0.50) * (0.92 + 0.08 * dent);
      // bright central medallion at the very top
      float rd2 = length(p.xz);
      emissive = smoothstep(hK(7.0) - 0.2, hK(7.0), p.y) * exp(-rd2 * 0.5) * (1.7 + 0.3 * sin(rd2 * 14.0));
    } else {
      // walls / risers: plaster with fine vertical flutes
      float u = p.x * abs(n.z) + p.z * abs(n.x);
      float fl = smoothstep(0.1, 0.5, abs(fract(u * 2.2) - 0.5));
      alb = vec3(0.40, 0.34, 0.28) * (0.85 + 0.15 * fl);
      if(p.y > H0 - 0.3) alb = vec3(0.62, 0.58, 0.52);
    }
  } else if(id < 1.5) alb = vec3(0.42, 0.33, 0.26);
  else if(id < 2.5) alb = vec3(0.86, 0.78, 0.66);
  else if(id < 3.5) alb = vec3(0.65, 0.48, 0.24);
  else if(id < 4.5) alb = vec3(0.45, 0.20, 0.16);
  else if(id < 5.5) alb = vec3(0.55, 0.42, 0.22);
  else { alb = vec3(1.0, 0.82, 0.55); emissive = 1.1; }

  // warm light spilling from the two floor lamps
  float lamp = exp(-length(p - vec3(6.6, 1.7, 4.4)) * 0.55) + exp(-length(p - vec3(-6.6, 1.7, 4.4)) * 0.55);
  vec3 col = alb * (vec3(0.055, 0.05, 0.046) + GOLD * (L * 0.62 + lamp * 0.4));
  col += GOLD * emissive;
  // the cove-light strips themselves: crisp glowing lines
  if(id < 0.5){
    float sdm = baseD(p);
    for(int i = 1; i < N; i++){ sdm = min(sdm, stripD(p, float(i))); }
    float w = 0.010 + 0.0022 * tt;
    float line = smoothstep(w * 2.6, w * 0.3, sdm);
    col += GOLD * line * 2.6 + vec3(1.0, 0.86, 0.62) * smoothstep(w, 0.0, sdm) * 1.1;
  }
  return col;
}

vec3 march(vec3 ro, vec3 rd, out vec3 glow, out float hitT, out float hitId){
  float t = 0.05;
  glow = vec3(0.0);
  hitId = -1.0;
  for(int i = 0; i < 72; i++){
    vec3 p = ro + rd * t;
    vec2 h = scene(p);
    float st = h.x * 0.97;
    glow += GOLD * glowAt(p) * st * 0.22;
    if(h.x < 0.0022 * t + 0.0008){ hitId = h.y; break; }
    t += st;
    if(t > 70.0) break;
  }
  hitT = t;
  return ro + rd * t;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 rd = normalize(uF * uFocal + uR * uv.x + uU * uv.y);
  vec3 glow;
  float t, id;
  vec3 p = march(uPos, rd, glow, t, id);
  vec3 col = vec3(0.0);
  if(id > -0.5){
    vec3 n = calcNormal(p);
    col = shade(p, n, id, t);
    // ambient occlusion
    float ao = clamp(scene(p + n * 0.45).x / 0.45, 0.25, 1.0);
    col *= 0.45 + 0.55 * ao;
    // glossy floor: one reflected bounce
    if(id < 0.5 && n.y > 0.9){
      vec3 rr = reflect(rd, n);
      vec3 g2; float t2, id2;
      vec3 p2 = march(p + n * 0.02, rr, g2, t2, id2);
      vec3 rc = vec3(0.0);
      if(id2 > -0.5) rc = shade(p2, calcNormal(p2), id2, t2 + t);
      float fres = 0.3 + 0.6 * pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 4.0);
      col = mix(col, rc + g2, fres);
    }
    // soft atmospheric depth
    col = mix(col, GOLD * 0.05, 1.0 - exp(-t * 0.012));
  }
  col += glow;
  // filmic tone-map, gamma, vignette, dither
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));
  col *= 1.0 - 0.45 * dot(uv, uv);
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * (2.0 / 255.0);
  gl_FragColor = vec4(col, 1.0);
}
`;
