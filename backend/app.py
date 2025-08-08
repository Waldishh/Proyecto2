

from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from werkzeug.security import check_password_hash, generate_password_hash
from flask_mail import Mail, Message
import secrets
from datetime import datetime, timedelta
from datetime import date
app = Flask(__name__)
CORS(app)

# Configuración para envío de correo
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = 'huancaalejandro45@gmail.com'  # Tu correo
app.config['MAIL_PASSWORD'] = 'ikvkwobmspjguzax'  # Contraseña de aplicación sin espacios
app.config['MAIL_DEFAULT_SENDER'] = 'huancaalejandro45@gmail.com'
mail = Mail(app)

# Función para obtener conexión MySQL
def get_db_connection():
    return mysql.connector.connect(
        host='localhost',
        user='waldis',
        password='waldis4545',
        database='gestion_de_ventas',
        port=3307
    )

def generar_token():
    return secrets.token_urlsafe(32)

@app.route('/api/login', methods=['POST'])
def login():
    datos = request.get_json()
    usuario = datos.get('usuario')
    clave = datos.get('clave')

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM usuarios WHERE nombre_usuario=%s", (usuario,))
    resultado = cursor.fetchone()
    cursor.close()
    conn.close()

    if resultado:
        hash_guardado = resultado['clave']
        # Comparar contraseña ingresada con la almacenada (hasheada o texto plano)
        if hash_guardado == clave or check_password_hash(hash_guardado, clave):
            return jsonify({
                "success": True,
                "id_usuario": resultado['id_usuario'],
                "rol": resultado['rol']
            })

    return jsonify({"success": False, "mensaje": "Usuario o contraseña incorrectos"})

