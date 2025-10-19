from flask import current_app
from .config import mysql

def get_db():
    return mysql.connection

def jogador(nome, telefone=None, email=None, foto=None):
    try:
        conn = get_db()
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO jogadores (nome, telefone, email, foto)
                VALUES (%s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    telefone = VALUES(telefone),
                    email = VALUES(email),
                    foto = VALUES(foto)
            """, (nome, telefone, email, foto))
            
            conn.commit()
            
            cur.execute("SELECT id_jogador FROM jogadores WHERE email=%s", (email,))
            row = cur.fetchone()
            return (row['id_jogador'] if isinstance(row, dict) else row[0]) if row else None
            
    except Exception:
        current_app.logger.exception("Erro em jogador()")
        return None

def partida(id_jogador, tempo, score):
    try:
        conn = get_db()
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO partidas (id_jogador, tempo, score) VALUES (%s,%s,%s)",
                (int(id_jogador), int(tempo), int(score))
            )
            conn.commit()
            return True
    except Exception:
        current_app.logger.exception("Erro em partida()")
        return False

def salvar_partida_por_nome(nome, tempo, score, telefone=None, email=None):
    try:
        id_j = jogador(nome, telefone=telefone, email=email)
        if not id_j:
            return False
        return partida(id_j, tempo, score)
    except Exception:
        current_app.logger.exception("Erro ao salvar partida por nome")
        return False

def obter_leaderboard(limit=5):
    try:
        conn = get_db()
        with conn.cursor() as cur:
            
            query = """
                SELECT j.nome, j.email, j.telefone, j.foto, MAX(p.score) AS score
                FROM partidas p
                JOIN jogadores j ON j.id_jogador = p.id_jogador
                GROUP BY j.id_jogador, j.nome, j.email, j.telefone, j.foto
                ORDER BY score DESC
            """
            params = ()

            if limit is not None:
                query += " LIMIT %s"
                params = (limit,)
            
            cur.execute(query, params)
            return cur.fetchall()
    except Exception:
        current_app.logger.exception("Erro ao carregar leaderboard")
        return []

def insert_score(name, score, time=0):
    return salvar_partida_por_nome(name, time or 0, score)


def resetar_leaderboard():
    try:
        conn = get_db()
        with conn.cursor() as cur:
            cur.execute("TRUNCATE TABLE partidas;")
            conn.commit()
            return True
    except Exception as e:
        current_app.logger.exception(f"Erro ao resetar leaderboard: {e}")
        conn.rollback()
        return False
