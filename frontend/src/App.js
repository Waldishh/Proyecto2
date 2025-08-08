


// src/App.js
import { BrowserRouter, Route, Routes } from "react-router-dom";

// Autenticación
import Login from "./components/Login";
import Registro from "./components/Registro";
import RecuperarContrasena from "./components/RecuperarContrasena";
import ResetearPassword from "./components/ResetearPassword";

// Menú y navegación
import Menu from "./components/Menu";
import Inicio from "./components/Inicio";

// Funcionalidades del sistema
import Productos from "./components/Productos";
import Ventas from "./components/Ventas";
import Historial from "./components/Historial";

// NUEVO: Vista de Pedidos
import Pedidos from "./components/Pedidos";

// NUEVO: Calendario
import Calendario from "./components/Calendario";

// NUEVO: Vista de Eventos
import Eventos from "./components/Eventos";

// NUEVO: Vista de Reportes
import Reportes from "./components/Reportes";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Página de inicio de sesión */}
        <Route path="/" element={<Login />} />

        {/* Registro y recuperación de contraseña */}
        <Route path="/registro" element={<Registro />} />
        <Route path="/recuperar" element={<RecuperarContrasena />} />
        <Route path="/resetear-password" element={<ResetearPassword />} />

        {/* Navegación principal */}
        <Route path="/menu" element={<Menu />} />
        <Route path="/inicio" element={<Inicio />} />

        {/* Funcionalidades principales */}
        <Route path="/productos" element={<Productos />} />
        <Route path="/ventas" element={<Ventas />} />
        <Route path="/historial" element={<Historial />} /> {/* Historial de ventas */}

        {/* NUEVAS RUTAS */}
        <Route path="/pedidos" element={<Pedidos />} /> {/* Página de pedidos */}
        <Route path="/calendario" element={<Calendario />} />
        <Route path="/eventos" element={<Eventos />} /> {/* Agenda de reservas */}
        <Route path="/reportes" element={<Reportes />} /> {/* Reportes */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