@app.route('/api/registro', methods=['POST'])
def registro():
    datos = request.get_json()
    nombre = datos.get('nombre')
    apellido = datos.get('apellido')
    usuario = datos.get('usuario')  # nombre_usuario en DB
    correo = datos.get('correo')
    celular = datos.get('celular')
    clave = datos.get('clave')

    # Validar que no falten campos
    if not all([nombre, apellido, usuario, correo, celular, clave]):
        return jsonify({'success': False, 'mensaje': 'Faltan datos obligatorios'}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        # Validar si el nombre de usuario ya existe
        cursor.execute("SELECT id_usuario FROM usuarios WHERE nombre_usuario = %s", (usuario,))
        if cursor.fetchone():
            return jsonify({'success': False, 'mensaje': 'El usuario ya existe'}), 409

        # Validar si el correo ya existe
        cursor.execute("SELECT id_usuario FROM usuarios WHERE correo = %s", (correo,))
        if cursor.fetchone():
            return jsonify({'success': False, 'mensaje': 'El correo ya está registrado'}), 409

        # Encriptar la contraseña
        clave_hash = generate_password_hash(clave)

        # Insertar nuevo usuario
        cursor.execute("""
            INSERT INTO usuarios 
                (nombre, apellido, nombre_usuario, correo, celular, clave, rol, estado, fecha_registro, ultimo_acceso)
            VALUES 
                (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            nombre,
            apellido,
            usuario,
            correo,
            celular,
            clave_hash,
            'empleado',              # Rol por defecto
            'activo',                # Estado por defecto
            datetime.now(),          # Fecha de registro actual
            None                     # Último acceso en NULL
        ))

        conn.commit()
        return jsonify({'success': True, 'mensaje': 'Usuario registrado correctamente'})

    except Exception as e:
        print("Error en registro:", e)
        return jsonify({'success': False, 'mensaje': 'Error interno del servidor'}), 500

    finally:
        cursor.close()
        conn.close()

@app.route('/api/recuperar-contrasena', methods=['POST'])
def recuperar_contrasena():
    try:
        datos = request.get_json()
        correo = datos.get('correo')
        if not correo:
            return jsonify({'success': False, 'mensaje': 'Debe enviar el correo'}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM usuarios WHERE correo = %s", (correo,))
        usuario = cursor.fetchone()

        if not usuario:
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'mensaje': 'Correo no registrado'}), 404

        token = generar_token()

        cursor.execute(
            "INSERT INTO tokens_reset (id_usuario, token, creado_en) VALUES (%s, %s, %s)",
            (usuario['id_usuario'], token, datetime.now())
        )
        conn.commit()
        cursor.close()
        conn.close()

        url_restablecer = f"http://localhost:3000/resetear-password?token={token}"

        msg = Message("Recuperación de contraseña", recipients=[correo])
        msg.body = f"Hola {usuario['nombre_usuario']},\n\nPara restablecer tu contraseña, haz clic en el siguiente enlace:\n\n{url_restablecer}\n\nSi no solicitaste este cambio, ignora este mensaje."
        mail.send(msg)

        return jsonify({'success': True, 'mensaje': 'Se ha enviado un correo para recuperar la contraseña'})
    except Exception:
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'mensaje': 'Error interno del servidor'}), 500

@app.route('/api/restablecer-contrasena', methods=['POST'])
def restablecer_contrasena():
    data = request.get_json()
    token = data.get('token')
    nueva_contrasena = data.get('nuevaContrasena')

    if not token or not nueva_contrasena:
        return jsonify({'success': False, 'message': 'Token y nueva contraseña son requeridos'}), 400

    if len(nueva_contrasena) < 6:
        return jsonify({'success': False, 'message': 'La contraseña debe tener al menos 6 caracteres'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT id_usuario, creado_en FROM tokens_reset WHERE token = %s", (token,))
        token_data = cursor.fetchone()

        if not token_data:
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'message': 'Token inválido'}), 400

        creado_en = token_data['creado_en']
        if datetime.now() > creado_en + timedelta(hours=1):
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'message': 'Token expirado'}), 400

        id_usuario = token_data['id_usuario']
        clave_hashed = generate_password_hash(nueva_contrasena)

        cursor.execute("UPDATE usuarios SET clave = %s WHERE id_usuario = %s", (clave_hashed, id_usuario))
        conn.commit()

        cursor.execute("DELETE FROM tokens_reset WHERE token = %s", (token,))
        conn.commit()

        cursor.close()
        conn.close()

        return jsonify({'success': True, 'message': 'Contraseña restablecida correctamente'}), 200

    except Exception as e:
        print("Error en restablecer_contrasena:", e)
        return jsonify({'success': False, 'message': f'Error interno del servidor: {str(e)}'}), 500


@app.route('/api/productos', methods=['GET'])
def listar_productos():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id_producto, nombre_producto, precio, descripcion, categoria, cantidad_disponible FROM productos")
    productos = cursor.fetchall()
    cursor.close()
    conn.close()

    lista_productos = []
    for p in productos:
        lista_productos.append({
            'id_producto': p[0],
            'nombre_producto': p[1],
            'precio': float(p[2]),
            'descripcion': p[3],
            'categoria': p[4],
            'cantidad_disponible': p[5],
        })

    return jsonify(lista_productos)


@app.route('/api/registrar_venta', methods=['POST'])
def registrar_venta():
    print("Entrando a registrar_venta")
    data = request.get_json()
    print("Datos recibidos en registrar_venta:", data)

    productos = data.get('productos', [])
    total = float(data.get('total', 0))
    metodo_pago = data.get('metodo_pago', 'efectivo')

    id_cliente = data.get('id_cliente')  
    nombre = data.get('nombre', '').strip()
    telefono = data.get('telefono', '').strip()
    direccion = data.get('direccion', '').strip()
    correo = data.get('correo', '').strip()
    notas = data.get('notas', '').strip()

    id_usuario = data.get('id_usuario', 1) 

    if not productos:
        print("No se recibieron productos")
        return jsonify({"error": "No se recibieron productos"}), 400

    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        if not id_cliente:
            if not nombre:
                print("Nombre cliente obligatorio")
                return jsonify({"error": "El nombre del cliente es obligatorio"}), 400

            cliente_existente = None

            if correo:
                cursor.execute("SELECT id_cliente FROM clientes WHERE correo_electronico = %s", (correo,))
                cliente_existente = cursor.fetchone()

            if not cliente_existente and nombre:
                cursor.execute("SELECT id_cliente FROM clientes WHERE nombre = %s", (nombre,))
                cliente_existente = cursor.fetchone()

            if cliente_existente:
                id_cliente = cliente_existente[0]
            else:
                cursor.execute("""
                    INSERT INTO clientes (nombre, telefono, direccion, correo_electronico, fecha_registro, notas)
                    VALUES (%s, %s, %s, %s, CURDATE(), %s)
                """, (nombre, telefono, direccion, correo, notas))
                id_cliente = cursor.lastrowid

        ahora = datetime.now()
        fecha_venta = ahora.date()
        hora_venta = ahora.time().replace(microsecond=0)

        cursor.execute("""
            INSERT INTO ventas (id_cliente, fecha_venta, hora_venta, total_venta, metodo_pago, estado_venta, descuento, id_usuario)
            VALUES (%s, %s, %s, %s, %s, 'pagada', 0, %s)
        """, (id_cliente, fecha_venta, hora_venta, total, metodo_pago, id_usuario))

        id_venta = cursor.lastrowid
        print(f"[DEBUG] Venta insertada con id_venta: {id_venta}")

        for producto in productos:
            cantidad = int(producto['cantidad'])
            precio_unitario = float(producto['precio_unitario'])
            id_producto = int(producto['id_producto'])
            subtotal = cantidad * precio_unitario

            cursor.execute("""
                INSERT INTO detalle_ventas (id_venta, id_producto, cantidad, precio_unitario, total)
                VALUES (%s, %s, %s, %s, %s)
            """, (id_venta, id_producto, cantidad, precio_unitario, subtotal))

            print(f"[DEBUG] Detalle insertado: id_venta={id_venta}, id_producto={id_producto}, cantidad={cantidad}")

            cursor.execute("""
                UPDATE productos
                SET cantidad_disponible = cantidad_disponible - %s
                WHERE id_producto = %s
            """, (cantidad, id_producto))

        conn.commit()
        return jsonify({"mensaje": "Venta registrada correctamente", "id_venta": id_venta}), 200

    except Exception as e:
        if conn:
            conn.rollback()
        print("Error al registrar la venta:", e)
        return jsonify({
            "error": "Error al registrar la venta",
            "detalle": str(e)
        }), 500

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()



from flask import request, jsonify
from datetime import date

@app.route('/api/clientes', methods=['GET', 'POST'])
def api_clientes():
    if request.method == 'GET':
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id_cliente, nombre, telefono, direccion, correo_electronico, fecha_registro, notas
            FROM clientes
        """)
        clientes = cursor.fetchall()
        cursor.close()
        conn.close()
        lista_clientes = [
            {
                "id_cliente": c[0],
                "nombre": c[1],
                "telefono": c[2],
                "direccion": c[3],
                "correo_electronico": c[4],
                "fecha_registro": c[5],
                "notas": c[6],
            }
            for c in clientes
        ]
        return jsonify(lista_clientes)

    if request.method == 'POST':
        data = request.get_json()
        nombre = data.get('nombre')
        telefono = data.get('telefono', '')
        correo = data.get('correo', '')
        clave = data.get('clave', 'cliente123')
        notas = data.get('notas', '')  # ✅ Agregado

        if not nombre:
            return jsonify({"error": "El nombre es obligatorio"}), 400

        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                INSERT INTO clientes (nombre, telefono, correo_electronico, fecha_registro, clave, notas)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (nombre, telefono, correo, date.today(), clave, notas))  # ✅ Agregado `notas`
            conn.commit()
            id_cliente = cursor.lastrowid
        except Exception as e:
            conn.rollback()
            return jsonify({"error": str(e)}), 500
        finally:
            cursor.close()
            conn.close()

        return jsonify({
            "id_cliente": id_cliente,
            "nombre": nombre,
            "telefono": telefono,
            "correo": correo,
            "clave": clave,
            "notas": notas  # ✅ Agregado al response
        }), 201


