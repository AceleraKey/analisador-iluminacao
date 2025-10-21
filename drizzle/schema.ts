import { mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Tabela de análises de plantas
export const analyses = mysqlTable("analyses", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  fileName: text("fileName").notNull(),
  fileUrl: text("fileUrl").notNull(),
  status: mysqlEnum("status", ["processing", "completed", "failed"]).default("processing").notNull(),
  processedImageUrl: text("processedImageUrl"),
  ocrText: text("ocrText"),
  analysisData: text("analysisData"), // JSON string com resultados
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow(),
  completedAt: timestamp("completedAt"),
});

export type Analysis = typeof analyses.$inferSelect;
export type InsertAnalysis = typeof analyses.$inferInsert;

// Tabela de ambientes identificados
export const environments = mysqlTable("environments", {
  id: varchar("id", { length: 64 }).primaryKey(),
  analysisId: varchar("analysisId", { length: 64 }).notNull(),
  name: text("name").notNull(),
  area: text("area"), // Área em m²
  circuitCount: varchar("circuitCount", { length: 10 }).default("0"),
  switchCount: varchar("switchCount", { length: 10 }).default("0"),
  circuits: text("circuits"), // JSON array de circuitos
  coordinates: text("coordinates"), // JSON com coordenadas x,y
  createdAt: timestamp("createdAt").defaultNow(),
});

export type Environment = typeof environments.$inferSelect;
export type InsertEnvironment = typeof environments.$inferInsert;

// Tabela de circuitos identificados
export const circuits = mysqlTable("circuits", {
  id: varchar("id", { length: 64 }).primaryKey(),
  analysisId: varchar("analysisId", { length: 64 }).notNull(),
  environmentId: varchar("environmentId", { length: 64 }),
  code: text("code").notNull(), // Ex: A1, B2, etc
  type: text("type"), // Tipo de circuito
  switchId: varchar("switchId", { length: 64 }),
  coordinates: text("coordinates"), // JSON com coordenadas x,y
  createdAt: timestamp("createdAt").defaultNow(),
});

export type Circuit = typeof circuits.$inferSelect;
export type InsertCircuit = typeof circuits.$inferInsert;

// Tabela de interruptores identificados
export const switches = mysqlTable("switches", {
  id: varchar("id", { length: 64 }).primaryKey(),
  analysisId: varchar("analysisId", { length: 64 }).notNull(),
  code: text("code"), // Código do interruptor
  type: text("type"), // Tipo: simples, duplo, triplo, etc
  coordinates: text("coordinates"), // JSON com coordenadas x,y
  createdAt: timestamp("createdAt").defaultNow(),
});

export type Switch = typeof switches.$inferSelect;
export type InsertSwitch = typeof switches.$inferInsert;
