import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Menu.css";

import {
  FaHome,
  FaBoxOpen,
  FaShoppingCart,
  FaClipboardList,
  FaHistory,
  FaCalendarAlt,
  FaSignOutAlt,
  FaChartBar,
} from "react-icons/fa";

import avatarDefault from "../assets/goku.jpg";

const Menu = () => {
  const navigate = useNavigate();
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [imagenPerfil, setImagenPerfil] = useState(avatarDefault);

  // Bloquea el botón atrás del navegador para que no pueda salir del menú
  useEffect(() => {
    window.history.pushState(null, "", window.location.href);
    const onPopState = () => {
      window.history.pushState(null, "", window.location.href);
      // Opcional: si quieres que al intentar ir atrás te mande al login,
      // descomenta la siguiente línea:
      // navigate("/login");
    };

    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, [navigate]);

  useEffect(() => {
    const nombre = localStorage.getItem("usuario");
    if (nombre) setNombreUsuario(nombre);
  }, []);

  const manejarCambioImagen = (e) => {
    const archivo = e.target.files[0];
    if (archivo) {
      const url = URL.createObjectURL(archivo);
      setImagenPerfil(url);
    }
  };

  const opciones = [
    { texto: "Inicio", ruta: "/inicio", icono: <FaHome /> },
    { texto: "Productos", ruta: "/productos", icono: <FaBoxOpen /> },
    { texto: "Ventas", ruta: "/ventas", icono: <FaShoppingCart /> },
    { texto: "Pedidos", ruta: "/pedidos", icono: <FaClipboardList /> },
    { texto: "Historial", ruta: "/historial", icono: <FaHistory /> },
    { texto: "Eventos", ruta: "/eventos", icono: <FaCalendarAlt /> },
    { texto: "Reportes", ruta: "/reportes", icono: <FaChartBar /> },
    { texto: "Cerrar sesión", ruta: "/", icono: <FaSignOutAlt /> },
  ];

  return (
    <div className="menu-container">
      <div className="perfil-usuario">
        <label htmlFor="input-foto" style={{ cursor: "pointer" }} aria-label="Cambiar foto de perfil">
          <img src={imagenPerfil} alt="Perfil usuario" className="avatar-img" />
        </label>
        <input
          type="file"
          id="input-foto"
          accept="image/*"
          style={{ display: "none" }}
          onChange={manejarCambioImagen}
        />
        <h2>¡Hola, {nombreUsuario}!</h2>
      </div>

      <div className="mensaje-sesion-exito">
        Has iniciado sesión correctamente.
      </div>

      <div className="tarjetas-menu">
        {opciones.map((opcion, i) => (
          <div
            key={i}
            className="tarjeta"
            role="button"
            tabIndex={0}
            onClick={() => navigate(opcion.ruta)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") navigate(opcion.ruta);
            }}
            aria-label={`Ir a ${opcion.texto}`}
          >
            <div className="icono">{opcion.icono}</div>
            <div className="texto">{opcion.texto}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Menu;
