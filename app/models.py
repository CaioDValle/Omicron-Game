from flask import current_app
from .config import mysql
from uuid import uuid4


def jogador(nome, telefone=None, email=None, foto=None):
    try:
        conn = mysql.connection
        cur = conn.cursor()
        cur.execute(
            "INSERT IGNORE INTO jogadores (nome, telefone, email, foto) VALUES (%s,%s,%s,%s)",
            (nome, telefone, email, foto)
        )
        conn.commit()
        cur.execute("SELECT id_jogador FROM jogadores WHERE nome=%s", (nome,))
        row = cur.fetchone()
        return (row['id_jogador'] if isinstance(row, dict) else row[0]) if row else None
    except Exception:
        current_app.logger.exception("Erro em jogador()")
        return None
    finally:
        try: cur.close()
        except Exception: pass

def partida(id_partida, id_jogador, tempo, pares_encontrados):
    try:
        conn = mysql.connection
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO partidas (id_jogador, tempo, pares_encontrados) VALUES (%s,%s,%s)",
            (int(id_jogador), int(tempo), int(pares_encontrados))
        )
        conn.commit()
        return True
    except Exception:
        current_app.logger.exception("Erro em partida()")
        return False
    finally:
        try: cur.close()
        except Exception: pass

def salvar_partida_por_nome(nome, tempo, pares_encontrados, telefone=None, email=None):
    try:
        id_j = jogador(nome, telefone=telefone, email=email)
        if not id_j:
            return False
        return partida(None, id_j, tempo, pares_encontrados)
    except Exception:
        current_app.logger.exception("Erro ao salvar partida por nome")
        return False

def obter_leaderboard(limit=50):
    try:
        conn = mysql.connection
        cur = conn.cursor()
        cur.execute("""
            SELECT j.nome, p.tempo
            FROM partidas p
            JOIN jogadores j ON j.id_jogador = p.id_jogador
            ORDER BY p.tempo ASC
            LIMIT %s
        """, (limit,))
        return cur.fetchall()
    except Exception:
        current_app.logger.exception("Erro ao carregar leaderboard")
        return []
    finally:
        try: cur.close()
        except Exception: pass


def insert_score(name, time, pares_encontrados):
    return salvar_partida_por_nome(name, time, pares_encontrados)