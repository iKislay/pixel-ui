"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import {
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Fog,
  EdgesGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from "three";
import { cn } from "@/lib/utils";

export type CarrierTheme = "blueprint" | "paper" | "night";

export type CarrierProps = Omit<ComponentProps<"div">, "children"> & {
  theme?: CarrierTheme;
  labels?: boolean;
};

const THEMES: Record<CarrierTheme, { bg: string; face: string; deck: string; line: string; shadow: string; wake: string; wave: string; text: string }> = {
  blueprint: { bg: "#18315f", face: "#1c386b", deck: "#213f76", line: "#e2ebff", shadow: "#10264d", wake: "#3a5d9c", wave: "#6f8fcb", text: "rgba(226,235,255,0.62)" },
  paper: { bg: "#eee9df", face: "#f4f0e7", deck: "#f8f5ee", line: "#2a2925", shadow: "#ddd5c5", wake: "#fbf9f4", wave: "#b6ad9b", text: "rgba(42,41,37,0.55)" },
  night: { bg: "#0b0c10", face: "#101218", deck: "#14171e", line: "#e6e9f0", shadow: "#050608", wake: "#232834", wave: "#3d4452", text: "rgba(230,233,240,0.5)" },
};

type XZ = [number, number];

const DECK_Y = 0.62;
const DECK_T = 0.1;
const TOP = DECK_Y + DECK_T;
const HULL: XZ[] = [[-4.9, -0.7], [-1, -0.78], [2.5, -0.7], [4.2, -0.42], [5.15, 0], [4.2, 0.42], [2.5, 0.7], [-1, 0.78], [-4.9, 0.7]];
const DECK: XZ[] = [[-5, -0.8], [-1.2, -0.96], [2.8, -0.9], [4.4, -0.55], [5.3, -0.14], [5.3, 0.12], [4.2, 0.55], [1.2, 0.85], [-0.2, 1.3], [-3.6, 1.45], [-5, 0.95]];
const JET_HALF: XZ[] = [[0.3, 0], [0.16, 0.035], [0.04, 0.05], [-0.1, 0.2], [-0.16, 0.2], [-0.14, 0.055], [-0.22, 0.055], [-0.28, 0.12], [-0.31, 0.12], [-0.3, 0.03], [-0.32, 0]];
const PARKED: [number, number, number][] = [
  [-4.3, -0.6, -2.2], [-3.75, -0.62, -2.2], [-3.2, -0.64, -2.2], [-2.65, -0.66, -2.2],
  [-0.75, -0.68, -2.2], [-0.2, -0.68, -2.2], [2.1, -0.66, -2.2], [2.65, -0.6, -2.2],
  [3.05, 0.42, 2.2], [3.55, 0.3, 2.2],
];
const CAT_START = new Vector3(1.7, TOP, -0.3);
const CAT_END = new Vector3(5.2, TOP, -0.2);
const CAT_DIR = CAT_END.clone().sub(CAT_START).normalize();
const CAT_LEN = CAT_END.distanceTo(CAT_START);
const CAT_YAW = -Math.atan2(CAT_DIR.z, CAT_DIR.x);
const CYCLE = 11;
const STROKE = 4.2;
const SHOT = 1.25;
const LAUNCH_SPEED = (CAT_LEN * 2.5) / SHOT;
const RINGS = 7;
const LAND_DIR = new Vector3(5.9, 0, -0.98).normalize();
const LAND_SIDE = new Vector3(-LAND_DIR.z, 0, LAND_DIR.x);
const TOUCH = new Vector3(-3.8, TOP + 0.004, 0.93);
const LAND_YAW = -Math.atan2(LAND_DIR.z, LAND_DIR.x);
const LAND_AT = 6;
const APPROACH = 3;
const ARREST = 0.9;
const LAND_SPEED = 4.5;
const CALLOUTS: { id: string; text: string; at?: [number, number, number]; row: number }[] = [
  { id: "01", text: "Island", at: [1.0, TOP + 0.66, -0.74], row: 0 },
  { id: "02", text: "Bow catapult", at: [3.6, TOP, -0.27], row: 1 },
  { id: "03", text: "Angled deck", at: [-1.6, TOP, 0.75], row: 1 },
  { id: "04", text: "Arresting wires", at: [TOUCH.x, TOUCH.y, TOUCH.z], row: 0 },
  { id: "05", text: "Plane guard", row: 0 },
];
const OUTLINE = [...DECK.map(([x, z]) => new Vector3(x, TOP, z)), ...HULL.map(([x, z]) => new Vector3(x, 0, z)), new Vector3(1.1, TOP + 1.4, -0.74)];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

