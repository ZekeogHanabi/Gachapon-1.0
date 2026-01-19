const { REST, Routes } = require('discord.js');
require('dotenv').config();

const commands = [
  {
    name: 'give_rolls',
    description: 'Da rolls a un usuario (solo admin)',
    options: [
      {
        name: 'user',
        description: 'El usuario al que dar rolls',
        type: 6, // USER type
        required: true
      },
      {
        name: 'amount',
        description: 'Cantidad de rolls a dar',
        type: 4, // INTEGER type
        required: true
      }
    ]
  },
  {
    name: 'balance',
    description: 'Muestra tus rolls actuales'
  },
  {
    name: 'roll',
    description: 'Gasta 1 roll para obtener un ítem aleatorio'
  },
  {
    name: 'collection',
    description: 'Muestra tu colección de ítems'
  },
  {
    name: 'leaderboard',
    description: 'Muestra el top 10 de usuarios con más rolls usados'
  }
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log('Registrando comandos slash...');

    const data = await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: commands }
    );

    console.log(`Se registraron ${data.length} comandos slash exitosamente.`);
  } catch (error) {
    console.error('Error al registrar comandos:', error);
  }
})();

