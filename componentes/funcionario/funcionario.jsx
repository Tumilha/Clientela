
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./funcionario.css";

const estadoInicial = {
  cpffunc: "",
  nomefunc: "",
  cargo: "",
  salario: "",
  senha: "",
  admin: false,
};

// Formatação do salário
function formatarMoeda(valorDigitado) {
  const digitos = valorDigitado.replace(/\D/g, "");
  const numero = Number(digitos || "0") / 100;

  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

// Conversão do salário para número
function salarioParaNumero(salarioFormatado) {
  const apenasNumerosEVirgula = salarioFormatado
    .replace(/\s/g, "")
    .replace(/[^0-9,]/g, "")
    .replace(",", ".");

  return Number(apenasNumerosEVirgula || 0);
}

// Formatação do CPF
function formatarCPF(valor) {
  return valor
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function CadastroFuncionario() {
  const [funcionario, setFuncionario] = useState(estadoInicial);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [enviando, setEnviando] = useState(false);

  const navigate = useNavigate();

  function atualizarCampo(campo, valor) {
    setFuncionario((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  function handleCPFChange(evento) {
    atualizarCampo("cpffunc", formatarCPF(evento.target.value));
  }

  function handleSalarioChange(evento) {
    atualizarCampo("salario", formatarMoeda(evento.target.value));
  }

  async function handleSubmit(evento) {
    evento.preventDefault();

    setErro("");
    setSucesso("");

    const cpfApenasNumeros = funcionario.cpffunc.replace(/\D/g, "");
    const nomeLimpo = funcionario.nomefunc.trim();
    const cargoLimpo = funcionario.cargo.trim();
    const senhaLimpa = funcionario.senha;

    if (cpfApenasNumeros.length !== 11) {
      setErro("Informe um CPF válido de 11 dígitos.");
      return;
    }

    if (!nomeLimpo || !cargoLimpo) {
      setErro("Preencha o Nome e o Cargo do funcionário.");
      return;
    }

    if (!senhaLimpa.trim()) {
      setErro("Informe uma senha para o funcionário.");
      return;
    }

    const salarioNumerico = salarioParaNumero(funcionario.salario);

    if (salarioNumerico <= 0) {
      setErro("Informe um salário válido.");
      return;
    }

    try {
      setEnviando(true);

      const token = sessionStorage.getItem("token");

      const response = await fetch("http://localhost:3000/funcionarios", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          CpfFunc: cpfApenasNumeros,
          NomeFunc: nomeLimpo,
          Cargo: cargoLimpo,
          Salario: salarioNumerico,
          Senha: senhaLimpa,
          Admin: funcionario.admin,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Falha ao cadastrar funcionário.");
      }

      setSucesso("Funcionário cadastrado com sucesso!");
      setFuncionario({ ...estadoInicial });

      setTimeout(() => {
        navigate("/inicial");
      }, 1500);

    } catch (err) {
      setErro(err.message || "Não foi possível cadastrar funcionário.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="cadastro-fundo">
      <form className="cadastro-card" onSubmit={handleSubmit}>

        <h1 className="cadastro-titulo">
          Cadastro de Funcionário
        </h1>

        {erro && <p className="cadastro-erro">{erro}</p>}

        {sucesso && (
          <p className="cadastro-sucesso">
            {sucesso}
          </p>
        )}

        <div className="cadastro-campo">
          <label htmlFor="cpffunc">CPF</label>
          <input
            id="cpffunc"
            type="text"
            placeholder="000.000.000-00"
            value={funcionario.cpffunc}
            onChange={handleCPFChange}
            required
          />
        </div>

        <div className="cadastro-campo">
          <label htmlFor="nomefunc">Nome Completo</label>
          <input
            id="nomefunc"
            type="text"
            placeholder="Digite o nome completo"
            value={funcionario.nomefunc}
            onChange={(e) =>
              atualizarCampo("nomefunc", e.target.value)
            }
            required
          />
        </div>

        <div className="cadastro-campo">
          <label htmlFor="cargo">Cargo</label>
          <input
            id="cargo"
            type="text"
            placeholder="Ex: Caixa, Gerente..."
            value={funcionario.cargo}
            onChange={(e) =>
              atualizarCampo("cargo", e.target.value)
            }
            required
          />
        </div>

        <div className="cadastro-campo">
          <label htmlFor="salario">Salário</label>
          <input
            id="salario"
            type="text"
            inputMode="numeric"
            placeholder="R$ 0,00"
            value={funcionario.salario}
            onChange={handleSalarioChange}
            required
          />
        </div>

        <div className="cadastro-campo">
          <label htmlFor="senha">Senha de Acesso</label>
          <input
            id="senha"
            type="password"
            placeholder="Digite a senha do funcionário"
            value={funcionario.senha}
            onChange={(e) =>
              atualizarCampo("senha", e.target.value)
            }
            required
          />
        </div>

        <div className="cadastro-campo">
          <label>
            <input
              type="checkbox"
              checked={funcionario.admin}
              onChange={(e) =>
                atualizarCampo("admin", e.target.checked)
              }
            />
            Administrador
          </label>
        </div>

        <button
          type="submit"
          className="cadastro-botao"
          disabled={enviando}
        >
          {enviando ? "Cadastrando..." : "Cadastrar"}
        </button>

        <p className="cadastro-rodape">
          Sistema Clientela
        </p>

      </form>
    </div>
  );
}

export default CadastroFuncionario;
