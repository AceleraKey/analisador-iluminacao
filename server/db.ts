import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  analyses, InsertAnalysis, Analysis,
  environments, InsertEnvironment, Environment,
  circuits, InsertCircuit, Circuit,
  switches, InsertSwitch, Switch
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.id) {
    throw new Error("User ID is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      id: user.id,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role === undefined) {
      if (user.id === ENV.ownerId) {
        user.role = 'admin';
        values.role = 'admin';
        updateSet.role = 'admin';
      }
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUser(id: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============= Análises =============

export async function createAnalysis(analysis: InsertAnalysis): Promise<Analysis> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(analyses).values(analysis);
  const result = await db.select().from(analyses).where(eq(analyses.id, analysis.id!)).limit(1);
  return result[0];
}

export async function getAnalysis(id: string): Promise<Analysis | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(analyses).where(eq(analyses.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserAnalyses(userId: string): Promise<Analysis[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(analyses)
    .where(eq(analyses.userId, userId))
    .orderBy(desc(analyses.createdAt));
}

export async function updateAnalysis(id: string, data: Partial<InsertAnalysis>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(analyses).set(data).where(eq(analyses.id, id));
}

// ============= Ambientes =============

export async function createEnvironment(environment: InsertEnvironment): Promise<Environment> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(environments).values(environment);
  const result = await db.select().from(environments).where(eq(environments.id, environment.id!)).limit(1);
  return result[0];
}

export async function getAnalysisEnvironments(analysisId: string): Promise<Environment[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(environments).where(eq(environments.analysisId, analysisId));
}

// ============= Circuitos =============

export async function createCircuit(circuit: InsertCircuit): Promise<Circuit> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(circuits).values(circuit);
  const result = await db.select().from(circuits).where(eq(circuits.id, circuit.id!)).limit(1);
  return result[0];
}

export async function getAnalysisCircuits(analysisId: string): Promise<Circuit[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(circuits).where(eq(circuits.analysisId, analysisId));
}

// ============= Interruptores =============

export async function createSwitch(switchData: InsertSwitch): Promise<Switch> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(switches).values(switchData);
  const result = await db.select().from(switches).where(eq(switches.id, switchData.id!)).limit(1);
  return result[0];
}

export async function getAnalysisSwitches(analysisId: string): Promise<Switch[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(switches).where(eq(switches.analysisId, analysisId));
}
