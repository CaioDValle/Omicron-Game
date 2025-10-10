document.addEventListener('DOMContentLoaded', () => {
  setupSlideshow();
  setupCamera();
  setupForms();
  setupSockets();
});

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
      if (loadedImages === images.length) {
        initSlideshow();
      }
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
    const slideInterval = 5000;

    setInterval(() => {
      slides[currentSlide].classList.remove('active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('active');
    }, slideInterval);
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

    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);

        photoPreview.src = resizedDataUrl;
        photoPreview.style.display = 'block';
        hiddenFotoInput.value = resizedDataUrl;
      };
      img.src = e.target.result;
    };

    reader.readAsDataURL(file);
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
    if (!nome) { setError(nomeInput, msgNome, 'Informe seu nome.'); focus(nomeInput); }
    else if (nome.length < 3) { setError(nomeInput, msgNome, 'Mínimo de 3 caracteres.'); focus(nomeInput); }
    else setError(nomeInput, msgNome, '');

    const email = emailInput.value.trim();
    if (!email) { setError(emailInput, msgEmail, 'Informe seu e-mail.'); focus(emailInput); }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError(emailInput, msgEmail, 'E-mail inválido.'); focus(emailInput); }
    else setError(emailInput, msgEmail, '');

    const telDigits = telInput.value.replace(/\D/g, '');
    if (!telDigits) { setError(telInput, msgTel, 'Informe seu telefone.'); focus(telInput); }
    else if (telDigits.length < 10) { setError(telInput, msgTel, 'Telefone inválido.'); focus(telInput); }
    else setError(telInput, msgTel, '');

    return firstInvalid;
  }

  telInput?.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\D/g, '');
    value = value.substring(0, 11);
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
    submitBtn.disabled = true;
    submitBtn.value = 'Aguarde...';
    
    const formData = new FormData(form);

    fetch('/', { method: 'POST', body: formData })
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(data => {
        if (!data?.ok) throw new Error(data?.error || 'Falha no login');

        
        if (data.mode === 'testes' && data.redirect_url) {
          window.location.href = data.redirect_url;
          return;
        }

        
        alert(`Login realizado! O jogo iniciará nas telas /game.`);
        
        
        const photoPreview = document.getElementById('cam-photo-preview');
        form.reset();
        if (photoPreview) {
          photoPreview.style.display = 'none';
          photoPreview.src = '';
        }
        submitBtn.disabled = false;
        submitBtn.value = 'Jogar';
      })
      .catch(err => {
        console.error('Erro no submit:', err);
        alert('Ocorreu um erro. Tente novamente.');
        submitBtn.disabled = false;
        submitBtn.value = 'Jogar';
      });
  });
}

function setupSockets() {
  try {
    if (!window.io) return;
    const socket = io('/game');

    socket.on('connect', () => {
      console.log('[login.js] Socket conectado:', socket.id);
    });

   
    const onStart = (data) => {
      try {
        if (data?.id_jogador) localStorage.setItem('id_jogador', data.id_jogador);
        const nome = (data?.jogador || data?.player || '').toString().trim();
        if (nome) localStorage.setItem('jogador', nome);
      } catch (_) {}
      console.log('[login.js] game_start recebido (login page).');
    };

    socket.on('start_game', onStart);
    socket.on('game_start', onStart);
  } catch (e) {
    console.warn('Socket login listener indisponível:', e);
  }
}

