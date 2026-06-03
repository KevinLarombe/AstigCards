import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';

export interface Flashcard {
  id: number;
  front: string;
  back: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  created_at: string;
  updated_at: string;
}

interface DatabaseSchema {
  cards: Flashcard[];
  nextId: number;
}

const DB_PATH = path.join(process.cwd(), 'data', 'database.json');

// Standard MySQL parameters (default values match a default XAMPP installation)
const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = Number(process.env.DB_PORT) || 3306;
const DB_USER = process.env.DB_USER || 'root';
const DB_PASS = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'astigcards_db';

let mysqlPool: mysql.Pool | null = null;
let useLocalFallback = false;

// Initialize a connection pool to MySQL
export function getMysqlPool(): mysql.Pool {
  if (!mysqlPool) {
    mysqlPool = mysql.createPool({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASS,
      database: DB_NAME,
      connectionLimit: 10,
      waitForConnections: true,
      queueLimit: 0
    });
  }
  return mysqlPool;
}

// Ensure local JSON DB file exists with beautiful seeded starter cards
function ensureLocalInitialized(): DatabaseSchema {
  const dirPath = path.dirname(DB_PATH);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    const now = new Date().toISOString();
    const defaultCards: Flashcard[] = [
      {
        id: 1,
        front: "How many players are on the field for one team in a standard soccer match?",
        back: "11 players. This includes 10 outfield players and 1 goalkeeper.",
        category: "Sports",
        difficulty: "Easy",
        created_at: now,
        updated_at: now
      },
      {
        id: 2,
        front: "What planet in our solar system is known as the Red Planet?",
        back: "Mars. It is called the Red Planet because of the iron oxide (rust) on its surface.",
        category: "Science",
        difficulty: "Easy",
        created_at: now,
        updated_at: now
      },
      {
        id: 3,
        front: "What is the square root of 81?",
        back: "9. (9 multiplied by 9 equals 81).",
        category: "Math",
        difficulty: "Easy",
        created_at: now,
        updated_at: now
      },
      {
        id: 4,
        front: "What is a word called that has the opposite meaning of another word?",
        back: "An antonym. For example, 'hot' is the antonym of 'cold'.",
        category: "English",
        difficulty: "Easy",
        created_at: now,
        updated_at: now
      }
    ];

    const initialDb: DatabaseSchema = {
      cards: defaultCards,
      nextId: 5
    };

    fs.writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2), 'utf-8');
    return initialDb;
  }

  try {
    const content = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(content) as DatabaseSchema;
  } catch (error) {
    console.error("Failed to read database file, resetting to empty state", error);
    const fallbackDb = { cards: [], nextId: 1 };
    fs.writeFileSync(DB_PATH, JSON.stringify(fallbackDb, null, 2), 'utf-8');
    return fallbackDb;
  }
}

// Save local DB JSON
function saveLocalDatabase(data: DatabaseSchema): void {
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_PATH);
}

