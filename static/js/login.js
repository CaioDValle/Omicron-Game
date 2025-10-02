const input = document.querySelector('.login__input');
const inputEmail = document.querySelector('input[name="email"].login__input');
const inputTel = document.querySelector('input[name="telefone"].login__input');

const button = document.querySelector('.login__button');
const form = document.querySelector('.login-form');

input.addEventListener('input', function () {
  button.disabled = input.value.length < 3;
});

document.addEventListener('DOMContentLoaded', function () {
  localStorage.removeItem('jogador'); 
});

form.addEventListener('submit', function (event) {
  event.preventDefault();
  const nome = input.value.trim();
  const email = (inputEmail?.value || '').trim();
  const telefone = (inputTel?.value || '').trim();

  localStorage.setItem('jogador', nome);
  if (inputEmail) localStorage.setItem('email', email);
  if (inputTel) localStorage.setItem('telefone', telefone);

  fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `jogador=${encodeURIComponent(nome)}&email=${encodeURIComponent(email)}&telefone=${encodeURIComponent(telefone)}`
  })
  .then(res => {
    if (!res.ok) throw new Error('Falha no login');
    window.location.href = '/game';
  })
  .catch(() => alert('Erro ao enviar login'));
});