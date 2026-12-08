import "dotenv/config";
import { execSync } from "node:child_process";

import mysql from "mysql2/promise";

export default async function setup() {
  const name = process.env.DB_NAME;

  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    allowPublicKeyRetrieval: true,
  });

  await db.query(`CREATE DATABASE IF NOT EXISTS ${name}`);
  await db.end();

  execSync("npm run db:seed", { stdio: "inherit" });
}
