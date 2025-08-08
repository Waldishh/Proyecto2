

// Calendario.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Calendario.css';

function Calendario() {
  const [eventos, setEventos] = useState([]);
  const [fechaSeleccionada, setFechaSeleccionada] = useState(null);
  const [eventosDia, setEventosDia] = useState([]);

  const [mesActual, setMesActual] = useState(new Date().getMonth());
  const [anioActual, setAnioActual] = useState(new Date().getFullYear());

  const navigate = useNavigate();

  useEffect(() => {
    fetchEventos();
  }, []);

  async function fetchEventos() {
    try {
      const res = await fetch('http://localhost:5000/api/eventos');
      const data = await res.json();
      setEventos(data);
    } catch (error) {
      console.error('Error al cargar eventos:', error);
    }
  }

  function generarDiasMes() {
    const primerDia = new Date(anioActual, mesActual, 1);
    const ultimoDia = new Date(anioActual, mesActual + 1, 0);
    const dias = [];

    let inicioSemana = primerDia.getDay();
    if (inicioSemana === 0) inicioSemana = 7;

    for (let i = 1; i < inicioSemana; i++) {
      dias.push(null);
    }

    for (let dia = 1; dia <= ultimoDia.getDate(); dia++) {
      const fechaStr = `${anioActual}-${String(mesActual + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
      const eventosDelDia = eventos.filter(e => e.fecha === fechaStr);
      dias.push({ numero: dia, fecha: fechaStr, eventos: eventosDelDia });
    }

    return dias;
  }

  function abrirDetalles(dia) {
    if (!dia) return;
    setFechaSeleccionada(dia.fecha);
    setEventosDia(dia.eventos);
  }

  function cerrarDetalles() {
    setFechaSeleccionada(null);
    setEventosDia([]);
  }

  async function cambiarEstado(id_evento, nuevoEstado) {
    try {
      await fetch(`http://localhost:5000/api/eventos/${id_evento}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevoEstado })
      });
      fetchEventos();
      if (fechaSeleccionada) {
        abrirDetalles({ fecha: fechaSeleccionada, eventos: eventos.filter(e => e.fecha === fechaSeleccionada) });
      }
    } catch (error) {
      console.error('Error al cambiar estado:', error);
    }
  }

  function cambiarMes(valor) {
    const nuevaFecha = new Date(anioActual, mesActual + valor);
    setMesActual(nuevaFecha.getMonth());
    setAnioActual(nuevaFecha.getFullYear());
  }

  const nombreMes = new Date(anioActual, mesActual).toLocaleString('default', { month: 'long' });
  const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  return (
    <div className="calendario-container">
      <button className="btn-volver" onClick={() => navigate('/eventos')}>⬅ Volver a Eventos</button>

      <h2>📆 Calendario de Reservas</h2>

      <div className="barra-mes">
        <button onClick={() => cambiarMes(-1)}>←</button>
        <h3>{nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)} {anioActual}</h3>
        <button onClick={() => cambiarMes(1)}>→</button>
      </div>

      <div className="nombres-dias">
        {diasSemana.map((dia, i) => (
          <div key={i} className="nombre-dia">{dia}</div>
        ))}
      </div>

      <div className="grid-calendario">
        {generarDiasMes().map((dia, index) => (
          <div
            key={index}
            className={`dia-celda ${dia?.eventos?.length > 0 ? 'con-evento' : ''}`}
            onClick={() => abrirDetalles(dia)}
          >
            {dia ? (
              <>
                <strong>{dia.numero}</strong>
                {dia.eventos.length > 0 && <span className="badge-dia">{dia.eventos.length}</span>}
              </>
            ) : null}
          </div>
        ))}
      </div>

      {fechaSeleccionada && (
        <div className="modal-eventos">
          <div className="modal-contenido">
            <h3>📅 Reservas para {fechaSeleccionada}</h3>
            <button className="cerrar-modal" onClick={cerrarDetalles}>❌ Cerrar</button>
            {eventosDia.length === 0 ? (
              <p>No hay eventos para este día</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Hora</th>
                    <th>Cliente</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {eventosDia.map((e) => (
                    <tr key={e.id_evento}>
                      <td>{e.hora}</td>
                      <td>{e.cliente_nombre}</td>
                      <td>{e.estado}</td>
                      <td>
                        {e.estado !== 'pendiente' && (
                          <button onClick={() => cambiarEstado(e.id_evento, 'pendiente')}>Pendiente</button>
                        )}
                        {e.estado !== 'entregado' && (
                          <button onClick={() => cambiarEstado(e.id_evento, 'entregado')}>Entregado</button>
                        )}
                        {e.estado !== 'cancelado' && (
                          <button onClick={() => cambiarEstado(e.id_evento, 'cancelado')}>Cancelado</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Calendario;
