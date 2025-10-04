import os
import eventlet
eventlet.monkey_patch()
from flask import Flask
from app.routes import routes
from app.socketio_instance import socketio
from app.config import init_db  

BASE_DIR = os.path.dirname(__file__)

app = Flask(
    __name__,
    static_folder=os.path.join(BASE_DIR, 'static'),
    template_folder=os.path.join(BASE_DIR, 'static', 'templates'),
    static_url_path='/static'
)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev')

app.register_blueprint(routes)
socketio.init_app(app, cors_allowed_origins="*")

init_db(app)

if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=int(os.environ.get('PORT', 5000)), debug=True, use_reloader=False)