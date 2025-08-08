

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // <-- IMPORTA useNavigate
import "./venta.css";

const API_BASE = "http://localhost:5000";

const Venta = () => {
  const navigate = useNavigate(); // <-- CREA navigate

  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [cantidades, setCantidades] = useState({});
  const [clienteSeleccionado, setClienteSeleccionado] = useState("");
  const [metodoPago, setMetodoPago] = useState("efectivo");
  const [mostrarResumen, setMostrarResumen] = useState(false);
  const [horaActual, setHoraActual] = useState(new Date().toLocaleTimeString());

  const nombreUsuario = localStorage.getItem("usuario") || "Usuario desconocido";
  const idUsuario = parseInt(localStorage.getItem("id_usuario")) || 1;

  const [nuevoCliente, setNuevoCliente] = useState({
    nombre: "",
    telefono: "",
    correo: "",
  });

  const [busquedaCliente, setBusquedaCliente] = useState("");
  const [busquedaProducto, setBusquedaProducto] = useState("");

  useEffect(() => {
    const intervalo = setInterval(() => {
      setHoraActual(new Date().toLocaleTimeString());
    }, 60000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/api/productos`)
      .then((res) => res.json())
      .then(setProductos)
      .catch(() => alert("No se pudieron cargar los productos"));
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/api/clientes`)
      .then((res) => res.json())
      .then(setClientes)
      .catch(() => alert("No se pudieron cargar los clientes"));
  }, []);

  const cambiarCantidad = (id, cambio) => {
    setCantidades((prev) => {
      const producto = productos.find((p) => p.id_producto === id);
      const cantidadActual = prev[id] || 0;
      const nuevaCantidad = cantidadActual + cambio;

      if (
        producto.categoria.toLowerCase() === "salteña" &&
        nuevaCantidad > producto.cantidad_disponible
      ) {
        alert(
          `No puedes exceder la cantidad disponible (${producto.cantidad_disponible}) para la salteña.`
        );
        return prev;
      }

      return { ...prev, [id]: Math.max(nuevaCantidad, 0) };
    });
  };

  const cambiarCantidadInput = (id, valor) => {
    let nuevaCantidad = parseInt(valor);
    if (isNaN(nuevaCantidad) || nuevaCantidad < 0) nuevaCantidad = 0;

    const producto = productos.find((p) => p.id_producto === id);
    if (
      producto.categoria.toLowerCase() === "salteña" &&
      nuevaCantidad > producto.cantidad_disponible
    ) {
      alert(
        `No puedes exceder la cantidad disponible (${producto.cantidad_disponible}) para la salteña.`
      );
      return;
    }

    setCantidades((prev) => ({ ...prev, [id]: nuevaCantidad }));
  };

  const crearCliente = async () => {
    if (!nuevoCliente.nombre.trim()) {
      alert("El nombre es obligatorio");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/clientes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevoCliente),
      });
      const data = await res.json();

      if (res.ok) {
        alert("Cliente creado con éxito");
        setClientes((prev) => [...prev, data]);
        setClienteSeleccionado(data.id_cliente.toString());
        setNuevoCliente({ nombre: "", telefono: "", correo: "" });
      } else {
        alert("Error al crear cliente: " + (data.error || "desconocido"));
      }
    } catch (error) {
      alert("Error al crear cliente");
      console.error(error);
    }
  };

  const generarVenta = () => {
    const totalCantidad = Object.values(cantidades).reduce((a, b) => a + b, 0);
    if (totalCantidad === 0) return alert("Debes seleccionar al menos un producto.");
    if (!clienteSeleccionado) return alert("Debes seleccionar un cliente.");
    setMostrarResumen(true);
  };

  const resumen = productos
    .filter((p) => cantidades[p.id_producto] > 0)
    .map((p) => ({
      ...p,
      cantidad: cantidades[p.id_producto],
      total: (cantidades[p.id_producto] * p.precio).toFixed(2),
    }));

  const totalGeneral = resumen
    .reduce((sum, item) => sum + parseFloat(item.total), 0)
    .toFixed(2);

  const totalProductos = Object.values(cantidades).reduce((a, b) => a + b, 0);

  const confirmarVenta = async () => {
    const productosSeleccionados = resumen.map((item) => ({
      id_producto: item.id_producto,
      cantidad: item.cantidad,
      precio_unitario: parseFloat(item.precio),
    }));

    const clienteNombre =
      clientes.find((c) => c.id_cliente.toString() === clienteSeleccionado)?.nombre || "";

    const dataVenta = {
      id_cliente: parseInt(clienteSeleccionado),
      cliente: clienteNombre,
      productos: productosSeleccionados,
      total: parseFloat(totalGeneral),
      metodo_pago: metodoPago,
      id_usuario: idUsuario,
    };

    try {
      const response = await fetch(`${API_BASE}/api/registrar_venta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataVenta),
      });

      const resultado = await response.json();

      if (response.ok) {
        alert("Venta registrada correctamente");
        setCantidades({});
        setMostrarResumen(false);
        setClienteSeleccionado("");
        navigate("/historial"); // <--- AQUI: redirige automáticamente al historial
      } else {
        alert("Error: " + (resultado.error || "Error desconocido"));
      }
    } catch (error) {
      alert("Hubo un error al registrar la venta");
      console.error(error);
    }
  };

  const productosFiltrados = productos.filter((p) =>
    p.nombre_producto.toLowerCase().includes(busquedaProducto.toLowerCase())
  );

  const clientesFiltrados = clientes.filter((c) =>
    c.nombre.toLowerCase().includes(busquedaCliente.toLowerCase())
  );

  const imprimirResumen = () => {
    setMostrarResumen(true);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  return (
    <div className="contenedor-venta">
      <header style={{ marginBottom: "20px" }}>
        <h1>Registrar nueva venta</h1>
        <p>
          <strong>Usuario:</strong> {nombreUsuario}
        </p>
        <p>
          <strong>Hora actual:</strong> {horaActual}
        </p>
      </header>

      <section className="form-horizontal">
        <h2>Nuevo cliente</h2>
        <div className="fila-horizontal">
          <input
            type="text"
            placeholder="Nombre"
            value={nuevoCliente.nombre}
            onChange={(e) => setNuevoCliente({ ...nuevoCliente, nombre: e.target.value })}
          />
          <input
            type="text"
            placeholder="Teléfono"
            value={nuevoCliente.telefono}
            onChange={(e) => setNuevoCliente({ ...nuevoCliente, telefono: e.target.value })}
          />
          <input
            type="email"
            placeholder="Correo"
            value={nuevoCliente.correo}
            onChange={(e) => setNuevoCliente({ ...nuevoCliente, correo: e.target.value })}
          />
          <button onClick={crearCliente}>Crear cliente</button>
        </div>
      </section>

      <section className="form-horizontal">
        <h2>Buscar cliente registrado</h2>
        <div className="fila-horizontal">
          <input
            type="text"
            placeholder="Buscar cliente..."
            value={busquedaCliente}
            onChange={(e) => setBusquedaCliente(e.target.value)}
          />
          <select
            value={clienteSeleccionado}
            onChange={(e) => setClienteSeleccionado(e.target.value)}
            size={1}
          >
            <option value="">-- Selecciona un cliente --</option>
            {clientesFiltrados.map((cliente) => (
              <option key={cliente.id_cliente} value={cliente.id_cliente}>
                {cliente.nombre} - {cliente.telefono}
              </option>
            ))}
          </select>
        </div>
      </section>

      <h5>Venta Productos</h5>
      <section>
        <div className="productos-container productos-container-fullwidth">
          {productosFiltrados.map((producto) => (
            <div key={producto.id_producto} className="producto-card producto-card-grande">
              <h3>{producto.nombre_producto}</h3>
              <p>{producto.descripcion}</p>
              <p>
                <strong>Precio: {producto.precio} Bs</strong>
              </p>
              <div className="cantidad-control">
                <button
                  onClick={() => cambiarCantidad(producto.id_producto, -1)}
                  className="boton-menos"
                  type="button"
                >
                  -
                </button>
                <input
                  type="number"
                  value={cantidades[producto.id_producto] || 0}
                  onChange={(e) => cambiarCantidadInput(producto.id_producto, e.target.value)}
                  className="input-cantidad-pequena"
                  min="0"
                />
                <button
                  onClick={() => cambiarCantidad(producto.id_producto, 1)}
                  className="boton-mas"
                  type="button"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        <div
          className="resumen-total-en-venta"
          style={{
            border: "2px solid #444",
            padding: "10px",
            marginTop: "15px",
            width: "fit-content",
            backgroundColor: "#f0f0f0",
            borderRadius: "5px",
          }}
        >
          <h3>Total productos: {totalProductos}</h3>
          <h3>Total Bs: {totalGeneral}</h3>
        </div>
      </section>

      <div className="botones-centro">
        <button
          className="boton boton-pequeno boton-igual"
          onClick={() => (window.location.href = "/menu")}
        >
          Volver al menú
        </button>
        <button className="boton boton-pequeno boton-igual" onClick={generarVenta}>
          Generar venta
        </button>
      </div>

      {mostrarResumen && (
        <section className="resumen-venta">
          <h2>Resumen de venta</h2>
          <p>
            <strong>Hora:</strong> {horaActual}
          </p>
          <p>
            <strong>Usuario:</strong> {nombreUsuario}
          </p>
          <table>
            <thead>
              <tr>
                <th colSpan="5">
                  <strong>
                    Cliente:{" "}
                    {clientes.find((c) => c.id_cliente.toString() === clienteSeleccionado)?.nombre ||
                      ""}
                  </strong>
                </th>
              </tr>
              <tr>
                <th>Producto</th>
                <th>Descripción</th>
                <th>Precio</th>
                <th>Cantidad</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {resumen.map((item, index) => (
                <tr key={index}>
                  <td>{item.nombre_producto}</td>
                  <td>{item.descripcion}</td>
                  <td>{item.precio} Bs</td>
                  <td>{item.cantidad}</td>
                  <td>{item.total} Bs</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan="4">
                  <strong>Total General</strong>
                </td>
                <td>
                  <strong>{totalGeneral} Bs</strong>
                </td>
              </tr>
              <tr>
                <td colSpan="5">
                  <label>
                    Método de pago:
                    <select
                      value={metodoPago}
                      onChange={(e) => setMetodoPago(e.target.value)}
                      style={{ marginLeft: "10px" }}
                    >
                      <option value="efectivo">Efectivo</option>
                      <option value="tarjeta">Tarjeta</option>
                      <option value="transferencia">Transferencia</option>
                    </select>
                  </label>
                </td>
              </tr>
              <tr>
                <td colSpan="5" style={{ textAlign: "right" }}>
                  <button onClick={confirmarVenta}>Confirmar venta</button>
                  <button
                    style={{ marginLeft: "10px" }}
                    onClick={() => setMostrarResumen(false)}
                  >
                    Cancelar
                  </button>
                  <button style={{ marginLeft: "10px" }} onClick={imprimirResumen}>
                    Imprimir TICKET
                  </button>
                </td>
              </tr>
            </tfoot>
          </table>
        </section>
      )}
    </div>
  );
};

export default Venta;
