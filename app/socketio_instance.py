from flask_socketio import SocketIO, emit
from flask import request

socketio = SocketIO(cors_allowed_origins="*")

@socketio.on('connect', namespace='/game')
def on_connect_game():
   
    from . import routes
    
    print(f"Cliente conectado ao namespace /game: {request.sid}")
    
    emit('game_state', {'is_active': routes.is_game_active}, to=request.sid, namespace='/game')

