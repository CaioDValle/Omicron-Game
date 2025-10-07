from flask import Blueprint, render_template, request, redirect, jsonify, current_app
from .models import jogador, obter_leaderboard, partida
from .socketio_instance import socketio

routes = Blueprint('routes', __name__)

@routes.route('/', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        nome = (request.form.get('jogador') or '').strip()
        email = (request.form.get('email') or '').strip()
        telefone = (request.form.get('telefone') or '').strip()
        foto = request.form.get('foto') or None

        if not nome or not email or not telefone:
            return "Nome, e-mail e telefone são obrigatórios", 400
        
        new_player_id = jogador(nome=nome, email=email, telefone=telefone, foto=foto)

        if not new_player_id:
            return jsonify({'error': 'Falha ao criar jogador'}), 500

        try:
            socketio.emit('game_start', {'jogador': nome, 'id_jogador': new_player_id}, broadcast=True, namespace='/game')
        except Exception:
            current_app.logger.warning("Falha ao emitir socketio")

        is_nav = (
            request.headers.get('Sec-Fetch-Mode') == 'navigate'
            or 'text/html' in (request.headers.get('Accept') or '')
        )
        if is_nav:
            return redirect(f'/game?id_jogador={new_player_id}')
        
        return jsonify(ok=True, id_jogador=new_player_id), 200

    return render_template('login.html')

@routes.route('/game')
def game():
    return render_template('game.html')

@routes.route('/submit_score', methods=['POST'])
def submit_score():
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

            out.append({
                'name': r.get('nome'), 
                'photo': foto_str,
                'score': int(r.get('score') or 0)
            })
                
        return jsonify(out)
    except Exception:
        current_app.logger.exception("Erro ao gerar dados do leaderboard")
        return jsonify([]), 500