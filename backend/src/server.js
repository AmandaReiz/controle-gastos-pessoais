import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(__dirname, '..', 'data', 'store.json');
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const app = express();

app.use(cors());
app.use(express.json());

const initialData = {
  expenses: [
    { id: 1, title: 'Mercado', category: 'Alimentacao', amount: 320, date: '2026-05-02', method: 'Cartao' },
    { id: 2, title: 'Netflix', category: 'Assinaturas', amount: 55.9, date: '2026-05-06', method: 'Pix' },
    { id: 3, title: 'Uber', category: 'Transporte', amount: 42.5, date: '2026-05-09', method: 'Cartao' },
    { id: 4, title: 'Farmacia', category: 'Saude', amount: 78.3, date: '2026-05-12', method: 'Debito' }
  ],
  goals: [
    { id: 1, title: 'Reserva de emergencia', target: 5000, current: 1850 },
    { id: 2, title: 'Notebook novo', target: 4200, current: 900 }
  ]
};
let memoryStore = JSON.parse(JSON.stringify(initialData));

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;

async function ensureJsonStore() {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, JSON.stringify(initialData, null, 2));
  }
}

async function readStore() {
  if (process.env.VERCEL && !pool) return memoryStore;
  await ensureJsonStore();
  return JSON.parse(await fs.readFile(dataFile, 'utf8'));
}

async function writeStore(store) {
  if (process.env.VERCEL && !pool) {
    memoryStore = store;
    return;
  }
  await fs.writeFile(dataFile, JSON.stringify(store, null, 2));
}

async function initPostgres() {
  if (!pool) return;
  await pool.query(`
    create table if not exists expenses (
      id serial primary key,
      title text not null,
      category text not null,
      amount numeric(12,2) not null,
      date date not null,
      method text not null
    );
    create table if not exists goals (
      id serial primary key,
      title text not null,
      target numeric(12,2) not null,
      current numeric(12,2) not null
    );
  `);
  const expensesCount = await pool.query('select count(*)::int as total from expenses');
  if (expensesCount.rows[0].total === 0) {
    for (const expense of initialData.expenses) {
      await pool.query(
        'insert into expenses (title, category, amount, date, method) values ($1, $2, $3, $4, $5)',
        [expense.title, expense.category, expense.amount, expense.date, expense.method]
      );
    }
  }
  const goalsCount = await pool.query('select count(*)::int as total from goals');
  if (goalsCount.rows[0].total === 0) {
    for (const goal of initialData.goals) {
      await pool.query(
        'insert into goals (title, target, current) values ($1, $2, $3)',
        [goal.title, goal.target, goal.current]
      );
    }
  }
}

const ready = initPostgres();

app.use(async (_req, _res, next) => {
  await ready;
  next();
});

function auth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Token ausente.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ message: 'Token invalido.' });
  }
}

function normalizeExpense(row) {
  return {
    id: Number(row.id),
    title: row.title,
    category: row.category,
    amount: Number(row.amount),
    date: typeof row.date === 'string' ? row.date.slice(0, 10) : row.date.toISOString().slice(0, 10),
    method: row.method
  };
}

function normalizeGoal(row) {
  return {
    id: Number(row.id),
    title: row.title,
    target: Number(row.target),
    current: Number(row.current)
  };
}

function recentCutoffDate() {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  return cutoff.toISOString().slice(0, 10);
}

async function listExpenses() {
  const cutoff = recentCutoffDate();
  if (pool) {
    await pool.query("delete from expenses where date < current_date - interval '30 days'");
    const result = await pool.query('select * from expenses where date >= $1 order by date desc, id desc', [cutoff]);
    return result.rows.map(normalizeExpense);
  }
  const store = await readStore();
  store.expenses = store.expenses.filter((expense) => expense.date >= cutoff);
  await writeStore(store);
  return store.expenses.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

async function listGoals() {
  if (pool) {
    const result = await pool.query('select * from goals order by id');
    return result.rows.map(normalizeGoal);
  }
  const store = await readStore();
  return store.goals;
}

function buildDashboard(expenses, goals) {
  const totalExpense = expenses.reduce((sum, item) => sum + item.amount, 0);
  const monthlyIncome = 5200;
  const balance = monthlyIncome - totalExpense;
  const categories = expenses.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + item.amount;
    return acc;
  }, {});
  const byCategory = Object.entries(categories).map(([name, value]) => ({ name, value }));
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'];
  const flow = months.map((month, index) => ({
    month,
    entrada: [4100, 4800, 5000, 5200, 5100, 5200][index],
    saida: [1300, 1700, 2100, 1900, 2600, Math.round(totalExpense)][index]
  }));
  return {
    cards: {
      balance,
      income: monthlyIncome,
      expense: totalExpense,
      savings: goals.reduce((sum, goal) => sum + goal.current, 0)
    },
    byCategory,
    flow,
    recent: expenses.slice(0, 5),
    goals
  };
}

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (username !== 'admin' || password !== 'admin') {
    return res.status(401).json({ message: 'Usuario ou senha invalidos.' });
  }
  const token = jwt.sign({ username, role: 'admin' }, JWT_SECRET, { expiresIn: '8h' });
  return res.json({ token, user: { name: 'Administrador', email: 'admin@app.local' } });
});

