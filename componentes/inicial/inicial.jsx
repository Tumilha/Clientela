import { Link } from "react-router-dom";
import './inicial.css'

function Inicial() {
    return (
        <div className="inicial-fundo">
            <div className="menu-card">
                <h1>Menu</h1>
                <hr />
                <div className="button-box">
                    <Link to='/caixa'>
                        <button className="b3">Caixa</button>
                    </Link>
                </div>
                <div className="button-box">
                    <Link to='/admin'>
                        <button className="b4">Admin</button>
                    </Link>
                </div>
                <div className="button-box">
                    <Link to='/cadastro'>
                        <button className="b2">Cadastro</button>
                    </Link>
                </div>

                <div className="button-box">
                    <Link to='/funcionario'>
                        <button className="b2">Funcionário</button>
                    </Link>
                </div>
                <div className="button-box">
                    <Link to='/login'>
                        <button className="b2">Sair</button>
                    </Link>
                </div>

            </div>
        </div>
    );
}

export default Inicial;