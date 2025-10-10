from flask_socketio import SocketIO, emit
from flask import request

socketio = SocketIO(cors_allowed_origins="*")

@socketio.on('connect', namespace='/game')
def on_connect_game():
    """
    Este evento é disparado toda vez que um novo jogador
    abre a página /game e se conecta ao WebSocket.
    """
    print(f"Cliente conectado ao namespace /game: {request.sid}")

