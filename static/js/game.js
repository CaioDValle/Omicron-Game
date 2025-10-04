let grid = document.querySelector('.grid');
let spanPlayer = document.querySelector('.jogador');
let timer = document.querySelector('.timer');
let movesEl = document.querySelector('.moves');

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
let gameOver = false;
let countdownRunning = false;

// bloqueia ate o countdown terminar
let interactionsLocked = true;
function setInteractionsLocked(locked) {
  interactionsLocked = !!locked;
  if (grid) grid.classList.toggle('locked', interactionsLocked);
}

let moves = 0;
let pairsFound = 0;
let remainingTime = 90;
const CRITICAL_WARN = 30;
const CRITICAL_DANGER = 10;

const formatMMSS = (s) => {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
};

function setOverlay(visible, html) {
  const ov = document.getElementById('overlay');
  const txt = document.getElementById('overlay-text');
  if (!ov || !txt) return;
  if (html !== undefined) txt.innerHTML = html;
  ov.classList.toggle('is-visible', !!visible);
}

const totalPairs = () => cartas.length;
const optimalMoves = () => totalPairs();

function computeScore() {
  const progress = pairsFound / Math.max(1, totalPairs());
  const base = Math.round(1000 * progress);
  const timeBonus = Math.round(remainingTime * 10 * progress);
  const penalty = Math.max(0, moves - pairsFound) * 5;
  return Math.max(0, base + timeBonus - penalty);
}

function submitScore(name, score) {
  if (!name) return Promise.resolve();
  const payload = new URLSearchParams({
    name,
    game_time: String(Math.max(remainingTime, 0)),
    score: String(score),
  });
  return fetch('/submit_score', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: payload,
  }).catch(() => {});
}

function startBgMusic() {
  const bg = document.getElementById('bg-music');
  if (!bg) return;
  const tryPlay = () => bg.play().catch(() => {
    const resume = () => { bg.play().catch(()=>{}); document.removeEventListener('click', resume); };
    document.addEventListener('click', resume, { once: true });
  });
  tryPlay();
}

function showEndOverlay(title, score) {
  const html = `
    <h2>${title}</h2>
    <p>Pontuação: <strong>${score}</strong></p>
    <div class="end-actions">
      <button id="btn-ranking">Exibir ranking</button>
    </div>
  `;
  setOverlay(true, html);
  setTimeout(() => {
    document.getElementById('btn-ranking')?.addEventListener('click', () => {
      const jogador = (localStorage.getItem('jogador') || '').trim();
      submitScore(jogador, score).finally(() => {
        try { localStorage.removeItem('jogador'); } catch(e) {}
        window.location.href = '/leaderboard';
      });
    });
  }, 0);
}

function endGame(title) {
  clearInterval(window.loop); window.loop = null; gameOver = true;
  const score = computeScore();
  showEndOverlay(title, score);
}

const checkEndgame = () => {
  const disabledCards = document.querySelectorAll('.disabled-card');
  if (disabledCards.length === cartas.length * 2) {
    endGame('Parabéns! Você concluiu o jogo!');
  }
};

const checkCards = () => {
  const firstName = firstCard.getAttribute('data-carta');
  const secondName = secondCard.getAttribute('data-carta');

  if (firstName === secondName) {
    firstCard.firstChild.classList.add('disabled-card');
    secondCard.firstChild.classList.add('disabled-card');

    pairsFound += 1;

    firstCard = '';
    secondCard = '';

    checkEndgame();
  } else {
    setTimeout(() => {
      firstCard.classList.remove('reveal-card');
      secondCard.classList.remove('reveal-card');

      firstCard = '';
      secondCard = '';
    }, 600);
  }
};

const revealCard = ({ target }) => {
  if (gameOver || interactionsLocked) return;
  const card = target.closest('.card');
  if (!card) return;
  if (card.classList.contains('reveal-card')) return;

  if (firstCard === '') {
    card.classList.add('reveal-card');
    firstCard = card;
  } else if (secondCard === '') {
    card.classList.add('reveal-card');
    secondCard = card;

    moves += 1;
    if (movesEl) movesEl.textContent = String(moves);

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
  if (!grid) return;
  const duplicate = [...cartas, ...cartas];
  const shuffled = duplicate.sort(() => Math.random() - 0.5);

  grid.innerHTML = '';
  shuffled.forEach((carta) => grid.appendChild(createCard(carta)));

  firstCard = ''; secondCard = ''; moves = 0; pairsFound = 0;
  if (movesEl) movesEl.textContent = '0';
};

const MAX_TIME = 90;

const startTimer = () => {
  if (window.loop) clearInterval(window.loop);
  gameOver = false;
  remainingTime = MAX_TIME;
  if (timer) {
    timer.classList.remove('warn', 'danger');
    timer.textContent = formatMMSS(remainingTime);
  }

  window.loop = setInterval(() => {
    remainingTime -= 1;
    if (timer) timer.textContent = formatMMSS(Math.max(remainingTime, 0));

    if (remainingTime === CRITICAL_WARN) {
      timer?.classList.add('warn');
      document.getElementById('beep-soft')?.play?.();
    }
    if (remainingTime === CRITICAL_DANGER) {
      timer?.classList.add('danger');
      document.getElementById('beep-hard')?.play?.();
    }

    if (remainingTime <= 0) {
      clearInterval(window.loop);
      window.loop = null;
      gameOver = true;
      onTimeUp();
    }
  }, 1000);
};

function onTimeUp() {
  endGame('Tempo esgotado!');
}

function startGameCountdown(seconds = 5) {
  if (countdownRunning || timerStarted) return;
  countdownRunning = true;

  if (window.loop) { clearInterval(window.loop); window.loop = null; }
  gameOver = false;

  let n = parseInt(seconds, 10) || 5;
  setOverlay(true, `<div id="pre" style="font-size:20vw;font-weight:900;display:flex;align-items:center;justify-content:center;height:100%;">${n}</div>`);
  const id = setInterval(() => {
    n -= 1;
    const el = document.getElementById('pre');
    if (el && n > 0) el.textContent = String(n);
    if (n <= 0) {
      clearInterval(id);
      setOverlay(false);
      setInteractionsLocked(false);
      startTimer();
      timerStarted = true;
      countdownRunning = false;
    }
  }, 1000);
}

document.addEventListener('DOMContentLoaded', () => {
  
  grid = document.querySelector('.grid');
  spanPlayer = document.querySelector('.jogador');
  timer = document.querySelector('.timer');
  movesEl = document.querySelector('.moves');

  if (!grid) {
    console.warn('Grid não encontrado. Verifique o HTML.');
    return;
  }

  // bloqueia cliques
  loadGame();
  setInteractionsLocked(true);

  // mostra nome e depois inicia contagem
  const nome = (localStorage.getItem('jogador') || '').trim();
  if (spanPlayer) spanPlayer.textContent = nome || '';
  if (nome) startGameCountdown();
});

const socket = io('/game');
socket.on('connect', () => console.log('Socket conectado:', socket.id));
socket.on('connect_error', (err) => console.warn('Socket erro:', err));

const onStart = (data) => {
  const nome = (data && (data.jogador || data.player) ? String(data.jogador || data.player) : '').trim();
  if (nome) {
    try { localStorage.setItem('jogador', nome); } catch (_) {}
    const el = document.querySelector('.jogador'); if (el) el.textContent = nome;
  }
  const alreadyRunning = window.loop || timerStarted || countdownRunning;
  if (!alreadyRunning) startGameCountdown(5);
};

startBgMusic();

socket.on('start_game', onStart);
socket.on('game_start', onStart);
