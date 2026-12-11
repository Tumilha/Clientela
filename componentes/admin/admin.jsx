
import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './Admin.css';

function Admin() {
  const navigate = useNavigate();

  const [code, setCode] = useState('');
  const [currentProduct, setCurrentProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [receivedAmount, setReceivedAmount] = useState(0);
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);
  const [isSubmittingSale, setIsSubmittingSale] = useState(false);

  // Estados do Modal de Pesquisa (F3)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchQty, setSearchQty] = useState(1);
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Estados do Modal de Funcionários
  const [funcOpen, setFuncOpen] = useState(false);
  const [funcionarios, setFuncionarios] = useState([]);
  const [isLoadingFunc, setIsLoadingFunc] = useState(false);
  const [funcError, setFuncError] = useState('');

  const inputRef = useRef(null);
  const searchInputRef = useRef(null);

  // Estatísticas
  const [estatisticas, setEstatisticas] = useState({
    totalVendas: 0,
    quantidadeVendas: 0,
    quantidadeEstoque: 0,
    valorEstoque: 0
  });

  // Carregar estatísticas do banco
  const carregarEstatisticas = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('token');

      const response = await fetch(
        'http://localhost:3000/admin/estatisticas',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error('Erro ao carregar estatísticas.');
      }

      const data = await response.json();

      setEstatisticas(data);

    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  }, []);

  useEffect(() => {
    carregarEstatisticas();
  }, [carregarEstatisticas]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 30);
    } else if (!funcOpen) {
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [searchOpen, funcOpen]);

  const subtotal = cart.reduce(
    (acc, item) => acc + Number(item.price) * item.quantity,
    0
  );

  const change = receivedAmount > subtotal
    ? receivedAmount - subtotal
    : 0;

  // Buscar produto pelo código
  const fetchProductByCode = useCallback(async (rawCode) => {
    const clean = String(rawCode || '').trim();

    if (!clean) return null;

    const response = await fetch(
      `http://localhost:3000/caixa/produto/${encodeURIComponent(clean)}`
    );

    if (!response.ok) return null;

    return await response.json();
  }, []);

  // Adicionar produto ao carrinho
  const addProductToCart = useCallback((product, qtdToAdd = 1) => {
    setCurrentProduct(product);

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex(
        (item) => item.code === product.code
      );

      if (existingIndex >= 0) {
        const updated = [...prevCart];

        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + qtdToAdd,
        };

        return updated;
      }

      return [
        ...prevCart,
        {
          ...product,
          id: `${product.code}-${Date.now()}`,
          quantity: qtdToAdd,
        },
      ];
    });
  }, []);

  // Abrir modal de pesquisa
  const openSearchModal = useCallback(() => {
    setSearchError('');
    setSearchResult(null);
    setSearchQty(1);
    setSearchQuery(code.trim());
    setSearchOpen(true);
  }, [code]);

  // Pesquisar produto no modal
  const handleModalSearchSubmit = async (e) => {
    e.preventDefault();

    const termo = searchQuery.trim();

    if (!termo || isSearching) return;

    setIsSearching(true);
    setSearchError('');
    setSearchResult(null);

    try {
      const prod = await fetchProductByCode(termo);

      if (!prod) {
        setSearchError('Produto não encontrado para esse código.');
      } else {
        setSearchResult(prod);
      }

    } catch (err) {
      console.error('Erro ao buscar produto no modal:', err);
      setSearchError('Erro ao conectar com o servidor.');

    } finally {
      setIsSearching(false);
    }
  };

  // Selecionar produto pesquisado
  const handleSelectSearchedProduct = () => {
    if (!searchResult) return;

    const qtd = Math.max(1, parseInt(searchQty, 10) || 1);

    addProductToCart(searchResult, qtd);

    setCode('');
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResult(null);
    setSearchQty(1);
  };

  // Abrir modal de funcionários
  const handleOpenFuncionarios = async () => {
    setFuncOpen(true);
    setIsLoadingFunc(true);
    setFuncError('');

    try {
      const response = await fetch(
        'http://localhost:3000/admin/funcionarios'
      );

      if (!response.ok) {
        throw new Error('Falha ao buscar funcionários');
      }

      const data = await response.json();

      setFuncionarios(Array.isArray(data) ? data : []);

    } catch (err) {
      console.error('Erro ao carregar funcionários:', err);
      setFuncError('Não foi possível carregar a lista de funcionários.');

    } finally {
      setIsLoadingFunc(false);
    }
  };

  // Iniciar nova venda (F9)
  const handleNovaVenda = useCallback(() => {
    if (
      cart.length > 0 &&
      !window.confirm('Deseja iniciar uma nova venda?')
    ) {
      return;
    }

    setCart([]);
    setCurrentProduct(null);
    setReceivedAmount(0);
    setCode('');

    inputRef.current?.focus();
  }, [cart.length]);

  // Excluir último item (F5)
  const handleExcluirItem = useCallback(() => {
    if (cart.length === 0) {
      alert('Não há itens no carrinho para excluir.');
      return;
    }

    setCart((prevCart) => {
      const updated = [...prevCart];

      updated.pop();

      const lastItem = updated[updated.length - 1] || null;

      setCurrentProduct(lastItem);

      return updated;
    });
  }, [cart.length]);

  // Alterar quantidade (F6)
  const handleAlterarQuantidade = useCallback(() => {
    if (cart.length === 0) {
      alert('Adicione um produto antes de alterar a quantidade.');
      return;
    }

    const targetCode =
      currentProduct?.code || cart[cart.length - 1].code;

    const targetItem =
      cart.find((i) => i.code === targetCode) || cart[cart.length - 1];

    const novaQtdRaw = prompt(
      `Alterar quantidade de "${targetItem.description}" (atual: ${targetItem.quantity}):`,
      String(targetItem.quantity)
    );

    if (novaQtdRaw === null) return;

    const novaQtd = parseInt(novaQtdRaw, 10);

    if (isNaN(novaQtd) || novaQtd <= 0) {
      alert('Informe uma quantidade válida maior que zero.');
      return;
    }

    setCart((prev) =>
      prev.map((item) =>
        item.code === targetItem.code
          ? { ...item, quantity: novaQtd }
          : item
      )
    );

    setCurrentProduct((prev) =>
      prev && prev.code === targetItem.code
        ? { ...prev, quantity: novaQtd }
        : prev
    );
  }, [cart, currentProduct]);

  // Finalizar venda (F11)
  const handleFinalizarVenda = useCallback(async () => {
    if (cart.length === 0) {
      alert('O carrinho está vazio.');
      return;
    }

    if (isSubmittingSale) {
      return;
    }

    const valorPagoRaw = prompt(
      `Subtotal: R$ ${subtotal.toFixed(2)}. Digite o valor recebido:`,
      subtotal.toFixed(2)
    );

    if (valorPagoRaw === null) return;

    const pago = parseFloat(valorPagoRaw.replace(',', '.'));

    if (isNaN(pago) || pago < subtotal) {
      alert('Valor recebido inválido ou insuficiente!');
      return;
    }

    setIsSubmittingSale(true);

    try {
      const cpfFunc =
        sessionStorage.getItem('cpffunc') || '00000000000';

      const response = await fetch(
        'http://localhost:3000/caixa/venda',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            items: cart.map((item) => ({
              idProduto: item.idProduto,
              code: item.code,
              quantity: item.quantity,
              price: item.price,
            })),
            cpfFunc,
            valorTotal: subtotal,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(
          `Erro ao registrar venda: ${data.error || 'Falha no servidor.'}`
        );
        return;
      }

      const trocoCalculado = pago - subtotal;

      setReceivedAmount(pago);

      alert(
        `Venda #${data.venda?.NotaFiscal ?? ''} registrada com sucesso! Troco: R$ ${trocoCalculado
          .toFixed(2)
          .replace('.', ',')}`
      );

      setCart([]);
      setCurrentProduct(null);
      setReceivedAmount(0);
      setCode('');

      // Atualiza as estatísticas após a venda
      await carregarEstatisticas();

      inputRef.current?.focus();

    } catch (err) {
      console.error('Erro ao finalizar venda:', err);

      alert('Erro ao conectar com o servidor ao registrar a venda.');

    } finally {
      setIsSubmittingSale(false);
    }
  }, [cart, isSubmittingSale, subtotal, carregarEstatisticas]);

  // Voltar ao menu
  const handleVoltarMenu = () => {
    if (
      cart.length > 0 &&
      !window.confirm('Deseja sair e voltar ao menu?')
    ) {
      return;
    }

    navigate('/Inicial');
  };

  // Atalhos do teclado
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.key === 'Escape' && funcOpen) {
        e.preventDefault();
        setFuncOpen(false);
        return;
      }

      if (e.key === 'Escape' && searchOpen) {
        e.preventDefault();
        setSearchOpen(false);
        return;
      }

      if (['F2', 'F3', 'F5', 'F6', 'F9', 'F11'].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'F2':
          inputRef.current?.focus();
          break;

        case 'F3':
          openSearchModal();
          break;

        case 'F5':
          handleExcluirItem();
          break;

        case 'F6':
          handleAlterarQuantidade();
          break;

        case 'F9':
          handleNovaVenda();
          break;

        case 'F11':
          handleFinalizarVenda();
          break;

        case 'Escape':
          setCode('');
          setCurrentProduct(null);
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
    funcOpen,
    handleAlterarQuantidade,
    handleExcluirItem,
    handleFinalizarVenda,
    handleNovaVenda,
    openSearchModal,
    searchOpen,
  ]);

  // Buscar produto ao pressionar Enter
  const handleKeyDownInput = async (e) => {
    if (
      e.key !== 'Enter' ||
      code.trim() === '' ||
      isLoadingProduct ||
      e.repeat
    ) {
      return;
    }

    setIsLoadingProduct(true);

    try {
      const product = await fetchProductByCode(code.trim());

      if (product) {
        addProductToCart(product, 1);
        setCode('');

      } else {
        alert('Produto não encontrado!');
        setCode('');
      }

    } catch (err) {
      console.error('Erro na requisição ao backend', err);
      alert('Erro ao conectar com o servidor.');

    } finally {
      setIsLoadingProduct(false);
    }
  };

  return (
    <div className="pdv-wrapper">
      <div className="pdv-container">

        <header
          className="header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div className="logo">
            <span className="logo-icon">🌀</span>
            <span className="logo-text">clientela</span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={handleOpenFuncionarios}
              style={{
                padding: '8px 14px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Funcionários
            </button>

            <button
              type="button"
              onClick={handleVoltarMenu}
              style={{
                padding: '8px 14px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#334155',
                color: '#ffffff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Voltar ao Menu
            </button>
          </div>
        </header>

        <div className="main-content">

          <div className="left-panel">
            <div className="status-box">MODO ADMIN</div>

            <div className="product-image-box">
              <svg
                viewBox="0 0 24 24"
                width="80"
                height="80"
                fill="#92a0b3"
              >
                <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
            </div>

            <div className="field-group">
              <label>CÓDIGO</label>

              <input
                ref={inputRef}
                type="text"
                className="code-input"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleKeyDownInput}
              />
            </div>

            <div className="info-row">
              <span>VALOR UNITÁRIO</span>

              <strong>
                R$ {currentProduct
                  ? Number(currentProduct.price).toFixed(2).replace('.', ',')
                  : '0,00'}
              </strong>
            </div>

            <div className="info-row">
              <span>TOTAL ITEM</span>

              <strong>
                R${' '}
                {currentProduct
                  ? (
                      Number(currentProduct.price) *
                      (cart.find((i) => i.code === currentProduct.code)?.quantity || 1)
                    )
                      .toFixed(2)
                      .replace('.', ',')
                  : '0,00'}
              </strong>
            </div>

            <div className="shortcuts-grid">
              <button type="button" onClick={() => inputRef.current?.focus()}>
                F2 Código
              </button>

              <button type="button" onClick={openSearchModal}>
                F3 Pesquisa
              </button>

              <button type="button" onClick={handleExcluirItem}>
                F5 Excluir
              </button>

              <button type="button" onClick={handleAlterarQuantidade}>
                F6 Alterar
              </button>

              <button type="button" onClick={handleNovaVenda}>
                F9 Nova
              </button>

              <button type="button" onClick={handleFinalizarVenda}>
                F11 Venda
              </button>

              <button
                type="button"
                onClick={() => {
                  setCode('');
                  setCurrentProduct(null);
                }}
              >
                ESC Limpar
              </button>
            </div>
          </div>

          <div className="right-panel">
            <div className="table-header-title">
              LISTA DE PRODUTOS
            </div>

            <div className="table-container">
              <table className="products-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th>Qtd</th>
                    <th>Vl.Unit</th>
                    <th>Total</th>
                  </tr>
                </thead>

                <tbody>
                  {cart.length === 0 ? (
                    <tr>
                      <td
                        colSpan="6"
                        style={{
                          textAlign: 'center',
                          padding: '20px',
                          color: '#888'
                        }}
                      >
                        Nenhum produto lançado
                      </td>
                    </tr>
                  ) : (
                    cart.map((item, index) => (
                      <tr key={item.id}>
                        <td>{index + 1}</td>
                        <td>{item.code}</td>
                        <td>{item.description}</td>
                        <td>{item.quantity}</td>
                        <td>
                          {Number(item.price).toFixed(2).replace('.', ',')}
                        </td>
                        <td>
                          {(Number(item.price) * item.quantity)
                            .toFixed(2)
                            .replace('.', ',')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Totais da venda atual */}
            <div className="totals-footer">
              <div className="total-box">
                <span className="total-label">TOTAL RECEBIDO</span>
                <span className="total-value">
                  R$ {receivedAmount.toFixed(2).replace('.', ',')}
                </span>
              </div>

              <div className="total-box">
                <span className="total-label">TROCO</span>
                <span className="total-value">
                  R$ {change.toFixed(2).replace('.', ',')}
                </span>
              </div>

              <div className="total-box subtotal-box">
                <span className="total-label">SUBTOTAL</span>
                <span className="total-value">
                  R$ {subtotal.toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>

            {/* Estatísticas gerais */}
            <div className="totals-footer">
              <div className="total-box">
                <span className="total-label">TOTAL DE VENDAS</span>
                <span className="total-value">
                  R$ {Number(estatisticas.totalVendas).toFixed(2).replace('.', ',')}
                </span>
              </div>

              <div className="total-box">
                <span className="total-label">ITENS EM ESTOQUE</span>
                <span className="total-value">
                  {estatisticas.quantidadeEstoque}
                </span>
              </div>

              <div className="total-box subtotal-box">
                <span className="total-label">VALOR EM ESTOQUE</span>
                <span className="total-value">
                  R$ {Number(estatisticas.valorEstoque).toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de pesquisa */}
      {searchOpen && (
        <div
          className="modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
            padding: '16px',
          }}
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="modal-card"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              width: '100%',
              maxWidth: '440px',
              padding: '20px',
              boxShadow: '0 16px 36px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <strong style={{ fontSize: '16px', color: '#1e293b' }}>
                Buscar Produto (F3)
              </strong>

              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                style={{
                  border: 'none',
                  background: '#f1f5f9',
                  color: '#334155',
                  borderRadius: '6px',
                  padding: '4px 10px',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                ESC
              </button>
            </div>

            <form
              onSubmit={handleModalSearchSubmit}
              style={{ display: 'flex', gap: '8px' }}
            >
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Digite o código (ex: 001)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                }}
              />

              <button
                type="submit"
                disabled={isSearching}
                style={{
                  padding: '10px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isSearching ? '...' : 'Buscar'}
              </button>
            </form>

            {searchError && (
              <div style={{ color: '#dc2626', fontSize: '13px', fontWeight: 500 }}>
                {searchError}
              </div>
            )}

            {searchResult && (
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>
                    [{searchResult.code}] {searchResult.description}
                  </div>

                  <div
                    style={{
                      fontSize: '13px',
                      color: '#475569',
                      marginTop: '2px'
                    }}
                  >
                    Preço: R$ {Number(searchResult.price).toFixed(2).replace('.', ',')}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    min="1"
                    value={searchQty}
                    onChange={(e) => setSearchQty(e.target.value)}
                    style={{
                      width: '62px',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      textAlign: 'center',
                    }}
                  />

                  <button
                    type="button"
                    onClick={handleSelectSearchedProduct}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: '#16a34a',
                      color: '#fff',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Adicionar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de funcionários */}
      {funcOpen && (
        <div
          className="modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
            padding: '16px',
          }}
          onClick={() => setFuncOpen(false)}
        >
          <div
            className="modal-card"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              width: '100%',
              maxWidth: '520px',
              maxHeight: '80vh',
              padding: '20px',
              boxShadow: '0 16px 36px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <strong style={{ fontSize: '16px', color: '#1e293b' }}>
                Funcionários Cadastrados
              </strong>

              <button
                type="button"
                onClick={() => setFuncOpen(false)}
                style={{
                  border: 'none',
                  background: '#f1f5f9',
                  color: '#334155',
                  borderRadius: '6px',
                  padding: '4px 10px',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Fechar
              </button>
            </div>

            {isLoadingFunc && (
              <div style={{ color: '#475569', fontSize: '14px' }}>
                Carregando...
              </div>
            )}

            {funcError && (
              <div style={{ color: '#dc2626', fontSize: '13px', fontWeight: 500 }}>
                {funcError}
              </div>
            )}

            {!isLoadingFunc && !funcError && (
              <div style={{ overflowY: 'auto', maxHeight: '55vh' }}>
                {funcionarios.length === 0 ? (
                  <div style={{ color: '#64748b', fontSize: '14px' }}>
                    Nenhum funcionário cadastrado.
                  </div>
                ) : (
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '14px'
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: '2px solid #e2e8f0',
                          textAlign: 'left',
                          color: '#334155'
                        }}
                      >
                        <th style={{ padding: '8px' }}>CPF</th>
                        <th style={{ padding: '8px' }}>Nome</th>
                        <th style={{ padding: '8px' }}>Cargo</th>
                      </tr>
                    </thead>

                    <tbody>
                      {funcionarios.map((f, idx) => (
                        <tr
                          key={f.CpfFunc || f.cpffunc || idx}
                          style={{
                            borderBottom: '1px solid #f1f5f9',
                            color: '#0f172a'
                          }}
                        >
                          <td style={{ padding: '8px' }}>
                            {f.CpfFunc || f.cpffunc || '-'}
                          </td>

                          <td style={{ padding: '8px' }}>
                            {f.NomeFunc || f.nomeFunc || f.Nome || f.nome || '-'}
                          </td>

                          <td style={{ padding: '8px' }}>
                            {f.Cargo || f.cargo || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;
