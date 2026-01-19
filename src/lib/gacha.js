const { getPool, getTotalWeight, reloadPool } = require('./pool');
const { consumeRoll, addItem } = require('./db');

function rollItem() {
  const pool = getPool();
  const totalWeight = getTotalWeight();
  
  // Generar número aleatorio entre 0 y totalWeight
  let random = Math.random() * totalWeight;
  
  // Encontrar el ítem correspondiente
  for (const item of pool) {
    random -= item.weight;
    if (random <= 0) {
      return item;
    }
  }
  
  // Fallback (no debería llegar aquí)
  return pool[pool.length - 1];
}

function performRoll(userId) {
  // Recargar pool antes de hacer roll
  reloadPool();
  
  // Consumir roll
  const user = consumeRoll(userId);
  if (!user) {
    return { success: false, error: 'No tienes rolls suficientes. Usa /balance para ver tus rolls.' };
  }
  
  // Obtener ítem aleatorio
  const item = rollItem();
  
  // Agregar al inventario
  addItem(userId, item.id);
  
  return {
    success: true,
    item,
    remainingRolls: user.rolls
  };
}

module.exports = {
  rollItem,
  performRoll
};

