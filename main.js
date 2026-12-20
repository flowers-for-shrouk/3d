import * as THREE from 'three';
import { buildBouquet, REVEAL_SECONDS } from './geom.js';

const canvas = document.getElementById('stage');
const gate = document.getElementById('gate');
const hint = document.getElementById('hint');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.setClearColor(0x000000, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, 1, 0.2, 80);
camera.position.set(0, 0.02, 11.45);
camera.lookAt(0, 0.02, 0);

const world = new THREE.Group();
world.rotation.order = 'XYZ';
scene.add(world);

const data = buildBouquet();

/* ------------------------------------------------------------------ shaders */
const POINT_VERT = `
uniform float uTime;
uniform float uReveal;
uniform float uPointScale;
attribute vec3 aCol;
attribute float aSize;
attribute float aOrder;
attribute float aPhase;
attribute float aType;
attribute float aTrail;
varying vec3 vCol;
varying float vAlpha;
varying float vType;
varying float vPhase;
void main() {
  vec4 eyePos = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * eyePos;
  vType = aType;
  vPhase = aPhase;
  if (aOrder > uReveal + 0.015) {
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    vCol = vec3(0.0);
    return;
  }
  float age = uReveal - aOrder;
  float appear = smoothstep(-0.015, 0.045, age);
  float pop = exp(-pow((age - 0.022) / 0.032, 2.0));
  float twinkle = 0.74 + 0.26 * sin(uTime * 3.6 + aPhase);
  if (aType > 1.5 && aType < 2.5) twinkle = 0.52 + 0.48 * sin(uTime * 4.4 + aPhase * 1.7);
  float pulse = 0.0;
  if (aTrail >= 0.0) {
    float head1 = fract(uTime * 0.14);
    float head2 = fract(uTime * 0.14 + 0.50);
    float d1 = min(abs(aTrail - head1), 1.0 - abs(aTrail - head1));
    float d2 = min(abs(aTrail - head2), 1.0 - abs(aTrail - head2));
    pulse = 0.72 * exp(-pow(d1 / 0.068, 2.0)) + 0.50 * exp(-pow(d2 / 0.068, 2.0));
  }
  float dist = max(1.5, -eyePos.z);
  float sizeFactor = appear * (1.0 + 0.60 * pop + 0.50 * pulse);
  if (aType > 1.5 && aType < 2.5) sizeFactor *= (0.72 + 0.46 * twinkle);
  gl_PointSize = clamp(aSize * uPointScale * (13.6 / dist) * sizeFactor, 1.0, 108.0);
  vec3 boosted = aCol * (0.88 + 0.34 * twinkle + 0.90 * pop + 0.95 * pulse);
  vCol = clamp(boosted, 0.0, 1.65);
  vAlpha = appear * (0.88 + 0.12 * twinkle + 0.25 * pop);
}
`;

const POINT_FRAG = `
varying vec3 vCol;
varying float vAlpha;
varying float vType;
varying float vPhase;
void main() {
  if (vAlpha <= 0.005) discard;
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  float intensity = 0.0;
  vec3 outCol = vCol;
  if (vType < 0.5) {
    float core = exp(-r * r * 14.0);
    float halo = exp(-r * r * 4.2) * 0.46;
    intensity = (core + halo) * 0.90;
    outCol = mix(vCol, vec3(1.0, 0.99, 0.96), core * 0.45);
  } else if (vType < 1.5) {
    float glow = pow(clamp(1.0 - r, 0.0, 1.0), 2.4);
    intensity = glow * 0.28;
  } else if (vType < 2.5) {
    float ax = abs(p.x);
    float ay = abs(p.y);
    float spikeH = exp(-ay * 17.0) * pow(clamp(1.0 - ax, 0.0, 1.0), 1.55);
    float spikeV = exp(-ax * 17.0) * pow(clamp(1.0 - ay, 0.0, 1.0), 1.55);
    float dx = abs(p.x * 0.7071 - p.y * 0.7071);
    float dy = abs(p.x * 0.7071 + p.y * 0.7071);
    float diag = (exp(-dy * 23.0) * pow(clamp(1.0 - dx * 1.4, 0.0, 1.0), 2.1)
                + exp(-dx * 23.0) * pow(clamp(1.0 - dy * 1.4, 0.0, 1.0), 2.1)) * 0.42;
    float center = exp(-r * r * 19.0);
    intensity = (center * 1.25 + spikeH + spikeV + diag) * 0.95;
    outCol = mix(vCol, vec3(1.0, 0.99, 0.97), clamp(center + 0.38 * (spikeH + spikeV), 0.0, 1.0));
  } else {
    float core = exp(-r * r * 16.0);
    float halo = exp(-r * r * 5.0) * 0.50;
    intensity = (core * 1.15 + halo) * 0.92;
    outCol = mix(vCol, vec3(1.0, 1.0, 1.0), core * 0.58);
  }
  gl_FragColor = vec4(outCol * intensity * vAlpha, intensity * vAlpha);
}
`;

const VELVET_VERT = `
attribute vec3 aCol;
attribute float aOrder;
varying vec3 vCol;
varying float vOrder;
void main() {
  vCol = aCol;
  vOrder = aOrder;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const VELVET_FRAG = `
