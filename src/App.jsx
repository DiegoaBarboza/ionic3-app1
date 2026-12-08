import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Historico from './pages/Historico.jsx';
import Aprovar from './pages/Aprovar.jsx';
import Ajuda from './pages/Ajuda.jsx';
import StatusConexao from './components/StatusConexao.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Entries from './pages/Entries.jsx';
import Hours from './pages/Hours.jsx';
import Reports from './pages/Reports.jsx';
import ServiceProject from './pages/ServiceProject.jsx';
import MachineProject from './pages/MachineProject.jsx';
import Cadastros from './pages/Cadastros.jsx';
import Faturas from './pages/Faturas.jsx';
import Anexos from './pages/Anexos.jsx';
import Checklist from './pages/Checklist.jsx';

export default function App() {
  const { session } = useAuth();
  return (
    <>
      {/* só com login: a fila offline precisa da sessão pra gravar no banco */}
      {session && <StatusConexao />}
      <Routes>
      <Route path="/login" element={<Login />} />
      {/* pública: o cliente abre pelo link, sem login */}
      <Route path="/aprovar/:token" element={<Aprovar />} />
      <Route path="/ajuda" element={<Ajuda />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Home />} />
        <Route path="/cadastros" element={<Cadastros />} />

        <Route path="/project/:projectId" element={<Layout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="projeto" element={<ServiceProject />} />
          <Route path="construcao" element={<MachineProject />} />
          <Route path="fat-sat" element={<Checklist />} />
          <Route path="lancamentos" element={<Entries />} />
          <Route path="faturas" element={<Faturas />} />
          <Route path="horas" element={<Hours />} />
          <Route path="relatorios" element={<Reports />} />
          <Route path="anexos" element={<Anexos />} />
          <Route path="historico" element={<Historico />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
