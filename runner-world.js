import * as THREE from 'three';

const laneWidth = 2.35;
const startZ = -42;
const trainHalf = 3.55;
const rampLength = 5.1;
const roofHeight = 1.17;
const trainWidth = .87;
const baseSpeed = 10.3;

function runSpeed(distance) {
  // The curve rises gently for new players and approaches 2.15× on long runs.
  return baseSpeed * (1 + 1.15 * (1 - Math.exp(-distance / 310)));
}

function trainSurface(relativeZ) {
  if (relativeZ < -trainHalf || relativeZ > trainHalf + rampLength) return 0;
  if (relativeZ <= trainHalf) return roofHeight;
  return roofHeight * (1 - (relativeZ - trainHalf) / rampLength);
}
const sphere = new THREE.SphereGeometry(1, 18, 12);
const box = new THREE.BoxGeometry(1, 1, 1);
const cone = new THREE.ConeGeometry(1, 1, 12);
const material = color => new THREE.MeshStandardMaterial({ color, roughness: .84 });

function mesh(parent, geometry, mat, position, scale) {
  const object = new THREE.Mesh(geometry, mat);
  object.position.set(...position);
  object.scale.set(...scale);
  parent.add(object);
  return object;
}

const catStyles = [
  { base: '#37343e', patch: '#fff1de', socks: '#fff0dc', iris: '#a87847', trim: '#bd414e', coat: 'tuxedo' },
  { base: '#eaa051', patch: '#a85733', socks: '#fff0cf', iris: '#b07332', trim: '#ad3447', coat: 'tabby' },
  { base: '#fff5eb', patch: '#c7c1d3', socks: '#fff6ed', iris: '#387e91', trim: '#d14855', coat: 'white' },
  { base: '#fae7d3', patch: '#d37c3b', socks: '#fff4df', iris: '#a46b3d', trim: '#b22d43', coat: 'calico' },
  { base: '#e8b377', patch: '#b88050', socks: '#fff0d6', iris: '#876144', trim: '#a92e40', coat: 'golden' },
  { base: '#fff0de', patch: '#da8c45', socks: '#fff1df', iris: '#9c6849', trim: '#bf3c4d', coat: 'calico' }
];
const earShape = new THREE.Shape().moveTo(-.18, -.12)
  .quadraticCurveTo(-.18, .04, -.08, .24)
  .quadraticCurveTo(-.035, .34, .02, .27)
  .quadraticCurveTo(.14, .11, .18, -.10)
  .quadraticCurveTo(.01, -.17, -.18, -.12);
const kittenEar = new THREE.ExtrudeGeometry(earShape, {
  depth: .073, bevelEnabled: true, bevelSegments: 2, bevelThickness: .052, bevelSize: .041, steps: 1
});
const kittenTrim = new THREE.ShapeGeometry(earShape);
const shadowDisc = new THREE.CircleGeometry(1, 24);
const whisker = new THREE.CylinderGeometry(.007, .007, 1, 5);
const capPoints = [[0, 0], [.30, 0], [.27, .12], [.205, .25], [.126, .35], [.045, .43], [0, .44]];
const knitCap = new THREE.LatheGeometry(capPoints.map(([x, y]) => new THREE.Vector2(x, y)), 18);

