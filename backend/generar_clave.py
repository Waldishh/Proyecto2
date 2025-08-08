

from werkzeug.security import generate_password_hash

# Generar el hash de la nueva contraseña
nueva_clave = generate_password_hash("nueva123")
print(nueva_clave)
