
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
      if (index === 0) {
        slide.classList.add('active');
      }
      slideshowPanel.appendChild(slide);
    });

    let currentSlide = 0;
    const slides = slideshowPanel.querySelectorAll('.slide');
    const slideInterval = 5000; // 5 segundos

    setInterval(() => {
      slides[currentSlide].classList.remove('active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('active');
    }, slideInterval);
  }
}

function setupCamera() {
  const fig = document.querySelector('.avatar-cam');
  const camBtn = document.getElementById('btn-camera');
  const video = document.getElementById('cam-preview');
  const photo = document.getElementById('cam-photo');
  const fotoInput = document.getElementById('foto');
  const msgCamera = document.getElementById('msg-camera'); // Elemento para a mensagem

  if (!fig || !camBtn || !video || !photo || !fotoInput || !msgCamera) return;

  let stream = null, previewing = false;

  async function startPreview() {
    msgCamera.textContent = ''; // Limpa mensagens anteriores
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      video.srcObject = stream;
      await video.play();
      fig.classList.add('streaming');
      previewing = true;
    } catch (e) {
      console.warn('Câmera indisponível:', e);
      
      msgCamera.textContent = 'Câmera indisponível ou permissão negada.';
    }
  }

  function stopPreview() {
    if (stream) { stream.getTracks().forEach(t => t.stop()); }
    stream = null;
    video.pause();
    video.srcObject = null;
    fig.classList.remove('streaming');
    previewing = false;
  }

  function captureFrame() {
    const canvas = document.createElement('canvas');
    const w = video.videoWidth || 640, h = video.videoHeight || 640;
    const size = Math.min(w, h), sx = (w - size) / 2, sy = (h - size) / 2;
    canvas.width = 640; canvas.height = 640;
    canvas.getContext('2d').drawImage(video, sx, sy, size, size, 0, 0, 640, 640);
    return canvas.toDataURL('image/jpeg', 0.9);
  }

  camBtn.addEventListener('click', async () => { if (!previewing) await startPreview(); });
  video.addEventListener('click', () => {
    if (!previewing) return;
    const dataUrl = captureFrame();
    photo.src = dataUrl;
    fotoInput.value = dataUrl;
    fig.classList.add('captured');
    stopPreview();
  });
  window.addEventListener('beforeunload', stopPreview);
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
    const firstInvalid = validate();
    if (firstInvalid) {
      event.preventDefault();
      firstInvalid.focus();
      return; 
    }

    
    try {
      localStorage.setItem('jogador', (nomeInput.value || '').trim());
      localStorage.setItem('email', (emailInput.value || '').trim());
      localStorage.setItem('telefone', (telInput.value || '').trim());
    } catch(e) {
      console.error("Não foi possível salvar os dados no localStorage:", e);
    }
    
  });
}

function setupSockets() {
  try {
    if (window.io) {
      const socket = io('/game');
      const onStart = (data) => {
        const nome = (data?.jogador || data?.player || '').toString().trim();
        window.location.href = '/game';
      };
      socket.on('start_game', onStart);
      socket.on('game_start', onStart);
    }
  } catch (e) {
    console.warn('Socket login listener indisponível:', e);
  }
}

