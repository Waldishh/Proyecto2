


import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { useEffect, useState } from "react";
import { Bar, Pie } from "react-chartjs-2";
import "./Reportes.css";
dayjs.locale("es");

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  ChartDataLabels
);

function parseFechaLocal(fechaISO) {
  return dayjs(fechaISO).format("YYYY-MM-DD");
}

function Reportes() {
  const [ventas, setVentas] = useState([]);
  const [ventasPorFecha, setVentasPorFecha] = useState({});
  const [ventasPorMes, setVentasPorMes] = useState({});
  const [ventasPorProducto, setVentasPorProducto] = useState({});
  const [ventasPorClienteMonto, setVentasPorClienteMonto] = useState({});
  const [ventasPorMesCategoria, setVentasPorMesCategoria] = useState({}); // estado nuevo
  const [diaOffset, setDiaOffset] = useState(0);
  const [mesOffset, setMesOffset] = useState(0);

  useEffect(() => {
    fetch("http://localhost:5000/api/historial_completo")
      .then((res) => res.json())
      .then((data) => {
        setVentas(data.ventas || []);
        procesarDatos(data.ventas || []);
      })
      .catch((err) => console.error("Error cargando historial:", err));
  }, []);

  const procesarDatos = (ventasData) => {
    const vFecha = {};
    const vMes = {};
    const vProducto = {};
    const vClienteMonto = {};
    const vMesCat = {}; // objeto para ventas por mes y categoría

    ventasData.forEach((venta) => {
      const fechaStr = parseFechaLocal(venta.fecha);
      const fecha = dayjs(fechaStr);

      vFecha[fechaStr] = (vFecha[fechaStr] || 0) + venta.total;

      const mesStr = fecha.format("YYYY-MM");
      vMes[mesStr] = (vMes[mesStr] || 0) + venta.total;

      venta.productos.forEach((p) => {
        vProducto[p.nombre_producto] = (vProducto[p.nombre_producto] || 0) + p.cantidad;

        // Clasificar por categoría para el gráfico mensual
        const nombreLower = p.nombre_producto.toLowerCase();
        const monto = p.cantidad * p.precio_unitario;
        let categoria = null;

        if (nombreLower.includes("salteña")) {
          categoria = "salteñas";
        } else if (
          nombreLower.includes("refresco") ||
          nombreLower.includes("coca cola") ||
          nombreLower.includes("fanta") ||
          nombreLower.includes("sprite")
        ) {
          categoria = "bebidas";
        }

        if (categoria) {
          if (!vMesCat[mesStr]) vMesCat[mesStr] = { salteñas: 0, bebidas: 0 };
          vMesCat[mesStr][categoria] += monto;
        }
      });

      vClienteMonto[venta.cliente] = (vClienteMonto[venta.cliente] || 0) + venta.total;
    });

    setVentasPorFecha(vFecha);
    setVentasPorMes(vMes);
    setVentasPorProducto(vProducto);
    setVentasPorClienteMonto(vClienteMonto);
    setVentasPorMesCategoria(vMesCat); // guardamos ventas separadas por categoría y mes
  };

  const getFechasPorSemana = () => {
    const fechas = [];
    for (let i = 0; i < 7; i++) {
      fechas.push(dayjs().add(diaOffset + i, "day").format("YYYY-MM-DD"));
    }
    return fechas;
  };

  const getMeses = () => {
    const meses = [];
    const hoy = dayjs();
    for (let i = 5; i >= 0; i--) {
      const fecha = hoy.subtract(i + mesOffset, "month");
      meses.push(fecha.format("YYYY-MM"));
    }
    return meses;
  };

  const datosSemana = getFechasPorSemana();
  const mesesVisibles = getMeses();

  // Preparar datos para gráfica semanal (sin cambios)
  const prepararDatosBarSemana = () => {
    const labels = datosSemana.map((f) => dayjs(f).format("ddd DD MMM"));

    const saltenasPorDia = [];
    const refrescosPorDia = [];

    datosSemana.forEach((fecha) => {
      let sumaSalteñas = 0;
      let sumaRefrescos = 0;

      ventas.forEach((venta) => {
        if (parseFechaLocal(venta.fecha) === fecha) {
          venta.productos.forEach((p) => {
            const nombreLower = p.nombre_producto.toLowerCase();
            if (nombreLower.includes("salteña")) {
              sumaSalteñas += p.cantidad * p.precio_unitario;
            } else if (
              nombreLower.includes("refresco") ||
              nombreLower.includes("coca cola") ||
              nombreLower.includes("fanta") ||
              nombreLower.includes("sprite")
            ) {
              sumaRefrescos += p.cantidad * p.precio_unitario;
            }
          });
        }
      });

      saltenasPorDia.push(sumaSalteñas);
      refrescosPorDia.push(sumaRefrescos);
    });

    return {
      labels,
      datasets: [
        {
          label: "Salteñas (Bs)",
          data: saltenasPorDia,
          backgroundColor: "rgba(232, 108, 52, 0.7)",
          borderRadius: 5,
        },
        {
          label: "Refrescos (Bs)",
          data: refrescosPorDia,
          backgroundColor: "rgba(46, 204, 113, 0.7)",
          borderRadius: 5,
        },
      ],
    };
  };

  const opcionesBarSemana = {
    plugins: {
      legend: { display: true },
      datalabels: {
        anchor: "end",
        align: "top",
        color: "#333",
        font: { weight: "bold" },
        formatter: (value) => (value > 0 ? value.toFixed(2) + " Bs" : ""),
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 10 },
      },
    },
    responsive: true,
    maintainAspectRatio: false,
  };

  // Cambiado: preparar datos para gráfico mensual con dos barras: Salteñas y Bebidas
  const prepararDatosBarMes = () => {
    const labels = mesesVisibles.map((m) => dayjs(m + "-01").format("MMM YYYY"));

    const dataSalteñas = mesesVisibles.map((m) => ventasPorMesCategoria[m]?.salteñas || 0);
    const dataBebidas = mesesVisibles.map((m) => ventasPorMesCategoria[m]?.bebidas || 0);

    return {
      labels,
      datasets: [
        {
          label: "Salteñas (Bs)",
          data: dataSalteñas,
          backgroundColor: "rgba(232, 108, 52, 0.7)",
          borderRadius: 5,
        },
        {
          label: "Bebidas (Bs)",
          data: dataBebidas,
          backgroundColor: "rgba(46, 204, 113, 0.7)",
          borderRadius: 5,
        },
      ],
    };
  };

  const opcionesBarMes = {
    plugins: {
      legend: { display: true },
      datalabels: {
        anchor: "end",
        align: "top",
        color: "#333",
        font: { weight: "bold" },
        formatter: (value) => (value > 0 ? value.toFixed(2) + " Bs" : ""),
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 100 },
      },
    },
    responsive: true,
    maintainAspectRatio: false,
  };

  // Sin cambios en los demás gráficos y tablas
  const prepararDatosPieProductos = () => {
    const entries = Object.entries(ventasPorProducto)
      .filter(([nombre]) => nombre.toLowerCase().includes("salteña"))
      .sort((a, b) => b[1] - a[1]);

    const labels = entries.map((e) => e[0]);
    const data = entries.map((e) => e[1]);

    const colores = [
      "#e86c34",
      "#4e54c8",
      "#2ab7ca",
      "#fe4a49",
      "#ffb400",
      "#3cd070",
      "#9b59b6",
      "#f39c12",
      "#1abc9c",
      "#e84393",
    ];

    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colores.slice(0, labels.length),
        },
      ],
    };
  };

  const opcionesPieProductos = {
    plugins: {
      legend: {
        position: "right",
        labels: {
          font: { size: 14, weight: "bold" },
          color: "#444",
        },
      },
      datalabels: {
        display: true,
        color: "#fff",
        font: { weight: "bold" },
        formatter: (value) => (value > 0 ? value + " u" : ""),
      },
    },
    maintainAspectRatio: false,
    responsive: true,
  };

  const clientesOrdenados = Object.entries(ventasPorClienteMonto).sort((a, b) => b[1] - a[1]);
  const totalVentas = ventas.reduce((a, v) => a + v.total, 0).toFixed(2);
  const productoMasVendido = Object.entries(ventasPorProducto).sort((a, b) => b[1] - a[1])[0];
  const clienteTop = clientesOrdenados[0];

  return (
    <div className="reportes-container">
      <h1>Reportes</h1>

      <div className="resumen-top">
        <div>
          <h4>Total Ventas</h4>
          <p>{totalVentas} Bs</p>
        </div>
        <div>
          <h4>Producto Más Vendido</h4>
          <p>{productoMasVendido ? `${productoMasVendido[0]} (${productoMasVendido[1]} u)` : "N/A"}</p>
        </div>
        <div>
          <h4>Mejor Cliente</h4>
          <p>{clienteTop ? `${clienteTop[0]} (${clienteTop[1].toFixed(2)} Bs)` : "N/A"}</p>
        </div>
      </div>

      <div className="graficos-wrapper">
        <div className="grafico-box">
          <h3>Ventas - ventana de 7 días</h3>
          <div className="semana-nav">
            <button onClick={() => setDiaOffset(diaOffset - 1)}>⬅️ Día</button>
            <div className="grafico-chart">
              <Bar
                data={prepararDatosBarSemana()}
                options={opcionesBarSemana}
                plugins={[ChartDataLabels]}
              />
            </div>
            <button onClick={() => setDiaOffset(diaOffset + 1)}>➡️ Día</button>
          </div>
        </div>

        <div className="grafico-box">
          <h3>Ventas últimos 6 meses</h3>
          <div className="mes-nav">
            <button onClick={() => setMesOffset(mesOffset + 1)} disabled={mesOffset >= 5}>
              ⬅️ Mes
            </button>
            <div className="grafico-chart">
              <Bar
                data={prepararDatosBarMes()}
                options={opcionesBarMes}
                plugins={[ChartDataLabels]}
              />
            </div>
            <button onClick={() => setMesOffset(mesOffset - 1)} disabled={mesOffset <= 0}>
              ➡️ Mes
            </button>
          </div>
        </div>

        <div className="grafico-box">
          <h3>Productos más vendidos (Salteñas)</h3>
          <div className="grafico-chart pie-chart">
            <Pie
              data={prepararDatosPieProductos()}
              options={opcionesPieProductos}
              plugins={[ChartDataLabels]}
            />
          </div>
        </div>

        <div className="grafico-box">
          <h3>Clientes que más compraron</h3>
          <div className="tabla-clientes-scroll">
            <table className="tabla-clientes">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Monto Bs</th>
                </tr>
              </thead>
              <tbody>
                {clientesOrdenados.map(([c, m]) => (
                  <tr key={c}>
                    <td>{c}</td>
                    <td style={{ textAlign: "right" }}>{m.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reportes;
