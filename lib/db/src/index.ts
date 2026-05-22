import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

const isDummy = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost/dummy") || process.env.DATABASE_URL === "postgres://dummy:dummy@localhost/dummy";

if (isDummy) {
  console.warn("DATABASE_URL must be set. Using dummy for preview.");
  process.env.DATABASE_URL = "postgres://dummy:dummy@localhost/dummy";
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

if (isDummy) {
  // Mock pool methods to avoid actual DB connections and ECONNREFUSED
  const mockClient = {
    query: async (text: any, values: any) => mockQuery(text, values),
    release: () => {},
  };
  pool.connect = async () => mockClient as any;
  pool.query = async (text: any, values: any) => mockQuery(text, values);
}

function mockQuery(queryObj: any, values: any): any {
  const text = typeof queryObj === 'string' ? queryObj.toLowerCase() : (queryObj?.text || "").toLowerCase();
  
  if (text.includes("select") && text.includes("from \"users\"")) {
     // Mock admin user for login and seeding
     return { rows: [{ id: "admin-1", email: "admin@nexus.local", passwordHash: "$2a$12$dummy", role: "admin", totpEnabled: false, isActive: true }], rowCount: 1, fields: [] };
  }
  
  if (text.includes("returning")) {
    return { rows: [{}], rowCount: 1, fields: [] };
  }
  
  return { rows: [], rowCount: 0, fields: [] };
}

export const db = drizzle(pool, { schema });

export * from "./schema";