const shape = (pts: XZ[]) => new Shape(pts.map(([x, z]) => new Vector2(x, -z)));
function slab(pts: XZ[], depth: number, y: number) {
  const g = new ExtrudeGeometry(shape(pts), { depth, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z);
const lines = (pts: number[]) => new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pts, 3));
const ring = (r: number, n = 28) => lines(Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, 0, Math.sin((i / n) * Math.PI * 2) * r]).flat());

// the hull tapers from deck to keel; the sea plane hides everything under the waterline
function hullGeometry() {
  const keel = HULL.map(([x, z]): XZ => [x > 0 ? x * 0.9 : x * 0.97, z * 0.5]);
  const pos: number[] = [];
  const n = HULL.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [a, b, c, d] = [[...HULL[i]], [...HULL[j]], [...keel[j]], [...keel[i]]];
    const v = (p: number[], y: number) => [p[0], y, p[1]];
    pos.push(...v(a, DECK_Y), ...v(d, -0.5), ...v(b, DECK_Y), ...v(b, DECK_Y), ...v(d, -0.5), ...v(c, -0.5));
  }
  const g = lines(pos);
  g.computeVertexNormals();
  return g;
}

function waterline() {
  const k = DECK_Y / (DECK_Y + 0.5);
  return lines(HULL.flatMap(([x, z]) => [x * (x > 0 ? 1 - 0.1 * k : 1 - 0.03 * k), 0.004, z * (1 - 0.5 * k)]));
}

function markings() {
  const y = TOP + 0.002;
  const p: number[] = [];
  const seg = (a: XZ, b: XZ) => p.push(a[0], y, a[1], b[0], y, b[1]);
  const dash = (a: XZ, b: XZ, n: number) => {
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = t0 + 0.5 / n;
      seg([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1]);
    }
  };
  const rect = (x: number, z: number, w: number, d: number) => {
    seg([x, z], [x + w, z]);
    seg([x + w, z], [x + w, z + d]);
    seg([x + w, z + d], [x, z + d]);
    seg([x, z + d], [x, z]);
  };
  dash([-4.8, 1.1], [1.1, 0.12], 16);
  seg([-4.8, 1.48 - 0.12], [1.3, 0.48]);
  seg([-4.8, 0.72], [0.9, -0.24]);
  seg([CAT_START.x, CAT_START.z], [CAT_END.x, CAT_END.z]);
  seg([1.5, 0.12], [5.1, 0.04]);
  dash([-4.9, 0], [4.9, 0], 30);
  rect(-2.3, -0.96, 0.6, 0.32);
  rect(1.55, 0.58, 0.55, 0.3);
  rect(-4.65, 0.75, 0.3, 0.28);
  return lines(p);
}

function jetGeometry() {
  const outline = [...JET_HALF, ...JET_HALF.slice(1, -1).reverse().map(([x, z]): XZ => [x, -z])];
  const body = slab(outline, 0.03, 0.01);
  const fin = new ExtrudeGeometry(new Shape([new Vector2(-0.17, 0), new Vector2(-0.31, 0), new Vector2(-0.3, 0.1), new Vector2(-0.26, 0.1)]), { depth: 0.006, bevelEnabled: false });
  return {
    body,
    canopy: box(0.1, 0.03, 0.035, 0.12, 0.05, 0),
    finL: fin.clone().translate(0, 0.03, 0.03),
    finR: fin.translate(0, 0.03, -0.036),
  };
}

