

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './productos.css';

function Productos() {
  const navigate = useNavigate();

  const [productos, setProductos] = useState([]);
  const [formulario, setFormulario] = useState({
    nombre_producto: '',
    precio: '',
    descripcion: '',
    categoria: '',
    cantidad_disponible: '',
  });
  const [modoEditar, setModoEditar] = useState(false);
  const [productoEditar, setProductoEditar] = useState(null);

  useEffect(() => {
    obtenerProductos();
  }, []);

  const obtenerProductos = async () => {
    const res = await fetch('http://localhost:5000/api/productos2');
    const data = await res.json();
    setProductos(data);
  };

  const manejarCambio = (e) => {
    setFormulario({ ...formulario, [e.target.name]: e.target.value });
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    const url = modoEditar
      ? `http://localhost:5000/api/productos2/${productoEditar}`
      : 'http://localhost:5000/api/productos2';

    const metodo = modoEditar ? 'PUT' : 'POST';

    await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formulario),
    });

    setFormulario({
      nombre_producto: '',
      precio: '',
      descripcion: '',
      categoria: '',
      cantidad_disponible: '',
    });

    setModoEditar(false);
    setProductoEditar(null);
    obtenerProductos();
  };

  const iniciarEdicion = (producto) => {
    setFormulario({
      nombre_producto: producto.nombre_producto,
      precio: producto.precio,
      descripcion: producto.descripcion,
      categoria: producto.categoria,
      cantidad_disponible: producto.cantidad_disponible,
    });
    setModoEditar(true);
    setProductoEditar(producto.id_producto);
  };

  const eliminarProducto = async (id) => {
    if (!window.confirm('¿Seguro que deseas eliminar este producto?')) return;

    await fetch(`http://localhost:5000/api/productos2/${id}`, {
      method: 'DELETE',
    });

    obtenerProductos();
  };

  const volverAlMenu = () => {
    navigate('/menu'); // Cambia '/menu' por la ruta correcta de tu menú
  };

  return (
    <div className="contenedor-productos">
      <h2>{modoEditar ? 'Editar producto' : 'Agregar nuevo producto'}</h2>

      <form className="formulario-producto" onSubmit={manejarSubmit}>
        <input
          type="text"
          name="nombre_producto"
          placeholder="Nombre"
          value={formulario.nombre_producto}
          onChange={manejarCambio}
          required
        />
        <input
          type="number"
          step="0.01"
          name="precio"
          placeholder="Precio"
          value={formulario.precio}
          onChange={manejarCambio}
          required
        />
        <input
          type="text"
          name="descripcion"
          placeholder="Descripción"
          value={formulario.descripcion}
          onChange={manejarCambio}
        />
        <input
          type="text"
          name="categoria"
          placeholder="Categoría"
          value={formulario.categoria}
          onChange={manejarCambio}
        />
        <input
          type="number"
          name="cantidad_disponible"
          placeholder="Cantidad"
          value={formulario.cantidad_disponible}
          onChange={manejarCambio}
          required
        />
        <div className="botones-formulario">
          <button type="submit" className="btn-guardar">
            {modoEditar ? 'Actualizar' : 'Agregar'}
          </button>
          {modoEditar && (
            <button
              type="button"
              className="btn-cancelar"
              onClick={() => {
                setModoEditar(false);
                setFormulario({
                  nombre_producto: '',
                  precio: '',
                  descripcion: '',
                  categoria: '',
                  cantidad_disponible: '',
                });
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <button className="btn-volver" onClick={volverAlMenu}>
        ← Volver al Menú
      </button>

      <h3>Lista de productos</h3>
      <div className="productos-lista">
        {productos.map((producto) => (
          <div className="producto-card" key={producto.id_producto}>
            <h4>{producto.nombre_producto}</h4>
            <p><strong>Precio:</strong> Bs. {producto.precio}</p>
            <p><strong>Descripción:</strong> {producto.descripcion}</p>
            <p><strong>Categoría:</strong> {producto.categoria}</p>
            <p><strong>Disponible:</strong> {producto.cantidad_disponible}</p>
            <div className="producto-actions">
              <button className="editar" onClick={() => iniciarEdicion(producto)}>✏️ Editar</button>
              <button className="eliminar" onClick={() => eliminarProducto(producto.id_producto)}>🗑️ Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Productos;
