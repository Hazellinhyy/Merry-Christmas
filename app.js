import { createMusic } from './music.js';
import { createCatGreeting } from './cats.js';
import { createRunner } from './runner.js';

const get = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 650px)').matches;
const stage = get('stage');
const snow = get('snowfall');
const letter = get('letter');
const live = get('status');
const cats = createCatGreeting(reduced);
let lightsOn = false;
let tree;

function sprinkle(container, count, snowfall) {
  const pieces = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i');
    const size = 1 + Math.random() * (snowfall ? 2.8 : 1.9);
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.width = piece.style.height = `${size}px`;
    piece.style.opacity = String(0.22 + Math.random() * 0.55);
    const top = `${Math.random() * 100}%`;
    if (snowfall) {
      piece.style.setProperty('--top', top);
      piece.style.setProperty('--duration', `${14 + Math.random() * 16}s`);
      piece.style.setProperty('--delay', `${-Math.random() * 30}s`);
      piece.style.setProperty('--drift', `${20 - Math.random() * 75}px`);
    } else {
      piece.style.top = top;
    }
    pieces.append(piece);
  }
  container.append(pieces);
}
sprinkle(document.querySelector('.sky'), compact ? 55 : 105, false);
sprinkle(snow, compact ? 25 : 43, true);

const poster = document.querySelector('.tree-poster');
const litPoster = document.querySelector('.tree-poster-lit');
const catImage = get('cats-button').querySelector('img');
const loadingMessage = get('stage-loading');

function imageReady(image) {
  const loaded = image.complete ? Promise.resolve(Boolean(image.naturalWidth)) : new Promise(resolve => {
    image.addEventListener('load', () => resolve(true), { once: true });
    image.addEventListener('error', () => resolve(false), { once: true });
  });
  return loaded.then(async ok => {
    if (ok && image.decode) {
      try { await image.decode(); } catch { return Boolean(image.naturalWidth); }
    }
    return ok;
  });
}

async function loadSceneImage(image) {
  if (await imageReady(image)) return true;
  image.src = image.dataset.fallback;
  return imageReady(image);
}

let catsReady = false;
let posterReady = false;
let rendererReady = false;
let catsFinished = false;
let posterFinished = false;
let rendererFinished = false;

function revealScene() {
  const treeReady = posterReady || rendererReady;
  const treeFailed = posterFinished && rendererFinished && !treeReady;
  if (!catsFinished || (!treeReady && !treeFailed)) return;
  get('cats-scene').hidden = !catsReady;
  stage.classList.remove('is-loading');
  stage.setAttribute('aria-busy', 'false');
  loadingMessage.hidden = catsReady && treeReady;
  if (!loadingMessage.hidden) {
    loadingMessage.textContent = treeFailed ? '圣诞树暂时未载入' : '小猫暂时未载入';
  }
}

loadSceneImage(litPoster).then(ready => { litPoster.hidden = !ready; });

loadSceneImage(catImage).then(ready => {
  catsReady = ready;
  catsFinished = true;
  revealScene();
});
loadSceneImage(poster).then(ready => {
  posterReady = ready;
  posterFinished = true;
  poster.hidden = !ready;
  revealScene();
});

function setLights(enabled) {
  lightsOn = enabled;
  tree?.setLights(enabled ? 'warm' : 'off');
  stage.classList.toggle('lights-off', !enabled);
}

function setSnow(enabled) {
  snow.hidden = !enabled;
}

const music = createMusic();
if (navigator.getAutoplayPolicy?.('audiocontext') === 'allowed') music.start();
function startMusic(event) {
  if (event.isTrusted) music.start();
}
document.addEventListener('click', startMusic, { capture: true });
document.addEventListener('keydown', startMusic, { capture: true });

get('wish').addEventListener('click', () => letter.showModal());

function changeZoom(step) {
  const zoom = tree?.zoomBy(step);
  if (zoom !== undefined) live.textContent = `圣诞树缩放 ${Math.round(zoom * 100)}%`;
}
get('zoom-in').addEventListener('click', () => changeZoom(0.12));
get('zoom-out').addEventListener('click', () => changeZoom(-0.12));

const magicAction = get('magic-action');
const magicMessage = get('magic-message');
const magicTitle = get('magic-message-title');
const magicWish = get('magic-message-wish');
const duration = 9.6;
let magicFrame = 0;
let magicStart = 0;
let magicValues = null;

