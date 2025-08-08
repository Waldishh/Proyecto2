


import mysql.connector

def get_db_connection():
    return mysql.connector.connect(
        host='localhost',
        user='waldis',
        password='waldis4545',
        database='gestion_de_ventas',
        port=3307  # cambia a 3306 si ese es tu puerto
    )

def insertar_productos():
    conn = get_db_connection()
    cursor = conn.cursor()

    productos = [
        ('Salteña de charque', 8.00, 'Salteña con carne de llama', 'salteña', 100),
        ('Salteña de fricase', 7.00, 'Salteña con carne de cerdo', 'salteña', 120),
        ('Salteña mixta', 7.00, 'Salteña con carne y pollo', 'salteña', 120),
        ('Salteña de pollo', 7.00, 'Salteña con pollo', 'salteña', 120),
        ('Salteña de carne', 7.00, 'Salteña con carne', 'salteña', 120),
        ('Coca Cola 3L', 17.00, 'Coca cola no retornable', 'bebida', 50),
        ('Coca Cola 3L', 13.00, 'Coca cola no retornable', 'bebida', 50),
        ('Coca Cola 2L', 10.00, 'Coca cola retornable', 'bebida', 50),
        ('Coca Cola 1.5L', 9.00, 'Coca cola retornable', 'bebida', 50),
        ('Coca Cola 600ml Popular', 6.00, 'Coca cola retornable', 'bebida', 50),
        ('Coca Cola 500ml', 7.00, 'Coca cola no retornable', 'bebida', 50),
        ('Coca Cola 300ml', 4.00, 'Coca cola no retornable', 'bebida', 50),
        ('Coca Cola Mini', 2.50, 'Coca cola retornable', 'bebida', 50),
        ('Fanta Naranja 2L', 13.00, 'Fanta no retornable', 'bebida', 50),
        ('Fanta Papaya 2L', 13.00, 'Fanta no retornable', 'bebida', 50),
        ('Fanta Naranja 600ml', 6.00, 'Fanta retornable', 'bebida', 50),
        ('Fanta Naranja Mini', 2.50, 'Fanta retornable', 'bebida', 50),
        ('Sprite Mini', 2.50, 'Sprite retornable', 'bebida', 50),
    ]

    sql = """
    INSERT INTO productos (nombre_producto, precio, descripcion, categoria, cantidad_disponible)
    VALUES (%s, %s, %s, %s, %s)
    """

    cursor.executemany(sql, productos)
    conn.commit()
    print(f"{cursor.rowcount} productos insertados correctamente.")

    cursor.close()
    conn.close()

if __name__ == "__main__":
    insertar_productos()
