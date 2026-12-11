const names = ['奶牛猫', '小橘猫', '小白猫', '三花猫', '金渐层', '小小三花'];
const target = 6;
const playerX = 20;
const speed = 38;

export function createRunner(onMagic) {
  const get = id => document.getElementById(id);
  const dialog = get('runner');
  const choices = get('runner-cats');
  const course = get('runner-course');
  const items = get('runner-items');
  const player = get('runner-player');
  const score = get('runner-score');
  const status = get('runner-status');
  const start = get('runner-start');
  const jumpButton = get('runner-jump');
  const magic = get('runner-magic');
  const instructions = get('runner-instructions');
  let selected = 0;
  let collected = 0;
  let frame = 0;
  let previous = 0;
  let groundTime = 0;
  let jumpAge = null;
  let nextSpawn = 0;
  let hazards = [];
  let running = false;

  names.forEach((name, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'runner-cat';
    input.checked = index === selected;
    input.addEventListener('change', () => {
      selected = index;
      player.style.setProperty('--face', `${index * 20}%`);
    });
    const face = document.createElement('span');
    face.className = 'runner-face';
    face.style.setProperty('--face', `${index * 20}%`);
    face.setAttribute('aria-hidden', 'true');
    label.append(input, face, name);
    choices.append(label);
  });

  function stop() {
    running = false;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function choose() {
    stop();
    choices.hidden = false;
    course.hidden = true;
    jumpButton.hidden = true;
    magic.hidden = true;
    status.hidden = true;
    start.hidden = false;
    start.textContent = '开始跑酷';
    instructions.textContent = '选一只小猫，跳过礼物盒，收集 6 颗星星。';
  }

  function spawn() {
    const obstacle = document.createElement('span');
    const star = document.createElement('span');
    obstacle.className = 'runner-obstacle';
    star.className = 'runner-star';
    star.textContent = '★';
    items.append(obstacle, star);
    hazards.push({ x: 108, obstacle, star, passed: false });
  }

  function finish(won) {
    stop();
    jumpButton.hidden = true;
    start.hidden = won;
    magic.hidden = !won;
    start.textContent = '再跑一次';
    status.hidden = false;
    status.textContent = won ? '集齐 6 颗星星啦！' : '碰到礼物盒啦。再试一次，在礼物到达小猫前跳跃。';
    (won ? magic : start).focus();
  }

  function tick(now) {
    if (!running) return;
    const elapsed = previous ? Math.min((now - previous) / 1000, 0.035) : 0;
    previous = now;
    groundTime += elapsed;
    if (groundTime >= nextSpawn) {
      spawn();
      nextSpawn = groundTime + 1.48;
    }

    let height = 0;
    if (jumpAge !== null) {
      jumpAge += elapsed;
      if (jumpAge < .76) height = Math.sin(jumpAge / .76 * Math.PI) * 35;
      else jumpAge = null;
    }
    player.style.setProperty('--lift', height.toFixed(1));

    for (const hazard of hazards) {
      hazard.x -= speed * elapsed;
      hazard.obstacle.style.left = `${hazard.x}%`;
      hazard.star.style.left = `${hazard.x + 2}%`;
      const distance = hazard.x - playerX;
      if (Math.abs(distance + 2) < 8 && height > 10 && !hazard.star.hidden) {
        hazard.star.hidden = true;
        score.textContent = `★ ${++collected} / ${target}`;
        if (collected === target) {
          finish(true);
          return;
        }
      }
      if (Math.abs(distance) < 2.5 && height < 10) {
        finish(false);
        return;
      }
      if (distance < -30) {
        hazard.obstacle.remove();
        hazard.star.remove();
        hazard.passed = true;
      }
    }
    hazards = hazards.filter(hazard => !hazard.passed);
    frame = requestAnimationFrame(tick);
  }

  function play() {
    stop();
    collected = 0;
    previous = 0;
    groundTime = 0;
    nextSpawn = 0;
    jumpAge = null;
    hazards = [];
    items.replaceChildren();
    score.textContent = `★ 0 / ${target}`;
    choices.hidden = true;
    course.hidden = false;
    status.hidden = true;
    start.hidden = true;
    magic.hidden = true;
    jumpButton.hidden = false;
    player.style.setProperty('--face', `${selected * 20}%`);
    player.style.setProperty('--lift', '0');
    instructions.textContent = '点击跑道或按空格跳跃。';
    jumpButton.focus();
    running = true;
    frame = requestAnimationFrame(tick);
  }

  function jump() {
    if (running && jumpAge === null) jumpAge = 0;
  }

  get('runner-open').addEventListener('click', () => {
    choose();
    dialog.showModal();
  });
  dialog.addEventListener('close', stop);
  start.addEventListener('click', play);
  jumpButton.addEventListener('click', jump);
  course.addEventListener('pointerdown', jump);
  dialog.addEventListener('keydown', event => {
    if (!running || !['Space', 'ArrowUp', 'KeyW'].includes(event.code)) return;
    event.preventDefault();
    if (!event.repeat) jump();
  });
  magic.addEventListener('click', () => {
    dialog.close();
    onMagic();
  });
}
