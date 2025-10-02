from flask import Blueprint, render_template, request, redirect, jsonify
from .models import jogador, salvar_partida_por_nome, obter_leaderboard

routes = Blueprint('routes', __name__)

@routes.route('/', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        nome = (request.form.get('jogador') or '').strip()
        email = (request.form.get('email') or '').strip()
        telefone = (request.form.get('telefone') or '').strip()
        if not nome:
            return "Nome do jogador é obrigatório", 400

        try:
           
            jogador(nome, telefone, email)
        except Exception:
            pass

    
        if request.headers.get('Sec-Fetch-Mode') == 'navigate':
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
    tempo = int(data.get('game_time') or data.get('tempo') or 0)
    pares = int(data.get('pares') or 0)

    if not nome:
        return jsonify({'error': 'nome ausente'}), 400

    if salvar_partida_por_nome(nome, tempo, pares):
        return ('', 204)
    return jsonify({'error': 'Erro ao salvar'}), 500

@routes.route('/leaderboard')
def leaderboard():
    jogadores = obter_leaderboard(5)
    return render_template('leaderboard.html', jogadores=jogadores)