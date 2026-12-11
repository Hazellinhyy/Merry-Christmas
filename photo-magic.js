const WIDTH = 1536;
const HEIGHT = 1024;
const WAND = [1207, 554];
const GLOBE = [995, 276];
const TAU = 2 * Math.PI;
const DURATION = 10;
const still = '平凡的冬日，也藏着一场魔法……';
const clamp = value => Math.min(Math.max(value, 0), 1);
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

// Coordinates use the uncropped 1536 × 1024 originals. The second subpath adds
// the wand, including its narrow tip. The protected patch is sampled only from photo 1.
const SUBJECT = [
  'M474 1025 C473 999 478 967 493 938 L513 881',
  'C519 851 529 815 526 795 L506 816 L520 776 L508 786',
  'C520 755 539 729 552 708 C527 694 500 687 498 671',
  'C514 681 535 684 545 670 L517 661 L544 663',
  'C549 637 565 609 582 586 L572 587 L594 555',
  'C610 524 615 500 630 474 C626 449 629 426 633 416',
  'C635 402 657 390 677 389 C690 390 698 401 707 401',
  'C731 395 759 397 779 406 L796 410',
  'C816 402 840 408 845 424 C851 445 843 469 830 482',
  'C836 534 849 566 869 591 L857 583',
  'C869 606 888 625 893 649 L876 630',
  'C884 651 892 667 902 683 C894 684 890 693 900 708',
  'C912 722 920 735 925 749 C939 775 938 809 945 844',
  'C949 869 950 892 960 910 Q975 926 1004 916 L1015 901 L1022 899',
  'C1030 877 1043 867 1060 855 C1072 847 1073 836 1084 829',
  'C1091 826 1099 828 1106 831 C1116 834 1114 846 1102 851',
  'Q1115 857 1103 875 Q1116 882 1106 899 Q1123 902 1111 917',
  'L1087 929 C1070 941 1076 954 1051 963 C1001 988 978 1005 915 990',
  'L922 1025 Z',
  'M1071 893 L1082 862 L1201 552 Q1204 545 1210 549',
  'Q1215 553 1210 561 L1094 862 L1080 895 Z'
].join(' ');

function buffer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  return context;
}

function loadImage(url) {
  const image = new Image();
  return new Promise((resolve, reject) => {
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

function ellipse(x, y, cx, cy, rx, ry) {
  return Math.hypot((x - cx) / rx, (y - cy) / ry);
}

// Outside these zones a broad wave finishes the environment. Inside each zone
// a faster reveal starts at its own center and travels out with feathered edges.
const regions = [
  // Hat, the three sections of garland, bow, then the two banks of trees.
  [1030, 71, 200, 137, 4.50, 0.43],
  [565, 455, 142, 98, 4.94, 0.64],
  [891, 442, 160, 74, 5.10, 0.47],
  [1121, 351, 89, 95, 4.86, 0.52],
  [1040, 408, 147, 127, 5.46, 0.28],
  [270, 563, 133, 194, 5.73, 0.46],
  [421, 575, 92, 122, 6.05, 0.37],
  [1286, 567, 121, 223, 5.71, 0.43],
  [740, 929, 1000, 287, 6.39, 0.50]
];

function revealMap(width, height) {
  const arrival = new Float32Array(width * height);
  for (let row = 0; row < height; row++) {
    const y = row * HEIGHT / height;
    for (let col = 0; col < width; col++) {
      const x = col * WIDTH / width;
      // The open sky cools first. The surrounding buildings and ground finish last.
      let time = 6.29 + 0.82 * clamp(ellipse(x, y, ...GLOBE, 820, 670));
      time += (4.03 + 0.29 * x / WIDTH - time) * (1 - smooth((y - 100) / 245));
      for (const [cx, cy, rx, ry, start, spread] of regions) {
        const distance = ellipse(x, y, cx, cy, rx, ry);
        if (distance >= 1.22) continue;
        const influence = 1 - smooth((distance - 0.72) / 0.5);
        time += (start + distance * spread - time) * influence;
      }
      time += 0.08 * Math.sin(x * 0.043 + Math.sin(y * 0.061)) * Math.sin(y * 0.039);
      arrival[row * width + col] = Math.max(4, time);
    }
  }
  return arrival;
}

function createCompositor(canvas, original, festive, compact) {
  const width = compact ? 768 : WIDTH;
  const height = width * HEIGHT / WIDTH;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D unavailable');
  const foreground = buffer(width, height);
  const reveal = buffer(width, height);
  const mask = buffer(compact ? 192 : 288, compact ? 128 : 192);
  const times = revealMap(mask.canvas.width, mask.canvas.height);
  const maskFrame = mask.createImageData(mask.canvas.width, mask.canvas.height);

  const shape = new Path2D(SUBJECT);
  foreground.save();
  foreground.scale(width / WIDTH, height / HEIGHT);
  foreground.fillStyle = '#000';
  foreground.shadowColor = '#000';
  foreground.shadowBlur = 2.5 * width / WIDTH;
  foreground.fill(shape);
  foreground.restore();
  foreground.globalCompositeOperation = 'source-in';
  foreground.drawImage(original, 0, 0, width, height);

  return {
    ctx,
    width,
    height,
    paint(time) {
      if (time >= 8) {
        ctx.drawImage(festive, 0, 0, width, height);
      } else {
        ctx.drawImage(original, 0, 0, width, height);
        if (time < 4) return;
        for (let i = 0; i < times.length; i++) {
          maskFrame.data[i * 4 + 3] = Math.round(smooth((time - times[i]) / 0.74) * 255);
        }
        mask.putImageData(maskFrame, 0, 0);
        reveal.globalCompositeOperation = 'copy';
        reveal.drawImage(festive, 0, 0, width, height);
        reveal.globalCompositeOperation = 'destination-in';
        reveal.drawImage(mask.canvas, 0, 0, width, height);
        ctx.drawImage(reveal.canvas, 0, 0);
      }
    },
    protectSubject() {
      ctx.drawImage(foreground.canvas, 0, 0);
    }
  };
}

function createParticles(count, seed) {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: random(), y: random(), phase: random() * TAU,
    pace: 0.45 + random() * 0.8, size: 0.7 + random() * 2.3
  }));
}

