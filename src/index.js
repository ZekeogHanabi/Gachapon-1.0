const { Client, GatewayIntentBits, EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getOrCreateUser, addRolls, getInventory, getLeaderboard } = require('./lib/db');
const { performRoll } = require('./lib/gacha');
const { getPool, reloadPool, getItemById } = require('./lib/pool');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages
  ]
});

client.once('ready', () => {
  console.log(`Bot conectado como ${client.user.tag}`);
  
  // Cargar pool al iniciar
  try {
    getPool();
    console.log('Pool de ítems cargado correctamente');
  } catch (error) {
    console.error('Error al cargar pool:', error.message);
  }
});

// Función helper para crear embed y botones de colección
function createCollectionEmbed(inventoryItems, currentIndex, userId) {
  const pool = getPool();
  const currentItem = inventoryItems[currentIndex];
  const poolItem = getItemById(currentItem.item_id);
  
  const rarityColors = {
    'common': 0x808080,
    'uncommon': 0x00ff00,
    'rare': 0x0080ff,
    'epic': 0x8000ff,
    'legendary': 0xff8000,
    'mythic': 0xff0000
  };
  
  const rarityNames = {
    'common': 'Común',
    'uncommon': 'Poco Común',
    'rare': 'Raro',
    'epic': 'Épico',
    'legendary': 'Legendario',
    'mythic': 'Mítico'
  };
  
  const color = rarityColors[poolItem.rarity.toLowerCase()] || 0x808080;
  const rarityName = rarityNames[poolItem.rarity.toLowerCase()] || poolItem.rarity;
  
  const totalItems = inventoryItems.reduce((sum, item) => sum + item.qty, 0);
  
  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(`📦 ${poolItem.name}`)
    .setDescription(`**Rareza:** ${rarityName}\n**Cantidad:** ×${currentItem.qty}`)
    .setImage(poolItem.imageUrl)
    .setFooter({ text: `Ítem ${currentIndex + 1} de ${inventoryItems.length} | Total: ${totalItems} ítem(s)` })
    .setTimestamp();
  
  // Crear botones de navegación
  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`collection_prev_${userId}_${currentIndex}`)
        .setLabel('◀ Anterior')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(currentIndex === 0),
      new ButtonBuilder()
        .setCustomId(`collection_next_${userId}_${currentIndex}`)
        .setLabel('Siguiente ▶')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(currentIndex === inventoryItems.length - 1)
    );
  
  return { embed, row };
}

// Función para ordenar inventario por rareza (menor a mayor)
function sortInventoryByRarity(inventory) {
  const rarityOrder = {
    'common': 1,
    'uncommon': 2,
    'rare': 3,
    'epic': 4,
    'legendary': 5,
    'mythic': 6
  };
  
  const pool = getPool();
  
  return inventory.sort((a, b) => {
    const itemA = getItemById(a.item_id);
    const itemB = getItemById(b.item_id);
    
    if (!itemA || !itemB) return 0;
    
    const rarityA = rarityOrder[itemA.rarity.toLowerCase()] || 99;
    const rarityB = rarityOrder[itemB.rarity.toLowerCase()] || 99;
    
    if (rarityA !== rarityB) {
      return rarityA - rarityB;
    }
    
    // Si tienen la misma rareza, ordenar por nombre
    return itemA.name.localeCompare(itemB.name);
  });
}