const WAVE_VERT = /* glsl */ `
attribute vec2 seed;
attribute float phase;
uniform float time;
varying float vA;
void main() {
  float span = 46.0;
  float x = mod(seed.x - time * 0.55 + span * 0.5, span) - span * 0.5;
  float breathe = 0.7 + 0.3 * sin(time * 0.7 + phase * 1.7);
  vec3 w = vec3(x + position.x * breathe, 0.004, seed.y + position.z);
  float r = length(vec2(w.x * 0.75, w.z));
  float wrap = 1.0 - smoothstep(span * 0.5 - 5.0, span * 0.5, abs(x));
  vA = (1.0 - smoothstep(8.0, 19.0, r)) * wrap * (0.25 + 0.75 * (0.5 + 0.5 * sin(time * 0.9 + phase)));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;

const ALPHA_FRAG = /* glsl */ `
uniform vec3 color;
uniform float opacity;
varying float vA;
void main() {
  gl_FragColor = vec4(color, vA * opacity);
  #include <colorspace_fragment>
}`;

const NOISE = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

const WAKE_VERT = /* glsl */ `
varying vec2 vP;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const WAKE_FRAG = /* glsl */ `
uniform vec3 color;
uniform float time;
varying vec2 vP;
${NOISE}
void main() {
  float d = -4.7 - vP.x;
  float w = 0.8 + max(d, 0.0) * 0.12;
  float core = 1.0 - smoothstep(w * 0.3, w, abs(vP.y));
  float streak = noise(vec2((vP.x + time * 2.2) * 0.8, vP.y * 5.0 / w)) * 0.6 + noise(vec2((vP.x + time * 1.3) * 2.5, vP.y * 11.0 / w)) * 0.4;
  float a = core * exp(-max(d, 0.0) * 0.05) * (0.35 + 0.65 * streak) * smoothstep(-0.6, 0.8, d);
  float b = 5.15 - vP.x;
  float arm = abs(abs(vP.y) - b * 0.34 - 0.12);
  float crest = 0.5 + 0.5 * sin(b * 4.5 + time * 3.2);
  a += step(0.0, b) * (1.0 - smoothstep(0.0, 0.06 + b * 0.014, arm)) * exp(-b * 0.08) * (0.25 + 0.35 * crest);
  a *= 1.0 - smoothstep(14.0, 26.0, length(vP));
  gl_FragColor = vec4(color, a * 0.9);
  #include <colorspace_fragment>
}`;