@app.route('/api/ventas', methods=['GET'])
def api_ventas():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        # Obtener ventas principales
        cursor.execute("""
            SELECT v.id_venta, v.fecha_venta, v.hora_venta, v.total_venta, v.metodo_pago, v.estado_venta, v.descuento,
                   c.nombre AS cliente_nombre,
                   u.nombre_usuario AS usuario_nombre
            FROM ventas v
            JOIN clientes c ON v.id_cliente = c.id_cliente
            JOIN usuarios u ON v.id_usuario = u.id_usuario
            ORDER BY v.fecha_venta DESC, v.hora_venta DESC
        """)
        ventas = cursor.fetchall()

        # Para cada venta, obtener los detalles de productos
        for venta in ventas:
            cursor.execute("""
                SELECT dv.id_producto, p.nombre_producto, dv.cantidad, dv.precio_unitario, dv.total
                FROM detalle_ventas dv
                JOIN productos p ON dv.id_producto = p.id_producto
                WHERE dv.id_venta = %s
            """, (venta['id_venta'],))
            detalles = cursor.fetchall()
            venta['detalle'] = detalles

        return jsonify(ventas)

    except Exception as e:
        print("Error al obtener ventas:", e)
        return jsonify({"error": "Error al obtener ventas"}), 500
    finally:
        cursor.close()
        conn.close()


    # Para cada venta, traer detalles (productos)
    

