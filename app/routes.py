from flask import Blueprint, render_template, request, redirect, jsonify, current_app
from .models import jogador, obter_leaderboard, insert_score
from .socketio_instance import socketio

routes = Blueprint('routes', __name__)

@routes.route('/', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        nome = (request.form.get('jogador') or '').strip()
        email = (request.form.get('email') or '').strip()
        telefone = (request.form.get('telefone') or '').strip()
        foto = request.form.get('foto') or None

        # obrigatórios: nome, email e telefone
        if not nome or not email or not telefone:
            return "Nome, e-mail e telefone são obrigatórios", 400

        try:
            socketio.emit('game_start', {'jogador': nome}, broadcast=True, namespace='/game')
        except Exception:
             current_app.logger.warning("Falha ao emitir socketio")

        is_nav = (
            request.headers.get('Sec-Fetch-Mode') == 'navigate'
            or 'text/html' in (request.headers.get('Accept') or '')
        )
        if is_nav:
            return redirect('/game')
        return jsonify(ok=True), 200

    return render_template('login.html')

@routes.route('/game')
def game():
    return render_template('game.html')

@routes.route('/submit_score', methods=['POST'])
def submit_score():
    data = request.get_json(silent=True) or request.form
    nome = (data.get('name') or data.get('nome') or data.get('jogador') or '').strip()
    try:
        tempo = int((data.get('game_time') or data.get('tempo') or data.get('time') or 0) or 0)
    except Exception:
        tempo = 0
    try:
        score = int((data.get('score') or data.get('pontuacao') or 0) or 0)
    except Exception:
        score = 0

    if not nome or score <= 0:
        return jsonify({'error': 'dados inválidos'}), 400

    if insert_score(nome, score, tempo):
        return ('', 204)
    return jsonify({'error': 'Erro ao salvar'}), 500

@routes.route('/leaderboard')
def leaderboard():
    jogadores = obter_leaderboard(5)
    return render_template('leaderboard.html', jogadores=jogadores)

@routes.route('/leaderboard_data')
def leaderboard_data():
    try:
        items = obter_leaderboard(50)
        out = []
        for r in items:
            if isinstance(r, dict):
                out.append({'name': r.get('nome'), 'score': int(r.get('score') or 0)})
            else:
                out.append({'name': r[0], 'score': int(r[1] or 0)})
        return jsonify(out)
    except Exception:
        return jsonify([]), 200