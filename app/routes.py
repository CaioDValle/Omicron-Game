from flask import Blueprint, render_template, request, redirect, jsonify, current_app, session, url_for, flash
from urllib.parse import quote
import os
import traceback
from .models import jogador, obter_leaderboard, partida
from .socketio_instance import socketio

routes = Blueprint('routes', __name__)


is_game_active = False


@routes.route('/', methods=['GET', 'POST'])
def login():
    global is_game_active

    if request.method == 'GET':
        return render_template('login.html')

    try:
        nome = (request.form.get('jogador') or '').strip()
        email = (request.form.get('email') or '').strip()
        telefone = (request.form.get('telefone') or '').strip()
        foto = request.form.get('foto') or None

        if not nome or not email or not telefone:
            return jsonify({'ok': False, 'error': 'Nome, e-mail e telefone são obrigatórios'}), 400

        new_player_id = jogador(nome=nome, email=email, telefone=telefone, foto=foto)
        if not new_player_id:
            raise Exception("Falha ao criar/atualizar jogador")

        mode = current_app.config.get('GAME_MODE', 'evento')

        if mode == 'evento':
           
            if is_game_active:
                
                return jsonify({'ok': False, 'error': 'Um jogo já está em andamento. Por favor, aguarde.'}), 409 # 409 Conflict
   
            is_game_active = True
          
            socketio.emit('game_start', {
                'jogador': nome,
                'id_jogador': new_player_id,
                'email': email,
                'telefone': telefone,
                'foto': foto
            }, namespace='/game')
            current_app.logger.info(f"[LOGIN][evento] Jogo iniciado para {nome}. Bloqueando novos logins.")
            return jsonify(ok=True, mode='evento'), 200

        
        redirect_url = url_for('routes.game') + f"?autostart=1&id_jogador={new_player_id}&nome={quote(nome)}"
        current_app.logger.info(f"[LOGIN][testes] Redirecionar cliente para {redirect_url}")
        return jsonify(ok=True, mode='testes', redirect_url=redirect_url), 200

    except Exception as e:
        current_app.logger.error(f"ERRO NA ROTA / (login): {e}")
        traceback.print_exc()
        return jsonify({'ok': False, 'error': 'Erro interno no servidor'}), 500


@routes.route('/admin', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'GET':
        return render_template('admin.html')
    
    user = request.form.get('username','')
    pwd  = request.form.get('password','')

    if user == os.getenv('ADMIN_USERNAME') and pwd == os.getenv('ADMIN_PASSWORD'):
        session['is_admin'] = True
        return redirect(url_for('routes.admin_panel'))
    
    flash('Credenciais inválidas', 'danger')
    return redirect(url_for('routes.admin_login'))


@routes.route('/admin/painel')
def admin_panel():
    if not session.get('is_admin'):
        return redirect(url_for('routes.admin_login'))
    mode = current_app.config.get('GAME_MODE', 'evento')
    return render_template('admin_panel.html', mode=mode)

@routes.route('/admin/set_mode', methods=['POST'])
def admin_set_mode():
    if not session.get('is_admin'):
        return redirect(url_for('routes.admin_login'))

    mode = request.form.get('mode')
    if mode in ('evento','testes'):
        current_app.config['GAME_MODE'] = mode
        flash(f'Modo alterado para: {mode}', 'success')
    else:
        flash('Modo inválido', 'danger')
    return redirect(url_for('routes.admin_panel'))

@routes.route('/admin/logout')
def admin_logout():
    session.pop('is_admin', None)
    flash('Sessão encerrada', 'info')
    return redirect(url_for('routes.admin_login'))

@routes.route('/game')
def game():
    return render_template('game.html')

@routes.route('/submit_score', methods=['POST'])
def submit_score():
    global is_game_active
    data = request.get_json(silent=True) or request.form
    id_jogador = data.get('id_jogador')
    try:
        tempo = int((data.get('game_time') or data.get('tempo') or data.get('time') or 0) or 0)
    except Exception:
        tempo = 0
    try:
        score = int((data.get('score') or data.get('pontuacao') or 0) or 0)
    except Exception:
        score = 0

    if not id_jogador or score <= 0:
        return jsonify({'error': 'dados inválidos'}), 400

    if partida(id_jogador, tempo, score):
       
        mode = current_app.config.get('GAME_MODE', 'evento')
        if mode == 'evento':
            is_game_active = False
            
            socketio.emit('game_over', namespace='/game')
            current_app.logger.info(f"[SCORE][evento] Jogo finalizado. Desbloqueando logins.")
       
        return ('', 204)
    return jsonify({'error': 'Erro ao salvar'}), 500

@routes.route('/leaderboard')
def leaderboard():
    try:
        jogadores_raw = obter_leaderboard(5)
        jogadores_processed = []
        for r in jogadores_raw:
            player_data = dict(r)
            foto_bytes = player_data.get('foto')
            player_data['foto'] = foto_bytes.decode('utf-8') if isinstance(foto_bytes, bytes) else foto_bytes
            jogadores_processed.append(player_data)
        return render_template('leaderboard.html', jogadores=jogadores_processed)
    except Exception:
        current_app.logger.exception("Erro ao carregar página do leaderboard")
        return render_template('leaderboard.html', jogadores=[])

@routes.route('/leaderboard_data')
def leaderboard_data():
    try:
        items = obter_leaderboard(50)
        out = []
        for r in items:
            foto_bytes = r.get('foto')
            foto_str = foto_bytes.decode('utf-8') if isinstance(foto_bytes, bytes) else foto_bytes
            out.append({'name': r.get('nome'), 'photo': foto_str, 'score': int(r.get('score') or 0)})
        return jsonify(out)
    except Exception:
        current_app.logger.exception("Erro ao gerar dados do leaderboard")
        return jsonify([]), 500

