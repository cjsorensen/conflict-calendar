import { neon } from '@neondatabase/serverless';

let sqlClient = null;
let schemaPromise = null;

function getSql() {
  if (!sqlClient) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not defined.');
    }
    sqlClient = neon(connectionString);
  }
  return sqlClient;
}

function convertPlaceholders(query) {
  let paramIndex = 1;
  return query.replace(/\?/g, () => `$${paramIndex++}`);
}

async function ensureSchema(sql) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await sql.query(`
        CREATE TABLE IF NOT EXISTS conflicts (
          id SERIAL PRIMARY KEY,
          email TEXT NOT NULL,
          name TEXT NOT NULL,
          date_str TEXT NOT NULL,
          start_time TEXT,
          end_time TEXT,
          is_all_day INTEGER DEFAULT 1,
          reason TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await sql.query(`
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL,
          name TEXT NOT NULL,
          avatar TEXT,
          expires_at TIMESTAMP WITH TIME ZONE NOT NULL
        );
      `);

      await sql.query(`
        CREATE TABLE IF NOT EXISTS allowed_users (
          id SERIAL PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          added_by TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

export async function getDb() {
  const sql = getSql();
  await ensureSchema(sql);

  return {
    sql,
    async exec(query) {
      return sql.query(query);
    },
    async all(query, params = []) {
      const pgQuery = convertPlaceholders(query);
      return sql.query(pgQuery, params);
    },
    async get(query, params = []) {
      const pgQuery = convertPlaceholders(query);
      const rows = await sql.query(pgQuery, params);
      return rows[0];
    },
    async run(query, params = []) {
      let pgQuery = convertPlaceholders(query);
      const isInsert = /^\s*insert\s+/i.test(pgQuery);
      if (isInsert && !/returning/i.test(pgQuery)) {
        pgQuery += ' RETURNING id';
      }
      const rows = await sql.query(pgQuery, params);
      return {
        lastID: rows && rows[0] ? rows[0].id : undefined,
        rows,
      };
    },
  };
}
