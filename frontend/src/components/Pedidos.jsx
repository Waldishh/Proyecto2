

import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Pedidos.css";

const Pedidos = () => {
  const [productos, setProductos] = useState([]);
  const [cantidades, setCantidades] = useState({});
  const [total, setTotal] = useState(0);
  const [mostrarTicket, setMostrarTicket] = useState(false);
  const [ticketVisible, setTicketVisible] = useState(false);

  const [clientes, setClientes] = useState([]);
  const [clienteSeleccionado, setClienteSeleccionado] = useState("");
  const [busquedaCliente, setBusquedaCliente] = useState("");

  const [reserva, setReserva] = useState({
    id_cliente: "",               // <-- Agregado id_cliente aquí
    nombre: "",
    telefono: "",
    correo_electronico: "",
    fecha_entrega: "",
    hora_entrega: "",
    adelanto: "",
    saldo: "",
    notas: "",
    estado: "pendiente",
  });

  const navigate = useNavigate();

  useEffect(() => {
    axios.get("http://localhost:5000/api/productos3")
      .then((res) => {
        const saltenas = res.data.filter((p) => p.categoria === "salteña");
        setProductos(saltenas);
      })
      .catch((err) => console.error("Error al cargar productos:", err));

    axios.get("http://localhost:5000/api/clientes")
      .then((res) => setClientes(res.data))
      .catch((err) => console.error("Error al cargar clientes:", err));
  }, []);

  useEffect(() => {
    let nuevoTotal = 0;
    productos.forEach((p) => {
      const cantidad = cantidades[p.id_producto] || 0;
      nuevoTotal += cantidad * parseFloat(p.precio);
    });
    const totalEntero = Math.round(nuevoTotal);
    setTotal(totalEntero);

    const adelantoNum = parseInt(reserva.adelanto, 10);
    if (!isNaN(adelantoNum)) {
      const saldoCalculado = Math.max(totalEntero - adelantoNum, 0);
      setReserva((prev) => ({ ...prev, saldo: saldoCalculado.toString() }));
    } else {
      setReserva((prev) => ({ ...prev, saldo: totalEntero.toString() }));
    }
  }, [cantidades, productos]);

  const handleCantidadChange = (id, cantidad) => {
    const cantInt = parseInt(cantidad, 10);
    setCantidades({ ...cantidades, [id]: isNaN(cantInt) ? 0 : cantInt });
  };

  const handleReservaChange = (e) => {
    const { name, value } = e.target;
    if (name === "adelanto") {
      if (/^\d*$/.test(value)) {
        const adelantoNum = parseInt(value, 10);
        const saldoCalculado = !isNaN(adelantoNum) ? Math.max(total - adelantoNum, 0) : total;
        setReserva((prev) => ({
          ...prev,
          adelanto: value,
          saldo: saldoCalculado.toString(),
        }));
      }
    } else if (name === "saldo") {
      if (/^\d*$/.test(value)) {
        setReserva((prev) => ({ ...prev, saldo: value }));
      }
    } else {
      setReserva((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSeleccionCliente = (id) => {
    setClienteSeleccionado(id);
    const cliente = clientes.find((c) => c.id_cliente.toString() === id);
    if (cliente) {
      setReserva((prev) => ({
        ...prev,
        id_cliente: id,           // <--- Aquí actualizamos id_cliente en reserva
        nombre: cliente.nombre,
        telefono: cliente.telefono || "",
        correo_electronico: cliente.correo || "",
      }));
    } else {
      // Si se deselecciona cliente, limpiar id_cliente y datos
      setReserva((prev) => ({
        ...prev,
        id_cliente: "",
        nombre: "",
        telefono: "",
        correo_electronico: "",
      }));
    }
  };

  const registrarNuevoCliente = () => {
    if (!reserva.nombre.trim() || !reserva.telefono.trim()) {
      alert("Para registrar nuevo cliente, ingrese nombre y teléfono.");
      return;
    }
    const existe = clientes.some(
      (c) =>
        c.nombre.toLowerCase() === reserva.nombre.trim().toLowerCase() &&
        c.telefono === reserva.telefono.trim()
    );
    if (existe) {
      alert("Este cliente ya está registrado.");
      return;
    }
    axios.post("http://localhost:5000/api/clientes", {
  nombre: reserva.nombre.trim(),
  telefono: reserva.telefono.trim(),
  correo: reserva.correo_electronico.trim() || null,
  notas: reserva.notas?.trim() || null,
    })
      .then((res) => {
        alert("Cliente registrado con éxito.");
        setClientes((prev) => [...prev, res.data]);
        setClienteSeleccionado(res.data.id_cliente.toString());
        setReserva((prev) => ({
          ...prev,
          id_cliente: res.data.id_cliente.toString(),
        }));
      })
      .catch(() => alert("Error al registrar cliente."));
  };

  const mostrarTicketParaRevision = () => {
    const productosSeleccionados = productos.filter((p) => cantidades[p.id_producto] > 0);
    if (productosSeleccionados.length === 0) {
      alert("Debe seleccionar al menos un producto.");
      return;
    }
    if (!reserva.nombre.trim() || !reserva.telefono.trim() || !reserva.fecha_entrega || !reserva.hora_entrega) {
      alert("Por favor complete todos los datos obligatorios");
      return;
    }
    setTicketVisible(true);
  };

  const confirmarReserva = () => {
    const productosSeleccionados = productos
      .filter((p) => cantidades[p.id_producto] > 0)
      .map((p) => ({
        id_producto: p.id_producto,
        cantidad: cantidades[p.id_producto],
        precio_unitario: p.precio,
      }));

    const datosReserva = {
      reserva: {
        ...reserva,
        id_usuario: localStorage.getItem("id_usuario"),
        total_pedido: total.toString(),
        adelanto: reserva.adelanto || "0",
        saldo: reserva.saldo || "0",
      },
      productos: productosSeleccionados,
    };

    axios.post("http://localhost:5000/api/registrar_reserva", datosReserva)
      .then(() => {
        alert("✅ Reserva registrada correctamente");
        setTicketVisible(false);
        setMostrarTicket(true);
      })
      .catch(() => alert("❌ Error al registrar la reserva"));
  };

  const imprimirTicket = () => {
    setTicketVisible(false);
    setMostrarTicket(true);
    setTimeout(() => {
      const originalTitle = document.title;
      document.title = `Ticket_Reserva_${reserva.nombre}`;
      window.print();
      document.title = originalTitle;
    }, 100);
  };

  const clientesFiltrados = clientes.filter((c) =>
    c.nombre.toLowerCase().includes(busquedaCliente.toLowerCase())
  );

  return (
    
    <div className="pedido-contenedor">
      <h1>Reservar Salteñas</h1>
      <h2>Productos disponibles</h2>


      
      <div className="productos-grid">
        {productos.map((producto) => (
          <div key={producto.id_producto} className="producto-card">
            <h4>{producto.nombre_producto}</h4>
            <p>{producto.descripcion}</p>
            <p>Precio: Bs {Math.round(Number(producto.precio))}</p>
            <input
              type="text"
              inputMode="numeric"
              pattern="\d*"
              placeholder="Cantidad"
              value={cantidades[producto.id_producto] || ""}
              onChange={(e) => handleCantidadChange(producto.id_producto, e.target.value)}
              className="input-cantidad"
              style={{ appearance: "none" }}
            />
          </div>
        ))}
      </div>


      <div className="total-recuadro">
        <strong>Total:</strong> Bs {total}
      </div>

      <h2>Datos del Cliente</h2>

      <label>Buscar cliente por nombre:</label>
      <input
        type="text"
        placeholder="Buscar cliente..."
        value={busquedaCliente}
        onChange={(e) => setBusquedaCliente(e.target.value)}
      />

      <label>Seleccionar cliente:</label>
      <select value={clienteSeleccionado} onChange={(e) => handleSeleccionCliente(e.target.value)}>
        <option value="">-- Seleccionar --</option>
        {clientesFiltrados.map((c) => (
          <option key={c.id_cliente} value={c.id_cliente}>
            {c.nombre} ({c.telefono})
          </option>
        ))}
      </select>

      <p>O registrar nuevo cliente:</p>
      <input type="text" name="nombre" placeholder="Nombre del cliente" value={reserva.nombre} onChange={handleReservaChange} />
      <input type="text" name="telefono" placeholder="Teléfono" value={reserva.telefono} onChange={handleReservaChange} />
      <input type="email" name="correo_electronico" placeholder="Correo (opcional)" value={reserva.correo_electronico} onChange={handleReservaChange} />

      <button onClick={registrarNuevoCliente} className="boton-registrar-cliente">
        Registrar Nuevo Cliente
      </button>

      <h2>Detalles de la Reserva</h2>
      <label>Fecha de Entrega:</label>
      <input type="date" name="fecha_entrega" value={reserva.fecha_entrega} onChange={handleReservaChange} />
      <label>Hora de Entrega:</label>
      <input type="time" name="hora_entrega" value={reserva.hora_entrega} onChange={handleReservaChange} />

      <h2>Información de Pago</h2>
      <label>Adelanto (Bs):</label>
      <input
        type="text"
        inputMode="numeric"
        pattern="\d*"
        name="adelanto"
        placeholder="Bs adelantado"
        value={reserva.adelanto}
        onChange={handleReservaChange}
        style={{ appearance: "none" }}
      />
      <label>Saldo restante (Bs):</label>
      <input
        type="text"
        inputMode="numeric"
        pattern="\d*"
        name="saldo"
        placeholder="Bs saldo restante"
        value={reserva.saldo}
        onChange={handleReservaChange}
        style={{ appearance: "none" }}
      />

      <h2>Notas Adicionales</h2>
      <textarea name="notas" placeholder="Escriba aquí alguna indicación extra..." value={reserva.notas} onChange={handleReservaChange} rows={4}></textarea>

      <button onClick={() => navigate("/menu")} className="boton-volver">
        Volver al menú
      </button>

      <button onClick={mostrarTicketParaRevision} className="boton-confirmar">
        Ver Ticket
      </button>

      {ticketVisible && mostrarTicketUI("revisar")}
      {mostrarTicket && mostrarTicketUI("final")}
    </div>
  );

  function mostrarTicketUI(tipo) {
    return (
      <div className="ticket-preview">
        <h2>🎫 Ticket de Reserva{tipo === "revisar" ? " (Revisión)" : ""}</h2>
        <p><strong>Cliente:</strong> {reserva.nombre}</p>
        <p><strong>Teléfono:</strong> {reserva.telefono}</p>
        <p><strong>Entrega:</strong> {reserva.fecha_entrega} a las {reserva.hora_entrega}</p>
        <p><strong>Notas:</strong> {reserva.notas}</p>
        <h3>🧾 Productos:</h3>
        <table className="ticket-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Cant.</th>
              <th>Precio Unit.</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {productos.filter((p) => cantidades[p.id_producto] > 0).map((p) => (
              <tr key={p.id_producto}>
                <td>{p.nombre_producto}</td>
                <td>{cantidades[p.id_producto]}</td>
                <td>Bs {Math.round(Number(p.precio))}</td>
                <td>Bs {cantidades[p.id_producto] * Math.round(Number(p.precio))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p><strong>Total:</strong> Bs {total}</p>
        <p><strong>Adelanto:</strong> Bs {reserva.adelanto || 0}</p>
        <p><strong>Saldo:</strong> Bs {reserva.saldo || 0}</p>

        {tipo === "revisar" ? (
          <>
            <button onClick={imprimirTicket} className="boton-confirmar">🖨️ Imprimir Ticket</button>
            <button onClick={confirmarReserva} className="boton-confirmar">Confirmar Reserva</button>
            <button onClick={() => setTicketVisible(false)} className="boton-volver">Volver y editar</button>
          </>
        ) : (
          <button onClick={imprimirTicket} className="boton-confirmar">🖨️ Imprimir Ticket</button>
        )}
      </div>
    );
  }
};

export default Pedidos;
