from flask import Blueprint, render_template, request, redirect, jsonify, current_app, session, url_for, flash
from urllib.parse import quote
import os
import traceback
import threading
from .models import jogador, obter_leaderboard, partida
from .socketio_instance import socketio

routes = Blueprint('routes', __name__)

is_game_active = False
game_timer = None
last_player_data = None
GAME_DURATION_SECONDS = 95

app_instance = None

def force_end_game():
    global is_game_active, game_timer, last_player_data
    if is_game_active:
        print("TEMPORIZADOR DO SERVIDOR EXPIROU: A forçar o fim do jogo.")
        is_game_active = False
        game_timer = None
        last_player_data = None
        if app_instance:
            with app_instance.app_context():
                socketio.emit('game_state', {'is_active': False}, namespace='/game')


@routes.route('/', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        return render_template('login.html')
    try:
        nome = (request.form.get('jogador') or '').strip()
        email = (request.form.get('email') or '').strip()
        telefone = (request.form.get('telefone') or '').strip()
        
        foto_data = request.form.get('foto')
        foto = foto_data.decode('utf-8') if isinstance(foto_data, bytes) else foto_data

        if not nome or not email or not telefone:
            return jsonify({'ok': False, 'error': 'Nome, e-mail e telefone são obrigatórios'}), 400

        new_player_id = jogador(nome=nome, email=email, telefone=telefone, foto=foto)
        if not new_player_id:
            raise Exception("Falha ao criar/atualizar jogador")

        mode = current_app.config.get('GAME_MODE', 'evento')
        if mode == 'evento':
            global is_game_active, game_timer, last_player_data
            if is_game_active:
                return jsonify({'ok': False, 'error': 'Jogo em andamento. Aguarde por favor.'}), 423
            
            is_game_active = True
            
            last_player_data = {
                'id_jogador': new_player_id, 'jogador': nome, 'email': email,
                'telefone': telefone, 'foto': foto
            }
            
            if game_timer: game_timer.cancel()
            game_timer = threading.Timer(GAME_DURATION_SECONDS, force_end_game)
            game_timer.start()
            
            socketio.emit('game_start', last_player_data, namespace='/game')
            socketio.emit('game_state', {'is_active': True}, namespace='/game')
            return jsonify(ok=True, mode='evento'), 200
        else:
            redirect_url = url_for('routes.game') + f"?autostart=1&id_jogador={new_player_id}&nome={quote(nome)}"
            return jsonify(ok=True, mode='testes', redirect_url=redirect_url), 200
            
    except Exception as e:
        current_app.logger.error(f"ERRO NA ROTA / (login): {e}")
        traceback.print_exc()
        return jsonify({'ok': False, 'error': 'Erro interno no servidor'}), 500

@routes.route('/game')
def game():
    return render_template('game.html')

@routes.route('/submit_score', methods=['POST'])
def submit_score():
    global is_game_active, game_timer, last_player_data
    data = request.get_json(silent=True) or request.form
    id_jogador = data.get('id_jogador')
    score = int(data.get('score', 0))
    game_time = int(data.get('game_time', 0))

    if partida(id_jogador, game_time, score):
        if game_timer: game_timer.cancel(); game_timer = None
        if is_game_active:
            is_game_active = False
            last_player_data = None
            socketio.emit('game_state', {'is_active': False}, namespace='/game')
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
            
            if isinstance(foto_bytes, bytes):
                player_data['foto'] = foto_bytes.decode('utf-8')
                
            jogadores_processed.append(player_data)
            
        return render_template('leaderboard.html', jogadores=jogadores_processed)
    except Exception as e:
        current_app.logger.error(f"ERRO AO PROCESSAR LEADERBOARD: {e}")
        return render_template('leaderboard.html', jogadores=[])


@routes.route('/admin', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'GET':
        return render_template('admin.html')
    user = request.form.get('username','')
    pwd = request.form.get('password','')
    if user == os.getenv('ADMIN_USERNAME') and pwd == os.getenv('ADMIN_PASSWORD'):
        session['is_admin'] = True
        return redirect(url_for('routes.admin_panel'))
    flash('Credenciais inválidas', 'danger')
    return redirect(url_for('routes.admin_login'))

@routes.route('/admin/painel')
def admin_panel():
    if not session.get('is_admin'): return redirect(url_for('routes.admin_login'))
    mode = current_app.config.get('GAME_MODE', 'evento')
    
    global app_instance
    if app_instance is None:
        app_instance = current_app._get_current_object()
        
    return render_template('admin_panel.html', mode=mode, is_game_active=is_game_active)

@routes.route('/admin/set_mode', methods=['POST'])
def admin_set_mode():
    if not session.get('is_admin'): return redirect(url_for('routes.admin_login'))
    mode = request.form.get('mode')
    if mode in ('evento','testes'):
        current_app.config['GAME_MODE'] = mode
        flash(f'Modo alterado para: {mode}', 'success')
    return redirect(url_for('routes.admin_panel'))

@routes.route('/admin/reset_game_state', methods=['POST'])
def admin_reset_game_state():
    if not session.get('is_admin'): return redirect(url_for('routes.admin_login'))
    global is_game_active, game_timer, last_player_data
    if game_timer: game_timer.cancel(); game_timer = None
    is_game_active = False
    last_player_data = None
    socketio.emit('game_state', {'is_active': False}, namespace='/game')
    flash('O estado do jogo foi reiniciado manualmente.', 'info')
    return redirect(url_for('routes.admin_panel'))
    
@routes.route('/admin/reload_game', methods=['POST'])
def admin_reload_game():
    if not session.get('is_admin'): return redirect(url_for('routes.admin_login'))
    global is_game_active, game_timer, last_player_data
    if is_game_active and last_player_data:
        if game_timer: game_timer.cancel()
        game_timer = threading.Timer(GAME_DURATION_SECONDS, force_end_game)
        game_timer.start()
        socketio.emit('game_start', last_player_data, namespace='/game')
        flash(f"Jogo para '{last_player_data['jogador']}' recarregado.", 'success')
    else:
        flash("Nenhum jogo ativo para recarregar.", 'danger')
    return redirect(url_for('routes.admin_panel'))

@routes.route('/admin/logout')
def admin_logout():
    session.pop('is_admin', None)
    flash('Sessão encerrada', 'info')
    return redirect(url_for('routes.admin_login'))

