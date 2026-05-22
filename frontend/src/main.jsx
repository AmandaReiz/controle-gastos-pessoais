import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowUpRight,
  Bell,
  ChartNoAxesColumn,
  CreditCard,
  Goal,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  Search,
  Settings,
  Save,
  Trash2,
  WalletCards,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import './styles.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const colors = ['#7c5cff', '#a694ff', '#ded8ff', '#68636f', '#bdb6cb', '#ede9ff'];
const menu = [
  { label: 'Painel', icon: LayoutDashboard },
  { label: 'Gastos', icon: CreditCard },
  { label: 'Carteira', icon: WalletCards },
  { label: 'Metas', icon: Goal },
  { label: 'Relatorios', icon: ChartNoAxesColumn },
  { label: 'Ajustes', icon: Settings },
];

function money(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [login, setLogin] = useState({ username: 'admin', password: 'admin' });
  const [error, setError] = useState('');

  async function signIn(event) {
    event.preventDefault();
    setError('');
    const response = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(login),
    });
    if (!response.ok) {
      setError('Login invalido. Use admin/admin.');
      return;
    }
    const data = await response.json();
    localStorage.setItem('token', data.token);
    setToken(data.token);
  }

  if (!token) {
    return (
      <main className="loginPage">
        <form className="loginCard" onSubmit={signIn}>
          <div className="brandMark">F</div>
          <h1>Controle de Gastos</h1>
          <p>Entre para acompanhar gastos, categorias e metas.</p>
          <label>
            Usuario
            <input value={login.username} onChange={(event) => setLogin({ ...login, username: event.target.value })} />
          </label>
          <label>
            Senha
            <input type="password" value={login.password} onChange={(event) => setLogin({ ...login, password: event.target.value })} />
          </label>
          {error ? <span className="error">{error}</span> : null}
          <button type="submit">Entrar</button>
          <small>Acesso: admin / admin</small>
        </form>
      </main>
    );
  }

  return <Dashboard token={token} onLogout={() => { localStorage.removeItem('token'); setToken(null); }} />;
}

