

const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: 5432
});

async function initDB() {
  for (let i = 0; i < 20; i++) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS employees (
          id SERIAL PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          address VARCHAR(255) NOT NULL,
          salary NUMERIC(12,2) NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )`);
      console.log('Database ready');
      return;
    } catch (e) {
      console.log('Waiting for database...');
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

app.get('/api/employees', async (req, res) => {
  try {
    const r = await pool.query('SELECT * FROM employees ORDER BY id DESC');
    res.json(r.rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/employees', async (req, res) => {
  const { name, address, salary } = req.body;
  if (!name || !address || salary === undefined || salary === '')
    return res.status(400).json({ error: 'name, address, salary required' });
  try {
    const r = await pool.query(
      'INSERT INTO employees(name,address,salary) VALUES($1,$2,$3) RETURNING *',
      [name, address, salary]);
    res.status(201).json(r.rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/employees/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM employees WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

initDB();
app.listen(5000, () => console.log('API running on port 5000')); 
