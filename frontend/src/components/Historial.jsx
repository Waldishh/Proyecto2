

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Historial.css";

function Historial() {
  const [ventas, setVentas] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [productoMasVendido, setProductoMasVendido] = useState(null);
  const [clienteTop, setClienteTop] = useState(null);
  const [expandido, setExpandido] = useState([]); // ids de ventas/pedidos expandidos
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();

  const colores = [
    "#e86c34", "#4e54c8", "#2ab7ca", "#fe4a49", "#ffb400",
    "#3cd070", "#9b59b6", "#f39c12", "#1abc9c", "#e84393"
  ];

  // Función para cargar historial desde backend
  const cargarHistorial = () => {
    setCargando(true);
    fetch("http://localhost:5000/api/historial_completo")
      .then((res) => {
        if (!res.ok) throw new Error("Error en la respuesta del servidor");
        return res.json();
      })
      .then((data) => {
        setVentas(data.ventas || []);
        setPedidos(data.pedidos || []);
        calcularTop(data.ventas || [], data.pedidos || []);
      })
      .catch((err) => console.error("Error cargando historial:", err))
      .finally(() => setCargando(false));
  };

  // Carga inicial
  useEffect(() => {
    cargarHistorial();
  }, []);

  // Ajusto calcularTop para considerar ventas y pedidos para clienteTop
  const calcularTop = (ventasData, pedidosData) => {
    const ventasPorProducto = {};
    const pedidosPorCliente = {};

    ventasData.forEach((venta) => {
      pedidosPorCliente[venta.cliente] = (pedidosPorCliente[venta.cliente] || 0) + 1;
      venta.productos.forEach((p) => {
        ventasPorProducto[p.nombre_producto] =
          (ventasPorProducto[p.nombre_producto] || 0) + p.cantidad;
      });
    });

    pedidosData.forEach((pedido) => {
      pedidosPorCliente[pedido.cliente] = (pedidosPorCliente[pedido.cliente] || 0) + 1;
    });

    let maxProducto = null;
    let maxCantidad = 0;
    for (const producto in ventasPorProducto) {
      if (ventasPorProducto[producto] > maxCantidad) {
        maxCantidad = ventasPorProducto[producto];
        maxProducto = producto;
      }
    }

    let maxCliente = null;
    let maxPedidos = 0;
    for (const cliente in pedidosPorCliente) {
      if (pedidosPorCliente[cliente] > maxPedidos) {
        maxPedidos = pedidosPorCliente[cliente];
        maxCliente = cliente;
      }
    }

    setProductoMasVendido(maxProducto ? { nombre: maxProducto, cantidad: maxCantidad } : null);
    setClienteTop(maxCliente ? { nombre: maxCliente, pedidos: maxPedidos } : null);
  };

  // Toggle expandir/cerrar
  const toggleExpandido = (id) => {
    setExpandido((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    );
  };

  const volverAlMenu = () => {
    navigate("/menu");
  };

  // Ordenar solo pedidos por fecha y hora descendente
  const pedidosOrdenados = [...pedidos].sort((a, b) => {
    const fechaA = new Date(`${a.fecha}T${a.hora}`);
    const fechaB = new Date(`${b.fecha}T${b.hora}`);
    return fechaB - fechaA; // Más reciente primero
  });

  return (
    <div className="Historial-container">
      <h2>Historial de Ventas</h2>

      {cargando && <p>Cargando historial...</p>}

      {!cargando && ventas.length === 0 && <p>No hay ventas registradas.</p>}

      {!cargando && ventas.length > 0 && (
        <>
          <div className="resumen-top">
            {productoMasVendido && (
              <p>
                <strong>Producto más vendido:</strong> {productoMasVendido.nombre} ({productoMasVendido.cantidad} unidades)
              </p>
            )}
            {clienteTop && (
              <p>
                <strong>Cliente con más pedidos:</strong> {clienteTop.nombre} ({clienteTop.pedidos} pedidos)
              </p>
            )}
          </div>

          {ventas.map((venta, index) => (
            <div key={`venta-${venta.id}`} className="ticket">
              <h3
                style={{ color: colores[index % colores.length], cursor: "pointer" }}
                onClick={() => toggleExpandido(`venta-${venta.id}`)}
              >
                Venta #{venta.id} - {venta.fecha} - {venta.hora}
              </h3>

              {expandido.includes(`venta-${venta.id}`) && (
                <>
                  <p><strong>Cliente:</strong> {venta.cliente}</p>
                  <p><strong>Registrado por:</strong> {venta.registrado_por}</p>
                  <p><strong>Método de pago:</strong> {venta.metodo_pago}</p>
                  <p><strong>Estado:</strong> {venta.estado}</p>

                  <table className="productos-table">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Cantidad</th>
                        <th>Precio</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {venta.productos.map((p) => (
                        <tr key={p.id_producto}>
                          <td>{p.nombre_producto}</td>
                          <td>{p.cantidad}</td>
                          <td>{p.precio_unitario.toFixed(2)} Bs</td>
                          <td>{p.total.toFixed(2)} Bs</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <p className="total-venta">
                    <strong>Total venta:</strong> {venta.total.toFixed(2)} Bs
                  </p>
                </>
              )}
            </div>
          ))}
        </>
      )}

      <h2>Historial de Pedidos</h2>

      {!cargando && pedidos.length === 0 && <p>No hay pedidos registrados.</p>}

      {!cargando && pedidos.length > 0 && (
        pedidosOrdenados.map((pedido, index) => (
          <div key={`pedido-${pedido.id}`} className="ticket">
            <h3
              style={{ color: colores[(index + ventas.length) % colores.length], cursor: "pointer" }}
              onClick={() => toggleExpandido(`pedido-${pedido.id}`)}
            >
              Pedido #{pedido.id} - {pedido.fecha} - {pedido.hora}
            </h3>

            {expandido.includes(`pedido-${pedido.id}`) && (
              <>
                <p><strong>Cliente:</strong> {pedido.cliente}</p>
                <p><strong>Registrado por:</strong> {pedido.registrado_por}</p>
                <p><strong>Estado:</strong> {pedido.estado}</p>
                <p><strong>Adelanto:</strong> {(pedido.adelanto ?? 0).toFixed(2)} Bs</p>
                <p><strong>Saldo:</strong> {(pedido.saldo ?? 0).toFixed(2)} Bs</p>

                <table className="productos-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Cantidad</th>
                      <th>Precio</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedido.productos.map((p) => (
                      <tr key={p.id_producto}>
                        <td>{p.nombre_producto}</td>
                        <td>{p.cantidad}</td>
                        <td>{p.precio_unitario.toFixed(2)} Bs</td>
                        <td>{p.total.toFixed(2)} Bs</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <p className="total-venta">
                  <strong>Total pedido:</strong> {pedido.total.toFixed(2)} Bs
                </p>
              </>
            )}
          </div>
        ))
      )}

      <div className="botones-historial">
        <button className="btn-volver" onClick={volverAlMenu}>
          Volver al menú
        </button>

        <button className="btn-refrescar" onClick={cargarHistorial}>
          🔄 Actualizar historial
        </button>
      </div>
    </div>
  );
}

export default Historial;
