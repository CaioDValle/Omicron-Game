from flask_socketio import SocketIO, emit
from flask import request

socketio = SocketIO(cors_allowed_origins="*", async_mode="eventlet")

@socketio.on('connect', namespace='/game')
def on_connect_game():
    print('Cliente conectado em /game:', request.sid)

@socketio.on('my_event', namespace='/game')
def handle_my_event(json):
    print('received json:', json)
    emit('my_response', {'data': 'Message received!'}, to=request.sid, namespace='/game')

@socketio.on('play_game', namespace='/game')
def handle_play_game(data):
    try:
        player = data.get('player') or ''
    except (AttributeError, TypeError):
        
        print(f"Dados malformados recebidos de {request.sid}: {data}")
        return 

    print('play_game recebido de', request.sid, 'player=', player)
    socketio.emit('start_game', {'player': player}, broadcast=True, namespace='/game')