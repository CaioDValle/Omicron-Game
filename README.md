# Jogo da Memória Omicron (SNPTEE 2025)

Aplicação web de jogo da memória desenvolvida para a Omicron e apresentada no SNPTEE 2025.

## Descrição

Jogo da memória interativo construído com Python (Flask) e JavaScript, usando WebSockets para sincronização em tempo real entre um ecrã de login (tablet) e um ecrã principal de jogo/leaderboard (monitor). Projetado para utilização em eventos, com funcionalidades administrativas para gestão do modo de evento e do leaderboard.

## Funcionalidades principais

- Jogo da memória clássico com interface responsiva.
- Pontuação baseada em tempo e movimentos.
- Leaderboard persistente com os 5 melhores jogadores (nome e foto).
- Modo Evento: sincronização multi-ecrã via WebSockets, bloqueio de login durante partidas e leaderboard como ecrã principal.
- Modo Testes: redirecionamento direto para o jogo para desenvolvimento.
- Painel de administração: alternar modos, forçar término/recarregar jogo, resetar leaderboard com backup automático em JSON (inclui nome, e-mail, telefone, score).
- Captura de foto otimizada com redimensionamento no cliente.
- Persistência de dados do formulário de login em caso de recarregamento da página.

## Tecnologias utilizadas

- Backend: Python 3, Flask, Flask-SocketIO, Flask-MySQLdb
- Frontend: HTML5, CSS3, JavaScript (Vanilla)
- Comunicação em tempo real: Socket.IO (WebSockets)
- Base de dados: MySQL

## Instalação rápida (desenvolvimento)

1. Criar e ativar um ambiente virtual Python:
   - python -m venv venv
   - Windows: venv\Scripts\activate
   - macOS/Linux: source venv/bin/activate

2. Instalar dependências:
   - pip install -r requirements.txt

3. Configurar variáveis de ambiente de conexão ao MySQL e secret key (ex.: .env).

4. Executar a aplicação:
   - set FLASK_APP=app.py (Windows) ou export FLASK_APP=app.py (macOS/Linux)
   - flask run
   - Para Socket.IO/produção, usar um servidor compatível (eventlet/uwsgi/gunicorn) conforme documentação.

## Notas

- Este README descreve a arquitectura e as instruções básicas de desenvolvimento. Ajuste configurações de produção (segurança, conexões, certificados) conforme necessário.
- Backup do leaderboard é feito em JSON pela interface administrativa; confirme rotinas de armazenamento e rota de restauração.