app.get('/api/dashboard', auth, async (_req, res) => {
  const [expenses, goals] = await Promise.all([listExpenses(), listGoals()]);
  res.json(buildDashboard(expenses, goals));
});

app.get('/api/expenses', auth, async (_req, res) => {
  res.json(await listExpenses());
});

app.post('/api/expenses', auth, async (req, res) => {
  const { title, category, amount, date, method } = req.body;
  if (!title || !category || !amount || !date) {
    return res.status(400).json({ message: 'Preencha os campos obrigatorios.' });
  }
  if (pool) {
    const result = await pool.query(
      'insert into expenses (title, category, amount, date, method) values ($1, $2, $3, $4, $5) returning *',
      [title, category, Number(amount), date, method || 'Pix']
    );
    return res.status(201).json(normalizeExpense(result.rows[0]));
  }
  const store = await readStore();
  const expense = { id: Date.now(), title, category, amount: Number(amount), date, method: method || 'Pix' };
  store.expenses.push(expense);
  await writeStore(store);
  return res.status(201).json(expense);
});

app.delete('/api/expenses/:id', auth, async (req, res) => {
  if (pool) {
    await pool.query('delete from expenses where id = $1', [req.params.id]);
  } else {
    const store = await readStore();
    store.expenses = store.expenses.filter((expense) => expense.id !== Number(req.params.id));
    await writeStore(store);
  }
  res.status(204).send();
});

app.get('/api/goals', auth, async (_req, res) => {
  res.json(await listGoals());
});

app.post('/api/goals', auth, async (req, res) => {
  const { title, target, current } = req.body;
  if (!title || !target) return res.status(400).json({ message: 'Informe a meta e o valor alvo.' });
  if (pool) {
    const result = await pool.query(
      'insert into goals (title, target, current) values ($1, $2, $3) returning *',
      [title, Number(target), Number(current || 0)]
    );
    return res.status(201).json(normalizeGoal(result.rows[0]));
  }
  const store = await readStore();
  const goal = { id: Date.now(), title, target: Number(target), current: Number(current || 0) };
  store.goals.push(goal);
  await writeStore(store);
  return res.status(201).json(goal);
});

app.put('/api/goals/:id', auth, async (req, res) => {
  const { title, target, current } = req.body;
  if (!title || !target) return res.status(400).json({ message: 'Informe a meta e o valor alvo.' });
  if (pool) {
    const result = await pool.query(
      'update goals set title = $1, target = $2, current = $3 where id = $4 returning *',
      [title, Number(target), Number(current || 0), req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ message: 'Meta nao encontrada.' });
    return res.json(normalizeGoal(result.rows[0]));
  }
  const store = await readStore();
  const index = store.goals.findIndex((item) => item.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Meta nao encontrada.' });
  store.goals[index] = {
    ...store.goals[index],
    title,
    target: Number(target),
    current: Number(current || 0)
  };
  await writeStore(store);
  return res.json(store.goals[index]);
});

app.delete('/api/goals/:id', auth, async (req, res) => {
  if (pool) {
    await pool.query('delete from goals where id = $1', [req.params.id]);
  } else {
    const store = await readStore();
    store.goals = store.goals.filter((goal) => goal.id !== Number(req.params.id));
    await writeStore(store);
  }
  res.status(204).send();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: pool ? 'postgresql' : 'json-local' });
});

if (!process.env.VERCEL) {
  ready
    .then(() => {
    app.listen(PORT, () => {
      console.log(`API rodando em http://localhost:${PORT}`);
      console.log(`Banco: ${pool ? 'PostgreSQL' : 'JSON local'}`);
    });
  })
  .catch((error) => {
    console.error('Erro ao iniciar API:', error);
    process.exit(1);
  });
}

export default app;