client.on('interactionCreate', async interaction => {
  // Manejar botones de navegación de colección
  if (interaction.isButton()) {
    try {
      const customId = interaction.customId;
      
      if (customId.startsWith('collection_')) {
        const parts = customId.split('_');
        const action = parts[1]; // 'prev' o 'next'
        const userId = parts[2];
        const currentIndex = parseInt(parts[3]);
        
        // Verificar que el botón es del usuario correcto
        if (interaction.user.id !== userId) {
          return interaction.reply({
            content: '❌ Este botón no es para ti.',
            ephemeral: true
          });
        }
        
        // Recargar pool y obtener inventario actualizado
        reloadPool();
        let inventory = getInventory(userId);
        const pool = getPool();
        const validInventory = inventory.filter(invItem => getItemById(invItem.item_id));
        
        if (validInventory.length === 0) {
          return interaction.update({
            content: '📦 Tu colección está vacía.',
            embeds: [],
            components: []
          });
        }
        
        // Ordenar por rareza
        const sortedInventory = sortInventoryByRarity([...validInventory]);
        
        // Calcular nuevo índice
        let newIndex;
        if (action === 'prev') {
          newIndex = Math.max(0, currentIndex - 1);
        } else if (action === 'next') {
          newIndex = Math.min(sortedInventory.length - 1, currentIndex + 1);
        } else {
          return;
        }
        
        // Crear nuevo embed y botones
        const { embed, row } = createCollectionEmbed(sortedInventory, newIndex, userId);
        
        await interaction.update({ embeds: [embed], components: [row] });
      }
    } catch (error) {
      console.error('Error al procesar botón:', error);
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp({
          content: '❌ Ocurrió un error al procesar la acción.',
          ephemeral: true
        });
      } else {
        await interaction.reply({
          content: '❌ Ocurrió un error al procesar la acción.',
          ephemeral: true
        });
      }
    }
    return;
  }
  
  if (!interaction.isChatInputCommand()) return;

  const { commandName } = interaction;

  try {
    if (commandName === 'give_rolls') {
      // Verificar permisos de administrador
      if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({
          content: '❌ No tienes permisos para usar este comando. Solo administradores pueden dar rolls.',
          ephemeral: true
        });
      }

      const targetUser = interaction.options.getUser('user');
      const amount = interaction.options.getInteger('amount');

      if (amount <= 0) {
        return interaction.reply({
          content: '❌ La cantidad debe ser mayor a 0.',
          ephemeral: true
        });
      }

      const user = addRolls(targetUser.id, amount);

      const embed = new EmbedBuilder()
        .setColor(0x00ff00)
        .setTitle('✅ Rolls asignados')
        .setDescription(`Se le dieron **${amount}** rolls a ${targetUser.toString()}`)
        .addFields({ name: 'Rolls totales', value: user.rolls.toString(), inline: true })
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
    }

    else if (commandName === 'balance') {
      const user = getOrCreateUser(interaction.user.id);

      const embed = new EmbedBuilder()
        .setColor(0x0099ff)
        .setTitle('💰 Balance de Rolls')
        .setDescription(`Tienes **${user.rolls}** roll${user.rolls !== 1 ? 's' : ''}`)
        .setTimestamp();

      await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    else if (commandName === 'roll') {
      const result = performRoll(interaction.user.id);

      if (!result.success) {
        return interaction.reply({
          content: `❌ ${result.error}`,
          ephemeral: true
        });
      }

      const { item, remainingRolls } = result;

      // Mapear rareza a colores
      const rarityColors = {
        'common': 0x808080,      // Gris
        'uncommon': 0x00ff00,    // Verde
        'rare': 0x0080ff,        // Azul
        'epic': 0x8000ff,        // Morado
        'legendary': 0xff8000,   // Naranja
        'mythic': 0xff0000       // Rojo
      };

      const rarityNames = {
        'common': 'Común',
        'uncommon': 'Poco Común',
        'rare': 'Raro',
        'epic': 'Épico',
        'legendary': 'Legendario',
        'mythic': 'Mítico'
      };

      const color = rarityColors[item.rarity.toLowerCase()] || 0x808080;
      const rarityName = rarityNames[item.rarity.toLowerCase()] || item.rarity;

      const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle('🎲 ¡Roll exitoso!')
        .setDescription(`Has obtenido: **${item.name}**`)
        .addFields(
          { name: 'Rareza', value: rarityName, inline: true },
          { name: 'Rolls restantes', value: remainingRolls.toString(), inline: true }
        )
        .setImage(item.imageUrl)
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
    }

    else if (commandName === 'collection') {
      // Recargar pool antes de mostrar colección
      reloadPool();
      
      const inventory = getInventory(interaction.user.id);

      if (inventory.length === 0) {
        return interaction.reply({
          content: '📦 Tu colección está vacía. Usa `/roll` para obtener ítems.'
        });
      }

      // Filtrar solo ítems válidos del pool actual
      const pool = getPool();
      const validInventory = inventory.filter(invItem => getItemById(invItem.item_id));
      
      if (validInventory.length === 0) {
        return interaction.reply({
          content: '📦 Tu colección está vacía o solo contiene ítems que ya no están disponibles. Usa `/roll` para obtener ítems.'
        });
      }

      // Ordenar por rareza (menor a mayor)
      const sortedInventory = sortInventoryByRarity([...validInventory]);
      
      // Mostrar el primer ítem
      const { embed, row } = createCollectionEmbed(sortedInventory, 0, interaction.user.id);

      await interaction.reply({ embeds: [embed], components: [row] });
    }

    else if (commandName === 'leaderboard') {
      const leaderboard = getLeaderboard(10);

      if (leaderboard.length === 0) {
        return interaction.reply({
          content: '📊 Aún nadie ha usado rolls. ¡Sé el primero en usar `/roll`!'
        });
      }

      let description = '';
      const medals = ['🥇', '🥈', '🥉'];
      
      for (let i = 0; i < leaderboard.length; i++) {
        const entry = leaderboard[i];
        const medal = i < 3 ? medals[i] : `${i + 1}.`;
        const user = await client.users.fetch(entry.user_id).catch(() => null);
        const username = user ? user.username : `Usuario ${entry.user_id.slice(0, 6)}`;
        
        description += `${medal} **${username}** - ${entry.rolls_used} roll${entry.rolls_used !== 1 ? 's' : ''}\n`;
      }

      const embed = new EmbedBuilder()
        .setColor(0xffd700)
        .setTitle('🏆 Leaderboard - Top 10 Rolls Usados')
        .setDescription(description)
        .setTimestamp()
        .setFooter({ text: 'Usa /roll para aparecer en el leaderboard' });

      await interaction.reply({ embeds: [embed] });
    }
  } catch (error) {
    console.error('Error al procesar comando:', error);
    await interaction.reply({
      content: '❌ Ocurrió un error al procesar el comando. Por favor, intenta de nuevo.',
      ephemeral: true
    });
  }
});

client.login(process.env.DISCORD_TOKEN);