from datetime import datetime, date
from flask import jsonify

@app.route('/api/historial_completo', methods=['GET'])
def historial_completo():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Traer ventas con detalle de productos
        cursor.execute("""
    SELECT 
        v.id_venta AS id,
        v.fecha_venta AS fecha,
        TIME_FORMAT(v.hora_venta, '%H:%i:%s') AS hora,
        v.total_venta AS total,
        v.metodo_pago,
        v.estado_venta AS estado,
        v.descuento,
        c.nombre AS cliente,
        u.nombre_usuario AS registrado_por,
        d.id_producto,
        p.nombre_producto,
        d.cantidad,
        d.precio_unitario,
        (d.cantidad * d.precio_unitario) AS total_producto,
        'venta' AS tipo
    FROM ventas v
    JOIN clientes c ON v.id_cliente = c.id_cliente
    JOIN usuarios u ON v.id_usuario = u.id_usuario
    JOIN detalle_ventas d ON v.id_venta = d.id_venta
    JOIN productos p ON d.id_producto = p.id_producto
    ORDER BY v.fecha_venta DESC, v.hora_venta DESC
""")

        ventas_raw = cursor.fetchall()

        # Traer pedidos con detalle de productos
        cursor.execute("""
    SELECT 
        p.id_pedido AS id,
        p.fecha_entrega AS fecha,
        TIME_FORMAT(p.hora_entrega, '%H:%i:%s') AS hora,
        p.total_pedido AS total,
        NULL AS metodo_pago,
        p.estado_pedido AS estado,
        0 AS descuento,
        p.adelanto,
        p.saldo,
        c.nombre AS cliente,
        u.nombre_usuario AS registrado_por,
        dp.id_producto,
        pr.nombre_producto,
        dp.cantidad,
        dp.precio_unitario,
        (dp.cantidad * dp.precio_unitario) AS total_producto,
        'pedido' AS tipo
    FROM pedidos p
    JOIN clientes c ON p.id_cliente = c.id_cliente
    JOIN usuarios u ON p.id_usuario = u.id_usuario
    JOIN detalle_pedidos dp ON p.id_pedido = dp.id_pedido
    JOIN productos pr ON dp.id_producto = pr.id_producto
    ORDER BY p.id_pedido DESC
""")

        pedidos_raw = cursor.fetchall()

        # Función para agrupar productos por venta/pedido
        def agrupar(rows):
            agrupados = {}
            for row in rows:
                clave = row['id']
                if clave not in agrupados:
                    agrupados[clave] = {
                        "tipo": row['tipo'],
                        "id": row['id'],
                        "fecha": row['fecha'].strftime("%Y-%m-%d") if isinstance(row['fecha'], (datetime, date)) else str(row['fecha']),
                        "hora": str(row['hora']),
                        "cliente": row['cliente'],
                        "registrado_por": row['registrado_por'],
                        "metodo_pago": row.get('metodo_pago'),
                        "estado": row['estado'],
                        "total": float(row['total']),
                        "descuento": float(row.get('descuento') or 0),
                        "adelanto": float(row.get('adelanto') or 0),
                        "saldo": float(row.get('saldo') or 0),
                        "productos": []
                    }
                agrupados[clave]["productos"].append({
                    "id_producto": row['id_producto'],
                    "nombre_producto": row['nombre_producto'],
                    "cantidad": row['cantidad'],
                    "precio_unitario": float(row['precio_unitario']),
                    "total": float(row['total_producto'])
                })
            return list(agrupados.values())

        # Agrupar cada lista
        ventas = agrupar(ventas_raw)
        pedidos = agrupar(pedidos_raw)

        # Ordenar cada lista por fecha y hora descendente
        ventas.sort(key=lambda x: (x['fecha'], x['hora']), reverse=True)
        pedidos.sort(key=lambda x: x['id'], reverse=True)

        return jsonify({
            "ventas": ventas,
            "pedidos": pedidos
        }), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": "Error al obtener historial completo", "detalle": str(e)}), 500

    finally:
        cursor.close()
        conn.close()



