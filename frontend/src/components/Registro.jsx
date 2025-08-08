

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Registro.css";

const Registro = () => {
  const [usuario, setUsuario] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [correo, setCorreo] = useState("");
  const [celular, setCelular] = useState("");
  const [clave, setClave] = useState("");
  const [repetirClave, setRepetirClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [exito, setExito] = useState(false);
  const navigate = useNavigate();

  const handleRegistro = async (e) => {
    e.preventDefault();
    setMensaje("");
    setExito(false);

    if (clave !== repetirClave) {
      setMensaje("❌ Las contraseñas no coinciden");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario,
          nombre,
          apellido,
          correo,
          celular,
          clave,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setMensaje("✅ Usuario registrado correctamente");
        setExito(true);
        setTimeout(() => navigate("/"), 2000);
      } else {
        setMensaje(data.mensaje || "❌ Error al registrar");
      }
    } catch (error) {
      console.error("Error:", error);
      setMensaje("❌ Error al conectar con el servidor");
    }
  };

  return (
    <div className="registro-container">
      <h2 className="registro-title">Registrar nuevo usuario</h2>
      <form onSubmit={handleRegistro} autoComplete="off" className="registro-form">
        <input
          type="text"
          name="usuario"
          placeholder="Nombre de usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          required
          autoComplete="off"
          className="registro-input"
        />
        <input
          type="text"
          name="nombre"
          placeholder="Nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          autoComplete="off"
          className="registro-input"
        />
        <input
          type="text"
          name="apellido"
          placeholder="Apellido"
          value={apellido}
          onChange={(e) => setApellido(e.target.value)}
          required
          autoComplete="off"
          className="registro-input"
        />
        <input
          type="email"
          name="correo"
          placeholder="Correo"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
          autoComplete="off"
          className="registro-input"
        />
        <input
          type="tel"
          name="celular"
          placeholder="Celular"
          value={celular}
          onChange={(e) => setCelular(e.target.value)}
          required
          autoComplete="off"
          className="registro-input"
        />
        <input
          type={verClave ? "text" : "password"}
          name="clave"
          placeholder="Contraseña"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          required
          autoComplete="new-password"
          className="registro-input"
        />
        <input
          type={verClave ? "text" : "password"}
          name="repetirClave"
          placeholder="Repetir contraseña"
          value={repetirClave}
          onChange={(e) => setRepetirClave(e.target.value)}
          required
          autoComplete="new-password"
          className="registro-input"
        />
        <div className="checkbox-container">
          <input
            type="checkbox"
            checked={verClave}
            onChange={() => setVerClave(!verClave)}
            id="verClave"
          />
          <label htmlFor="verClave" className="checkbox-label">
            Mostrar contraseña
          </label>
        </div>
        <button type="submit" className="registro-button">
          Registrar
        </button>
      </form>
      {mensaje && (
        <p className={`mensaje ${exito ? "exito" : "error"}`}>
          {mensaje}
        </p>
      )}
    </div>
  );
};

export default Registro;
