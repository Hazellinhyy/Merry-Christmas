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
const furColors = ['#35393d', '#eda44c', '#f2ede7', '#ef9a43', '#e8b780', '#eaa052'];
const markingColors = ['#faf1db', '#ba6b30', '#d0c8c1', '#3b3635', '#c98848', '#464040'];
const material = color => new THREE.MeshStandardMaterial({ color, roughness: .84 });

function mesh(parent, geometry, mat, position, scale) {
  const object = new THREE.Mesh(geometry, mat);
  object.position.set(...position);
  object.scale.set(...scale);
  parent.add(object);
  return object;
}

function createCat(index, red, cream, gold) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const main = material(furColors[index]);
  const marking = material(markingColors[index]);
  const pink = material('#e69a9d');
  const pupil = material('#312324');
  const ellipsoid = (position, scale, mat = main, parent = body) => mesh(parent, sphere, mat, position, scale);
  ellipsoid([0, .78, .1], [.47, .49, .7]);
  ellipsoid([0, .73, .64], [.35, .38, .21], marking);
  const head = new THREE.Group();
  head.position.set(0, 1.15, -.48);
  body.add(head);
  ellipsoid([0, 0, 0], [.56, .48, .45], main, head);
  ellipsoid([0, -.18, -.31], [.37, .23, .19], cream, head);

  for (const side of [-1, 1]) {
    ellipsoid([side * .23, .01, -.396], [.11, .14, .065], pupil, head);
    ellipsoid([side * .25, .06, -.45], [.032, .035, .022], cream, head);
    const ear = mesh(head, cone, main, [side * .39, .395, .03], [.2, .45, .17]);
    ear.rotation.z = -side * .21;
    const inner = mesh(head, cone, pink, [side * .395, .4, -.10], [.115, .29, .06]);
    inner.rotation.z = ear.rotation.z;
  }
  ellipsoid([0, -.15, -.472], [.072, .046, .04], pink, head);

  const legs = [];
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * .29, .68, end * .42);
      body.add(leg);
      ellipsoid([0, -.24, -.015], [.148, .29, .15], main, leg);
      ellipsoid([0, -.46, -.055], [.16, .13, .2], index === 2 ? main : cream, leg);
      legs.push({ leg, phase: side * end });
    }
  }

  const tail = new THREE.Group();
  tail.position.set(0, .86, .65);
  body.add(tail);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(.12, .19, .34),
    new THREE.Vector3(.29, .44, .52), new THREE.Vector3(.21, .69, .55)
  ]);
  mesh(tail, new THREE.TubeGeometry(curve, 10, .105, 8, false), index === 3 || index === 5 ? marking : main, [0, 0, 0], [1, 1, 1]);
  ellipsoid([.21, .69, .55], [.105, .105, .105], marking, tail);

  ellipsoid([0, .89, -.33], [.51, .15, .48], red);
  const scarf = mesh(body, box, red, [.22, .78, .23], [.2, .09, .71]);
  scarf.rotation.y = -.27;
  ellipsoid([.42, .87, -.27], [.1, .1, .1], gold);

  const hat = new THREE.Group();
  hat.position.set(-.20, .38, .12);
  hat.rotation.z = .32;
  head.add(hat);
  ellipsoid([0, 0, 0], [.31, .095, .3], cream, hat);
  mesh(hat, cone, red, [0, .205, 0], [.275, .48, .25]).rotation.z = .23;
  ellipsoid([-.077, .456, 0], [.1, .1, .1], cream, hat);

  if (index !== 2) {
    for (let stripe = 0; stripe < 3; stripe++) {
      ellipsoid([index === 3 ? .25 : 0, 1.15, .10 + stripe * .15],
        [index % 3 === 0 ? .30 : .21, .055, .095], marking);
    }
  }

  return {
    root, materials: [main, marking, pink, pupil], tailGeometry: tail.children[0].geometry,
    pose(time, x, height, crouch) {
      const stride = time * 16;
      root.position.set(x, height, 0);
      body.position.y = crouch ? -.06 : Math.abs(Math.sin(stride)) * .06;
      body.scale.y = crouch ? .51 : 1;
      body.rotation.z = Math.sin(stride) * .032;
      head.rotation.x = crouch ? -.17 : .07 * Math.sin(stride);
      tail.rotation.y = Math.sin(stride * .51) * .35;
      for (const { leg, phase } of legs) {
        leg.rotation.x = height > .12 ? .38 * phase : Math.sin(stride) * phase * (crouch ? .37 : .75);
      }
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
  camera.position.set(.32, 4.15, 7.6);
  camera.lookAt(0, .93, -8);
  scene.add(new THREE.HemisphereLight('#f9fbef', '#61513f', 2.05));
  const key = new THREE.DirectionalLight('#ffe1b7', 2);
  key.position.set(-4, 6, 3);
  scene.add(key);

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
      stop();
      onFinish('train', result());
      return;
    }
    const crouch = time < duckUntil;
    cat.pose(time, x, height, crouch);

    scenery.forEach((object, i) => { object.position.z = -49 + ((i * 7 + distance) % 63); });

    for (const object of objects) {
      const position = object.group.position;
      const inReach = Math.abs(x - position.x) < .78 && Math.abs(position.z) < .68;
      if (object.kind === 'star') {
        object.group.rotation.y = time * 1.8;
        if (inReach && height >= object.level - .23 && height < object.level + 1.25) {
          object.removed = true;
          stars++;
          onUpdate(result());
        }
      } else if (object.kind !== 'train' && inReach && (object.kind === 'arch' ? !crouch : height < .78)) {
        stop();
        onFinish(object.kind, result());
        return;
      }
      if (position.z > (object.kind === 'train' ? 13 : 8)) object.removed = true;
      if (object.removed) scene.remove(object.group);
    }
    objects = objects.filter(object => !object.removed);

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
        cat.materials.forEach(mat => mat.dispose());
        cat.tailGeometry.dispose();
      }
      cat = createCat(index, red, cream, gold);
      scene.add(cat.root);
      previous = time = distance = spawnAt = rows = lane = x = duckUntil = stars = scoreUpdate = height = verticalSpeed = 0;
      grounded = true;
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
