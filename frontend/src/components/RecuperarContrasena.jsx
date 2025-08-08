

import React, { useState } from 'react';

function RecuperarContrasena() {
  const [correo, setCorreo] = useState('');
  const [mensaje, setMensaje] = useState('');

  const enviarCorreo = async () => {
    const res = await fetch('http://localhost:5000/api/recuperar-contrasena', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo }),
    });

    const data = await res.json();
    setMensaje(data.mensaje);
  };

  // Objeto con estilos CSS
  const estilos = {
    contenedor: {
      maxWidth: '400px',
      margin: '50px auto',
      padding: '20px',
      borderRadius: '8px',
      boxShadow: '0 0 10px rgba(0,0,0,0.1)',
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f9f9f9',
      textAlign: 'center',
    },
    input: {
      width: '100%',
      padding: '10px',
      margin: '10px 0',
      borderRadius: '4px',
      border: '1px solid #ccc',
      fontSize: '16px',
    },
    boton: {
      width: '100%',
      padding: '10px',
      borderRadius: '4px',
      border: 'none',
      backgroundColor: '#007bff',
      color: 'white',
      fontSize: '16px',
      cursor: 'pointer',
    },
    mensaje: {
      marginTop: '15px',
      fontWeight: 'bold',
      color: mensaje.toLowerCase().includes('error') ? 'red' : 'green',
    },
  };

  return (
    <div style={estilos.contenedor}>
      <h2>Recuperar Contraseña</h2>
      <input
        type="email"
        placeholder="Correo"
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
        style={estilos.input}
      />
      <button onClick={enviarCorreo} style={estilos.boton}>
        Enviar
      </button>
      <p style={estilos.mensaje}>{mensaje}</p>
    </div>
  );
}

export default RecuperarContrasena;
