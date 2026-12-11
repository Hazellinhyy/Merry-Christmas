import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const ball = new THREE.SphereGeometry(1, 16, 12);
const box = new THREE.BoxGeometry(1, 1, 1);
const matte = color => new THREE.MeshStandardMaterial({ color, roughness: 0.65 });
const metal = color => new THREE.MeshStandardMaterial({ color, metalness: 0.68, roughness: 0.25 });

function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function meshAt(parent, geometry, material, x, y, z, sx = 1, sy = sx, sz = sx) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}

function starGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 ? 0.43 : 1;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.13, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.07, bevelSegments: 2
  });
}

function needleGeometry() {
  const random = randomSource(32);
  const positions = [];
  const colors = [];
  const base = new THREE.Color('#183831');
  const tip = new THREE.Color('#8dba88');
  // Each instance is a small fan of needles following one branch tip.
  for (let i = 0; i < 48; i++) {
    const step = random();
    const angle = random() * TAU;
    const width = 0.014 + random() * 0.024;
    const spread = (0.13 + random() * 0.25) * (1 - step * 0.72);
    const x = step * 0.87;
    const y = Math.cos(angle) * spread;
    const z = Math.sin(angle) * spread;
    positions.push(x, -width, width, x, width, -width, x + 0.15 + random() * 0.25, y, z);
    colors.push(...base, ...base, ...tip);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function treeRadius(y) {
  const tier = ((y - 0.55) * 1.67 + 20) % 1;
  return Math.max(0.07, (1 - y / 7.25) * 3.05 * (0.69 + (1 - tier) * 0.31));
}

function foliage(group, compact, random) {
  const count = compact ? 1040 : 1750;
  const branches = new THREE.InstancedMesh(needleGeometry(), new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.91
  }), count);
  const dummy = new THREE.Object3D();
  const shades = ['#4f866b', '#6ca17d', '#80a27b', '#396f55', '#9bb28a'].map(color => new THREE.Color(color));
  for (let i = 0; i < count; i++) {
    const ratio = i / count;
    const y = 0.55 + ratio * 6.48;
    const angle = i * 2.399963 + random() * 0.34;
    const radius = treeRadius(y);
    const length = Math.min(radius * 0.91, (0.34 + random() * 0.42) * (1 - 0.44 * ratio));
    const spread = radius - length * (0.82 + random() * 0.28);
    dummy.position.set(spread * Math.cos(angle), y, spread * Math.sin(angle));
    dummy.rotation.set(0, 0, 0);
    dummy.rotateY(-angle);
    dummy.rotateZ(-0.30 + random() * 0.62);
    dummy.scale.set(length, 0.51 + random() * 0.44, 0.51 + random() * 0.44);
    dummy.updateMatrix();
    branches.setMatrixAt(i, dummy.matrix);
    branches.setColorAt(i, shades[i % shades.length]);
  }
  group.add(branches);
  meshAt(group, new THREE.CylinderGeometry(0.11, 0.24, 2.15, 10), matte('#4e3423'), 0, 0.7, 0);
}