function coatGeometry(style, part, index) {
  const geometry = sphere.clone();
  const positions = geometry.getAttribute('position');
  const colors = [];
  const base = new THREE.Color(style.base);
  const accent = new THREE.Color(style.patch);
  const dark = new THREE.Color('#3a303a');
  const warm = new THREE.Color('#fff0cf');
  const value = new THREE.Color();
  const fade = (min, max, n) => THREE.MathUtils.smoothstep(n, min, max);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    value.copy(base);
    if (style.coat === 'calico') {
      const side = index === 3 ? x : -x;
      const orange = fade(-.2, .13, side + .24 * Math.sin(y * 6 + z * 6));
      const charcoal = fade(.37, .65, -side + Math.cos(y * 4.8 + z * 3.4) * .38);
      value.lerp(accent, orange * fade(-.42, .15, y + .42 * z)).lerp(dark, charcoal);
    } else {
      let marking = 0;
      if (style.coat === 'tuxedo') {
        const whiteFront = fade(.54, .84, -z) * (1 - fade(.35, .64, Math.abs(x) + y * .31));
        marking = Math.max(whiteFront, (1 - fade(-.63, -.42, y)) * .83);
      }
      if (style.coat === 'tabby') {
        const stripe = .5 + .5 * Math.cos(z * 17 + Math.abs(x) * 2.7 + y * .9);
        marking = fade(.68, .95, stripe) * fade(-.15, .73, y) * .78;
      }
      if (style.coat === 'white') marking = .36 * fade(.06, .98, Math.abs(x) + .5 * z);
      if (style.coat === 'golden') marking = fade(.25, .95, y + .20 * z) * .55;
      value.lerp(accent, marking);
    }
    if (part === 'body') value.lerp(warm, (1 - fade(-.89, -.65, y)) * .36);
    colors.push(value.r, value.g, value.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function createCat(index, cream, gold) {
  const style = catStyles[index];
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const materials = [];
  const geometries = [coatGeometry(style, 'body', index), coatGeometry(style, 'head', index)];
  const paint = (color, roughness = .89) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness });
    materials.push(mat);
    return mat;
  };
  const coat = paint('#ffffff');
  coat.vertexColors = true;
  const main = paint(style.base);
  const accent = paint(style.patch);
  const ivory = paint(style.socks);
  const blush = paint('#e5a190');
  const earPink = paint('#e69f92');
  const iris = paint(style.iris, .32);
  const pupil = paint('#18151d', .23);
  const knit = paint(style.trim);
  const hem = paint('#e9988b');
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#16251d', transparent: true, opacity: .23, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  materials.push(shadowMat);
  const shadow = mesh(root, shadowDisc, shadowMat, [0, .02, .14], [.55, .77, 1]);
  shadow.rotation.x = -Math.PI / 2;
  const ellipsoid = (parent, mat, position, scale) => mesh(parent, sphere, mat, position, scale);
  mesh(rig, geometries[0], coat, [0, .71, .14], [.46, .42, .60]);
  ellipsoid(rig, ivory, [0, .66, -.22], [.34, .33, .30]);

  const head = new THREE.Group();
  head.position.set(0, 1.05, -.33);
  rig.add(head);
  mesh(head, geometries[1], coat, [0, 0, 0], [.55, .47, .45]);
  ellipsoid(head, ivory, [0, -.14, -.31], [.37, .24, .23]);
  const ears = [];
  const eyes = [];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(side * .39, .36, .001);
    ear.rotation.z = -side * .27;
    head.add(ear);
    mesh(ear, kittenEar, main, [0, 0, -.039], [1, 1, 1]);
    const lining = mesh(ear, kittenTrim, earPink, [0, .011, -.105], [.67, .69, 1]);
    lining.rotation.y = Math.PI;
    ears.push({ ear, side });

    const eye = new THREE.Group();
    eye.position.set(side * .24, .018, -.39);
    eye.rotation.y = -side * .30;
    head.add(eye);
    ellipsoid(eye, cream, [0, 0, 0], [.145, .169, .074]);
    ellipsoid(eye, iris, [0, 0, -.055], [.118, .139, .052]);
    ellipsoid(eye, pupil, [0, .008, -.091], [.083, .105, .035]);
    ellipsoid(eye, cream, [-.034, .058, -.115], [.032, .035, .014]);
    ellipsoid(eye, cream, [.04, -.035, -.113], [.014, .015, .012]);
    eyes.push(eye);

    ellipsoid(head, ivory, [side * .112, -.139, -.458], [.147, .106, .093]);
    ellipsoid(head, blush, [side * .32, -.107, -.354], [.082, .038, .039]);
    for (let strand = 0; strand < 2; strand++) {
      const line = mesh(head, whisker, cream, [side * .365, -.135 - strand * .045, -.451], [1, .30, 1]);
      line.rotation.z = side * (1.47 + strand * .15);
    }
  }
  ellipsoid(head, blush, [0, -.115, -.542], [.064, .048, .034]);
  ellipsoid(head, pupil, [0, -.224, -.499], [.047, .027, .028]);

  const legs = [];
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const thigh = new THREE.Group();
      thigh.position.set(side * .29, .62, end === 1 ? .43 : -.31);
      rig.add(thigh);
      ellipsoid(thigh, main, [0, -.16, .03], [.155, .22, .18]);
      const paw = new THREE.Group();
      paw.position.y = -.28;
      thigh.add(paw);
      ellipsoid(paw, ivory, [0, -.09, -.066], [.148, .16, .17]);
      ellipsoid(paw, ivory, [0, -.213, -.113], [.147, .085, .195]);
      legs.push({ thigh, paw, side, end });
    }
  }

  const tail = new THREE.Group();
  tail.position.set(.05, .81, .62);
  rig.add(tail);
  const tailSpline = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(.14, .07, .27),
    new THREE.Vector3(.39, .25, .49), new THREE.Vector3(.52, .48, .43),
    new THREE.Vector3(.53, .57, .29)
  ]);
  const tailMesh = new THREE.TubeGeometry(tailSpline, 18, .093, 9, false);
  geometries.push(tailMesh);
  mesh(tail, tailMesh, main, [0, 0, 0], [1, 1, 1]);
  ellipsoid(tail, style.coat === 'tuxedo' ? ivory : accent, [.53, .545, .335], [.101, .131, .114]);

  ellipsoid(rig, knit, [0, .86, -.25], [.47, .141, .33]);
  ellipsoid(rig, hem, [.004, .91, -.245], [.471, .044, .334]);
  const scarf = new THREE.Group();
  scarf.position.set(-.20, .845, .04);
  rig.add(scarf);
  mesh(scarf, box, knit, [0, 0, .25], [.15, .052, .51]);
  mesh(scarf, box, hem, [0, .012, .448], [.157, .035, .062]);
  ellipsoid(rig, gold, [.03, .75, -.57], [.087, .09, .076]);

  const hat = new THREE.Group();
  hat.position.set(-.115, .405, .035);
  hat.rotation.z = .32;
  head.add(hat);
  ellipsoid(hat, cream, [0, .012, 0], [.32, .086, .29]);
  mesh(hat, knitCap, knit, [0, .032, 0], [1, .92, .87]);
  ellipsoid(hat, cream, [-.077, .423, .018], [.101, .104, .099]);

  let stride = 0;
  let crouchBlend = 0;
  let bank = 0;
  let landing = 0;
  let wasAirborne = false;
  let pickedAt = -10;

  return {
    root,
    settle(progress) {
      const smooth = THREE.MathUtils.smoothstep(progress, 0, 1);
      root.rotation.y = smooth * Math.PI;
      root.position.z = smooth * 1.32;
      rig.position.y = Math.sin(Math.PI * progress) * .13;
      rig.rotation.set(.055, 0, Math.sin(progress * Math.PI) * .11);
      rig.scale.set(1, 1 - .10 * smooth, 1);
      head.rotation.set(.09, 0, -.1 * smooth);
      for (const { thigh, paw } of legs) {
        thigh.rotation.x *= .79;
        paw.rotation.x *= .79;
      }
    },
    dispose() {
      materials.forEach(mat => mat.dispose());
      geometries.forEach(geometry => geometry.dispose());
    },
    collect(time) { pickedAt = time; },
    pose({ time, dt, speed, x, height, platform, airborne, velocity, crouch, lean }) {
      const response = 1 - Math.exp(-17 * dt);
      crouchBlend += ((crouch ? 1 : 0) - crouchBlend) * response;
      bank += (lean - bank) * response;
      if (wasAirborne && !airborne) landing = 1;
      wasAirborne = airborne;
      landing *= Math.exp(-10 * dt);
      stride += dt * (12.8 + speed * .36);
      const flutter = Math.sin(stride * .61);
      const delight = Math.max(0, 1 - (time - pickedAt) / .42);
      const gallop = airborne ? 0 : Math.abs(Math.sin(stride)) * .086;
      const compress = crouchBlend * .42 + landing * .18;
      root.position.set(x, height, 0);
      rig.position.y = gallop * (1 - crouchBlend) + delight * .044 - compress * .055;
      rig.scale.set(1 + compress * .14, 1 - compress, 1 + compress * .19);
      rig.rotation.set(airborne ? -Math.max(-.24, Math.min(.26, velocity * .034)) : flutter * .034, -bank * .23, -bank * .20);
      head.position.y = 1.05 + delight * .05;
      // A short glance on launch and a head turn during lane changes reveal the face.
      const glance = Math.sin(Math.PI * Math.min(time / 1.15, 1)) * 2.05;
      head.rotation.set(crouchBlend * -.24 + flutter * .064, glance + bank * .34 + delight * .25, bank * .093);
      hat.rotation.z = .32 + flutter * .078 - bank * .14;
      tail.rotation.set(crouchBlend * .48 + flutter * .07, flutter * .43 + bank * .27, airborne ? -.24 : .07 * Math.sin(stride));
      scarf.rotation.set(.09 + flutter * .19 + crouchBlend * .10, -.26 + bank * .19, flutter * .057);
      const blink = time % 3.7;
      for (const eye of eyes) eye.scale.y = blink > 3.54 ? Math.max(.10, Math.abs(blink - 3.62) / .08) : 1;
      for (const { ear, side } of ears) ear.rotation.z = -side * (.27 + compress * .14 + flutter * .037);
      for (const { thigh, paw, side, end } of legs) {
        const wave = Math.sin(stride + (end > 0 ? 2.12 : 0) + (side > 0 ? .78 : 0));
        thigh.rotation.x = airborne ? (end === 1 ? -.62 : .53) + velocity * .027 : wave * (.72 - crouchBlend * .37) + landing * .11;
        paw.rotation.x = airborne ? .42 : Math.max(0, wave) * -.39;
      }
      const clearance = Math.max(0, height - platform);
      shadow.position.y = platform - height + .018;
      shadow.scale.set(.55 + clearance * .11, .77 + clearance * .13, 1);
      shadowMat.opacity = .24 / (1 + clearance * 1.12);
    }
  };
}

function starGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? .44 : 1;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * r, Math.sin(angle) * r);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: .14, bevelEnabled: true, bevelSize: .07, bevelSegments: 1 });
}

export function createRunnerWorld(container, { onUpdate, onFinish }) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true }) || canvas.getContext('webgl', { antialias: true });
  if (!context) throw new Error('WebGL unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  container.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#24413e');
  scene.fog = new THREE.FogExp2('#24413e', .037);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 90);
  camera.position.set(.95, 4.18, 7.45);
  camera.lookAt(0, .93, -8);
  scene.add(new THREE.HemisphereLight('#f9fbef', '#61513f', 2.05));
  const key = new THREE.DirectionalLight('#ffe1b7', 2);
  key.position.set(-4, 6, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#aed9d4', 1.15);
  rim.position.set(4.2, 3, -3);
  scene.add(rim);

  const cream = material('#eee6cf');
  const trail = material('#647e6c');
  const line = material('#abc1a4');
  const snow = material('#cfdfce');
  const pine = material('#244f43');
  const lighterPine = material('#466f55');
  const wood = material('#624c3d');
  const red = material('#c64349');
  const trainRed = material('#9d2638');
  const evergreen = material('#235548');
  const darkMetal = material('#2a3435');
  const windowLight = new THREE.MeshStandardMaterial({ color: '#ffd890', emissive: '#e5a84f', emissiveIntensity: .65 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffcc65', emissive: '#a96b17', emissiveIntensity: .48, roughness: .34 });
  const star = starGeometry();
  const sparkGroup = new THREE.Group();
  scene.add(sparkGroup);
  const sparks = Array.from({ length: 8 }, () => mesh(sparkGroup, star, gold, [0, 0, 0], [.05, .05, .05]));
  sparkGroup.visible = false;
  mesh(scene, box, snow, [0, -.38, -23], [67, .48, 105]);
  mesh(scene, box, trail, [0, -.19, -23], [laneWidth * 3, .22, 105]);
  for (const x of [-laneWidth * 1.5, laneWidth * 1.5]) {
    mesh(scene, box, line, [x, -.08, -23], [.09, .05, 105]);
  }

  const scenery = [];
  for (let row = 0; row < 9; row++) {
    const group = new THREE.Group();
    scene.add(group);
    for (const side of [-1, 1]) {
      const x = side * (5.0 + (row % 3) * .56);
      mesh(group, box, wood, [x, .5, -.5], [.31, 1.4, .31]);
      for (let tier = 0; tier < 3; tier++) {
        const width = 1.38 - tier * .26;
        mesh(group, cone, tier % 2 ? lighterPine : pine, [x, 1.2 + tier * .78, -.5], [width, 1.79, width]);
        mesh(group, cone, cream, [x, 1.71 + tier * .78, -.5], [width * .45, .79, width * .45]);
      }
      if (row % 2 === 0) {
        mesh(group, box, wood, [side * 4.25, .66, 1.15], [.11, 1.4, .11]);
        mesh(group, box, gold, [side * 4.25, 1.48, 1.15], [.27, .37, .27]);
      }
    }
    for (const x of [-laneWidth / 2, laneWidth / 2]) {
      mesh(group, box, line, [x, -.067, 1], [.07, .03, 2.8]);
    }
    scenery.push(group);
  }

  let cat;
  let frame = 0;
  let previous = 0;
  let time = 0;
  let distance = 0;
  let spawnAt = 0;
  let rows = 0;
  let lane = 0;
  let x = 0;
  let height = 0;
  let verticalSpeed = 0;
  let grounded = true;
  let duckUntil = 0;
  let stars = 0;
  let objects = [];
  let scoreUpdate = 0;
  let lastPickup = -10;
  let running = false;

  function resize() {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (!running && cat && width > 1 && height > 1) renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(container);

  function add(group, laneIndex, z, kind, level = 0) {
    group.position.set(laneIndex * laneWidth, 0, z);
    scene.add(group);
    objects.push({ group, kind, level });
  }

  function addStar(laneIndex, z, level = 0) {
    const token = new THREE.Group();
    mesh(token, star, gold, [0, .89 + level, 0], [.29, .29, .29]);
    add(token, laneIndex, z, 'star', level);
  }

  function addTrain(laneIndex) {
    const train = new THREE.Group();
    const length = trainHalf * 2;
    mesh(train, box, darkMetal, [0, .16, 0], [1.64, .22, length + .20]);
    mesh(train, box, trainRed, [0, .61, 0], [1.72, .78, length]);
    mesh(train, box, evergreen, [0, .41, 0], [1.76, .15, length]);
    mesh(train, box, cream, [0, roofHeight - .08, 0], [1.89, .16, length + .08]);
    for (const side of [-1, 1]) {
      for (const z of [-2.57, -.87, .87, 2.57]) {
        mesh(train, sphere, darkMetal, [side * .72, .18, z], [.16, .23, .23]);
        mesh(train, box, gold, [side * .865, .71, z], [.056, .43, .76]);
        mesh(train, box, windowLight, [side * .903, .72, z], [.027, .32, .63]);
      }
      mesh(train, box, evergreen, [side * .8, roofHeight + .01, 0], [.085, .055, length]);
      mesh(train, sphere, windowLight, [side * .57, .62, -trainHalf - .034], [.13, .13, .07]);
    }
    mesh(train, star, gold, [0, .67, trainHalf + .055], [.23, .23, .23]);
    const ramp = new THREE.Group();
    ramp.position.set(0, roofHeight / 2 - .07, trainHalf + rampLength / 2);
    ramp.rotation.x = Math.atan2(roofHeight, rampLength);
    train.add(ramp);
    const slope = Math.hypot(rampLength, roofHeight);
    mesh(ramp, box, evergreen, [0, 0, 0], [1.74, .14, slope]);
    for (let step = 0; step < 6; step++) {
      mesh(ramp, box, line, [0, .076, slope * (step / 6 - .41)], [1.48, .024, .11]);
    }
    for (const side of [-1, 1]) mesh(ramp, box, gold, [side * .77, .087, 0], [.08, .043, slope]);
    add(train, laneIndex, startZ, 'train');
    for (const offset of [1.88, -.35, -2.42]) {
      addStar(laneIndex, startZ + offset, roofHeight);
    }
  }

  function spawnRow() {
    const trainRow = rows % 4 === 0;
    const active = trainRow ? [0, -1, 1][Math.floor(rows / 4) % 3] : [-1, 1, 0, 1, -1, 0][rows % 6];
    const open = [-1, 0, 1].filter(index => index !== active);
    if (trainRow) {
      addTrain(active);
      for (const laneIndex of open) addStar(laneIndex, startZ + 1.2);
      rows++;
      return;
    }
    const type = rows % 3 === 1 ? 'arch' : 'gift';
    const obstacle = new THREE.Group();
    if (type === 'gift') {
      mesh(obstacle, box, red, [0, .4, 0], [1.31, .8, 1.02]);
      mesh(obstacle, box, gold, [0, .42, .01], [.25, .84, 1.04]);
      mesh(obstacle, box, cream, [0, .83, 0], [1.39, .15, 1.1]);
      for (const side of [-1, 1]) {
        const bow = mesh(obstacle, sphere, gold, [side * .24, .99, 0], [.27, .10, .15]);
        bow.rotation.z = side * .31;
      }
    } else {
      for (const side of [-1, 1]) mesh(obstacle, box, wood, [side * .84, .91, 0], [.13, 1.82, .21]);
      mesh(obstacle, box, lighterPine, [0, 1.32, 0], [1.8, .32, .48]);
      for (const offset of [-.56, 0, .56]) mesh(obstacle, sphere, red, [offset, 1.21, .25], [.11, .12, .09]);
    }
    add(obstacle, active, startZ, type);

    for (const laneIndex of open) addStar(laneIndex, startZ + 1.2);
    rows++;
  }

  function result() {
    return { points: stars, stars, pace: runSpeed(distance) / baseSpeed };
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frame);
  }

  function collide(reason) {
    stop();
    sparkGroup.visible = false;
    onFinish(reason, result());
    let first;
    function settle(now) {
      first ??= now;
      const progress = Math.min(1, (now - first) / 530);
      cat.settle(progress);
      renderer.render(scene, camera);
      if (progress < 1) frame = requestAnimationFrame(settle);
    }
    frame = requestAnimationFrame(settle);
  }

  function paintSparks() {
    const age = (time - lastPickup) / .53;
    sparkGroup.visible = age < 1;
    if (!sparkGroup.visible) return;
    sparkGroup.position.set(x, height + 1.06, .19);
    sparks.forEach((spark, i) => {
      const angle = i * Math.PI / 4 + age;
      const radius = .29 + age * .72;
      spark.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius + age * .33, .1 + age * .27);
      spark.rotation.z = angle * 1.6;
      spark.scale.setScalar(.066 * (1 - age));
    });
  }

  function loop(now) {
    if (!running) return;
    const rawDelta = previous ? (now - previous) / 1000 : 0;
    previous = now;
    const dt = Math.min(rawDelta, .05);
    time += dt;
    const speed = runSpeed(distance);
    distance += speed * dt;
    scoreUpdate += dt;
    if (distance >= spawnAt) {
      spawnRow();
      // Space rows farther apart as the run speeds up to keep swipes readable.
      spawnAt = distance + Math.max(21, speed * 1.43);
    }
    x = THREE.MathUtils.damp(x, lane * laneWidth, 16, dt);
    for (const object of objects) object.group.position.z += speed * dt;

    const train = objects.find(({ group, kind }) => kind === 'train'
      && Math.abs(x - group.position.x) < trainWidth && trainSurface(-group.position.z) > 0);
    const platform = train ? trainSurface(-train.group.position.z) : 0;
    const stepHeight = .30;
    if (grounded && Math.abs(platform - height) <= stepHeight) {
      height = platform;
    } else {
      grounded = false;
      const previousHeight = height;
      verticalSpeed -= 18 * dt;
      height += verticalSpeed * dt;
      if (verticalSpeed <= 0 && height <= platform && previousHeight >= platform - stepHeight) {
        height = platform;
        verticalSpeed = 0;
        grounded = true;
      }
    }
    if (train && height + stepHeight < platform) {
      collide('train');
      return;
    }
    const crouch = time < duckUntil;
    const lean = THREE.MathUtils.clamp((lane * laneWidth - x) * 1.25, -1, 1);
    cat.pose({ time, dt, speed, x, height, platform, airborne: !grounded, velocity: verticalSpeed, crouch, lean });

    scenery.forEach((object, i) => { object.position.z = -49 + ((i * 7 + distance) % 63); });

    for (const object of objects) {
      const position = object.group.position;
      const inReach = Math.abs(x - position.x) < .78 && Math.abs(position.z) < .68;
      if (object.kind === 'star') {
        object.group.rotation.y = time * 1.8;
        if (inReach && height >= object.level - .23 && height < object.level + 1.25) {
          object.removed = true;
          stars++;
          cat.collect(time);
          lastPickup = time;
          onUpdate(result());
        }
      } else if (object.kind !== 'train' && inReach && (object.kind === 'arch' ? !crouch : height < .78)) {
        collide(object.kind);
        return;
      }
      if (position.z > (object.kind === 'train' ? 13 : 8)) object.removed = true;
      if (object.removed) scene.remove(object.group);
    }
    objects = objects.filter(object => !object.removed);
    paintSparks();

    if (scoreUpdate >= .20) {
      scoreUpdate = 0;
      onUpdate(result());
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  }

  return {
    get running() { return running; },
    start(index) {
      stop();
      for (const object of objects) scene.remove(object.group);
      if (cat) {
        scene.remove(cat.root);
        cat.dispose();
      }
      cat = createCat(index, cream, gold);
      scene.add(cat.root);
      previous = time = distance = spawnAt = rows = lane = x = duckUntil = stars = scoreUpdate = height = verticalSpeed = 0;
      grounded = true;
      lastPickup = -10;
      sparkGroup.visible = false;
      objects = [];
      running = true;
      resize();
      frame = requestAnimationFrame(loop);
    },
    move(action) {
      if (!running) return;
      if (action === 'left') lane = Math.max(-1, lane - 1);
      if (action === 'right') lane = Math.min(1, lane + 1);
      if (action === 'jump' && grounded) {
        duckUntil = 0;
        grounded = false;
        verticalSpeed = 7.4;
      }
      if (action === 'duck') duckUntil = time + 1.04;
    },
    stop,
    result
  };
}
