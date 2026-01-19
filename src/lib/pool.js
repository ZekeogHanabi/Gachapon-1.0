const fs = require('fs');
const path = require('path');

const poolPath = path.join(__dirname, '../../data/pool.json');

let poolCache = null;
let totalWeightCache = null;
let rarityProbabilitiesCache = null;

function loadPool() {
  try {
    const data = fs.readFileSync(poolPath, 'utf8');
    const poolData = JSON.parse(data);
    
    // Detectar formato: array antiguo o objeto nuevo
    let items, rarityProbabilities;
    
    if (Array.isArray(poolData)) {
      // Formato antiguo: solo array de ítems
      items = poolData;
      // Usar probabilidades por defecto
      rarityProbabilities = {
        'common': 54.49,
        'uncommon': 30,
        'rare': 10,
        'epic': 5,
        'legendary': 0.5,
        'mythic': 0.1
      };
    } else {
      // Formato nuevo: objeto con rarityProbabilities e items
      rarityProbabilities = poolData.rarityProbabilities || {};
      items = poolData.items || [];
    }
    
    // Validar que cada ítem tenga los campos requeridos (sin weight)
    for (const item of items) {
      if (!item.id || !item.name || !item.rarity || !item.imageUrl) {
        throw new Error(`Ítem inválido: ${JSON.stringify(item)}`);
      }
    }
    
    // Contar ítems por rareza
    const rarityCounts = {};
    items.forEach(item => {
      const rarity = item.rarity.toLowerCase();
      rarityCounts[rarity] = (rarityCounts[rarity] || 0) + 1;
    });
    
    // Calcular weights automáticamente para cada ítem
    const BASE_WEIGHT = 10000; // Base para cálculos
    const itemsWithWeights = items.map(item => {
      const rarity = item.rarity.toLowerCase();
      const probability = rarityProbabilities[rarity] || 0;
      const count = rarityCounts[rarity] || 1;
      
      // Calcular weight: (probabilidad * base) / cantidad de ítems de esa rareza
      const weight = Math.round((probability / 100) * BASE_WEIGHT / count);
      
      return {
        ...item,
        weight: Math.max(1, weight) // Asegurar que sea al menos 1
      };
    });
    
    // Calcular peso total
    totalWeightCache = itemsWithWeights.reduce((sum, item) => sum + item.weight, 0);
    
    if (totalWeightCache === 0) {
      throw new Error('El peso total del pool no puede ser 0');
    }
    
    poolCache = itemsWithWeights;
    rarityProbabilitiesCache = rarityProbabilities;
    
    return poolCache;
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('No se encontró el archivo pool.json');
    }
    throw error;
  }
}

function getPool() {
  if (poolCache === null) {
    loadPool();
  }
  return poolCache;
}

function getTotalWeight() {
  if (totalWeightCache === null) {
    loadPool();
  }
  return totalWeightCache;
}

function getRarityProbabilities() {
  if (rarityProbabilitiesCache === null) {
    loadPool();
  }
  return rarityProbabilitiesCache;
}

function reloadPool() {
  poolCache = null;
  totalWeightCache = null;
  rarityProbabilitiesCache = null;
  return loadPool();
}

function getItemById(itemId) {
  const pool = getPool();
  return pool.find(item => item.id === itemId);
}

module.exports = {
  loadPool,
  getPool,
  getTotalWeight,
  getRarityProbabilities,
  reloadPool,
  getItemById
};
