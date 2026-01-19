const { getPool } = require('./lib/pool');
const { removeInvalidItems, getAllItemIds } = require('./lib/db');

console.log('🧹 Limpiando inventario de ítems inválidos...\n');

try {
  // Cargar pool actual
  const pool = getPool();
  const validItemIds = pool.map(item => item.id);
  
  console.log(`📋 Pool actual: ${validItemIds.length} ítems válidos`);
  console.log(`   Ítems válidos: ${validItemIds.join(', ')}\n`);
  
  // Obtener todos los ítems en inventarios
  const allInventoryItems = getAllItemIds();
  console.log(`📦 Inventarios: ${allInventoryItems.length} ítems únicos encontrados`);
  
  if (allInventoryItems.length === 0) {
    console.log('✅ No hay ítems en los inventarios. Nada que limpiar.');
    process.exit(0);
  }
  
  // Encontrar ítems inválidos
  const validSet = new Set(validItemIds);
  const invalidItems = allInventoryItems.filter(id => !validSet.has(id));
  
  if (invalidItems.length === 0) {
    console.log('✅ Todos los ítems en los inventarios son válidos. Nada que limpiar.');
    process.exit(0);
  }
  
  console.log(`\n⚠️  Se encontraron ${invalidItems.length} ítem(s) inválido(s):`);
  invalidItems.forEach(itemId => console.log(`   - ${itemId}`));
  
  // Eliminar ítems inválidos
  const result = removeInvalidItems(validItemIds);
  
  console.log(`\n✅ Limpieza completada:`);
  console.log(`   - ${result.removed} entrada(s) eliminada(s)`);
  console.log(`   - ${result.items.length} ítem(s) único(s) removido(s)`);
  
} catch (error) {
  console.error('❌ Error durante la limpieza:', error.message);
  process.exit(1);
}