function Dashboard({ token, onLogout }) {
  const [data, setData] = useState(null);
  const [activeView, setActiveView] = useState('Painel');
  const [editingGoal, setEditingGoal] = useState(null);
  const [expense, setExpense] = useState({
    title: '',
    category: 'Alimentacao',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    method: 'Pix',
  });
  const [goal, setGoal] = useState({ title: '', target: '', current: '' });

  const authHeaders = useMemo(() => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }), [token]);

  async function load() {
    const response = await fetch(`${API}/dashboard`, { headers: authHeaders });
    setData(await response.json());
  }

  async function addExpense(event) {
    event.preventDefault();
    await fetch(`${API}/expenses`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(expense),
    });
    setExpense({ ...expense, title: '', amount: '' });
    await load();
  }

  async function removeExpense(id) {
    await fetch(`${API}/expenses/${id}`, { method: 'DELETE', headers: authHeaders });
    await load();
  }

  async function addGoal(event) {
    event.preventDefault();
    await fetch(`${API}/goals`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(goal),
    });
    setGoal({ title: '', target: '', current: '' });
    await load();
  }

  async function saveGoal(event) {
    event.preventDefault();
    await fetch(`${API}/goals/${editingGoal.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(editingGoal),
    });
    setEditingGoal(null);
    await load();
  }

  async function removeGoal(id) {
    await fetch(`${API}/goals/${id}`, { method: 'DELETE', headers: authHeaders });
    await load();
  }

  useEffect(() => {
    load();
  }, []);

  if (!data) return <div className="loading">Carregando painel financeiro...</div>;
  const showCards = ['Painel', 'Carteira'].includes(activeView);
  const showFlow = ['Painel', 'Relatorios'].includes(activeView);
  const showBudget = ['Painel', 'Relatorios'].includes(activeView);
  const showExpenses = ['Painel', 'Gastos'].includes(activeView);
  const showGoals = ['Painel', 'Metas'].includes(activeView);

  return (
    <main className="appShell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brandMark">F</div>
          <strong>Financas</strong>
        </div>
        <nav>
          {menu.map(({ label: item, icon: Icon }) => (
            <button className={activeView === item ? 'active' : ''} key={item} onClick={() => setActiveView(item)}>
              <Icon size={18} />
              {item}
            </button>
          ))}
        </nav>
        <button className="logout" onClick={onLogout}>
          <LogOut size={18} />
          Sair
        </button>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <h1>{activeView === 'Painel' ? 'Bem-vinda de volta, Amanda!' : activeView}</h1>
            <p>{activeView === 'Painel' ? 'Resumo simples para gerenciar seus gastos pessoais.' : 'Use os cards e formularios desta area.'}</p>
          </div>
          <div className="actions">
            <button title="Ir para gastos" onClick={() => setActiveView('Gastos')}><Search size={20} /></button>
            <button title="Ir para relatorios" onClick={() => setActiveView('Relatorios')}><Bell size={20} /><span /></button>
            <div className="profile">
              <div>AR</div>
              <span>admin@app.local</span>
            </div>
          </div>
        </header>

        {showCards ? (
          <section className="cards">
            <Metric title="Saldo" value={data.cards.balance} trend="+12%" onOpen={() => setActiveView('Carteira')} />
            <Metric title="Entrada" value={data.cards.income} trend="+6%" onOpen={() => setActiveView('Carteira')} />
            <Metric title="Gastos" value={data.cards.expense} trend="-2%" negative onOpen={() => setActiveView('Gastos')} />
            <Metric title="Guardado" value={data.cards.savings} trend="+9%" onOpen={() => setActiveView('Metas')} />
          </section>
        ) : null}

        <section className="mainGrid">
          {showFlow ? <article className="panel flowPanel">
            <div className="panelHead">
              <h2>Fluxo de dinheiro</h2>
              <span>Este semestre</span>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.flow} barGap={8}>
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => money(value)} />
                <Bar dataKey="entrada" fill="#7c5cff" radius={[12, 12, 0, 0]} />
                <Bar dataKey="saida" fill="#c8bdff" radius={[12, 12, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </article> : null}

          {showBudget ? <article className="panel budgetPanel">
            <div className="panelHead">
              <h2>Categorias</h2>
              <button className="ghostIcon" onClick={() => setActiveView('Gastos')}><ArrowUpRight size={18} /></button>
            </div>
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={data.byCategory} dataKey="value" nameKey="name" innerRadius={56} outerRadius={82} paddingAngle={4}>
                  {data.byCategory.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}
                </Pie>
                <Tooltip formatter={(value) => money(value)} />
              </PieChart>
            </ResponsiveContainer>
            <ul className="legend">
              {data.byCategory.map((item, index) => (
                <li key={item.name}><i style={{ background: colors[index % colors.length] }} />{item.name}</li>
              ))}
            </ul>
          </article> : null}

          {showExpenses ? <article className="panel formPanel">
            <h2>Novo gasto</h2>
            <p className="hint">Gastos com mais de 30 dias somem automaticamente.</p>
            <form onSubmit={addExpense}>
              <input placeholder="Nome do gasto" value={expense.title} onChange={(e) => setExpense({ ...expense, title: e.target.value })} required />
              <select value={expense.category} onChange={(e) => setExpense({ ...expense, category: e.target.value })}>
                <option>Alimentacao</option>
                <option>Transporte</option>
                <option>Assinaturas</option>
                <option>Saude</option>
                <option>Lazer</option>
                <option>Casa</option>
              </select>
              <input type="number" placeholder="Valor" value={expense.amount} onChange={(e) => setExpense({ ...expense, amount: e.target.value })} required />
              <input type="date" value={expense.date} onChange={(e) => setExpense({ ...expense, date: e.target.value })} required />
              <button><Plus size={17} />Adicionar gasto</button>
            </form>
          </article> : null}

          {showExpenses ? <article className="panel tablePanel">
            <div className="panelHead">
              <h2>Gastos recentes</h2>
              <span>{data.recent.length} itens</span>
            </div>
            <div className="table">
              <div className="tableHead">
                <span>Data</span><span>Nome</span><span>Categoria</span><span>Valor</span><span />
              </div>
              {data.recent.map((item) => (
                <div className="tableRow" key={item.id}>
                  <span>{new Date(`${item.date}T00:00:00`).toLocaleDateString('pt-BR')}</span>
                  <strong>{item.title}</strong>
                  <span>{item.category}</span>
                  <b>{money(item.amount)}</b>
                  <button onClick={() => removeExpense(item.id)}><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          </article> : null}

          {showGoals ? <article className="panel goalsPanel">
            <div className="panelHead">
              <h2>Metas</h2>
              <button className="ghostIcon" onClick={() => setActiveView('Metas')}><ArrowUpRight size={18} /></button>
            </div>
            <div className="goalList">
              {data.goals.map((item) => {
                const percent = Math.min(100, Math.round((item.current / item.target) * 100));
                return (
                  <div className="goalItem" key={item.id}>
                    {editingGoal?.id === item.id ? (
                      <form className="editGoalForm" onSubmit={saveGoal}>
                        <input value={editingGoal.title} onChange={(e) => setEditingGoal({ ...editingGoal, title: e.target.value })} />
                        <input type="number" value={editingGoal.current} onChange={(e) => setEditingGoal({ ...editingGoal, current: e.target.value })} />
                        <input type="number" value={editingGoal.target} onChange={(e) => setEditingGoal({ ...editingGoal, target: e.target.value })} />
                        <button title="Salvar"><Save size={16} /></button>
                        <button type="button" title="Cancelar" onClick={() => setEditingGoal(null)}><X size={16} /></button>
                      </form>
                    ) : (
                      <>
                        <div className="goalTop">
                          <div><strong>{item.title}</strong><span>{money(item.current)} de {money(item.target)}</span></div>
                          <div className="goalActions">
                            <button title="Editar meta" onClick={() => setEditingGoal(item)}><Pencil size={15} /></button>
                            <button title="Excluir meta" onClick={() => removeGoal(item.id)}><Trash2 size={15} /></button>
                          </div>
                        </div>
                        <div className="progress"><i style={{ width: `${percent}%` }}>{percent}%</i></div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <form className="goalForm" onSubmit={addGoal}>
              <input placeholder="Nova meta" value={goal.title} onChange={(e) => setGoal({ ...goal, title: e.target.value })} />
              <input type="number" placeholder="Atual" value={goal.current} onChange={(e) => setGoal({ ...goal, current: e.target.value })} />
              <input type="number" placeholder="Alvo" value={goal.target} onChange={(e) => setGoal({ ...goal, target: e.target.value })} />
              <button>Salvar meta</button>
            </form>
          </article> : null}

          {activeView === 'Ajustes' ? (
            <article className="panel settingsPanel">
              <h2>Ajustes</h2>
              <p>Login ativo com JWT. Use o botao Sair para encerrar a sessao.</p>
              <button onClick={load}>Atualizar dados</button>
            </article>
          ) : null}
        </section>
      </section>
    </main>
  );
}

function Metric({ title, value, trend, negative, onOpen }) {
  return (
    <article className="metric">
      <div>
        <span>{title}</span>
        <button onClick={onOpen}><ArrowUpRight size={17} /></button>
      </div>
      <strong>{money(value)}</strong>
      <small className={negative ? 'bad' : ''}>{trend} vs mes passado</small>
    </article>
  );
}

createRoot(document.getElementById('root')).render(<App />);
