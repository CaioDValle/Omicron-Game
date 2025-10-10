import os
from flask import Flask
from app.config import init_db
from app.routes import routes
from app.socketio_instance import socketio

def create_app():
    
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))

    
    app = Flask(
        __name__,
        template_folder=os.path.join(BASE_DIR, 'static', 'templates')
    )
    
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev')
    app.config['GAME_MODE'] = os.environ.get('GAME_MODE', 'evento') 

   
    init_db(app)

  
    app.register_blueprint(routes)


    socketio.init_app(app)
    
    return app

app = create_app()

if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)