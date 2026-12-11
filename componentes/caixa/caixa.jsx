import { useState, useRef, useEffect, useCallback } from 'react';
import './Caixa.css';

const API_URL = 'http://localhost:3000/caixa';

function Caixa() {
  const [code, setCode] = useState('');
  const [currentProduct, setCurrentProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [receivedAmount, setReceivedAmount] = useState(0);
  const [cpfNota, setCpfNota] = useState('');
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Estados dos modais e pesquisa
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProductDetailsOpen, setIsProductDetailsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const inputRef = useRef(null);
  const searchInputRef = useRef(null);

  const focusMainInput = useCallback(() => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  }, []);

  useEffect(() => {
    if (!isSearchOpen && !isProductDetailsOpen) {
      focusMainInput();
    }
  }, [isSearchOpen, isProductDetailsOpen, focusMainInput]);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 80);
    }
  }, [isSearchOpen]);

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const change = receivedAmount > subtotal ? receivedAmount - subtotal : 0;

  const addProductToCart = useCallback((product) => {
    setCurrentProduct(product);
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.code === product.code);
      if (existingIndex >= 0) {
        const updated = [...prevCart];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return updated;
      }
      return [...prevCart, { ...product, id: `${product.code}-${Date.now()}`, quantity: 1 }];
    });
    setStatusMessage(`Adicionado: ${product.description}`);
  }, []);

  // F9: Nova Venda
  const handleNovaVenda = useCallback(() => {
    if (cart.length > 0 && !window.confirm('Deseja iniciar uma nova venda?')) {
      focusMainInput();
      return;
    }
    setCart([]);
    setCurrentProduct(null);
    setReceivedAmount(0);
    setCpfNota('');
    setCode('');
    setStatusMessage('Nova venda iniciada.');
    focusMainInput();
  }, [cart.length, focusMainInput]);

  // ESC: Fecha modais ou limpa campo/venda
  const handleEscape = useCallback(() => {
    if (isSearchOpen) {
      setIsSearchOpen(false);
      focusMainInput();
      return;
    }
    if (isProductDetailsOpen) {
      setIsProductDetailsOpen(false);
      focusMainInput();
      return;
    }
    if (code.trim() !== '') {
      setCode('');
      setStatusMessage('');
    } else if (cart.length > 0) {
      if (window.confirm('Deseja cancelar a venda atual?')) {
        setCart([]);
        setCurrentProduct(null);
        setReceivedAmount(0);
        setCpfNota('');
        setStatusMessage('Venda cancelada.');
      }
    }
    focusMainInput();
  }, [isSearchOpen, isProductDetailsOpen, code, cart.length, focusMainInput]);

  // F5: Excluir último item
  const handleExcluirItem = useCallback(() => {
    if (cart.length === 0) {
      setStatusMessage('Não há itens no carrinho para excluir.');
      focusMainInput();
      return;
    }

    const updated = [...cart];
    const removed = updated.pop();
    setCart(updated);
    setCurrentProduct(updated.length > 0 ? updated[updated.length - 1] : null);
    setStatusMessage(`Item removido: ${removed.description}`);
    focusMainInput();
  }, [cart, focusMainInput]);

  // F6: Alterar quantidade do último item
  const handleAlterarQuantidade = useCallback(() => {
    if (cart.length === 0) {
      setStatusMessage('Não há produtos no carrinho para alterar a quantidade.');
      focusMainInput();
      return;
    }

    const ultimoItem = cart[cart.length - 1];
    const novaQtdStr = window.prompt(
      `Alterar quantidade de "${ultimoItem.description}":`,
      String(ultimoItem.quantity)
    );

    if (novaQtdStr !== null) {
      const novaQtd = parseInt(novaQtdStr, 10);
      if (Number.isNaN(novaQtd) || novaQtd <= 0) {
        setStatusMessage('Quantidade inválida! Digite um número maior que zero.');
        focusMainInput();
        return;
      }

      const updated = [...cart];
      updated[cart.length - 1] = {
        ...ultimoItem,
        quantity: novaQtd,
      };
      setCart(updated);
      setCurrentProduct(updated[cart.length - 1]);
      setStatusMessage(`Quantidade de "${ultimoItem.description}" alterada para ${novaQtd}.`);
    }
    focusMainInput();
  }, [cart, focusMainInput]);

  // F11: Finalizar Venda
  const handleFinalizarVenda = useCallback(() => {
    if (cart.length === 0) {
      setStatusMessage('O carrinho está vazio.');
      focusMainInput();
      return;
    }

    const valorPagoStr = window.prompt(
      `Subtotal: R$ ${subtotal.toFixed(2).replace('.', ',')}. Digite o valor recebido:`,
      subtotal.toFixed(2)
    );

    if (valorPagoStr !== null) {
      const pago = parseFloat(valorPagoStr.replace(',', '.'));
      if (Number.isNaN(pago) || pago < subtotal) {
        setStatusMessage('Valor recebido inválido ou menor que o subtotal!');
        focusMainInput();
        return;
      }

      const trocoCalc = pago - subtotal;
      setReceivedAmount(pago);
      window.alert(
        `Venda finalizada com sucesso!\nSubtotal: R$ ${subtotal.toFixed(2).replace('.', ',')}\nTroco: R$ ${trocoCalc.toFixed(2).replace('.', ',')}${cpfNota ? `\nCPF na nota: ${cpfNota}` : ''}`
      );

      setCart([]);
      setCurrentProduct(null);
      setReceivedAmount(0);
      setCpfNota('');
      setCode('');
      setStatusMessage(`Última venda finalizada. Troco: R$ ${trocoCalc.toFixed(2).replace('.', ',')}`);
    }
    focusMainInput();
  }, [cart.length, subtotal, cpfNota, focusMainInput]);

  // Shift + F11: CPF na nota
  const handleCpfNaNota = useCallback(() => {
    const cpfDigitado = window.prompt('Digite o CPF para colocar na nota:', cpfNota);
    if (cpfDigitado !== null) {
      const limpo = cpfDigitado.trim();
      setCpfNota(limpo);
      setStatusMessage(limpo ? `CPF ${limpo} vinculado à nota.` : 'CPF removido da nota.');
    }
    focusMainInput();
  }, [cpfNota, focusMainInput]);

  // F3: Abrir modal de pesquisa
  const handlePesquisa = useCallback(() => {
    setIsSearchOpen(true);
    setSearchQuery('');
    setSearchResults([]);
  }, []);

  // Alt + R: Detalhes do produto selecionado
  const handleDetalhesProduto = useCallback(() => {
    if (!currentProduct) {
      setStatusMessage('Nenhum produto selecionado no momento.');
      focusMainInput();
      return;
    }
    setIsProductDetailsOpen(true);
  }, [currentProduct, focusMainInput]);

  // Busca no MySQL via backend
  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    const termo = searchQuery.trim();
    if (!termo) return;

    setIsSearching(true);
    try {
      const response = await fetch(`${API_URL}/produtos/buscar?termo=${encodeURIComponent(termo)}`);
      const data = await response.json();

      if (response.ok && Array.isArray(data)) {
        setSearchResults(data);
        setStatusMessage(data.length > 0 ? `${data.length} produto(s) encontrado(s).` : 'Nenhum produto encontrado.');
      } else {
        setSearchResults([]);
        setStatusMessage(data?.error || 'Nenhum produto encontrado com esse termo/ID.');
      }
    } catch (err) {
      console.error('Erro na requisição de busca:', err);
      setSearchResults([]);
      setStatusMessage('Erro ao conectar com o servidor em http://localhost:3000.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectProductFromSearch = (product) => {
    addProductToCart(product);
    setIsSearchOpen(false);
    focusMainInput();
  };

  // Listener global de atalhos
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.repeat) return;

      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleDetalhesProduto();
        return;
      }

      if (e.shiftKey && e.key === 'F11') {
        e.preventDefault();
        handleCpfNaNota();
        return;
      }

      if (['F2', 'F3', 'F5', 'F6', 'F9', 'F11', 'Escape'].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'F2':
          if (!isSearchOpen && !isProductDetailsOpen) {
            focusMainInput();
            setStatusMessage('Campo CÓDIGO focado.');
          }
          break;
        case 'F3':
          handlePesquisa();
          break;
        case 'F5':
          if (!isSearchOpen && !isProductDetailsOpen) handleExcluirItem();
          break;
        case 'F6':
          if (!isSearchOpen && !isProductDetailsOpen) handleAlterarQuantidade();
          break;
        case 'F9':
          if (!isSearchOpen && !isProductDetailsOpen) handleNovaVenda();
          break;
        case 'F11':
          if (!isSearchOpen && !isProductDetailsOpen) handleFinalizarVenda();
          break;
        case 'Escape':
          handleEscape();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    handleExcluirItem,
    handleAlterarQuantidade,
    handleNovaVenda,
    handleFinalizarVenda,
    handleEscape,
    handlePesquisa,
    handleDetalhesProduto,
    handleCpfNaNota,
    isSearchOpen,
    isProductDetailsOpen,
    focusMainInput,
  ]);

  // Buscar produto por código/ID ao apertar Enter
  const handleKeyDownInput = async (e) => {
    if (e.key !== 'Enter' || isLoadingProduct || e.repeat) return;
    e.preventDefault();

    const trimmedCode = code.trim();
    if (!trimmedCode) return;

    setIsLoadingProduct(true);

    try {
      const response = await fetch(`${API_URL}/produto/${encodeURIComponent(trimmedCode)}`);
      if (response.ok) {
        const product = await response.json();
        addProductToCart(product);
        setCode('');
      } else {
        const errData = await response.json().catch(() => ({}));
        setStatusMessage(errData?.error || `Produto "${trimmedCode}" não encontrado!`);
        setCode('');
      }
    } catch (err) {
      console.error('Erro na requisição ao backend:', err);
      setStatusMessage('Erro ao conectar com o servidor.');
    } finally {
      setIsLoadingProduct(false);
      focusMainInput();
    }
  };

  return (
    <div className="pdv-wrapper">
      <div className="pdv-container">
        <header className="header">
          <div className="logo">
            <span className="logo-icon">🌀</span>
            <span className="logo-text">clientela</span>
          </div>
          {statusMessage && <div className="status-message">{statusMessage}</div>}
        </header>

        <div className="main-content">
          {/* PAINEL ESQUERDO */}
          <div className="left-panel">
            <div className="status-box">
              CAIXA ABERTO {cpfNota ? `• CPF: ${cpfNota}` : ''}
            </div>

            <div className="product-image-box">
              <svg viewBox="0 0 24 24" width="80" height="80" fill="#92a0b3">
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
                disabled={isLoadingProduct}
                placeholder={isLoadingProduct ? 'Buscando...' : 'Digite o código ou ID e aperte Enter'}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleKeyDownInput}
              />
            </div>

            <div className="info-row">
              <span>VALOR UNITÁRIO</span>
              <strong>
                R$ {currentProduct ? currentProduct.price.toFixed(2).replace('.', ',') : '0,00'}
              </strong>
            </div>

            <div className="info-row">
              <span>TOTAL ITEM</span>
              <strong>
                R${' '}
                {currentProduct
                  ? (
                      currentProduct.price *
                      (cart.find((i) => i.code === currentProduct.code)?.quantity || 1)
                    )
                      .toFixed(2)
                      .replace('.', ',')
                  : '0,00'}
              </strong>
            </div>

            <div className="shortcuts-grid">
              <button type="button" onClick={focusMainInput}>F2 Código</button>
              <button type="button" onClick={handlePesquisa}>F3 Pesquisa</button>
              <button type="button" onClick={handleCpfNaNota}>Shift+F11 CPF</button>
              <button type="button" onClick={handleExcluirItem}>F5 Excluir</button>
              <button type="button" onClick={handleAlterarQuantidade}>F6 Alterar</button>
              <button type="button" onClick={handleDetalhesProduto}>Alt+R Produto</button>
              <button type="button" onClick={handleNovaVenda}>F9 Nova</button>
              <button type="button" onClick={handleFinalizarVenda}>F11 Venda</button>
              <button type="button" onClick={handleEscape}>ESC Sair</button>
            </div>
          </div>

          {/* PAINEL DIREITO */}
          <div className="right-panel">
            <div className="table-header-title">LISTA DE PRODUTOS</div>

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
                      <td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#888' }}>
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
                        <td>{item.price.toFixed(2).replace('.', ',')}</td>
                        <td>{(item.price * item.quantity).toFixed(2).replace('.', ',')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="totals-footer">
              <div className="total-box">
                <span className="total-label">TOTAL RECEBIDO</span>
                <span className="total-value">R$ {receivedAmount.toFixed(2).replace('.', ',')}</span>
              </div>
              <div className="total-box">
                <span className="total-label">TROCO</span>
                <span className="total-value">R$ {change.toFixed(2).replace('.', ',')}</span>
              </div>
              <div className="total-box subtotal-box">
                <span className="total-label">SUBTOTAL</span>
                <span className="total-value">R$ {subtotal.toFixed(2).replace('.', ',')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE PESQUISA (F3) */}
      {isSearchOpen && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Pesquisa de Produtos (F3)</h3>
            <p className="modal-subtitle">Digite o nome ou ID/código do produto</p>
            <form onSubmit={handleSearchSubmit} className="modal-search-form">
              <input
                ref={searchInputRef}
                type="text"
                className="modal-input-search"
                placeholder="Ex: Coca-cola ou ID 123..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="modal-btn-search" disabled={isSearching}>
                {isSearching ? 'Buscando...' : 'Buscar'}
              </button>
            </form>

            <div className="modal-results-container">
              {searchResults.length === 0 ? (
                <p className="modal-no-results">Nenhum resultado encontrado.</p>
              ) : (
                searchResults.map((prod) => (
                  <div
                    key={prod.code}
                    onClick={() => handleSelectProductFromSearch(prod)}
                    className="modal-result-item"
                  >
                    <span>
                      <strong>ID/Cód:</strong> {prod.code} - {prod.description}
                    </span>
                    <span className="modal-result-price">
                      R$ {prod.price.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                ))
              )}
            </div>

            <button type="button" onClick={() => setIsSearchOpen(false)} className="modal-btn-close">
              Fechar (ESC)
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE DETALHES (Alt + R) */}
      {isProductDetailsOpen && currentProduct && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Detalhes do Produto Selecionado (Alt+R)</h3>
            <p><strong>Código / ID:</strong> {currentProduct.code}</p>
            <p><strong>Descrição:</strong> {currentProduct.description}</p>
            <p><strong>Preço Unitário:</strong> R$ {currentProduct.price.toFixed(2).replace('.', ',')}</p>

            <button
              type="button"
              onClick={() => setIsProductDetailsOpen(false)}
              className="modal-btn-close mt-15"
            >
              Fechar (ESC)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Caixa;