# Cpmponente Productos
# registrar eliminar actuializar productos

@app.route('/api/productos2', methods=['GET'])
def obtener_productos():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM productos WHERE eliminado = 0")
    productos = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(productos)

# 2️⃣ Agregar un nuevo producto
@app.route('/api/productos2', methods=['POST'])
def agregar_producto():
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO productos 
        (nombre_producto, precio, descripcion, categoria, cantidad_disponible, eliminado)
        VALUES (%s, %s, %s, %s, %s, 0)
    """, (
        data['nombre_producto'],
        data['precio'],
        data['descripcion'],
        data['categoria'],
        data['cantidad_disponible']
    ))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'mensaje': 'Producto agregado exitosamente'}), 201

# 3️⃣ Editar un producto existente
@app.route('/api/productos2/<int:id_producto>', methods=['PUT'])
def editar_producto(id_producto):
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE productos SET
            nombre_producto = %s,
            precio = %s,
            descripcion = %s,
            categoria = %s,
            cantidad_disponible = %s
        WHERE id_producto = %s
    """, (
        data['nombre_producto'],
        data['precio'],
        data['descripcion'],
        data['categoria'],
        data['cantidad_disponible'],
        id_producto
    ))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'mensaje': 'Producto actualizado correctamente'})

# 4️⃣ Eliminar un producto (lógicamente)
@app.route('/api/productos2/<int:id_producto>', methods=['DELETE'])
def eliminar_producto(id_producto):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE productos SET eliminado = 1 WHERE id_producto = %s", (id_producto,))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'mensaje': 'Producto eliminado lógicamente'})


@app.route('/api/productos3', methods=['GET'])
def listar_productos_saltenas():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM productos WHERE eliminado = 0 AND categoria = 'salteña'")
    productos = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(productos)


from flask import request, jsonify

