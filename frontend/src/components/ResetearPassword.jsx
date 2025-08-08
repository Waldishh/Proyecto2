

import { useState } from "react";
import { useSearchParams } from "react-router-dom";

const ResetearPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [nuevaContrasena, setNuevaContrasena] = useState("");
  const [confirmarContrasena, setConfirmarContrasena] = useState("");
  const [mensaje, setMensaje] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensaje("");

    if (!token) {
      setMensaje("❌ Token inválido o no proporcionado.");
      return;
    }
    if (nuevaContrasena !== confirmarContrasena) {
      setMensaje("❌ Las contraseñas no coinciden.");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/restablecer-contrasena", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, nuevaContrasena }),
      });
      const data = await res.json();

      if (data.success) {
        setMensaje("✅ Contraseña actualizada correctamente.");
      } else {
        setMensaje("❌ " + (data.message || "Error al actualizar la contraseña."));
      }
    } catch (error) {
      setMensaje("❌ Error al conectar con el servidor.");
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: "auto", padding: 20 }}>
      <h2>Restablecer Contraseña</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="password"
          placeholder="Nueva contraseña"
          value={nuevaContrasena}
          onChange={(e) => setNuevaContrasena(e.target.value)}
          required
          style={{ width: "100%", padding: 10, marginBottom: 10 }}
          autoComplete="new-password"
        />
        <input
          type="password"
          placeholder="Confirmar nueva contraseña"
          value={confirmarContrasena}
          onChange={(e) => setConfirmarContrasena(e.target.value)}
          required
          style={{ width: "100%", padding: 10, marginBottom: 10 }}
          autoComplete="new-password"
        />
        <button
          type="submit"
          style={{
            width: "100%",
            padding: 10,
            backgroundColor: "#007bff",
            color: "#fff",
            border: "none",
            borderRadius: 5,
          }}
        >
          Cambiar contraseña
        </button>
      </form>
      {mensaje && (
        <p style={{ marginTop: 15, color: mensaje.includes("✅") ? "green" : "red" }}>
          {mensaje}
        </p>
      )}
    </div>
  );
};

export default ResetearPassword;
