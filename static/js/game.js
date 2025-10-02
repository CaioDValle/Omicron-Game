const grid = document.querySelector('.grid');
const spanPlayer = document.querySelector('.jogador');
const timer = document.querySelector('.timer');

const cartas = [
  'Carta 01','Carta 02','Carta 03','Carta 04','Carta 05',
  'Carta 06','Carta 07','Carta 08','Carta 09','Carta 10',
];

const createElement = (tag, className) => {
  const element = document.createElement(tag);
  element.className = className;
  return element;
};

let firstCard = '';
let secondCard = '';
let timerStarted = false;
let gameOver=false

function setOverlay(visible, text) {
  const ov = document.getElementById('overlay');
  const txt = document.getElementById('overlay-text');
  if (txt && text) txt.textContent = text;
  if (ov) ov.classList.toggle('is-visible', !!visible); 
}

const checkEndgame = () => {
  const disabledCards = document.querySelectorAll('.disabled-card');
  if (disabledCards.length === cartas.length * 2) {
    clearInterval(window.loop);
    window.loop = null;
    gameOver=true;
    const jogador = localStorage.getItem('jogador');
    const time = parseInt(timer.innerHTML, 10);
    if (!jogador) return;
   
    fetch('/submit_score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ name: jogador, game_time: String(time) })
    })
    .then(r => r.ok ? window.location.href='/leaderboard' : alert('Erro ao salvar seu recorde!'))
    .catch(() => alert('Erro de conexão com o servidor!'));
  }
};

const checkCards = () => {
  const firstName = firstCard.getAttribute('data-carta');
  const secondName = secondCard.getAttribute('data-carta');

  if (firstName === secondName) {
    firstCard.firstChild.classList.add('disabled-card');
    secondCard.firstChild.classList.add('disabled-card');

    firstCard = '';
    secondCard = '';

    checkEndgame();
  } else {
    setTimeout(() => {
      firstCard.classList.remove('reveal-card');
      secondCard.classList.remove('reveal-card');

      firstCard = '';
      secondCard = '';
    }, 500);
  }
};

const revealCard = ({ target }) => {
  if (gameOver) return;
  const card = target.parentNode?.classList?.contains('card') ? target.parentNode : target.closest('.card');
  if (!card) return;
  if (card.className.includes('reveal-card')) return;
  if (firstCard === '') {
    card.classList.add('reveal-card');
    firstCard = card;
  } else if (secondCard === '') {
    card.classList.add('reveal-card');
    secondCard = card;
    checkCards();
  }
};

const createCard = (carta) => {
  const card = createElement('div', 'card');
  const front = createElement('div', 'face front');
  const back = createElement('div', 'face back');

  front.style.backgroundImage = `url('/static/img/${encodeURIComponent(carta)}.webp')`;

  card.appendChild(front);
  card.appendChild(back);

  card.addEventListener('click', revealCard);
  card.setAttribute('data-carta', carta);

  return card;
};

const loadGame = () => {
  const duplicate = [...cartas, ...cartas];
  const shuffled = duplicate.sort(() => Math.random() - 0.5);

  grid.innerHTML = '';
  shuffled.forEach((carta) => grid.appendChild(createCard(carta)));
};
const MAX_TIME = 90;

const startTimer = () => {
  if (window.loop) clearInterval(window.loop);
  timer.textContent = '0';
  gameOver=false;
  
  window.loop = setInterval(() => {
    const t = (+timer.textContent || 0) + 1;
    timer.textContent = String(t);


 if (t >= MAX_TIME) {
      clearInterval(window.loop);
      window.loop = null;
      gameOver = true;
      setOverlay(true, 'Tempo esgotado!');
    }
  }, 1000);
};

document.addEventListener('DOMContentLoaded', () => {
  const nome = (localStorage.getItem('jogador') || '').trim();
  const bgMusic = document.getElementById('bg-music');
  if (bgMusic) bgMusic.volume = 0.2;
  
  if (!nome) {
    setOverlay(true, 'Aguardando Jogador');
     const onStorage = (e) => {
      if (e.key === 'jogador' && e.newValue) {
        const n = e.newValue.trim();
        if (spanPlayer) spanPlayer.textContent = n;
        setOverlay(false);
        loadGame();
        if (!timerStarted) { startTimer(); timerStarted = true; }
        window.removeEventListener('storage', onStorage);
      }
    };
    window.addEventListener('storage', onStorage);
    return;
  }
  

  if (spanPlayer) spanPlayer.innerText = nome;
  setOverlay(false);
  loadGame();
  if (!timerStarted) {
    startTimer();
    timerStarted = true;
  }


  let iniciouPorSocket = false;

  try {
    const socket = io(window.location.origin);

    socket.on('start_game', function(data) {
      const n = (data?.jogador || data?.name || data?.nome || '').trim();
      if (!n) {
        alert('Nome inválido.');
        return; 
      }
      iniciouPorSocket = true;
      localStorage.setItem('jogador', n);
      if (spanPlayer) spanPlayer.innerText = n;

      const overlay = document.getElementById('overlay');
      if (overlay) overlay.style.display = 'none';

      grid.innerHTML = '';
      loadGame();
      if (!timerStarted) {
        startTimer();
        timerStarted = true;
      }
    });

    socket.on('connect', function() {
  
    });
  } catch (e) {
  
  }

  setTimeout(() => {
    if (!iniciouPorSocket) {
      const jogador = (localStorage.getItem('jogador') || '').trim();
      if (!jogador) { window.location.href = '/'; return; }
      if (spanPlayer) spanPlayer.innerText = jogador;
      const overlay = document.getElementById('overlay');
      if (overlay) overlay.style.display = 'none';
      loadGame();
      if (!timerStarted) {
        startTimer();
        timerStarted = true;
      }
    }
  }, 800);
});