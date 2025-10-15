// ficheiro: app/static/js/game.js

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
let interactionsLocked = true;
let socket; // Tornar o socket acessível globalmente neste script

function setInteractionsLocked(locked) {
  interactionsLocked = !!locked;
  if (grid) grid.classList.toggle('locked', interactionsLocked);
}

let moves = 0;
let pairsFound = 0;
let remainingTime = 90;
const CRITICAL_WARN = 30;
const CRITICAL_DANGER = 10;
const MAX_TIME = 90;
let loop = null;

const formatMMSS = (s) => {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
};

function setOverlay(visible, html) {
  const ov = document.getElementById('overlay');
  if (!ov) return;
  const txt = document.getElementById('overlay-text');
  if (html !== undefined && txt) {
    txt.innerHTML = html;
  }
  ov.classList.toggle('is-visible', !!visible);
}

const totalPairs = () => cartas.length;

function computeScore() {
  const progress = pairsFound / Math.max(1, totalPairs());
  const base = Math.round(1000 * progress);
  const timeBonus = Math.round(remainingTime * 10 * progress);
  const penalty = Math.max(0, moves - pairsFound) * 5;
  return Math.max(0, base + timeBonus - penalty);
}

function submitScore(id_jogador, score, game_time) {
  if (!id_jogador) return Promise.resolve();
  const payload = new URLSearchParams({
    id_jogador: id_jogador,
    game_time: String(Math.max(game_time, 0)),
    score: String(score),
  });
  return fetch('/submit_score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: payload,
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

// NOVO: Função para avisar o servidor que o jogo acabou
function notifyGameEnd() {
  if (socket && socket.connected) {
    console.log('[game.js] A notificar o fim do jogo para o servidor.');
    socket.emit('game_over', {}, { namespace: '/game' });
  }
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
    const btn = document.getElementById('btn-ranking');
    if (btn) {
      btn.addEventListener('click', () => {
        const id_jogador = localStorage.getItem('id_jogador');
        const game_time = MAX_TIME - remainingTime;
        submitScore(id_jogador, score, game_time).finally(() => {
          try {
            localStorage.removeItem('id_jogador');
            localStorage.removeItem('jogador');
          } catch(e) {}
          window.location.href = '/leaderboard';
        });
      });
    }
  }, 0);
}

function endGame(title) {
  if (gameOver) return;
  clearInterval(loop); loop = null; gameOver = true;
  const score = computeScore();

  // ATUALIZADO: Chama a notificação aqui
  notifyGameEnd();

  showEndOverlay(title, score);
}

const checkEndgame = () => {
  const disabledCards = document.querySelectorAll('.disabled-card');
  if (disabledCards.length === cartas.length * 2) {
    endGame('Parabéns! Concluiu o jogo!');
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
  if (!card || card.classList.contains('reveal-card')) return;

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

function resetGame() {
  if (loop) { clearInterval(loop); loop = null; }
  gameOver = false;
  timerStarted = false;
  countdownRunning = false;
  moves = 0;
  pairsFound = 0;
  remainingTime = MAX_TIME;
  firstCard = '';
  secondCard = '';
  if (timer) {
    timer.classList.remove('warn', 'danger');
    timer.textContent = formatMMSS(MAX_TIME);
  }
  if (movesEl) movesEl.textContent = '0';
  loadGame();
  setInteractionsLocked(true);
}

const startTimer = () => {
  if (loop) clearInterval(loop);
  gameOver = false;
  remainingTime = MAX_TIME;
  if (timer) {
    timer.classList.remove('warn', 'danger');
    timer.textContent = formatMMSS(remainingTime);
  }

  loop = setInterval(() => {
    remainingTime -= 1;
    if (timer) timer.textContent = formatMMSS(Math.max(remainingTime, 0));
    if (remainingTime === CRITICAL_WARN && timer) timer.classList.add('warn');
    if (remainingTime === CRITICAL_DANGER && timer) timer.classList.add('danger');
    if (remainingTime <= 0) {
      clearInterval(loop);
      loop = null;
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
  if (loop) { clearInterval(loop); loop = null; }
  gameOver = false;
  timerStarted = false;

  const overlay = document.getElementById('overlay');
  if (!overlay) {
    console.warn('Sem overlay: a iniciar diretamente');
    setInteractionsLocked(false);
    startTimer();
    timerStarted = true;
    countdownRunning = false;
    return;
  }

  const countdownEl = document.createElement('div');
  countdownEl.className = 'countdown-number';
  overlay.appendChild(countdownEl);

  setOverlay(true);
  let n = parseInt(seconds, 10) || 5;

  const updateCountdown = () => {
    if (n > 0) {
      countdownEl.textContent = String(n);
      countdownEl.classList.remove('animate');
      void countdownEl.offsetWidth;
      countdownEl.classList.add('animate');
      n -= 1;
    } else {
      clearInterval(countdownInterval);
      setOverlay(false);
      setInteractionsLocked(false);
      startTimer();
      timerStarted = true;
      countdownRunning = false;
      countdownEl.remove();
    }
  };

  updateCountdown();
  const countdownInterval = setInterval(updateCountdown, 1000);
}

let __GAME_BOOTED__ = false;

document.addEventListener('DOMContentLoaded', () => {
  if (__GAME_BOOTED__) return;
  __GAME_BOOTED__ = true;

  console.log('[game.js] DOM pronto');
  grid = document.querySelector('.grid');
  spanPlayer = document.querySelector('.jogador');
  timer = document.querySelector('.timer');
  movesEl = document.querySelector('.moves');

  if (!grid) {
    console.warn('Grid não encontrado. Verifique o HTML.');
    return;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const idQ = params.get('id_jogador');
    const nomeQ = params.get('nome');
    const auto = params.get('autostart') === '1';
    if (idQ) localStorage.setItem('id_jogador', idQ);
    if (nomeQ) localStorage.setItem('jogador', nomeQ);
    if (spanPlayer && nomeQ) spanPlayer.textContent = nomeQ;

    if (auto) {
      resetGame();
      setTimeout(() => startGameCountdown(5), 0);
    }
  } catch (_) {}

  loadGame();
  setInteractionsLocked(true);
  startBgMusic();

  if (!window.io) {
    console.warn('Cliente Socket.IO não carregado.');
  } else {
    // ATUALIZADO: Atribui à variável global
    socket = io('/game');
    socket.on('connect', () => console.log('[game.js] Socket conectado:', socket.id));
    socket.on('connect_error', (err) => console.warn('[game.js] Erro no Socket:', err));

    const onStart = (data) => {
      console.log('[game.js] game_start recebido!', data);
      const nome = (data && (data.jogador || data.player) ? String(data.jogador || data.player) : '').trim();
      if (spanPlayer && nome) spanPlayer.textContent = nome;

      if (data && data.id_jogador) {
        try {
          localStorage.setItem('id_jogador', data.id_jogador);
          if (nome) localStorage.setItem('jogador', nome);
        } catch (_) {}
      }

      resetGame();
      startGameCountdown(5);
    };

    socket.on('start_game', onStart);
    socket.on('game_start', onStart);
  }

  const nomeJogadorSalvo = localStorage.getItem('jogador');
  if (spanPlayer && nomeJogadorSalvo) spanPlayer.textContent = nomeJogadorSalvo;

  console.log('[game.js] Pronto. A aguardar evento de início do jogo via socket.');
});