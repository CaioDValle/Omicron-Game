from flask_socketio import SocketIO, emit
from flask import request

socketio = SocketIO(cors_allowed_origins="*")

@socketio.on('connect', namespace='/game')
def on_connect_game():
   
    from . import routes
    print(f"Cliente conectado ao namespace /game: {request.sid}")
    emit('game_state', {'is_active': routes.is_game_active}, to=request.sid, namespace='/game')

@socketio.on('game_over', namespace='/game')
def on_game_over(data):
    from . import routes
    
    if routes.game_timer:
        routes.game_timer.cancel()
        routes.game_timer = None

    if routes.is_game_active:
        print(f"Evento 'game_over' recebido. A libertar o estado do jogo.")
        routes.is_game_active = False
        
        
        socketio.emit('game_state', {'is_active': False}, broadcast=True, namespace='/game')

