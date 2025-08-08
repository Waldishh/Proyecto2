


import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Inicio.css";

function Inicio() {
  const navigate = useNavigate();

  const [usuarios, setUsuarios] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [mostrarUsuarios, setMostrarUsuarios] = useState(false);
  const [mostrarClientes, setMostrarClientes] = useState(false);
  const [filtroUsuario, setFiltroUsuario] = useState("");
  const [filtroCliente, setFiltroCliente] = useState("");

  useEffect(() => {
    if (mostrarUsuarios) {
      fetch("http://localhost:5000/api/usuarios")
        .then((res) => res.json())
        .then((data) => setUsuarios(data))
        .catch(() => setUsuarios([]));
    }
  }, [mostrarUsuarios]);

  useEffect(() => {
    if (mostrarClientes) {
      fetch("http://localhost:5000/api/clientes")
        .then((res) => res.json())
        .then((data) => setClientes(data))
        .catch(() => setClientes([]));
    }
  }, [mostrarClientes]);

  const formatoFecha = (fechaStr) => {
    if (!fechaStr) return "N/A";
    const fecha = new Date(fechaStr);
    return fecha.toLocaleString("es-ES", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatoFechaCliente = (fechaStr) => {
    if (!fechaStr) return "N/A";
    const fecha = new Date(fechaStr);
    return fecha.toLocaleDateString("es-ES", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  };

  const usuariosFiltrados = usuarios.filter((u) =>
    [
      u.nombre_usuario,
      u.nombre,
      u.apellido,
      u.correo,
      u.celular,
      u.rol,
      u.estado,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(filtroUsuario.toLowerCase())
  );

  const clientesFiltrados = clientes.filter((c) =>
    [
      c.nombre,
      c.telefono,
      c.direccion,
      c.correo_electronico,
      c.notas,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(filtroCliente.toLowerCase())
  );

  return (
    <div className="inicio-container">
      <button className="inicio-volver" onClick={() => navigate("/menu")}>
        ⬅ Volver al menú
      </button>

      <h1 className="inicio-titulo">Panel de Administración</h1>

      <div className="inicio-botones">
        <button
          className="inicio-btn"
          onClick={() => {
            setMostrarUsuarios(true);
            setMostrarClientes(false);
          }}
        >
          👥 Ver Usuarios
        </button>
        <button
          className="inicio-btn"
          onClick={() => {
            setMostrarClientes(true);
            setMostrarUsuarios(false);
          }}
        >
          🧑‍💼 Ver Clientes
        </button>
      </div>

      {mostrarUsuarios && (
        <div className="inicio-tabla-seccion">
          <input
            type="text"
            placeholder="Buscar usuarios..."
            className="inicio-busqueda"
            value={filtroUsuario}
            onChange={(e) => setFiltroUsuario(e.target.value)}
          />
          <div className="inicio-tabla-wrapper">
            <table className="inicio-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Usuario</th>
                  <th>Nombre</th>
                  <th>Apellido</th>
                  <th>Correo</th>
                  <th>Celular</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Registro</th>
                  <th>Último Acceso</th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map((u) => (
                  <tr key={u.id_usuario}>
                    <td>{u.id_usuario}</td>
                    <td>{u.nombre_usuario}</td>
                    <td>{u.nombre}</td>
                    <td>{u.apellido}</td>
                    <td>{u.correo}</td>
                    <td>{u.celular}</td>
                    <td>{u.rol}</td>
                    <td>{u.estado}</td>
                    <td>{formatoFecha(u.fecha_registro)}</td>
                    <td>{formatoFecha(u.ultimo_acceso)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mostrarClientes && (
        <div className="inicio-tabla-seccion">
          <input
            type="text"
            placeholder="Buscar clientes..."
            className="inicio-busqueda"
            value={filtroCliente}
            onChange={(e) => setFiltroCliente(e.target.value)}
          />
          <div className="inicio-tabla-wrapper">
            <table className="inicio-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Teléfono</th>
                  <th>Dirección</th>
                  <th>Correo</th>
                  <th>Registro</th>
                  <th>Notas</th>
                </tr>
              </thead>
              <tbody>
                {clientesFiltrados.map((c) => (
                  <tr key={c.id_cliente}>
                    <td>{c.id_cliente}</td>
                    <td>{c.nombre}</td>
                    <td>{c.telefono}</td>
                    <td>{c.direccion}</td>
                    <td>{c.correo_electronico}</td>
                    <td>{formatoFechaCliente(c.fecha_registro)}</td>
                    <td>{c.notas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inicio;