function gift(parent, gold, x, z, size, color, angle) {
  const giftGroup = new THREE.Group();
  giftGroup.position.set(x, -0.28, z);
  giftGroup.rotation.y = angle;
  parent.add(giftGroup);
  const paper = matte(color);
  meshAt(giftGroup, box, paper, 0, size * 0.38, 0, size, size * 0.76, size);
  meshAt(giftGroup, box, paper, 0, size * 0.77, 0, size * 1.07, size * 0.17, size * 1.07);
  meshAt(giftGroup, box, gold, 0, size * 0.43, 0, size * 0.17, size * 0.87, size * 1.08);
  meshAt(giftGroup, box, gold, 0, size * 0.43, 0, size * 1.08, size * 0.87, size * 0.17);
  for (const side of [-1, 1]) {
    const bow = meshAt(giftGroup, ball, gold, side * size * 0.16, size * 0.93, 0, size * 0.2, size * 0.085, size * 0.10);
    bow.rotation.z = side * 0.48;
  }
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,.9)');
  gradient.addColorStop(0.19, 'rgba(255,255,255,.47)');
  gradient.addColorStop(0.47, 'rgba(255,255,255,.12)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function decorate(group, accents, gifts, compact, random) {
  const gold = metal('#e9b25b');
  const palette = [gold, metal('#b6323e'), metal('#d9c5a1'), metal('#638e82')];
  const star = starGeometry();
  const ornaments = compact ? 39 : 57;
  const bellShape = new THREE.LatheGeometry([
    [0, -0.77], [0.62, -0.77], [0.78, -0.68], [0.78, -0.57],
    [0.52, -0.46], [0.42, 0.29], [0.31, 0.54], [0, 0.66]
  ].map(([r, y]) => new THREE.Vector2(r, y)), 14);
  const pawMaterial = matte('#f1cc8d');

  for (let i = 0; i < ornaments; i++) {
    const y = 0.84 + 5.82 * (i / ornaments) + random() * 0.18;
    const angle = i * 2.399963;
    const radius = (1 - y / 7.3) * 2.79;
    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    const size = (0.095 + random() * 0.115) * (1.15 - y * 0.07);
    const ornament = new THREE.Group();
    ornament.position.set(x, y, z);
    ornament.rotation.y = Math.PI / 2 - angle;
    (i % 4 === 0 ? accents : group).add(ornament);
    if (i % 12 === 0) {
      meshAt(ornament, star, gold, 0, 0, 0, size * 1.13);
    } else if (i % 12 === 4) {
      meshAt(ornament, ball, pawMaterial, 0, -size * 0.22, 0, size * 0.61, size * 0.48, size * 0.28);
      for (const offset of [-1.5, -0.5, 0.5, 1.5]) {
        meshAt(ornament, ball, pawMaterial, size * offset * 0.43, size * (0.57 - Math.abs(offset) * 0.16),
          0, size * 0.2, size * 0.27, size * 0.2);
      }
    } else if (i % 12 === 8) {
      meshAt(ornament, bellShape, gold, 0, 0, 0, size * 1.2);
      meshAt(ornament, ball, gold, 0, -size, 0, size * 0.24);
      meshAt(ornament, ball, gold, 0, size * 0.82, 0, size * 0.22);
    } else {
      meshAt(ornament, ball, palette[i % palette.length], 0, 0, 0, size);
      meshAt(ornament, box, gold, 0, size, 0, size * 0.55, size * 0.34, size * 0.55);
    }
  }

  gift(gifts, gold, -1.7, 1.25, 0.76, '#8b2c3c', -0.15);
  gift(gifts, gold, -2.24, 0.63, 0.48, '#d4a66b', 0.16);
  gift(gifts, gold, 1.26, 1.4, 0.62, '#a03a43', 0.33);
  gift(gifts, gold, 1.8, 0.66, 0.77, '#37635b', -0.24);
  gift(gifts, gold, 0.66, 1.84, 0.44, '#e5c696', 0.35);
  return { gold, star };
}

