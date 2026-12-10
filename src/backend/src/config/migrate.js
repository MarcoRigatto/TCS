const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const pool = require("./database");

const SCHEMA = path.join(__dirname, "..", "..", "database", "schema.sql");

// Cria o banco caso ele ainda não exista (conecta ao banco administrativo "postgres").
async function garantirBanco() {
    const nome = process.env.DB_NAME || "riffly";
    try {
        await pool.query("SELECT 1");
        return;
    } catch (erro) {
        if (erro.code !== "3D000") throw erro;
    }
    const admin = new Pool({
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT || 5432),
        database: "postgres",
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD,
        connectionTimeoutMillis: 5000
    });
    try {
        await admin.query(`CREATE DATABASE "${nome.replace(/"/g, '""')}"`);
        console.log(`Banco "${nome}" criado automaticamente.`);
    } finally {
        await admin.end();
    }
}

// Executa database/schema.sql (idempotente) para criar/atualizar tabelas e colunas.
async function migrar() {
    await garantirBanco();
    await pool.query(fs.readFileSync(SCHEMA, "utf8"));
}

module.exports = { migrar, garantirBanco };
