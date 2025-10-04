import os
from pathlib import Path
from flask_mysqldb import MySQL
from dotenv import load_dotenv

CONFIG_DIR = Path(__file__).resolve().parent #caminho absoluto
load_dotenv(CONFIG_DIR / "bd.env")

mysql = MySQL()

def init_db(app):
    
    db_host = os.getenv('MYSQL_HOST')
    db_user = os.getenv('MYSQL_USER')
    db_password = os.getenv('MYSQL_PASSWORD')
    db_name = os.getenv('MYSQL_DB')
    
    if not all([db_host, db_user, db_password, db_name]):
        raise ValueError("Variáveis de ambiente do banco de dados não estão todas definidas.")
    
    app.config['MYSQL_HOST'] = db_host
    app.config['MYSQL_USER'] = db_user
    app.config['MYSQL_PASSWORD'] = db_password
    app.config['MYSQL_DB'] = db_name
    app.config.setdefault('MYSQL_CURSORCLASS', 'DictCursor') #usar dicionário em resultado
    
    mysql.init_app(app)