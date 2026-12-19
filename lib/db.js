import pg from "pg";
const g = globalThis;
const url = process.env.DATABASE_URL || "";
export const pool = g._pool || (g._pool = new pg.Pool({ connectionString: url, ssl: url.includes("localhost") ? false : true, max: 5 }));
export const q = (text, params) => pool.query(text, params).then((r) => r.rows);