// drafting paper: a fine grid that fades out, under slow cloud shadows
const SEA_FRAG = /* glsl */ `
uniform vec3 color;
uniform vec3 shade;
uniform vec3 grid;
uniform float time;
varying vec2 vP;
${NOISE}
void main() {
  float r = length(vP);
  vec2 drift = vec2(time * 0.035, time * 0.012);
  float f = noise(vP * 0.07 + drift) * 0.6 + noise(vP * 0.15 + drift * 1.7 + 3.1) * 0.3 + noise(vP * 0.33 + 7.7) * 0.1;
  float cloud = smoothstep(0.5, 0.78, f) * (1.0 - smoothstep(25.0, 60.0, r));
  vec3 col = mix(color, shade, cloud * 0.5);
  vec2 g = abs(fract(vP - 0.5) - 0.5) / fwidth(vP);
  vec2 m = abs(fract(vP / 5.0 - 0.5) - 0.5) / fwidth(vP / 5.0);
  float minor = 1.0 - min(min(g.x, g.y), 1.0);
  float major = 1.0 - min(min(m.x, m.y), 1.0);
  col = mix(col, grid, (minor * 0.022 + major * 0.055) * (1.0 - smoothstep(4.0, 17.0, r)));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

// the drawing appears behind a scan that sweeps from stern to bow
function drafted<M extends Material>(m: M, draft: { value: number }) {
  m.onBeforeCompile = (s) => {
    s.uniforms.draft = draft;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vDraftX;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvDraftX = (modelMatrix * vec4(transformed, 1.0)).x;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float draft;\nvarying float vDraftX;")
      .replace("#include <fog_fragment>", "#include <fog_fragment>\nif (vDraftX > draft) discard;\ngl_FragColor.rgb += (1.0 - smoothstep(0.0, 0.6, draft - vDraftX)) * 0.45;");
  };
  return m;
}

export function Carrier({ theme = "blueprint", labels = true, className, style, ...props }: CarrierProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const calloutRef = useRef<SVGSVGElement>(null);
  const statRef = useRef<HTMLSpanElement>(null);
  const palette = THEMES[theme];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = palette;

    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .9s ease";
    root.prepend(renderer.domElement);

    const scene = new Scene();
    scene.background = new Color(c.bg);
    const camera = new PerspectiveCamera(28, 1, 0.1, 200);
    scene.add(new AmbientLight(0xffffff, 1.9));
    const sun = new DirectionalLight(0xffffff, 1.3);
    sun.position.set(-3, 8, 5);
    scene.add(sun);

    const fog = new Fog(c.bg, 12, 40);
    scene.fog = fog;
    const draft = { value: reduce ? 1e3 : -7 };
    const poly = { side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    const faceMat = drafted(new MeshLambertMaterial({ color: c.face, ...poly }), draft);
    const deckMat = drafted(new MeshLambertMaterial({ color: c.deck, ...poly }), draft);
    const lineMat = drafted(new LineBasicMaterial({ color: c.line, transparent: true, opacity: 0.88 }), draft);
    const softMat = drafted(new LineBasicMaterial({ color: c.line, transparent: true, opacity: 0.38 }), draft);

    const solid = (parent: Object3D, geo: BufferGeometry, face: Material = faceMat, line: LineBasicMaterial = lineMat) => {
      const m = new Mesh(geo, face);
      m.add(new LineSegments(new EdgesGeometry(geo, 18), line));
      parent.add(m);
      return m;
    };

    const seaMat = new ShaderMaterial({
      uniforms: { color: { value: new Color(c.bg) }, shade: { value: new Color(c.shadow) }, grid: { value: new Color(c.line) }, time: { value: 0 } },
      vertexShader: WAKE_VERT,
      fragmentShader: SEA_FRAG,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    });
    const sea = new Mesh(new PlaneGeometry(240, 240).rotateX(-Math.PI / 2), seaMat);
    scene.add(sea);

    const shadow = new Mesh(slab(DECK, 0.001, 0.002).translate(0.3, 0, -0.45), new MeshBasicMaterial({ color: c.shadow, transparent: true, opacity: 0.75, depthWrite: false }));
    shadow.renderOrder = 1;
    scene.add(shadow);

    const wake = new Mesh(
      new PlaneGeometry(60, 26).rotateX(-Math.PI / 2).translate(-24, 0.003, 0),
      new ShaderMaterial({ uniforms: { color: { value: new Color(c.wake) }, time: { value: 0 } }, vertexShader: WAKE_VERT, fragmentShader: WAKE_FRAG, transparent: true, depthWrite: false }),
    );
    wake.renderOrder = 2;
    scene.add(wake);

    const WAVES = 420;
    const arc: XZ[] = [[-0.17, 0.018], [0, 0], [0, 0], [0.17, 0.018]];
    const wavePos: number[] = [];
    const waveSeed: number[] = [];
    const wavePhase: number[] = [];
    for (let i = 0; i < WAVES; i++) {
      const sx = (Math.random() - 0.5) * 46;
      const sz = (Math.random() - 0.5) * 30;
      const ph = Math.random() * Math.PI * 2;
      const s = 0.6 + Math.random() * 0.8;
      for (const [x, z] of arc) {
        wavePos.push(x * s, 0, z * s);
        waveSeed.push(sx, sz);
        wavePhase.push(ph);
      }
    }
    const waveGeo = lines(wavePos);
    waveGeo.setAttribute("seed", new Float32BufferAttribute(waveSeed, 2));
    waveGeo.setAttribute("phase", new Float32BufferAttribute(wavePhase, 1));
    const waveMat = new ShaderMaterial({ uniforms: { color: { value: new Color(c.wave) }, time: { value: 0 }, opacity: { value: 0.6 } }, vertexShader: WAVE_VERT, fragmentShader: ALPHA_FRAG, transparent: true, depthWrite: false });
    const waves = new LineSegments(waveGeo, waveMat);
    waves.frustumCulled = false;
    waves.renderOrder = 3;
    scene.add(waves);

    scene.add(new LineLoop(waterline(), softMat));

    const ship = new Group();
    scene.add(ship);
    solid(ship, hullGeometry());
    solid(ship, slab(DECK, DECK_T, DECK_Y), deckMat);
    ship.add(new LineSegments(markings(), softMat));

    solid(ship, box(1.1, 0.42, 0.3, 0.9, TOP + 0.21, -0.74));
    solid(ship, box(0.72, 0.24, 0.26, 1.0, TOP + 0.54, -0.74));
    solid(ship, box(0.46, 0.08, 0.3, 1.08, TOP + 0.7, -0.74));
    solid(ship, box(0.035, 0.62, 0.035, 1.1, TOP + 1.05, -0.74));
    solid(ship, box(0.04, 0.02, 0.36, 1.1, TOP + 1.12, -0.74));
    solid(ship, box(0.025, 0.3, 0.025, 0.62, TOP + 0.8, -0.74));
    ship.add(new LineSegments(lines([0.66, TOP + 0.55, -0.6, 1.33, TOP + 0.55, -0.6]), softMat));
    const radar = new Group();
    radar.position.set(1.1, TOP + 1.38, -0.74);
    solid(radar, box(0.05, 0.05, 0.32, 0, 0, 0));
    ship.add(radar);
    const dish = new Group();
    dish.position.set(0.72, TOP + 0.72, -0.74);
    solid(dish, box(0.14, 0.09, 0.02, 0, 0, 0.04));
    ship.add(dish);

    const jet = jetGeometry();
    const buildJet = (face: Material, line: LineBasicMaterial) => {
      const g = new Group();
      for (const geo of Object.values(jet)) solid(g, geo, face, line);
      return g;
    };
    for (const [x, z, yaw] of PARKED) {
      const j = buildJet(faceMat, lineMat);
      j.position.set(x, TOP, z);
      j.rotation.y = yaw;
      ship.add(j);
    }

    const launchFace = drafted(new MeshLambertMaterial({ color: c.face, transparent: true, ...poly }), draft);
    const launchLine = drafted(new LineBasicMaterial({ color: c.line, transparent: true }), draft);
    const launcher = buildJet(launchFace, launchLine);
    launcher.rotation.order = "YZX";
    ship.add(launcher);

    const deflector = new Group();
    deflector.position.copy(CAT_START).addScaledVector(CAT_DIR, -0.36);
    deflector.rotation.y = CAT_YAW;
    solid(deflector, box(0.14, 0.012, 0.34, -0.07, 0.006, 0));
    deflector.rotation.order = "YZX";
    ship.add(deflector);

    const steam = Array.from({ length: RINGS }, (_, i) => {
      const m = new LineBasicMaterial({ color: c.line, transparent: true, opacity: 0 });
      const r = new LineLoop(ring(0.05), m);
      r.position.copy(CAT_START).addScaledVector(CAT_DIR, (i / (RINGS - 1)) * CAT_LEN * 0.95);
      r.position.y += 0.01;
      ship.add(r);
      return { r, m, at: Math.pow(i / (RINGS - 1), 1 / 2.5) };
    });

    const landFace = drafted(new MeshLambertMaterial({ color: c.face, transparent: true, ...poly }), draft);
    const landLine = drafted(new LineBasicMaterial({ color: c.line, transparent: true }), draft);
    const lander = buildJet(landFace, landLine);
    lander.rotation.order = "YZX";
    ship.add(lander);
    const wires: number[] = [];
    for (const k of [-0.28, 0.28, 0.56]) {
      const m = TOUCH.clone().addScaledVector(LAND_DIR, k);
      const a = m.clone().addScaledVector(LAND_SIDE, -0.32);
      const b = m.clone().addScaledVector(LAND_SIDE, 0.32);
      wires.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    ship.add(new LineSegments(lines(wires), softMat));
    const wireL = TOUCH.clone().addScaledVector(LAND_SIDE, -0.32);
    const wireR = TOUCH.clone().addScaledVector(LAND_SIDE, 0.32);
    const wireGeo = lines([...wireL.toArray(), ...TOUCH.toArray(), ...TOUCH.toArray(), ...wireR.toArray()]);
    ship.add(new LineSegments(wireGeo, lineMat));
    const hook = new Vector3();

    const heli = new Group();
    solid(heli, box(0.3, 0.11, 0.12, 0, 0, 0));
    solid(heli, box(0.36, 0.03, 0.03, -0.32, 0.03, 0));
    solid(heli, box(0.05, 0.1, 0.012, -0.49, 0.07, 0));
    solid(heli, box(0.03, 0.05, 0.03, 0, 0.08, 0));
    const rotor = new Group();
    rotor.position.y = 0.11;
    rotor.add(new LineSegments(lines([-0.34, 0, 0, 0.34, 0, 0, 0, 0, -0.34, 0, 0, 0.34]), lineMat));
    rotor.add(new LineLoop(ring(0.34, 40), softMat));
    heli.add(rotor);
    heli.rotation.order = "YXZ";
    scene.add(heli);
    const heliShadow = new Mesh(new PlaneGeometry(0.5, 0.2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: c.shadow, transparent: true, opacity: 0.8, depthWrite: false }));
    heliShadow.renderOrder = 4;
    scene.add(heliShadow);

    const view = { az: 0.42, el: 0.5, taz: 0.42, tel: 0.5, vel: 0, dist: reduce ? 1 : 1.35, idle: 0, drag: null as null | { x: number; y: number; t: number } };

    const resize = () => {
      const { width, height } = root.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(root);

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      // a scripted press has no live pointer to capture
      if (e.isTrusted) root.setPointerCapture(e.pointerId);
      view.drag = { x: e.clientX, y: e.clientY, t: performance.now() };
      view.vel = 0;
    };
    const move = (e: PointerEvent) => {
      if (!view.drag) return;
      const now = performance.now();
      const dx = e.clientX - view.drag.x;
      const dt = Math.max(now - view.drag.t, 1) / 1000;
      view.taz -= dx * 0.008;
      view.tel = clamp(view.tel + (e.clientY - view.drag.y) * 0.005, 0.12, 1.2);
      view.vel = damp(view.vel, (-dx * 0.008) / dt, 18, dt);
      view.drag = { x: e.clientX, y: e.clientY, t: now };
      view.idle = 0;
    };
    const up = () => {
      if (performance.now() - (view.drag?.t ?? 0) > 80) view.vel = 0;
      view.drag = null;
    };
    const key = (e: KeyboardEvent) => {
      const k = { ArrowLeft: [0.25, 0], ArrowRight: [-0.25, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
      if (!k) return;
      e.preventDefault();
      view.taz += k[0];
      view.tel = clamp(view.tel + k[1], 0.12, 1.2);
      view.idle = 0;
    };
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    root.addEventListener("keydown", key);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(root);

    let t = 0;
    let last = performance.now();
    let raf = 0;
    let stat = "";
    let shown = false;
    const target = new Vector3(0.3, 0.5, 0);
    const spot = new Vector3();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!visible || document.hidden) return;
      if (!reduce) t += dt;

      if (!view.drag) {
        view.taz += view.vel * dt;
        view.vel *= Math.exp(-dt * 2.6);
        view.idle += dt;
        if (!reduce) view.taz += 0.035 * dt * smooth(3, 6, view.idle);
      }
      view.az = damp(view.az, view.taz, 7, dt);
      view.el = damp(view.el, view.tel, 7, dt);
      view.dist = damp(view.dist, 1, 1.6, dt);
      const r = 14.5 * Math.max(1, 1.55 / camera.aspect) * view.dist;
      fog.near = r * 0.85;
      fog.far = r * 2.4;
      if (draft.value < 1e3) draft.value = t > 3 ? 1e3 : -7 + 15 * smooth(0.2, 2.8, t);
      const sway = reduce ? 0 : 0.04 * Math.sin(t * 0.4);
      camera.position.set(Math.sin(view.az) * Math.cos(view.el) * r, Math.sin(view.el) * r + sway, -Math.cos(view.az) * Math.cos(view.el) * r).add(target);
      camera.lookAt(target);

      ship.position.y = 0.018 * Math.sin(t * 0.9);
      ship.rotation.x = 0.008 * Math.sin(t * 0.7 + 1);
      ship.rotation.z = 0.004 * Math.sin(t * 0.55);
      radar.rotation.y = t * 1.6;
      dish.rotation.y = Math.sin(t * 0.5) * 0.9;
      wake.material.uniforms.time.value = t;
      waveMat.uniforms.time.value = t;
      seaMat.uniforms.time.value = t;

      const u = reduce ? 2 : t % CYCLE;
      const p = launcher.position;
      let alpha = 1;
      let yaw = CAT_YAW;
      launcher.rotation.set(0, 0, 0);
      if (u < 1.4) {
        const e = smooth(0, 1.4, u);
        p.copy(CAT_START);
        p.z += 0.45 * (1 - e);
        yaw += 0.55 * (1 - e);
        alpha = e;
      } else if (u < STROKE) {
        p.copy(CAT_START);
        p.y += 0.0015 * Math.sin(u * 70) * smooth(2.4, 3.2, u);
      } else if (u < STROKE + SHOT) {
        const s = Math.pow((u - STROKE) / SHOT, 2.5);
        p.copy(CAT_START).addScaledVector(CAT_DIR, s * CAT_LEN);
      } else {
        const f = u - STROKE - SHOT;
        p.copy(CAT_END).addScaledVector(CAT_DIR, LAUNCH_SPEED * f + 0.9 * f * f);
        p.y += 0.42 * f * f;
        p.z -= 0.22 * f * f;
        launcher.rotation.z = Math.atan2(0.84 * f, LAUNCH_SPEED + 1.8 * f);
        launcher.rotation.x = -0.45 * smooth(0.3, 2.2, f);
        yaw += Math.atan2(0.44 * f, LAUNCH_SPEED);
        alpha = 1 - smooth(2.2, 4.2, f);
      }
      launcher.rotation.y = yaw;
      launcher.visible = alpha > 0.01;
      launchFace.opacity = alpha;
      launchLine.opacity = alpha * 0.88;

      deflector.rotation.z = -1.05 * smooth(1.2, 2.2, u) * (1 - smooth(STROKE + SHOT + 0.6, STROKE + SHOT + 1.6, u));
      const shot = (u - STROKE) / SHOT;
      for (const s of steam) {
        const age = reduce ? -1 : shot >= s.at ? (u - STROKE - s.at * SHOT) : -1;
        const k = age < 0 ? 0 : clamp(age / 1.8, 0, 1);
        s.r.scale.setScalar(1 + k * 5);
        s.m.opacity = age < 0 ? 0 : 0.55 * (1 - k) * (1 - k);
      }

      const a = reduce ? -1 : (t - LAND_AT + CYCLE) % CYCLE;
      const lp = lander.position;
      let landAlpha = 0;
      let roll = 0;
      lander.rotation.set(0, LAND_YAW, 0);
      if (a < 0 || t < LAND_AT) {
        hook.copy(TOUCH);
      } else if (a < APPROACH) {
        const d = LAND_SPEED * (APPROACH - a);
        lp.copy(TOUCH).addScaledVector(LAND_DIR, -d);
        lp.y = TOP + 0.075 * d;
        lander.rotation.z = 0.08;
        roll = 0.07 * Math.sin(a * 2.3) * (1 - smooth(1.8, 2.8, a));
        landAlpha = smooth(0, 1, a);
        hook.copy(TOUCH);
      } else {
        const k = Math.min(a - APPROACH, ARREST);
        const slide = 0.35 * smooth(5.4, 6.3, a);
        lp.copy(TOUCH).addScaledVector(LAND_DIR, LAND_SPEED * k - (LAND_SPEED / (2 * ARREST)) * k * k + slide);
        lp.y = TOP;
        lander.rotation.z = -0.05 * Math.sin((Math.PI * k) / ARREST) + 0.08 * (1 - smooth(0, 0.25, k));
        landAlpha = 1 - smooth(5.5, 6.3, a);
        hook.copy(lp).addScaledVector(LAND_DIR, -0.3).lerp(TOUCH, smooth(5.5, 6.3, a));
        hook.y = TOUCH.y;
      }
      lander.rotation.x = roll;
      lander.visible = landAlpha > 0.01;
      landFace.opacity = landAlpha;
      landLine.opacity = landAlpha * 0.88;
      const wp = wireGeo.attributes.position;
      wp.setXYZ(1, hook.x, hook.y, hook.z);
      wp.setXYZ(2, hook.x, hook.y, hook.z);
      wp.needsUpdate = true;

      const h = t * 0.2;
      const hx = 0.4 + Math.cos(h) * 7.2;
      const hz = Math.sin(h) * 4.4;
      const hy = 2.6 + 0.12 * Math.sin(t * 0.8);
      heli.position.set(hx, hy, hz);
      heli.rotation.y = Math.atan2(-4.4 * Math.cos(h), -7.2 * Math.sin(h));
      heli.rotation.x = 0.12 + 0.02 * Math.sin(t * 1.3);
      heli.rotation.z = -0.1;
      rotor.rotation.y = t * 11;
      heliShadow.position.set(hx + 0.12 * hy, 0.005, hz - 0.2 * hy);
      heliShadow.rotation.y = heli.rotation.y + Math.PI / 2;

      renderer.render(scene, camera);

      const svg = calloutRef.current;
      if (svg) {
        if (reduce || t > 2.8) svg.style.opacity = "1";
        const w = root.clientWidth;
        const hh = root.clientHeight;
        svg.style.display = w < 440 ? "none" : "";
        const px = (v: Vector3) => [(v.x + 1) * 0.5 * w, (1 - v.y) * 0.5 * hh];
        let top = hh;
        let bottom = 0;
        let mid = 0;
        for (const o of OUTLINE) {
          const [ox, oy] = px(ship.localToWorld(spot.copy(o)).project(camera));
          top = Math.min(top, oy);
          bottom = Math.max(bottom, oy);
          mid += ox / OUTLINE.length;
        }
        const centre = (top + bottom) / 2;
        CALLOUTS.forEach((co, i) => {
          const g = svg.children[i] as SVGGElement | undefined;
          if (!g) return;
          if (co.at) ship.localToWorld(spot.set(...co.at));
          else spot.copy(heli.position);
          spot.project(camera);
          const [x, y] = px(spot);
          g.style.display = spot.z > 1 || x < 0 || x > w || y < 0 || y > hh ? "none" : "";
          const sx = x > w * 0.8 ? -1 : x < w * 0.2 ? 1 : x >= mid ? 1 : -1;
          // labels step out past the hull so they sit on open water
          const free = co.at ? (y < centre ? top - 16 - co.row * 18 : bottom + 16 + co.row * 18) : y - 22;
          const ey = clamp(free, 12, hh - 34);
          const ex = x + sx * 14;
          const [dot, leader, label] = g.children as unknown as [SVGCircleElement, SVGPolylineElement, SVGTextElement];
          dot.setAttribute("cx", x.toFixed(1));
          dot.setAttribute("cy", y.toFixed(1));
          leader.setAttribute("points", `${x.toFixed(1)},${y.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${(ex + sx * 14).toFixed(1)},${ey.toFixed(1)}`);
          label.setAttribute("x", (ex + sx * 18).toFixed(1));
          label.setAttribute("y", ey.toFixed(1));
          label.setAttribute("text-anchor", sx > 0 ? "start" : "end");
        });
      }
      if (!shown) {
        shown = true;
        renderer.domElement.style.opacity = "1";
      }

      const onDeck = PARKED.length + (u < STROKE + SHOT ? 1 : 0) + (a >= APPROACH && landAlpha > 0.01 ? 1 : 0);
      const air = 1 + (u >= STROKE + SHOT && alpha > 0.01 ? 1 : 0) + (a >= 0 && a < APPROACH && landAlpha > 0.01 ? 1 : 0);
      const next = Math.ceil((STROKE - u + CYCLE) % CYCLE);
      const text = reduce ? `deck ${onDeck} · air 1` : `deck ${onDeck} · air ${air} · launch ${next}s`;
      if (text !== stat && statRef.current) statRef.current.textContent = stat = text;
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("keydown", key);
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        for (const mat of [m.material].flat()) (mat as Material | undefined)?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [palette]);

  return (
    <div
      ref={rootRef}
      data-slot="carrier"
      role="img"
      aria-label="An aircraft carrier at sea, launching jets while a helicopter circles"
      tabIndex={0}
      className={cn("@container relative aspect-[16/9] w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-xl outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-white/40", className)}
      style={{ background: palette.bg, color: palette.text, ...style }}
      {...props}
    >
      <span className="pointer-events-none absolute bottom-3 left-4 hidden font-mono @md:block text-[10px] uppercase tracking-[0.14em]">Drag to turn</span>
      <span ref={statRef} className="pointer-events-none absolute right-4 bottom-3 font-mono text-[10px] tracking-[0.08em] tabular-nums" />
      {labels && (
        <svg ref={calloutRef} aria-hidden className="pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-700">
          {CALLOUTS.map((co) => (
            <g key={co.id}>
              <circle r="2" fill="currentColor" />
              <polyline fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.7" />
              <text dominantBaseline="middle" fill="currentColor" className="font-mono text-[10px] tracking-[0.06em]">
                <tspan opacity="0.55">{co.id} </tspan>
                {co.text}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
