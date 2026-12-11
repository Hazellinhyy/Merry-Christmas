const greetings = [
  '喵～圣诞快乐！',
  '今天也要被幸福包围！',
  '小猫咪陪你过圣诞啦！',
  '希望你每天都开心！',
  'Merry Christmas！'
];

export function createCatGreeting(reduced) {
  const scene = document.getElementById('cats-scene');
  const button = document.getElementById('cats-button');
  const speech = document.getElementById('cats-speech');
  const sparks = document.getElementById('cats-sparks');
  const image = button.querySelector('img');
  const art = button.querySelector('.cats-art');
  let lastGreeting = -1;
  let timer;

  function reset() {
    clearTimeout(timer);
    speech.hidden = true;
    speech.textContent = '';
    sparks.replaceChildren();
    button.classList.remove('cat-hop');
    lastGreeting = -1;
  }

  image.addEventListener('error', () => { scene.hidden = true; });
  art.addEventListener('animationend', event => {
    if (event.animationName === 'cat-hop') button.classList.remove('cat-hop');
  });
  if (image.complete && !image.naturalWidth) scene.hidden = true;

  function greet() {
    const choices = greetings.filter((_, index) => index !== lastGreeting);
    const greeting = choices[Math.floor(Math.random() * choices.length)];
    lastGreeting = greetings.indexOf(greeting);
    speech.textContent = greeting;
    speech.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { speech.hidden = true; }, 4400);
    celebrate();
  }

  function celebrate() {
    if (reduced.matches) return;

    button.classList.remove('cat-hop');
    void art.offsetWidth;
    button.classList.add('cat-hop');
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

  button.addEventListener('click', greet);
  return { reset, celebrate };
}
