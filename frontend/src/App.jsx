import { useEffect, useState } from 'react';
import './App.css';

const API_BASE = 'http://localhost:8080/api';
const FILTERS = ['Todos', 'Renda Fixa', 'Ações', 'FIIs'];

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value ?? 0);
}

export default function App() {
  const [selic, setSelic] = useState(null);
  const [investments, setInvestments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [activeFilter, setActiveFilter] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '', // nome
    type: 'Renda Fixa', // classe pre seleionada
    amount: '', // valor em reais
    profitability: '', // rentabilidade esperada
    riskProfile: 'Baixo',
  });
  const [submitting, setSubmitting] = useState(false); // trava formulário quando o site carrega e o Post começa

  useEffect(() => {
    fetch(`${API_BASE}/rates/selic`)
      .then((res) => res.json())
      .then((data) => setSelic(data))
      .catch((err) => console.error('Erro ao buscar Selic:', err));
    loadSummary();
  }, []);

  useEffect(() => {
    loadInvestments(activeFilter);
  }, [activeFilter]);


  // FUNÇÔES ASSÌNCRONAS: permite usar o await para esperar a resposta sem travar o navegador todo
  async function loadSummary() {
    try {
      const res = await fetch(`${API_BASE}/summary`);
      if (!res.ok) throw new Error('Falha ao carregar o resumo da carteira.');
      const data = await res.json();
      setSummary(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadInvestments(filter = activeFilter) {
    setLoading(true);
    setError('');
    try {
      const query = filter === 'Todos' ? '' : `?type=${encodeURIComponent(filter)}`;
      const res = await fetch(`${API_BASE}/investments${query}`);
      if (!res.ok) throw new Error('Falha ao carregar os investimentos.');
      const data = await res.json();
      setInvestments(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddInvestment(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/investments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          type: form.type,
          amount: parseFloat(form.amount),
          profitability: parseFloat(form.profitability),
          riskProfile: form.riskProfile,
        }),
      });

      if (!res.ok) throw new Error('Erro ao adicionar ativo.');

      // limpa o formulário
      setForm({
        name: '',
        type: 'Renda Fixa',
        amount: '',
        profitability: '',
        riskProfile: 'Baixo',
      });

      // atualiza os cards e a tabela com o novo ativo!
      await Promise.all([loadSummary(), loadInvestments(activeFilter)]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetInvestments() {
    setError('');
    try {
      const res = await fetch(`${API_BASE}/investments/reset`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Erro ao restaurar a simulação original.');

      // Recarrega os cards de resumo e a tabela
      await Promise.all([loadSummary(), loadInvestments(activeFilter)]);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleClearInvestments() {
    setError('');
    try {
      const res = await fetch(`${API_BASE}/investments/clear`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Erro ao iniciar nova simulação.');

      await Promise.all([loadSummary(), loadInvestments(activeFilter)]);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="dashboard">
      <header className="header">
        <div>
          <h1>Carteira de Investimentos</h1>
        </div>
      </header>

      {error && (
        <div role="alert" className="error-banner">
          {error}
        </div>
      )}

      {summary && (
        <section className="summary-grid" aria-label="Resumo da carteira">
          <article className="card">
            <span className="card-label">Total investido</span>
            <strong className="card-value">{formatCurrency(summary.totalInvested)}</strong>
          </article>
          <article className="card">
            <span className="card-label">Rentabilidade média</span>
            <strong className="card-value highlight">
              {summary.averageProfitability.toFixed(2).replace('.', ',')}% a.a.
            </strong>
          </article>
          <article className="cardativo">
            <span className="card-labelativo">Ativos na carteira</span>
            <strong className="card-valueativo">{summary.assetCount}</strong>
          </article>
          <article className="card">
            <h3>Taxa Selic</h3>
            <p>{selic ? `${selic.selicAnnual}% a.a.` : "Carregando..."}</p>
            <small>{selic ? `Fonte: ${selic.source}` : ""}</small>
          </article>
        </section>
      )}
      <section className="card simulator-section" aria-label="Simular novo ativo">
        <h2 className="simulator-title">Simular novo ativo</h2>
        <form onSubmit={handleAddInvestment} className="simulator-form">
          <label className="form-field">
            Ativo (ex: VALE3)
            <input
              type="text"
              className="form-input"
              required
              placeholder="Ex: VALE3 ou Tesouro Selic"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label className="form-field">
            Classe
            <select
              className="form-select"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="Renda Fixa">Renda Fixa</option>
              <option value="Ações">Ações</option>
              <option value="FIIs">FIIs</option>
            </select>
          </label>

          <label className="form-field">
            Valor (R$)
            <input
              type="number"
              className="form-input"
              step="0.01"
              min="0"
              required
              placeholder="1000.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </label>

          <label className="form-field">
            Rentabilidade estimada (%)
            <input
              type="number"
              className="form-input"
              step="0.01"
              required
              placeholder="10.50"
              value={form.profitability}
              onChange={(e) => setForm({ ...form, profitability: e.target.value })}
            />
          </label>

          <label className="form-field">
            Risco
            <select
              className="form-select"
              value={form.riskProfile}
              onChange={(e) => setForm({ ...form, riskProfile: e.target.value })}
            >
              <option value="Baixo">Baixo</option>
              <option value="Médio">Médio</option>
              <option value="Alto">Alto</option>
            </select>
          </label>

          <button type="submit" disabled={submitting} className="filter-btn active btn-submit">
            {submitting ? 'Adicionando...' : 'Simular na carteira'}
          </button>

          <button
            type="button"
            onClick={handleResetInvestments}
            className="filter-btn btn-reset"
          >
            Restaurar original
          </button>
          <button
            type="button"
            onClick={handleClearInvestments}
            className="filter-btn btn-reset"
          >
            Nova simulação
          </button>
        </form>
      </section>

      <section aria-label="Lista de ativos">
        <div className="filters" role="group" aria-label="Filtrar por tipo de ativo">
          {FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              className={`filter-btn ${activeFilter === filter ? 'active' : ''}`}
              aria-pressed={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        {loading ? (
          <p role="status" className="status-text">Carregando ativos...</p>
        ) : investments.length === 0 ? (
          <p className="status-text">Nenhum ativo encontrado para este filtro.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <caption className="sr-only">Ativos filtrados por {activeFilter}</caption>
              <thead>
                <tr>
                  <th scope="col">Ativo</th>
                  <th scope="col">Classe</th>
                  <th scope="col">Valor aplicado</th>
                  <th scope="col">Rentabilidade</th>
                  <th scope="col">Risco</th>
                </tr>
              </thead>
              <tbody>
                {investments.map((item) => (
                  <tr key={item.id}>
                    <td className="asset-name">{item.name}</td>
                    <td>{item.type}</td>
                    <td>{formatCurrency(item.amount)}</td>
                    <td className="highlight">
                      +{item.profitability.toFixed(2).replace('.', ',')}%
                    </td>
                    <td>
                      <span className={`badge risk-${item.riskProfile.toLowerCase()}`}>
                        {item.riskProfile}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}