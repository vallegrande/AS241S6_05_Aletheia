import pg from 'pg'

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

async function test() {
  try {
    const res = await pool.query('SELECT version(), current_database()')
    console.log('✅ Conexión OK')
    console.log(res.rows[0])
    const tables = await pool.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema='public'
    `)
    console.log('Tablas:', tables.rows.map(r=>r.table_name))
  } catch (e) {
    console.error('❌ Error de conexión:', e.message)
  } finally {
    await pool.end()
  }
}

test()