function makeMotes() {
  const motes = document.createDocumentFragment();
  const count = compact ? 13 : 26;
  for (let i = 0; i < count; i++) {
    const mote = document.createElement('i');
    const angle = i * 2.39996;
    const radius = 20 + i % 6 * 6;
    mote.style.setProperty('--mote-x', `${50 + Math.cos(angle) * radius}%`);
    mote.style.setProperty('--mote-y', `${50 + Math.sin(angle) * radius}%`);
    mote.style.setProperty('--size', `${i % 4 === 0 ? 4 : 2}px`);
    mote.style.setProperty('--delay', `${-i * .36}s`);
    motes.append(mote);
  }
  get('magic-motes').append(motes);
}
makeMotes();

function ramp(time, start, end) {
  const x = Math.min(Math.max((time - start) / (end - start), 0), 1);
  return x * x * (3 - 2 * x);
}

function paintMagic(lights, stars, gifts, ring) {
  magicValues = [lights, stars, gifts];
  tree?.setMagic(magicValues);
  stage.style.setProperty('--magic-light', lights);
  stage.style.setProperty('--magic-gifts', gifts);
  stage.style.setProperty('--magic-ring', ring);
}

function endMagic(completed) {
  cancelAnimationFrame(magicFrame);
  magicFrame = 0;
  magicValues = null;
  tree?.setMagic(null);
  for (const property of ['--magic-light', '--magic-gifts', '--magic-ring']) {
    stage.style.removeProperty(property);
  }
  stage.dataset.magic = completed ? 'complete' : 'idle';
  magicAction.textContent = completed ? '重播圣诞魔法' : '开启圣诞魔法';
  magicMessage.hidden = !completed;
  magicWish.hidden = !completed;
  if (completed && snow.hidden) setSnow(true);
  if (completed) magicTitle.textContent = 'Merry Christmas！';
}

const magicCaptions = {
  winter: '小猫们在等一场雪。',
  gathering: '一点点金光，正在聚集……',
  lighting: '叮铃，圣诞树亮起来了！',
  celebration: '六只小猫送来了祝福。'
};

function advanceMagic(now) {
  const time = Math.max(0, (now - magicStart) / 1000);
  if (time >= duration) {
    endMagic(true);
    return;
  }
  const phase = time < 1.55 ? 'winter' : time < 4.25 ? 'gathering'
    : time < 7.45 ? 'lighting' : 'celebration';
  if (stage.dataset.magic !== phase) {
    stage.dataset.magic = phase;
    magicTitle.textContent = magicCaptions[phase];
    if (phase === 'lighting') setSnow(true);
    if (phase === 'celebration') {
      if (snow.hidden) setSnow(true);
      cats.celebrate();
    }
  }
  paintMagic(ramp(time, 2.35, 6.65), ramp(time, 4.35, 6.9),
    ramp(time, 5.25, 7.4), ramp(time, 1.55, 3.05) * (1 - ramp(time, 5.85, 8.3)));
  magicFrame = requestAnimationFrame(advanceMagic);
}

function startMagic() {
  cancelAnimationFrame(magicFrame);
  stage.dataset.magic = 'winter';
  magicAction.textContent = '重播圣诞魔法';
  magicTitle.textContent = magicCaptions.winter;
  magicMessage.hidden = false;
  magicWish.hidden = true;
  cats.reset();
  setLights(true);
  setSnow(false);
  paintMagic(0, 0, 0, 0);
  magicStart = performance.now();
  magicFrame = requestAnimationFrame(advanceMagic);
}
get('magic-launch').addEventListener('click', startMagic);
createRunner(startMagic, active => tree?.setPaused(active));

function setSceneUnavailable(unavailable) {
  rendererReady = !unavailable;
  rendererFinished = true;
  stage.classList.toggle('is-live', !unavailable);
  revealScene();
}

try {
  const { createTree } = await import('./tree.js');
  tree = createTree(get('tree-view'), {
    onUnavailable: setSceneUnavailable,
    reduced
  });
  setLights(lightsOn);
  tree.setMagic(magicValues);
  setSceneUnavailable(false);
} catch {
  setSceneUnavailable(true);
}
