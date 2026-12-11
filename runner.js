const names = ['糖糖', '圆圆', '墩墩', '安安', '康康', '欢欢'];
const storageKey = 'christmas-kitten-runner';
const scoring = 'stars-v1';
const controls = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'jump', ArrowUp: 'jump', Space: 'jump', KeyS: 'duck', ArrowDown: 'duck'
};

function readProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.ranks)) {
      return {
        nickname: typeof saved.nickname === 'string' ? saved.nickname.slice(0, 16) : '',
        ranks: saved.scoring === scoring ? saved.ranks.filter(row => Number.isFinite(row?.score) && typeof row.name === 'string').slice(0, 5) : []
      };
    }
  } catch { /* A blocked or invalid storage entry never prevents play. */ }
  return { nickname: '', ranks: [] };
}

export function createRunner(onMagic, onVisibility) {
  const get = id => document.getElementById(id);
  const dialog = get('runner');
  const setup = get('runner-setup');
  const course = get('runner-course');
  const directions = get('runner-directions');
  const nickname = get('runner-nickname');
  const score = get('runner-score');
  const starCount = get('runner-stars');
  const speed = get('runner-speed');
  const status = get('runner-status');
  const start = get('runner-start');
  const magic = get('runner-magic');
  const instructions = get('runner-instructions');
  const ranking = get('runner-ranking');
  const leaderboard = get('runner-ranks');
  const profile = readProfile();
  nickname.value = profile.nickname;
  let selected = 0;
  let world;
  let worldImport;
  let swipe;
  let currentRun = null;
  let session = 0;

  names.forEach((name, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'runner-cat';
    input.checked = index === selected;
    input.addEventListener('change', () => { selected = index; });
    const face = document.createElement('span');
    face.className = 'runner-face';
    face.style.setProperty('--face', `${index * 20}%`);
    face.setAttribute('aria-hidden', 'true');
    label.append(input, face, name);
    get('runner-cats').append(label);
  });

  function saveProfile() {
    try { localStorage.setItem(storageKey, JSON.stringify({ ...profile, scoring })); } catch { /* In-memory scores still work. */ }
  }

  function renderRanking() {
    get('runner-empty').hidden = Boolean(profile.ranks.length);
    leaderboard.replaceChildren(...profile.ranks.map(row => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      const points = document.createElement('strong');
      name.textContent = `${row.name} · ${names[row.cat] || '小猫'}`;
      points.textContent = `${row.score} 分`;
      item.append(name, points);
      return item;
    }));
  }

  function update({ points, stars, pace }) {
    if (!currentRun) return;
    Object.assign(currentRun, { points, stars });
    score.textContent = `${points} 分`;
    starCount.textContent = stars < 6 ? `★ ${stars} / 6` : '魔法已解锁';
    speed.textContent = `${pace.toFixed(2)}×`;
    if (stars >= 6 && magic.hidden) {
      magic.hidden = false;
      status.textContent = '已集齐 6 颗星，可以继续跑或开启圣诞魔法。';
      status.hidden = false;
    }
  }

  function record() {
    if (!currentRun || currentRun.recorded || !currentRun.points) return;
    currentRun.recorded = true;
    const { name, cat, points } = currentRun;
    profile.ranks = [...profile.ranks, { name, cat, score: points }]
      .sort((a, b) => b.score - a.score).slice(0, 5);
    saveProfile();
    renderRanking();
  }

  function finish(reason, result) {
    update(result);
    record();
    swipe = null;
    directions.hidden = true;
    ranking.hidden = false;
    ranking.open = true;
    start.hidden = false;
    start.textContent = '再跑一次';
    status.hidden = false;
    const hints = {
      arch: '碰到花环了，下次试试下蹲。',
      train: '碰到车厢侧面了。提前换到坡道所在的跑道，就能跑上车顶。',
      gift: '碰到礼物盒了，下次试试跳跃或换道。'
    };
    status.textContent = `${hints[reason]} 本次 ${result.points} 分。`;
    start.focus({ preventScroll: true });
  }

  function choose() {
    setup.hidden = false;
    course.hidden = true;
    directions.hidden = true;
    status.hidden = true;
    magic.hidden = true;
    ranking.hidden = false;
    start.hidden = false;
    start.disabled = false;
    start.textContent = '开始跑酷';
    instructions.textContent = '选一只小猫，沿坡道跑上圣诞列车。每颗星星计 1 分。';
    renderRanking();
  }

  async function play() {
    const request = ++session;
    profile.nickname = nickname.value.trim();
    saveProfile();
    start.disabled = true;
    start.textContent = '布置跑道…';
    try {
      worldImport ??= import('./runner-world.js').catch(error => {
        worldImport = undefined;
        throw error;
      });
      const { createRunnerWorld } = await worldImport;
      if (request !== session || !dialog.open) return;
      course.hidden = false;
      world ??= createRunnerWorld(get('runner-view'), { onUpdate: update, onFinish: finish });
      currentRun = { points: 0, stars: 0, name: profile.nickname || '小猫旅人', cat: selected };
      setup.hidden = true;
      directions.hidden = false;
      status.hidden = true;
      magic.hidden = true;
      ranking.hidden = true;
      start.hidden = true;
      instructions.textContent = '四向滑动，或 W 跳、S 蹲、A/D 换道。列车可沿坡道登顶。';
      score.textContent = '0 分';
      starCount.textContent = '★ 0 / 6';
      speed.textContent = '1.00×';
      course.focus({ preventScroll: true });
      world.start(selected);
    } catch {
      if (request !== session) return;
      course.hidden = true;
      start.hidden = false;
      status.hidden = false;
      status.textContent = '暂时无法加载 3D 跑道，请重试。';
      start.textContent = '重试';
    } finally {
      if (request === session) start.disabled = false;
    }
  }

  get('runner-open').addEventListener('click', () => {
    choose();
    dialog.showModal();
    onVisibility(true);
  });
  dialog.addEventListener('close', () => {
    session++;
    swipe = null;
    if (world?.running) update(world.result());
    record();
    currentRun = null;
    world?.stop();
    onVisibility(false);
  });
  start.addEventListener('click', play);
  directions.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.move;
    if (action) world?.move(action);
  });
  course.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !world?.running) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    course.setPointerCapture(event.pointerId);
  });
  course.addEventListener('pointermove', event => {
    if (!swipe || swipe.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 21) return;
    const action = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'jump' : 'duck');
    swipe = null;
    world.move(action);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    course.addEventListener(event, () => { swipe = null; });
  }
  dialog.addEventListener('keydown', event => {
    const action = controls[event.code];
    if (!world?.running || !action) return;
    event.preventDefault();
    if (!event.repeat || action === 'duck') world.move(action);
  });
  magic.addEventListener('click', () => {
    if (world?.running) update(world.result());
    record();
    dialog.close();
    onMagic();
  });
}
