import { useState, useEffect, useRef, useCallback } from 'react';
import './admin.css';

const ADMIN_API_URL = 'http://localhost:3000/admin';

function Admin() {
  const [products, setProducts] = useState([]);
  const [code, setCode] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [qtdDesejada, setQtdDesejada] = useState(1);
  const [cpfFunc, setCpfFunc] = useState('');
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [stats, setStats] = useState({
    valorEstoque: 0,
    produtosEmFalta: 0,
    totalVendas: 0,
  });

  const inputRef = useRef(null);

  const focusCodeInput = useCallback(() => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  }, []);

  const clearSelection = useCallback(() => {
    setCode('');
    setSelectedProduct(null);
    setQtdDesejada(1);
    setStatusMessage('Seleção limpa.');
    focusCodeInput();
  }, [focusCodeInput]);

  // 1. Busca todos os dados do banco MySQL
  const loadDashboardData = useCallback(async () => {
    try {
      const response = await fetch(`${ADMIN_API_URL}/dashboard`);
      const data = await response.json();

      if (response.ok) {
        setProducts(data.produtos || []);
        if (data.stats) {
          setStats(data.stats);
        }
        setStatusMessage('Dados do painel atualizados.');
      } else {
        setStatusMessage(data?.error || 'Erro ao carregar dados do Admin.');
      }
    } catch (error) {
      console.error('Erro ao buscar dados do Admin:', error);
      setStatusMessage('Erro ao conectar com o servidor em http://localhost:3000.');
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
    focusCodeInput();
  }, [loadDashboardData, focusCodeInput]);

  // 2. Busca produto individual pelo Código ou ID ao apertar Enter
  const handleKeyDownInput = async (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    const cleanCode = code.trim().split(':')[0].trim();
    if (!cleanCode) return;

    try {
      const response = await fetch(`${ADMIN_API_URL}/produto/${encodeURIComponent(cleanCode)}`);
      if (response.ok) {
        const product = await response.json();

        if (selectedProduct && selectedProduct.IdProduto === product.IdProduto) {
          setQtdDesejada((prev) => prev + 1);
          setStatusMessage(`Quantidade incrementada: ${product.NomeProduto}.`);
        } else {
          setSelectedProduct(product);
          setQtdDesejada(1);
          setStatusMessage(`Produto selecionado: ${product.NomeProduto}.`);
        }
      } else {
        const errData = await response.json().catch(() => ({}));
        setStatusMessage(errData?.error || 'Produto não encontrado!');
        setSelectedProduct(null);
        setQtdDesejada(1);
      }
    } catch (err) {
      console.error('Erro na requisição:', err);
      setStatusMessage('Erro ao conectar com o servidor.');
    } finally {
      focusCodeInput();
    }
  };

  // F6: Alterar quantidade desejada
  const handleAlterarQuantidade = useCallback(() => {
    if (!selectedProduct) {
      setStatusMessage('Selecione um produto primeiro para alterar a quantidade.');
      focusCodeInput();
      return;
    }

    const novaQtdStr = window.prompt(
      `Alterar quantidade de "${selectedProduct.NomeProduto}":`,
      String(qtdDesejada)
    );

    if (novaQtdStr !== null) {
      const novaQtd = parseInt(novaQtdStr, 10);
      if (Number.isNaN(novaQtd) || novaQtd <= 0) {
        setStatusMessage('Quantidade inválida! Digite um número maior que zero.');
      } else {
        setQtdDesejada(novaQtd);
        setStatusMessage(`Quantidade de "${selectedProduct.NomeProduto}" definida para ${novaQtd}.`);
      }
    }
    focusCodeInput();
  }, [selectedProduct, qtdDesejada, focusCodeInput]);

  // Ctrl+P / Shift+F11: Informar CPF do funcionário/responsável
  const handleDefinirCpf = useCallback(() => {
    const digitado = window.prompt('Digite o CPF (apenas números ou formatado):', cpfFunc);
    if (digitado !== null) {
      const limpo = digitado.replace(/\D/g, '');
      setCpfFunc(limpo);
      setStatusMessage(limpo ? `CPF definido: ${limpo}` : 'CPF limpo.');
    }
    focusCodeInput();
  }, [cpfFunc, focusCodeInput]);

  // Alt+R: Detalhes do produto selecionado
  const handleDetalhesProduto = useCallback(() => {
    if (!selectedProduct) {
      setStatusMessage('Nenhum produto selecionado para exibir detalhes.');
      focusCodeInput();
      return;
    }
    setIsDetailsOpen(true);
  }, [selectedProduct, focusCodeInput]);

  // 3. Efetuar Venda no Banco (F11)
  const handleEfetuarVenda = useCallback(async () => {
    if (!selectedProduct) {
      setStatusMessage('Selecione um produto para efetuar a venda!');
      focusCodeInput();
      return;
    }

    const valorTotalVenda = Number(selectedProduct.Preco) * qtdDesejada;

    if (
      window.confirm(
        `Confirmar venda de ${qtdDesejada}x ${selectedProduct.NomeProduto} por R$ ${valorTotalVenda
          .toFixed(2)
          .replace('.', ',')}?`
      )
    ) {
      try {
        const response = await fetch(`${ADMIN_API_URL}/venda`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            items: [
              {
                IdProduto: selectedProduct.IdProduto,
                Preco: selectedProduct.Preco,
                qtdDesejada,
              },
            ],
            valorTotal: valorTotalVenda,
            cpfFunc: cpfFunc || undefined,
          }),
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
          setSelectedProduct(null);
          setCode('');
          setQtdDesejada(1);
          setStatusMessage('Venda registrada e estoque atualizado com sucesso!');
          await loadDashboardData();
        } else {
          setStatusMessage(data?.error || 'Erro ao registrar venda.');
        }
      } catch (err) {
        console.error('Erro ao conectar para venda:', err);
        setStatusMessage('Erro ao conectar com o servidor.');
      }
    }
    focusCodeInput();
  }, [selectedProduct, qtdDesejada, cpfFunc, loadDashboardData, focusCodeInput]);

  // 4. Excluir Produto do Cadastro (F5)
  const handleExcluirProduto = useCallback(async () => {
    if (!selectedProduct) {
      setStatusMessage('Selecione ou busque um produto primeiro para excluir.');
      focusCodeInput();
      return;
    }

    if (window.confirm(`Tem certeza que deseja excluir o produto ${selectedProduct.NomeProduto}?`)) {
      try {
        const response = await fetch(`${ADMIN_API_URL}/produto/${selectedProduct.IdProduto}`, {
          method: 'DELETE',
        });
        const data = await response.json().catch(() => ({}));

        if (response.ok) {
          setSelectedProduct(null);
          setCode('');
          setQtdDesejada(1);
          setStatusMessage('Produto excluído com sucesso!');
          await loadDashboardData();
        } else {
          setStatusMessage(data?.error || 'Erro ao excluir o produto.');
        }
      } catch (err) {
        console.error('Erro ao excluir produto:', err);
        setStatusMessage('Erro ao conectar com o servidor.');
      }
    }
    focusCodeInput();
  }, [selectedProduct, loadDashboardData, focusCodeInput]);

  // 5. Atalhos globais de teclado
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.repeat) return;

      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleDetalhesProduto();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handleDefinirCpf();
        return;
      }

      if (['F2', 'F3', 'F5', 'F6', 'F9', 'F11', 'Escape'].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'F2':
          focusCodeInput();
          setStatusMessage('Campo CÓDIGO focado.');
          break;
        case 'F3':
          loadDashboardData();
          break;
        case 'F5':
          handleExcluirProduto();
          break;
        case 'F6':
          handleAlterarQuantidade();
          break;
        case 'F9':
          clearSelection();
          break;
        case 'F11':
          handleEfetuarVenda();
          break;
        case 'Escape':
          if (isDetailsOpen) {
            setIsDetailsOpen(false);
            focusCodeInput();
          } else {
            clearSelection();
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [
    handleExcluirProduto,
    handleEfetuarVenda,
    handleAlterarQuantidade,
    handleDefinirCpf,
    handleDetalhesProduto,
    loadDashboardData,
    clearSelection,
    isDetailsOpen,
    focusCodeInput,
  ]);

  const totalCalculado = selectedProduct ? Number(selectedProduct.Preco) * qtdDesejada : 0;

  return (
    <div className="admin-page">
      <div className="admin-container">
        <header className="admin-header">
          <div className="logo">
            <span className="logo-icon">🌀</span>
            <span className="logo-text">clientela</span>
          </div>
          {statusMessage && <div className="status-message">{statusMessage}</div>}
        </header>

        <div className="admin-content">
          <aside className="admin-sidebar">
            <div className="admin-title">
              REGISTROS ADMINISTRATIVOS
              <div className="admin-icon">
                <svg xmlns="http://www.w3.org/2000/svg" height="80" viewBox="0 0 24 24" width="80" fill="currentColor">
                  <path d="M19.43 12.98c.04-.32.07-.65.07-.98s-.02-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.37-.31-.6-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98L14.5 2.42C14.47 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.5.42L9.12 5.07c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.08-.48 0-.6.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.08.65-.08.98s.03.66.08.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.37.31.6.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.38-2.65c.61-.25 1.17-.58 1.69-.98l2.49 1c.23.08.48 0 .6-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5z" />
                </svg>
              </div>
            </div>

            <div className="field-group">
              <label>CÓDIGO</label>
              <input
                ref={inputRef}
                type="text"
                className="code-input"
                value={code}
                placeholder="Digite o código ou ID e aperte Enter"
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleKeyDownInput}
              />
            </div>

            <div className="info-row">
              <span>VALOR UNITÁRIO</span>
              <strong>
                R$ {selectedProduct ? Number(selectedProduct.Preco).toFixed(2).replace('.', ',') : '0,00'}
              </strong>
            </div>

            <div className="info-row">
              <span>QUANTIDADE</span>
              <strong>{selectedProduct ? `${qtdDesejada} un` : '0 un'}</strong>
            </div>

            <div className="info-row">
              <span>TOTAL ITEM</span>
              <strong>R$ {totalCalculado.toFixed(2).replace('.', ',')}</strong>
            </div>

            <div className="admin-shortcuts">
              <button type="button" onClick={focusCodeInput}>F2 Código</button>
              <button type="button" onClick={loadDashboardData}>F3 Pesquisa</button>
              <button type="button" onClick={handleDefinirCpf}>Ctrl+P CPF</button>

              <button type="button" onClick={handleExcluirProduto}>F5 Excluir</button>
              <button type="button" onClick={handleAlterarQuantidade}>F6 Alterar</button>
              <button type="button" onClick={handleDetalhesProduto}>Alt+R Produto</button>

              <button type="button" onClick={clearSelection}>F9 Nova</button>
              <button type="button" onClick={handleEfetuarVenda}>F11 Venda</button>
              <button type="button" onClick={clearSelection}>ESC Sair</button>
            </div>
          </aside>

          <main className="admin-main">
            <div className="products-title">LISTA DE PRODUTOS</div>

            <div className="products-table-container">
              <table className="products-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th>Qtd Estoque</th>
                    <th>Vl.Unit</th>
                    <th>Total Estoque</th>
                  </tr>
                </thead>
                <tbody>
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#888' }}>
                        Nenhum produto cadastrado no banco de dados.
                      </td>
                    </tr>
                  ) : (
                    products.map((item, index) => (
                      <tr
                        key={item.IdProduto || index}
                        onClick={() => {
                          if (selectedProduct?.IdProduto === item.IdProduto) {
                            setQtdDesejada((prev) => prev + 1);
                          } else {
                            setSelectedProduct(item);
                            setQtdDesejada(1);
                          }
                          setCode(String(item.Codigo || item.IdProduto));
                          focusCodeInput();
                        }}
                        style={{
                          backgroundColor:
                            selectedProduct?.IdProduto === item.IdProduto
                              ? 'rgba(0, 0, 0, 0.08)'
                              : 'transparent',
                          cursor: 'pointer',
                        }}
                      >
                        <td>{index + 1}</td>
                        <td>{item.Codigo || item.IdProduto}</td>
                        <td>{item.NomeProduto}</td>
                        <td>{item.Quantidade}</td>
                        <td>{Number(item.Preco).toFixed(2).replace('.', ',')}</td>
                        <td>
                          {(Number(item.Preco) * Number(item.Quantidade)).toFixed(2).replace('.', ',')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="admin-stats">
              <div className="stat-box">
                <span>VALOR TOTAL DO ESTOQUE</span>
                <strong>R$ {stats.valorEstoque.toFixed(2).replace('.', ',')}</strong>
              </div>

              <div className="stat-box">
                <span>PRODUTOS EM FALTA</span>
                <strong>{stats.produtosEmFalta}</strong>
              </div>

              <div className="stat-box">
                <span>TOTAL DE VENDAS</span>
                <strong>{stats.totalVendas}</strong>
              </div>
            </div>
          </main>
        </div>
      </div>

      {isDetailsOpen && selectedProduct && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Detalhes do Produto (Alt+R)</h3>
            <p><strong>ID:</strong> {selectedProduct.IdProduto}</p>
            <p><strong>Código:</strong> {selectedProduct.Codigo || '-'}</p>
            <p><strong>Descrição:</strong> {selectedProduct.NomeProduto}</p>
            <p><strong>Estoque Atual:</strong> {selectedProduct.Quantidade} un</p>
            <p><strong>Preço Unitário:</strong> R$ {Number(selectedProduct.Preco).toFixed(2).replace('.', ',')}</p>
            <button
              type="button"
              onClick={() => {
                setIsDetailsOpen(false);
                focusCodeInput();
              }}
              className="modal-btn-close"
            >
              Fechar (ESC)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;