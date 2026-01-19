const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../../data/data.db');
const db = new Database(dbPath);

// Crear tablas si no existen
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    rolls INTEGER DEFAULT 0,
    rolls_used INTEGER DEFAULT 0
  );
  
  CREATE TABLE IF NOT EXISTS inventory (
    user_id TEXT,
    item_id TEXT,
    qty INTEGER DEFAULT 1,
    PRIMARY KEY(user_id, item_id)
  );
`);

// Migración: agregar columna rolls_used si no existe (para bases de datos existentes)
try {
  db.exec('ALTER TABLE users ADD COLUMN rolls_used INTEGER DEFAULT 0');
} catch (error) {
  // La columna ya existe, ignorar error
}

// Funciones de usuarios
function getUser(userId) {
  const stmt = db.prepare('SELECT * FROM users WHERE user_id = ?');
  return stmt.get(userId);
}

function createUser(userId) {
  const stmt = db.prepare('INSERT INTO users (user_id, rolls) VALUES (?, 0)');
  stmt.run(userId);
  return getUser(userId);
}

function getOrCreateUser(userId) {
  let user = getUser(userId);
  if (!user) {
    user = createUser(userId);
  }
  return user;
}

function addRolls(userId, amount) {
  getOrCreateUser(userId);
  const stmt = db.prepare('UPDATE users SET rolls = rolls + ? WHERE user_id = ?');
  stmt.run(amount, userId);
  return getUser(userId);
}

function consumeRoll(userId) {
  const user = getOrCreateUser(userId);
  if (user.rolls < 1) {
    return null;
  }
  const stmt = db.prepare('UPDATE users SET rolls = rolls - 1, rolls_used = rolls_used + 1 WHERE user_id = ?');
  stmt.run(userId);
  return getUser(userId);
}

function getLeaderboard(limit = 10) {
  const stmt = db.prepare(`
    SELECT user_id, rolls_used 
    FROM users 
    WHERE rolls_used > 0 
    ORDER BY rolls_used DESC 
    LIMIT ?
  `);
  return stmt.all(limit);
}

// Funciones de inventario
function addItem(userId, itemId) {
  const stmt = db.prepare(`
    INSERT INTO inventory (user_id, item_id, qty) 
    VALUES (?, ?, 1)
    ON CONFLICT(user_id, item_id) DO UPDATE SET qty = qty + 1
  `);
  stmt.run(userId, itemId);
}

function getInventory(userId) {
  const stmt = db.prepare('SELECT * FROM inventory WHERE user_id = ? ORDER BY qty DESC, item_id ASC');
  return stmt.all(userId);
}

function getAllItemIds() {
  const stmt = db.prepare('SELECT DISTINCT item_id FROM inventory');
  return stmt.all().map(row => row.item_id);
}

function removeInvalidItems(validItemIds) {
  const validSet = new Set(validItemIds);
  const allItemIds = getAllItemIds();
  const invalidItems = allItemIds.filter(id => !validSet.has(id));
  
  if (invalidItems.length === 0) {
    return { removed: 0, items: [] };
  }
  
  const placeholders = invalidItems.map(() => '?').join(',');
  const stmt = db.prepare(`DELETE FROM inventory WHERE item_id IN (${placeholders})`);
  const result = stmt.run(...invalidItems);
  
  return {
    removed: result.changes,
    items: invalidItems
  };
}

module.exports = {
  db,
  getUser,
  getOrCreateUser,
  addRolls,
  consumeRoll,
  addItem,
  getInventory,
  getAllItemIds,
  removeInvalidItems,
  getLeaderboard
};

