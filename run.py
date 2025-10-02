import os
from flask import Flask
from app.routes import routes
from app.config import init_db
from app.socketio_instance import socketio

BASE_DIR = os.path.dirname(__file__)

app = Flask(
    __name__,
    static_folder=os.path.join(BASE_DIR, 'static'),
    template_folder=os.path.join(BASE_DIR, 'static', 'templates'),  
    static_url_path='/static'
)
app.config['SECRET_KEY'] = '110407'

init_db(app)
socketio.init_app(app)
app.register_blueprint(routes)

if __name__ == '__main__':
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)