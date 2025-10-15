// ficheiro: app/static/js/login.js

// --- Funções de Notificação e Utilitários ---
function showToast(title, message, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const icons = {
    success: '✅',
    error: '⚠️',
    info: 'ℹ️'
  };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-icon">${icons[type] || icons.info}</div>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close" onclick="this.parentElement.remove()">×</button>
  `;

  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 5000);
}

// --- Funções de Configuração da Página ---

function setupSlideshow() {
  const slideshowPanel = document.querySelector('.slideshow-panel');
  const images = [
    '/static/img/empresaomicron1.jpg',
    '/static/img/empresaomicron2.jpg',
    '/static/img/empresaomicron3.jpg',
    '/static/img/empresaomicron5.jpg'
  ];

  if (!slideshowPanel || images.length === 0) return;

  let loadedImages = 0;
  images.forEach(src => {
    const img = new Image();
    img.src = src;
    img.onload = img.onerror = () => {
      loadedImages++;
      if (loadedImages === images.length) initSlideshow();
    };
  });

  function initSlideshow() {
    images.forEach((imgUrl, index) => {
      const slide = document.createElement('div');
      slide.className = 'slide';
      slide.style.backgroundImage = `url('${imgUrl}')`;
      if (index === 0) slide.classList.add('active');
      slideshowPanel.appendChild(slide);
    });

    let currentSlide = 0;
    const slides = slideshowPanel.querySelectorAll('.slide');
    setInterval(() => {
      slides[currentSlide].classList.remove('active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('active');
    }, 5000);
  }
}

function setupCamera() {
    const cameraInput = document.getElementById('inp-camera');
    const photoPreview = document.getElementById('cam-photo-preview');
    const hiddenFotoInput = document.getElementById('foto');

    if (!cameraInput || !photoPreview || !hiddenFotoInput) return;

    cameraInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (file.size > 10 * 1024 * 1024) { // Limite de 10MB
            showToast('Ficheiro muito grande', 'A foto deve ter no máximo 10MB.', 'error');
            cameraInput.value = '';
            return;
        }

        const objectURL = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            try {
                const MAX_WIDTH = 600;
                const MAX_HEIGHT = 600;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height = Math.round(height * (MAX_WIDTH / width));
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width = Math.round(width * (MAX_HEIGHT / height));
                        height = MAX_HEIGHT;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d', { alpha: false });
                
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);

                const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.7);

                photoPreview.src = resizedDataUrl;
                photoPreview.style.display = 'block';
                hiddenFotoInput.value = resizedDataUrl;
                showToast('Foto capturada!', 'A sua foto foi adicionada com sucesso.', 'success');
            } catch (error) {
                console.error('Erro ao processar imagem:', error);
                showToast('Erro ao processar foto', 'Tente novamente.', 'error');
                cameraInput.value = '';
            } finally {
                URL.revokeObjectURL(objectURL); // Liberta a memória
            }
        };

        img.onerror = () => {
            showToast('Erro ao carregar foto', 'O formato de imagem pode ser inválido.', 'error');
            cameraInput.value = '';
            URL.revokeObjectURL(objectURL); // Liberta a memória
        };
        
        img.src = objectURL;
    });
}

function setupForms() {
  const form = document.querySelector('.login-form');
  const nomeInput = document.getElementById('inp-nome');
  const emailInput = document.getElementById('inp-email');
  const telInput = document.getElementById('inp-telefone');
  const msgNome = document.getElementById('msg-nome');
  const msgEmail = document.getElementById('msg-email');
  const msgTel = document.getElementById('msg-telefone');

  if (!form) return;

  function setError(input, msgEl, message) {
    const group = input?.closest('.input-group');
    if (!group || !msgEl) return;
    if (message) {
      group.classList.add('field-error');
      msgEl.textContent = message;
      msgEl.classList.add('show');
      input.setAttribute('aria-invalid', 'true');
    } else {
      group.classList.remove('field-error');
      msgEl.textContent = '';
      msgEl.classList.remove('show');
      input.removeAttribute('aria-invalid');
    }
  }

  function validate() {
    let firstInvalid = null;
    const focus = (el) => { if (!firstInvalid) firstInvalid = el; };

    const nome = nomeInput.value.trim();
    if (!nome) { setError(nomeInput, msgNome, 'Informe o seu nome.'); focus(nomeInput); }
    else if (nome.length < 3) { setError(nomeInput, msgNome, 'Mínimo de 3 caracteres.'); focus(nomeInput); }
    else setError(nomeInput, msgNome, '');

    const email = emailInput.value.trim();
    if (!email) { setError(emailInput, msgEmail, 'Informe o seu e-mail.'); focus(emailInput); }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError(emailInput, msgEmail, 'E-mail inválido.'); focus(emailInput); }
    else setError(emailInput, msgEmail, '');

    const telDigits = telInput.value.replace(/\D/g, '');
    if (!telDigits) { setError(telInput, msgTel, 'Informe o seu telefone.'); focus(telInput); }
    else if (telDigits.length < 10) { setError(telInput, msgTel, 'Telefone inválido.'); focus(telInput); }
    else setError(telInput, msgTel, '');

    return firstInvalid;
  }

  telInput?.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\D/g, '').substring(0, 11);
    if (value.length > 10) {
      e.target.value = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    } else if (value.length > 5) {
      e.target.value = value.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    } else if (value.length > 2) {
      e.target.value = value.replace(/(\d{2})(\d{0,5})/, '($1) $2');
    } else if (value.length > 0) {
      e.target.value = value.replace(/(\d{0,2})/, '($1');
    } else {
      e.target.value = '';
    }
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const firstInvalid = validate();
    if (firstInvalid) { firstInvalid.focus(); return; }

    const submitBtn = document.getElementById('submit');
    const btnSpan = submitBtn.querySelector('span');
    submitBtn.disabled = true;
    btnSpan.textContent = 'Aguarde...';

    const formData = new FormData(form);

    fetch('/', { method: 'POST', body: formData })
      .then(response => response.json().then(data => ({ status: response.status, body: data })))
      .then(({ status, body }) => {
        if (!body.ok) {
           throw new Error(body.error || `Erro ${status}`);
        }

        if (body.mode === 'testes' && body.redirect_url) {
          showToast('Sucesso!', 'A redirecionar para o jogo...', 'success');
          setTimeout(() => window.location.href = body.redirect_url, 1500);
          return;
        }

        showToast('Login realizado!', 'O jogo irá iniciar no ecrã principal.', 'success');

        const photoPreview = document.getElementById('cam-photo-preview');
        form.reset();
        if (photoPreview) {
          photoPreview.style.display = 'none';
          photoPreview.src = '';
        }
        // O botão será reativado pelo evento do socket, não aqui.
      })
      .catch(err => {
        console.error('Erro no submit:', err);
        showToast('Erro!', err.message || 'Ocorreu um erro. Tente novamente.', 'error');
        submitBtn.disabled = false; // Reativa em caso de erro
        btnSpan.textContent = 'Jogar';
      });
  });
}

// --- Lógica do WebSocket ---
let gameWasPreviouslyActive = false; // Guarda o estado anterior

// NOVO: Função central para atualizar o botão de Jogar
function updateButtonState(isActive) {
  const submitBtn = document.getElementById('submit');
  const btnSpan = submitBtn?.querySelector('span');
  if (!submitBtn || !btnSpan) return;

  if (isActive) {
    submitBtn.disabled = true;
    btnSpan.textContent = 'Jogo em Andamento';
    submitBtn.classList.add('locked');
    gameWasPreviouslyActive = true; // Marca que o jogo esteve ativo
  } else {
    submitBtn.disabled = false;
    btnSpan.textContent = 'Jogar';
    submitBtn.classList.remove('locked');
    // Se o jogo estava ativo ANTES e AGORA não está, significa que acabou de terminar.
    if (gameWasPreviouslyActive) {
      showToast('Pronto para jogar!', 'A partida anterior terminou. Pode iniciar um novo jogo.', 'success');
      gameWasPreviouslyActive = false; // Reseta o estado
    }
  }
}

function setupSockets() {
  try {
    if (!window.io) return;
    const socket = io('/game');

    socket.on('connect', () => {
      console.log('[login.js] Socket conectado:', socket.id);
      // O servidor enviará o estado atual do jogo automaticamente ao conectar
    });

    // ATUALIZADO: "Ouvinte" principal para o estado do jogo
    socket.on('game_state', (data) => {
      console.log('Estado do jogo recebido:', data);
      if (typeof data.is_active !== 'undefined') {
        updateButtonState(data.is_active);
      }
    });

  } catch (e) {
    console.warn('Socket indisponível:', e);
  }
}

// --- Inicialização ---
document.addEventListener('DOMContentLoaded', () => {
  setupSlideshow();
  setupCamera();
  setupForms();
  setupSockets(); // Conecta-se e obtém o estado inicial do jogo
});

