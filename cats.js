const greetings = [
  '喵～愿你有一个甜甜的圣诞节！',
  '愿你的圣诞圆圆满满，笑口常开！',
  '愿冬夜暖暖的，好梦软软的。',
  '愿你平平安安，每天都有小惊喜。',
  '愿健康和好运陪你过圣诞！',
  '送你一颗星，愿你欢欢喜喜！'
];

export function createCatGreeting(reduced) {
  const buttons = document.querySelectorAll('.cat-target');
  const speech = document.getElementById('cats-speech');
  const sparks = document.getElementById('cats-sparks');
  const art = document.querySelector('.cats-art');
  let timer;

  function reset() {
    clearTimeout(timer);
    speech.hidden = true;
    speech.textContent = '';
    sparks.replaceChildren();
    art.classList.remove('cat-hop');
  }

  art.addEventListener('animationend', event => {
    if (event.animationName === 'cat-hop') art.classList.remove('cat-hop');
  });

  function greet(button) {
    speech.textContent = `${button.getAttribute('aria-label')} · ${greetings[Number(button.dataset.cat)]}`;
    speech.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { speech.hidden = true; }, 4400);
    celebrate();
  }

  function celebrate() {
    if (reduced.matches) return;

    art.classList.remove('cat-hop');
    void art.offsetWidth;
    art.classList.add('cat-hop');
    sparks.replaceChildren();
    const count = matchMedia('(max-width: 650px)').matches ? 4 : 6;
    for (let i = 0; i < count; i++) {
      const spark = document.createElement('span');
      spark.textContent = i % 2 ? '♡' : '✦';
      spark.style.left = `${15 + i / (count - 1) * 70}%`;
      spark.style.setProperty('--x', `${(i - (count - 1) / 2) * 15}px`);
      spark.style.setProperty('--y', `${-37 - Math.random() * 32}px`);
      spark.style.setProperty('--r', `${i * 9 - 20}deg`);
      spark.addEventListener('animationend', () => spark.remove(), { once: true });
      sparks.append(spark);
    }
  }

  for (const button of buttons) button.addEventListener('click', () => greet(button));
  return { reset, celebrate };
}
