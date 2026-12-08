import { Navigate, Outlet } from "react-router-dom";

function RotaProtegida({ apenasAdmin = false }) {

    const token = sessionStorage.getItem("token");

    const funcionario = JSON.parse(
        sessionStorage.getItem("funcionario_logado") || "null"
    );

    // Verifica se está logado
    if (!token || !funcionario) {
        return <Navigate to="/login" replace />;
    }

    // Verifica se precisa ser administrador
    if (apenasAdmin && !funcionario.Admin) {
        return <Navigate to="/inicial" replace />;
    }

    return <Outlet />;
}

export default RotaProtegida;