// Automatically create table if standard import was not performed yet
export async function initMysqlTable(pool: mysql.Pool): Promise<void> {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS flashcards (
      id INT AUTO_INCREMENT PRIMARY KEY,
      front TEXT NOT NULL,
      back TEXT NOT NULL,
      category VARCHAR(255) NOT NULL,
      difficulty VARCHAR(50) NOT NULL,
      created_at VARCHAR(100) NOT NULL,
      updated_at VARCHAR(100) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;
  await pool.query(createTableQuery);
}

// Fetch all flashcards (MySQL with JSON fail-safe)
export const getCards = async (): Promise<Flashcard[]> => {
  if (!useLocalFallback) {
    try {
      const pool = getMysqlPool();
      await initMysqlTable(pool);
      const [rows] = await pool.query("SELECT * FROM flashcards ORDER BY id ASC");
      return (rows as any[]).map(row => ({
        id: Number(row.id),
        front: row.front,
        back: row.back,
        category: row.category,
        difficulty: row.difficulty as 'Easy' | 'Medium' | 'Hard',
        created_at: row.created_at,
        updated_at: row.updated_at
      }));
    } catch (err: any) {
      console.warn("MySQL database is not active or reachable. Falling back to local offline JSON storage. Error:", err.message);
      // Fail-over toggle
      useLocalFallback = true;
    }
  }

  const db = ensureLocalInitialized();
  return db.cards;
};

// Fetch single card by ID
export const getCardById = async (id: number): Promise<Flashcard | undefined> => {
  if (!useLocalFallback) {
    try {
      const pool = getMysqlPool();
      await initMysqlTable(pool);
      const [rows] = await pool.query("SELECT * FROM flashcards WHERE id = ?", [id]);
      const res = rows as any[];
      if (res.length > 0) {
        return {
          id: Number(res[0].id),
          front: res[0].front,
          back: res[0].back,
          category: res[0].category,
          difficulty: res[0].difficulty as 'Easy' | 'Medium' | 'Hard',
          created_at: res[0].created_at,
          updated_at: res[0].updated_at
        };
      }
      return undefined;
    } catch (err) {
      useLocalFallback = true;
    }
  }

  const db = ensureLocalInitialized();
  return db.cards.find(card => card.id === id);
};

// Create card
export const createCard = async (cardData: Omit<Flashcard, 'id' | 'created_at' | 'updated_at'>): Promise<Flashcard> => {
  const now = new Date().toISOString();

  if (!useLocalFallback) {
    try {
      const pool = getMysqlPool();
      await initMysqlTable(pool);
      const [result] = await pool.query(
        "INSERT INTO flashcards (front, back, category, difficulty, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        [cardData.front, cardData.back, cardData.category, cardData.difficulty, now, now]
      );
      const insertId = (result as any).insertId;
      return {
        ...cardData,
        id: insertId,
        created_at: now,
        updated_at: now
      };
    } catch (err) {
      useLocalFallback = true;
    }
  }

  const db = ensureLocalInitialized();
  const newCard: Flashcard = {
    ...cardData,
    id: db.nextId,
    created_at: now,
    updated_at: now
  };
  
  db.cards.push(newCard);
  db.nextId += 1;
  saveLocalDatabase(db);
  return newCard;
};

// Update card
export const updateCard = async (
  id: number, 
  cardData: Partial<Omit<Flashcard, 'id' | 'created_at' | 'updated_at'>>
): Promise<Flashcard | undefined> => {
  const now = new Date().toISOString();

  if (!useLocalFallback) {
    try {
      const pool = getMysqlPool();
      await initMysqlTable(pool);
      
      const current = await getCardById(id);
      if (!current) return undefined;

      const updated = { ...current, ...cardData };
      await pool.query(
        "UPDATE flashcards SET front = ?, back = ?, category = ?, difficulty = ?, updated_at = ? WHERE id = ?",
        [updated.front, updated.back, updated.category, updated.difficulty, now, id]
      );

      return { ...updated, updated_at: now };
    } catch (err) {
      useLocalFallback = true;
    }
  }

  const db = ensureLocalInitialized();
  const cardIndex = db.cards.findIndex(card => card.id === id);
  if (cardIndex === -1) return undefined;
  
  const updatedCard: Flashcard = {
    ...db.cards[cardIndex],
    ...cardData,
    updated_at: now
  };
  
  db.cards[cardIndex] = updatedCard;
  saveLocalDatabase(db);
  return updatedCard;
};

// Delete card
export const deleteCard = async (id: number): Promise<boolean> => {
  if (!useLocalFallback) {
    try {
      const pool = getMysqlPool();
      await initMysqlTable(pool);
      const [result] = await pool.query("DELETE FROM flashcards WHERE id = ?", [id]);
      return (result as any).affectedRows > 0;
    } catch (err) {
      useLocalFallback = true;
    }
  }

  const db = ensureLocalInitialized();
  const originalLength = db.cards.length;
  db.cards = db.cards.filter(card => card.id !== id);
  
  if (db.cards.length === originalLength) {
    return false;
  }
  
  saveLocalDatabase(db);
  return true;
};