uniform float uReveal;
varying vec3 vCol;
varying float vOrder;
void main() {
  if (vOrder > uReveal) discard;
  float fade = smoothstep(uReveal + 0.01, uReveal - 0.06, vOrder);
  gl_FragColor = vec4(vCol * fade, 1.0);
}
`;

const pointGeo = new THREE.BufferGeometry();
pointGeo.setAttribute('position', new THREE.BufferAttribute(data.points.position, 3));
pointGeo.setAttribute('aCol', new THREE.BufferAttribute(data.points.color, 3));
pointGeo.setAttribute('aSize', new THREE.BufferAttribute(data.points.size, 1));
pointGeo.setAttribute('aOrder', new THREE.BufferAttribute(data.points.order, 1));
pointGeo.setAttribute('aPhase', new THREE.BufferAttribute(data.points.phase, 1));
pointGeo.setAttribute('aType', new THREE.BufferAttribute(data.points.type, 1));
pointGeo.setAttribute('aTrail', new THREE.BufferAttribute(data.points.trail, 1));

const pointMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uPointScale: { value: 1.4 } },
  vertexShader: POINT_VERT,
  fragmentShader: POINT_FRAG,
  transparent: true,
  depthWrite: false,
  depthTest: true,
  blending: THREE.AdditiveBlending
});
const points = new THREE.Points(pointGeo, pointMat);
points.frustumCulled = false;
points.renderOrder = 2;
world.add(points);

const meshGeo = new THREE.BufferGeometry();
meshGeo.setAttribute('position', new THREE.BufferAttribute(data.mesh.position, 3));
meshGeo.setAttribute('aCol', new THREE.BufferAttribute(data.mesh.color, 3));
meshGeo.setAttribute('aOrder', new THREE.BufferAttribute(data.mesh.order, 1));
const meshMat = new THREE.ShaderMaterial({
  uniforms: { uReveal: { value: 0 } },
  vertexShader: VELVET_VERT,
  fragmentShader: VELVET_FRAG,
  side: THREE.DoubleSide,
  depthWrite: true,
  polygonOffset: true,
  polygonOffsetFactor: 2.5,
  polygonOffsetUnits: 2.5
});
const velvet = new THREE.Mesh(meshGeo, meshMat);
velvet.frustumCulled = false;
velvet.renderOrder = 1;
world.add(velvet);

/* ------------------------------------------------------------------- layout */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 + 1e-8), 0, 1);
  return t * t * (3 - 2 * t);
};

let baseDist = 14.2, targetDist = 12.7;
function layout() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  const a = Math.max(0.3, camera.aspect);
  targetDist = a < 0.5 ? 13.1 : 12.7;
  baseDist = targetDist * 1.12;
  pointMat.uniforms.uPointScale.value = (renderer.domElement.height / 960) * 1.42;
}
window.addEventListener('resize', layout);
layout();

/* -------------------------------------------------------------------- input */
let yaw = 0, pitch = 0, zoom = 0;
const ptrs = new Map();
let pinchStart = 0, pinchZoom0 = 0;

canvas.addEventListener('pointerdown', (e) => {
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
    pinchZoom0 = zoom;
  }
});
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 1) {
    yaw += dx * 0.0085;
    pitch = clamp(pitch + dy * 0.006, -0.55, 0.55);
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchStart > 0) zoom = clamp(pinchZoom0 - (d - pinchStart) * 0.02, -6.5, 6.0);
  }
});
const endPtr = (e) => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinchStart = 0;
};
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoom = clamp(zoom + e.deltaY * 0.0075, -6.5, 6.0);
}, { passive: false });

/* --------------------------------------------------------------------- gate */
let started = false, startedAt = 0;
function start() {
  if (started) return;
  started = true;
  startedAt = performance.now() / 1000;
  gate.classList.add('gone');
  setTimeout(() => { gate.style.display = 'none'; }, 700);
  hint.classList.add('on');
}
document.getElementById('startBtn').addEventListener('click', start);

/* --------------------------------------------------------------------- loop */
function frame() {
  const now = performance.now() / 1000;
  const t = started ? now - startedAt : 0;
  const reveal = smooth(0, REVEAL_SECONDS, t) * 1.15;
  pointMat.uniforms.uReveal.value = reveal;
  meshMat.uniforms.uReveal.value = reveal;
  pointMat.uniforms.uTime.value = t;

  const dist = Math.max(4, baseDist + (targetDist - baseDist) * smooth(0, 13, t) + zoom);
  camera.position.set(0, 0.02, dist);
  camera.lookAt(0, 0.02, 0);
  world.rotation.x = Math.sin(t * 0.30) * 0.065 + pitch;
  world.rotation.y = Math.sin(t * 0.45) * 0.30 + yaw;

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') { started = false; yaw = pitch = zoom = 0; start(); }
});

/* debug hooks for screenshots: #auto starts at once, #freeze=SEC holds a moment */
const _hash = location.hash;
const _fm = _hash.match(/freeze=([0-9.]+)/);
if (_hash.includes('auto') || _fm) start();
if (_fm) {
  const ft = parseFloat(_fm[1]);
  const hold = () => { startedAt = performance.now() / 1000 - ft; requestAnimationFrame(hold); };
  requestAnimationFrame(hold);
}