function createAtmosphere(compact) {
  const gold = createParticles(compact ? 40 : 85, 2612);
  const snow = createParticles(compact ? 29 : 64, 1925);
  const halo = buffer(64, 64);
  const gradient = halo.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#fffbe3');
  gradient.addColorStop(0.24, '#ffdf93cc');
  gradient.addColorStop(1, '#ffc36800');
  halo.fillStyle = gradient;
  halo.fillRect(0, 0, 64, 64);

  function light(ctx, x, y, radius) {
    ctx.drawImage(halo.canvas, x - radius, y - radius, radius * 2, radius * 2);
  }

  function ring(ctx, x, y, time, intensity) {
    const spread = smooth((time - 2.12) / 5.06);
    const radius = 19 + spread * 1100;
    const turn = (time - 2) * 0.77;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.19 + 0.17 * Math.sin(turn));
    ctx.scale(1, 0.62 + 0.18 * spread);
    ctx.lineCap = 'round';
    for (const [offset, start, length, weight] of [[0, turn, 4.9, 2], [12, turn + 3.2, 3.05, 0.9], [-7, turn + 1.2, 2.35, 0.7]]) {
      ctx.globalAlpha = intensity * weight * 0.37;
      ctx.strokeStyle = '#ffe4a7';
      ctx.lineWidth = weight * 2;
      ctx.shadowColor = '#ffad50';
      ctx.shadowBlur = 13;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, radius + offset), start, start + length);
      ctx.stroke();
    }
    ctx.restore();
  }

  return (ctx, time, snowy, reduced) => {
    const focus = smooth((time - 2) / 2.35);
    const x = WAND[0] + (GLOBE[0] - WAND[0]) * focus;
    const y = WAND[1] + (GLOBE[1] - WAND[1]) * focus;
    const energy = smooth((time - 2) / 0.8) * (1 - smooth((time - 7.2) / 2.8));
    if (!reduced && energy > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = energy * 0.68;
      light(ctx, x, y, 28 + 36 * focus);
      ring(ctx, x, y, time, energy * (1 - smooth((time - 6.7) / 1.1)));

      const spread = smooth((time - 2.3) / 5.7);
      const drift = Math.max(0, time - 7) * 29;
      gold.forEach((spark, i) => {
        const angle = spark.phase + time * (0.2 + spark.pace * 0.27);
        const orbit = (19 + spread * (200 + spark.x * 825) + drift) * (0.38 + spark.y * 0.62);
        const near = i % 5 === 0;
        const sx = near ? 735 + Math.cos(angle) * (152 + spark.x * 120) : x + Math.cos(angle) * orbit;
        const sy = near ? 568 + Math.sin(angle) * (119 + spark.y * 150) : y + Math.sin(angle) * orbit * 0.71;
        ctx.globalAlpha = energy * (0.25 + 0.68 * (0.5 + 0.5 * Math.sin(angle * 2.3)));
        light(ctx, sx, sy, 3 + spark.size * 4.1);
        if (i % 8 === 0) {
          ctx.strokeStyle = '#fff1c4';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(sx - 4, sy);
          ctx.lineTo(sx + 4, sy);
          ctx.moveTo(sx, sy - 5);
          ctx.lineTo(sx, sy + 5);
          ctx.stroke();
        }
      });

      // The golden wash peaks as the ground lights and decorations finish.
      ctx.globalAlpha = 0.26 * smooth((time - 5.9) / 1.1) * (1 - smooth((time - 7.3) / 0.7));
      light(ctx, 364, 561, 395);
      light(ctx, 1258, 560, 380);
      ctx.globalCompositeOperation = 'source-over';
    }

    if (snowy && !reduced && time > 5.7) {
      ctx.fillStyle = '#fff8ee';
      for (const flake of snow) {
        const sy = ((flake.y * (HEIGHT + 22) + time * (36 + flake.pace * 36)) % (HEIGHT + 22)) - 11;
        const sx = flake.x * WIDTH + 24 * Math.sin(flake.phase + time * 0.63);
        ctx.globalAlpha = smooth((time - 5.7 - flake.y) / 1.35) * (0.28 + flake.size * 0.15);
        ctx.beginPath();
        ctx.arc(sx, sy, flake.size, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };
}

const captions = {
  idle: still,
  ordinary: still,
  charging: '正在施展圣诞魔法……',
  transforming: '正在施展圣诞魔法……',
  finished: '叮！圣诞魔法已完成！✨',
  error: '魔法相片暂时无法加载，可以再试一次。'
};

export function createPhotoMagic(reduced) {
  const section = document.getElementById('magic-memory');
  const original = document.getElementById('magic-original');
  const canvas = document.getElementById('magic-canvas');
  const guests = document.getElementById('magic-guests');
  const caption = document.getElementById('magic-caption');
  const signoff = document.getElementById('magic-signoff');
  const progress = document.getElementById('magic-progress');
  const play = document.getElementById('magic-play');
  const compact = matchMedia('(max-width: 650px)').matches;
  let paintAtmosphere;
  let compositor;
  let loading;
  let generation = 0;
  let frame = 0;
  let start = 0;
  let previous = -Infinity;
  let snowy = true;
  let visible = false;

  function updatePhase(phase) {
    if (section.dataset.phase === phase) return;
    section.dataset.phase = phase;
    if (caption.textContent !== captions[phase]) caption.textContent = captions[phase];
    signoff.hidden = phase !== 'finished';
    play.textContent = phase === 'idle' || phase === 'error' ? '✧ 播放照片魔法' : '↻ 重播照片魔法';
  }

  function prepare() {
    if (!loading) {
      loading = Promise.all([
        loadImage(original.src),
        loadImage(new URL('./assets/magic/christmas.webp', import.meta.url))
      ]).then(([a, b]) => {
        paintAtmosphere = createAtmosphere(compact);
        return createCompositor(canvas, a, b, compact);
      }).catch(error => {
        loading = null;
        throw error;
      });
    }
    return loading;
  }

  function placeGuests(time) {
    guests.hidden = time < 6.8;
    if (guests.hidden) return;
    guests.style.setProperty('--cats-in', smooth((time - 7.52) / 0.94));
    guests.style.setProperty('--gifts-in', smooth((time - 8.26) / 0.82));
    const sparks = smooth((time - 7.38) / 0.56) * (1 - smooth((time - 8.34) / 1.14));
    guests.style.setProperty('--cat-sparkle', reduced.matches ? 0 : sparks);
    guests.style.setProperty('--spark-rise', `${-21 * smooth((time - 7.42) / 2.05)}px`);
  }

  function draw(time) {
    const { ctx, width, height } = compositor;
    compositor.paint(time);
    placeGuests(time);
    if (time >= 2) {
      ctx.save();
      ctx.scale(width / WIDTH, height / HEIGHT);
      paintAtmosphere(ctx, time, snowy, reduced.matches);
      ctx.restore();
      compositor.protectSubject();
    }
  }

  function tick(now) {
    frame = 0;
    const time = (now - start) / 1000;
    const phase = time < 2 ? 'ordinary' : time < 4 ? 'charging' : time < 9.18 ? 'transforming' : 'finished';
    const phaseChanged = section.dataset.phase !== phase;
    updatePhase(phase);
    const completed = time >= DURATION && previous < start + DURATION * 1000;
    if (phaseChanged || completed || now - previous >= (compact ? 32 : 24)) {
      draw(Math.max(time, 0));
      progress.style.transform = `scaleX(${clamp(time / DURATION)})`;
      previous = now;
    }
    if (time < DURATION || (snowy && visible && !reduced.matches)) frame = requestAnimationFrame(tick);
  }

  async function run() {
    const id = ++generation;
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.hidden = true;
    guests.hidden = true;
    original.hidden = false;
    progress.style.transform = 'scaleX(0)';
    updatePhase('ordinary');
    try {
      const ready = await prepare();
      if (id !== generation) return;
      compositor = ready;
      start = performance.now();
      previous = -Infinity;
      draw(0);
      original.hidden = true;
      canvas.hidden = false;
      frame = requestAnimationFrame(tick);
    } catch {
      if (id === generation) updatePhase('error');
    }
  }

  function refreshSnow() {
    if (canvas.hidden || frame) return;
    draw(Math.max(DURATION, (performance.now() - start) / 1000));
    if (snowy && visible && !reduced.matches) frame = requestAnimationFrame(tick);
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refreshSnow();
  }).observe(section);

  reduced.addEventListener('change', refreshSnow);
  play.addEventListener('click', run);
  return {
    reset() {
      generation++;
      cancelAnimationFrame(frame);
      frame = 0;
      original.hidden = false;
      canvas.hidden = true;
      guests.hidden = true;
      progress.style.transform = 'scaleX(0)';
      updatePhase('idle');
    },
    setSnow(enabled) {
      snowy = enabled;
      refreshSnow();
    }
  };
}
