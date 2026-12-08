
import { Routes, Route, Navigate } from "react-router-dom";

import Inicial from "../componentes/Inicial/Inicial";
import Login from "../componentes/Login/Login";
import Admin from "../componentes/admin/admin";
import Caixa from "../componentes/Caixa/Caixa";
import Cadastro from "../componentes/cadastro/cadastro";
import Funcionario from "../componentes/funcionario/funcionario";

import RotaProtegida from "./rotas/RotaProtegida";

function App() {
  return (
    <Routes>

      {/* Redireciona a página inicial para o login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Rotas públicas */}
      <Route path="/login" element={<Login />} />

      {/* Rotas para qualquer usuário logado */}
      <Route element={<RotaProtegida />}>
        <Route path="/inicial" element={<Inicial />} />
        <Route path="/caixa" element={<Caixa />} />
      </Route>

      {/* Rotas exclusivas do administrador */}
      <Route element={<RotaProtegida apenasAdmin={true} />}>
        <Route path="/admin" element={<Admin />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/funcionario" element={<Funcionario />} />
      </Route>

      {/* Qualquer rota inexistente volta para o login */}
      <Route path="*" element={<Navigate to="/login" replace />} />

    </Routes>
  );
}

export default App;
