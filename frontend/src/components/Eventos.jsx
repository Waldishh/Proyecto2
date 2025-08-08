

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Eventos.css'; // Importar CSS externo

function Eventos() {
  const navigate = useNavigate();

  const [eventos, setEventos] = useState([]);
  const [filtroFecha, setFiltroFecha] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [recordatorios, setRecordatorios] = useState([]);

  useEffect(() => {
    fetchEventos();
  }, [filtroFecha, filtroEstado]);

  async function fetchEventos() {
    try {
      const params = new URLSearchParams();
      if (filtroFecha !== 'todos') params.append('fecha', filtroFecha);
      if (filtroEstado !== 'todos') params.append('estado', filtroEstado);

      const res = await fetch('http://localhost:5000/api/eventos?' + params.toString());

      if (!res.ok) throw new Error('Error en la respuesta de la API');

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setEventos(data);

      const hoyISO = new Date().toISOString().slice(0, 10);
      const reservasHoy = data.filter(
        (evento) => evento.fecha === hoyISO && evento.estado === 'pendiente'
      );
      setRecordatorios(reservasHoy);
    } catch (error) {
      console.error('❌ Error al cargar eventos:', error);
      setEventos([]);
      setRecordatorios([]);
    }
  }

  async function cambiarEstado(id_evento, nuevoEstado) {
    try {
      const res = await fetch(`http://localhost:5000/api/eventos/${id_evento}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevoEstado }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Error al actualizar estado');
      }

      fetchEventos();
    } catch (error) {
      console.error('❌ Error al actualizar estado:', error);
    }
  }

  function exportarCSV() {
    if (eventos.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    const encabezados = ['Fecha', 'Hora', 'Cliente', 'Teléfono', 'Correo', 'Estado', 'Total'];
    const filas = eventos.map((e) => [
      e.fecha,
      e.hora,
      e.cliente_nombre,
      e.cliente_telefono,
      e.cliente_correo,
      e.estado,
      e.total,
    ]);

    let csv = encabezados.join(',') + '\n' + filas.map((f) => f.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'eventos_reservas.csv');
    link.click();
  }

  function exportarWord() {
    if (eventos.length === 0) {
      alert('No hay eventos para exportar');
      return;
    }

    let html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Eventos</title></head><body>
      <h2>Agenda de Reservas</h2>
      <table border='1' style='border-collapse:collapse; width: 100%; text-align: center;'>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Hora</th>
            <th>Cliente</th>
            <th>Teléfono</th>
            <th>Correo</th>
            <th>Estado</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
    `;

    eventos.forEach((e) => {
      html += `
        <tr>
          <td>${e.fecha}</td>
          <td>${e.hora}</td>
          <td>${e.cliente_nombre}</td>
          <td>${e.cliente_telefono || '-'}</td>
          <td>${e.cliente_correo || '-'}</td>
          <td>${e.estado}</td>
          <td>Bs ${parseFloat(e.total || 0).toFixed(2)}</td>
        </tr>`;
    });

    html += `</tbody></table></body></html>`;

    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'eventos_reservas.doc';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div>
      <h2 className="titulo-eventos">
        📅 Agenda de Reservas
        {eventos.length > 0 && (
          <span className="badge-eventos">{eventos.length} evento(s)</span>
        )}
      </h2>

      {/* 🔘 Botón para ir al calendario */}
      <div style={{ marginBottom: '10px' }}>
        <button onClick={() => navigate('/calendario')} className="boton-exportar">
          🗓️ Ver como calendario
        </button>
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label>Filtro por fecha: </label>
        <select value={filtroFecha} onChange={(e) => setFiltroFecha(e.target.value)}>
          <option value="todos">Todos</option>
          <option value="hoy">Hoy</option>
          <option value="semana">Esta semana</option>
          <option value="mes">Mes actual</option>
        </select>

        <label style={{ marginLeft: '20px' }}>Estado: </label>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
          <option value="todos">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="entregado">Entregados</option>
          <option value="cancelado">Cancelados</option>
        </select>

        <button onClick={exportarCSV} className="boton-exportar">
          📤 Exportar CSV
        </button>
        <button onClick={exportarWord} className="boton-exportar" style={{ marginLeft: '10px' }}>
          📄 Exportar Word
        </button>
      </div>

      <div className="recordatorio-box">
        <h3>🛎️ Recordatorios</h3>
        {recordatorios.length > 0 ? (
          <p>📌 Tienes {recordatorios.length} reserva(s) pendiente(s) para hoy.</p>
        ) : (
          <p>✅ No tienes reservas pendientes para hoy.</p>
        )}
      </div>

      <table className="tabla-eventos" border="1" cellPadding="6">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Hora</th>
            <th>Cliente</th>
            <th>Teléfono</th>
            <th>Correo</th>
            <th>Estado</th>
            <th>Total</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {eventos.length === 0 ? (
            <tr>
              <td colSpan="8">No hay eventos para mostrar</td>
            </tr>
          ) : (
            eventos.map((evento) => (
              <tr key={evento.id_evento}>
                <td>{evento.fecha}</td>
                <td>{evento.hora}</td>
                <td>{evento.cliente_nombre}</td>
                <td>{evento.cliente_telefono || '-'}</td>
                <td>{evento.cliente_correo || '-'}</td>
                <td>{evento.estado}</td>
                <td>Bs {parseFloat(evento.total || 0).toFixed(2)}</td>
                <td>
                  {evento.estado !== 'pendiente' && (
                    <button onClick={() => cambiarEstado(evento.id_evento, 'pendiente')}>
                      Pendiente
                    </button>
                  )}
                  {evento.estado !== 'entregado' && (
                    <button onClick={() => cambiarEstado(evento.id_evento, 'entregado')}>
                      Entregado
                    </button>
                  )}
                  {evento.estado !== 'cancelado' && (
                    <button onClick={() => cambiarEstado(evento.id_evento, 'cancelado')}>
                      Cancelado
                    </button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default Eventos;