@app.route('/api/registrar_reserva', methods=['POST'])
def registrar_reserva():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No se recibieron datos JSON"}), 400

        reserva = data.get('reserva')
        productos = data.get('productos')

        if not reserva or not productos:
            return jsonify({"error": "Faltan datos en la reserva o productos"}), 400

        if all(int(p.get('cantidad', 0)) <= 0 for p in productos):
            return jsonify({"error": "Debe seleccionar al menos un producto con cantidad mayor a 0"}), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        id_cliente = reserva.get('id_cliente')
        nombre = reserva.get('nombre')

        # Si no se proporciona un id_cliente válido, buscar por correo o registrar nuevo cliente
        if not id_cliente:
            cursor.execute("SELECT id_cliente, nombre FROM clientes WHERE correo_electronico = %s", (reserva.get('correo_electronico'),))
            cliente = cursor.fetchone()

            if cliente:
                id_cliente = cliente[0]
                nombre = cliente[1]
            else:
                # Insertar nuevo cliente
                sql_cliente = """
                    INSERT INTO clientes (nombre, telefono, direccion, correo_electronico, fecha_registro, notas)
                    VALUES (%s, %s, %s, %s, CURDATE(), %s)
                """
                cursor.execute(sql_cliente, (
                    reserva.get('nombre'),
                    reserva.get('telefono'),
                    reserva.get('direccion', ''),
                    reserva.get('correo_electronico'),
                    reserva.get('notas', '')
                ))
                id_cliente = cursor.lastrowid
                nombre = reserva.get('nombre')

        id_usuario = reserva.get('id_usuario') or 1
        total_pedido = float(reserva.get('total_pedido', 0))
        adelanto = float(reserva.get('adelanto', 0))
        saldo = float(reserva.get('saldo', 0))
        notas = reserva.get('notas', '')
        estado = reserva.get('estado') or 'pendiente'

        sql_pedido = """
            INSERT INTO pedidos (id_cliente, id_usuario, fecha_pedido, estado_pedido, fecha_entrega, hora_entrega, celular_cliente, total_pedido, adelanto, saldo, notas)
            VALUES (%s, %s, CURDATE(), %s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor.execute(sql_pedido, (
            id_cliente,
            id_usuario,
            estado,
            reserva.get('fecha_entrega'),
            reserva.get('hora_entrega'),
            reserva.get('telefono'),
            total_pedido,
            adelanto,
            saldo,
            notas
        ))
        id_pedido = cursor.lastrowid

        telefono = reserva.get('telefono') or 'Sin teléfono'
        correo = reserva.get('correo_electronico') or 'sin_correo@example.com'

        sql_evento = """
            INSERT INTO eventos (
                titulo, descripcion, fecha, hora, tipo_evento, id_pedido,
                cliente_nombre, cliente_telefono, cliente_correo, estado, total, notas
            ) VALUES (%s, %s, %s, %s, 'reserva', %s, %s, %s, %s, %s, %s, %s)
        """
        cursor.execute(sql_evento, (
            f"Reserva Pedido #{id_pedido}",
            "Reserva generada desde pedidos",
            reserva.get('fecha_entrega'),
            reserva.get('hora_entrega'),
            id_pedido,
            nombre,
            telefono,
            correo,
            estado,
            total_pedido,
            notas
        ))

        sql_detalle = """
            INSERT INTO detalle_pedidos (id_pedido, id_producto, cantidad, precio_unitario)
            VALUES (%s, %s, %s, %s)
        """
        for producto in productos:
            cantidad = int(producto.get('cantidad', 0))
            if cantidad > 0:
                cursor.execute(sql_detalle, (
                    id_pedido,
                    producto.get('id_producto'),
                    cantidad,
                    float(producto.get('precio_unitario', 0))
                ))

        conn.commit()
        cursor.close()
        conn.close()

        return jsonify({"mensaje": "Reserva registrada correctamente"})

    except Exception as e:
        return jsonify({"error": f"Error interno del servidor: {str(e)}"}), 500

@app.route('/api/eventos', methods=['GET'])
def obtener_eventos():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        filtro_fecha = request.args.get('fecha', 'todos')
        filtro_estado = request.args.get('estado', 'todos')

        condiciones = []
        params = []

        hoy = date.today()

        if filtro_fecha == 'hoy':
            condiciones.append("fecha = %s")
            params.append(hoy.strftime('%Y-%m-%d'))
        elif filtro_fecha == 'semana':
            inicio_semana = hoy - timedelta(days=hoy.weekday())
            fin_semana = inicio_semana + timedelta(days=6)
            condiciones.append("fecha BETWEEN %s AND %s")
            params.extend([inicio_semana.strftime('%Y-%m-%d'), fin_semana.strftime('%Y-%m-%d')])
        elif filtro_fecha == 'mes':
            inicio_mes = hoy.replace(day=1)
            if hoy.month == 12:
                fin_mes = hoy.replace(day=31)
            else:
                fin_mes = (hoy.replace(month=hoy.month+1, day=1) - timedelta(days=1))
            condiciones.append("fecha BETWEEN %s AND %s")
            params.extend([inicio_mes.strftime('%Y-%m-%d'), fin_mes.strftime('%Y-%m-%d')])

        if filtro_estado != 'todos':
            condiciones.append("estado = %s")
            params.append(filtro_estado)

        where_clause = "WHERE " + " AND ".join(condiciones) if condiciones else ""

        sql = f"""
            SELECT * FROM eventos
            {where_clause}
            ORDER BY fecha, hora
        """

        cursor.execute(sql, params)
        eventos = cursor.fetchall()

        # Convertir campos date y time a string para JSON
        for evento in eventos:
            if isinstance(evento.get('fecha'), (datetime, date)):
                evento['fecha'] = evento['fecha'].strftime('%Y-%m-%d')
            if 'hora' in evento and evento['hora'] is not None:
                if isinstance(evento['hora'], timedelta):
                    total_seconds = int(evento['hora'].total_seconds())
                    horas = total_seconds // 3600
                    minutos = (total_seconds % 3600) // 60
                    evento['hora'] = f"{horas:02}:{minutos:02}"
                elif isinstance(evento['hora'], (datetime, time)):
                    evento['hora'] = evento['hora'].strftime('%H:%M:%S')

        cursor.close()
        conn.close()

        return jsonify(eventos)

    except Exception as e:
        print("Eventos encontrados con error:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route('/api/eventos/<int:id_evento>', methods=['PUT'])
def actualizar_estado_evento(id_evento):
    try:
        data = request.get_json()
        nuevo_estado = data.get('estado')

        if nuevo_estado not in ['pendiente', 'entregado', 'cancelado']:
            return jsonify({"error": "Estado inválido"}), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        sql = "UPDATE eventos SET estado = %s WHERE id_evento = %s"
        cursor.execute(sql, (nuevo_estado, id_evento))

        conn.commit()
        cursor.close()
        conn.close()

        return jsonify({"mensaje": "Estado actualizado correctamente"})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/usuarios', methods=['GET'])
def obtener_usuarios():
    """
    Obtiene todos los usuarios activos desde la base de datos
    incluyendo todos los campos importantes para mostrar en el frontend.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT 
              id_usuario,             -- ID único
              nombre_usuario,         -- Nombre de usuario (para login)
              nombre,                 -- Nombre real
              apellido,               -- Apellido real
              correo,                 -- Correo electrónico
              celular,                -- Teléfono o celular
              fecha_registro,         -- Fecha de creación
              ultimo_acceso,         -- Última vez que accedió
              rol,                    -- admin o empleado
              estado                  -- activo o inactivo
            FROM usuarios
            WHERE estado = 'activo'   -- Opcional: solo traer usuarios activos
        """)
        usuarios = cursor.fetchall()
        return jsonify(usuarios)
    except Exception as e:
        print("Error al obtener usuarios:", e)
        # Devolver lista vacía y código 500 si hay error
        return jsonify([]), 500
    finally:
        cursor.close()
        conn.close()

# evita que el navegador almacene en caché las respuestas
@app.after_request
def no_cache(response):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response



if __name__ == '__main__':
    app.run(debug=True, port=5000)

