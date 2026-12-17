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

  useEffect(() => {
    fetch("http://localhost:8080/api/rates/selic")
  .then((res) => res.json())
  .then((data) => setSelic(data))
  .catch((err) => console.error("Erro ao buscar Selic:", err));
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
    loadSummary();
  }, []);

  useEffect(() => {
    async function loadInvestments() {
      setLoading(true);
      setError('');
      try {
        const query = activeFilter === 'Todos' ? '' : `?type=${encodeURIComponent(activeFilter)}`;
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
    loadInvestments();
  }, [activeFilter]);

  return (
    <main className="dashboard">
      <header className="header">
        <div>
          <h1>Carteira de Investimentos</h1>
          <p className="subtitle">Visão consolidada em tempo real via API Java/Spring Boot</p>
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
          <article className="card">
            <span className="card-label">Ativos na carteira</span>
            <strong className="card-value">{summary.assetCount}</strong>
          </article>
          <article className="card">
            <h3>Taxa Selic</h3>
            <p>{selic ? `${selic.selicAnnual}% a.a.` : "Carregando..."}</p>
            <small>{selic ? `Fonte: ${selic.source}` : ""}</small>
            </article>
        </section>
      )}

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