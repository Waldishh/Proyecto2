

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

const Login = () => {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario: user, clave: pass }),
      });

      const data = await response.json();

      if (data.success) {
        setError("");
        // Guardar info si quieres usarla después
        localStorage.setItem("usuario", user);
        localStorage.setItem("id_usuario", data.id_usuario);
        localStorage.setItem("rol", data.rol);
        navigate("/menu");  // redirigir a menú después del login correcto
      } else {
        setError(data.mensaje || "Usuario o contraseña incorrectos");
      }
    } catch (error) {
      setError("Error al conectar con el servidor");
    }
  };

  return (
    <div className="login-container">
      <h2>Iniciar Sesión</h2>
      <form onSubmit={handleSubmit} className="login-form" autoComplete="off" noValidate>
        <input
          type="text"
          placeholder="Usuario"
          value={user}
          onChange={(e) => setUser(e.target.value)}
          required
          autoComplete="off"
          className="login-input"
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          required
          autoComplete="new-password"
          className="login-input"
        />
        {error && <p className="login-error">{error}</p>}
        <button type="submit" className="login-button">Entrar</button>
      </form>

      <div className="login-links">
        <button type="button" className="btn-link" onClick={() => navigate("/recuperar")}>
          ¿Olvidaste tu contraseña?
        </button>
        <button type="button" className="btn-link" onClick={() => navigate("/registro")}>
          Registrar nuevo usuario
        </button>
      </div>
    </div>
  );
};

export default Login;