export function createTree(container, { onLights, onUnavailable, reduced }) {
  const compact = matchMedia('(max-width: 650px), (pointer: coarse)').matches;
  const canvas = document.createElement('canvas');
  const attributes = { alpha: true, antialias: !compact };
  const context = canvas.getContext('webgl2', attributes) || canvas.getContext('webgl', attributes);
  if (!context) throw new Error('WebGL unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...attributes });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, compact ? 1.4 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.035).texture;
  scene.environmentIntensity = 0.47;
  room.dispose();
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight('#e4f9e9', '#42311d', 1.5));
  const key = new THREE.DirectionalLight('#ffe1ad', 2.05);
  key.position.set(-4, 9, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#95cab4', 1.3);
  rim.position.set(5, 4, -6);
  scene.add(rim);

  const random = randomSource(2325);
  const tree = new THREE.Group();
  scene.add(tree);
  foliage(tree, compact, random);
  const accents = new THREE.Group();
  const gifts = new THREE.Group();
  tree.add(accents, gifts);
  const { gold, star } = decorate(tree, accents, gifts, compact, random);
  const glow = glowTexture();
  const lightMeshes = [];
  const lightColors = ['#ffe199', '#ffd28c', '#fcefca', '#ffd59a', '#ffe5ad'];
  const colorful = ['#fe8990', '#ffd98d', '#a9f0dc', '#ffc9a0', '#c0b8ff'];
  const bulbMaterials = lightColors.map(() => new THREE.MeshBasicMaterial());
  const glowMaterials = lightColors.map(() => new THREE.SpriteMaterial({
    map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  const hanger = new THREE.MeshBasicMaterial({ color: '#a28549' });
  const wirePoints = [];
  // Reuse the original rising particle spiral for the garland and its light positions.
  const count = compact ? 98 : 132;
  for (let i = 0; i <= count * 3; i++) {
    const t = i / (count * 3);
    const y = 0.78 + t * 6.14;
    const angle = t * TAU * 7;
    const radius = (1 - y / 7.35) * 2.76 + 0.035;
    const position = new THREE.Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle));
    wirePoints.push(position);
    if (i % 3) continue;
    const slot = (i / 3) % bulbMaterials.length;
    const bulb = meshAt(tree, ball, bulbMaterials[slot], ...position, 0.037 + random() * 0.023);
    bulb.userData.level = t;
    lightMeshes.push(bulb);
    const halo = new THREE.Sprite(glowMaterials[slot]);
    halo.position.copy(position);
    halo.scale.setScalar(0.43 + random() * 0.15);
    bulb.userData.halo = halo;
    tree.add(halo);
  }
  tree.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePoints), hanger));
  const crown = meshAt(scene, star, gold, 0, 7.59, 0, 0.68);
  const crownHalo = new THREE.Sprite(glowMaterials[0]);
  crownHalo.position.set(0, 7.62, -0.15);
  crownHalo.scale.setScalar(2.4);
  scene.add(crownHalo);

  let dirty = true;
  const invalidate = () => { dirty = true; };
  const projected = new THREE.Vector3();
  const world = new THREE.Vector3();

  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);
  let angle = 0;
  let targetAngle = 0;
  let zoom = 1;
  let targetZoom = 1;
  let mode = 'warm';
  let magic = null;
  let clock = 0;
  let spin = 0;
  let visible = true;
  let lost = false;
  let viewWidth = 1;
  let viewHeight = 1;

  function resize() {
    viewWidth = Math.max(container.clientWidth, 1);
    viewHeight = Math.max(container.clientHeight, 1);
    camera.aspect = viewWidth / viewHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(viewWidth, viewHeight, false);
    dirty = true;
  }

  function updateCamera() {
    const distance = Math.max(16.2, 12 / camera.aspect) / zoom;
    const offsetX = 0;
    camera.position.set(offsetX, 4.16 + distance * 0.095, distance);
    camera.lookAt(offsetX, 3.76, 0);
  }

  function render(ms) {
    requestAnimationFrame(render);
    const delta = clock ? Math.min((ms - clock) / 1000, 0.05) : 0;
    clock = ms;
    if (!visible || lost || document.hidden) return;
    const moving = Math.abs(targetAngle - angle) > 0.001 || Math.abs(targetZoom - zoom) > 0.001;
    if (!dirty && !moving && reduced.matches) return;
    dirty = false;
    angle = reduced.matches ? targetAngle : THREE.MathUtils.lerp(angle, targetAngle, 0.16);
    zoom = reduced.matches ? targetZoom : THREE.MathUtils.lerp(zoom, targetZoom, 0.17);
    if (!reduced.matches && !pointers.size) spin += delta * (magic ? 0.036 : 0.095);
    tree.rotation.y = angle + (reduced.matches ? 0 : spin);
    updateCamera();
    const t = ms / 1000;
    const [lightLevel, stars, giftLevel] = magic || [1, 1, 1];
    const lightsOn = mode !== 'off';
    key.intensity = 0.95 + lightLevel * 1.1;
    crown.visible = stars > 0;
    crown.scale.setScalar(0.68 * Math.max(0.01, stars));
    crownHalo.visible = crown.visible && lightsOn;
    crownHalo.scale.setScalar(2.4 * Math.max(0.01, stars));
    accents.visible = stars > 0;
    gifts.visible = giftLevel > 0;
    for (const ornament of accents.children) ornament.scale.setScalar(Math.max(0.01, stars));
    for (const gift of gifts.children) gift.scale.setScalar(Math.max(0.01, giftLevel));
    for (const bulb of lightMeshes) {
      const lit = lightsOn && (!magic || lightLevel >= bulb.userData.level && lightLevel > 0);
      bulb.visible = lightsOn && (!magic || lit);
      bulb.userData.halo.visible = lit;
    }
    for (let i = 0; i < glowMaterials.length; i++) {
      const pulse = reduced.matches ? 0.85 : 0.78 + 0.12 * Math.sin(t * 1.26 + i * 0.96) + 0.09 * Math.sin(t * 0.62);
      glowMaterials[i].opacity = lightsOn ? pulse * (0.42 + lightLevel * 0.58) : 0;
      bulbMaterials[i].color.set(mode === 'off' ? '#61604c' : (mode === 'color' ? colorful : lightColors)[i]);
      if (mode !== 'off') bulbMaterials[i].color.multiplyScalar(pulse + 0.58);
    }
    crown.rotation.y = reduced.matches ? 0 : 0.2 * Math.sin(t * 0.54);
    renderer.render(scene, camera);
  }

  const pointers = new Map();
  let origin;
  let moved = false;
  let pinchDistance = 0;
  let pinchZoom = 1;

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      origin = pointers.get(event.pointerId);
      moved = false;
    } else if (pointers.size === 2) {
      const [a, b] = pointers.values();
      pinchDistance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      pinchZoom = targetZoom;
      moved = true;
    }
  });

  function setZoom(value) {
    targetZoom = clamp(value, 0.8, 1.25);
    dirty = true;
    return targetZoom;
  }

  canvas.addEventListener('pointermove', event => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const [a, b] = pointers.values();
      setZoom(pinchZoom * Math.hypot(a.x - b.x, a.y - b.y) / pinchDistance);
      return;
    }
    if (pointers.size !== 1) return;
    if (!moved && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 5) moved = true;
    if (moved) targetAngle += (event.clientX - last.x) * 0.011;
  });

  function finishPointer(event) {
    if (!pointers.delete(event.pointerId) || pointers.size || moved || event.type !== 'pointerup') return;
    const rect = canvas.getBoundingClientRect();
    for (const bulb of lightMeshes) {
      bulb.getWorldPosition(world);
      if (world.z < -0.04) continue;
      projected.copy(world).project(camera);
      const dx = rect.left + (projected.x + 1) * rect.width / 2 - event.clientX;
      const dy = rect.top + (1 - projected.y) * rect.height / 2 - event.clientY;
      if (Math.hypot(dx, dy) <= 10) {
        onLights();
        break;
      }
    }
  }

  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, finishPointer);
  }

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(container);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) invalidate();
  });
  visibilityObserver.observe(container);
  reduced.addEventListener('change', invalidate);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    onUnavailable(true);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    invalidate();
    onUnavailable(false);
  });

  resize();
  render(performance.now());
  return {
    setMagic(values) {
      magic = values;
      invalidate();
    },
    setLights(next) {
      mode = next;
      const colors = mode === 'color' ? colorful : lightColors;
      glowMaterials.forEach((material, i) => material.color.set(colors[i]));
      invalidate();
    },
    zoomBy(step) { return setZoom(targetZoom + step); },
    reset() {
      pointers.clear();
      targetAngle = 0;
      spin = 0;
      setZoom(1);
    }
  };
}
