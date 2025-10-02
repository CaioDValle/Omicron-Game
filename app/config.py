import os
from pathlib import Path
from flask_mysqldb import MySQL
from dotenv import load_dotenv

mysql = MySQL()

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")
if not os.getenv("MYSQL_HOST"):
    load_dotenv(BASE_DIR / "app" / "bd.env")

def init_db(app):
    # garante defaults para evitar KeyError
    app.config['MYSQL_HOST'] = os.getenv('MYSQL_HOST', '127.0.0.1')
    app.config['MYSQL_USER'] = os.getenv('MYSQL_USER', '')
    app.config['MYSQL_PASSWORD'] = os.getenv('MYSQL_PASSWORD', '')
    app.config['MYSQL_DB'] = os.getenv('MYSQL_DB', '')
    app.config['MYSQL_PORT'] = int(os.getenv('MYSQL_PORT', '3306'))
    app.config.setdefault('MYSQL_CURSORCLASS', 'DictCursor')
    mysql.init_app(app)