# Discord Gacha Bot

Bot de Discord tipo gacha desarrollado con Node.js y discord.js v14. Los usuarios pueden obtener rolls de administradores, gastarlos para obtener ítems aleatorios de un pool con diferentes rarezas y probabilidades.

## Características

- ✅ Sistema de rolls persistente (SQLite)
- ✅ Pool de ítems configurable con probabilidades por peso
- ✅ Sistema de inventario/colección
- ✅ Comandos slash con validaciones
- ✅ Recarga automática del pool sin reiniciar el bot

## Instalación

1. Clona o descarga el repositorio
2. Instala las dependencias:
```bash
npm install
```

3. Configura las variables de entorno:
```bash
cp .env.example .env
```

Edita `.env` y agrega:
- `DISCORD_TOKEN`: Token de tu bot de Discord
- `CLIENT_ID`: ID de tu aplicación de Discord
- `GUILD_ID`: ID del servidor donde quieres usar el bot

## Configuración

### Obtener el Token y IDs

1. **DISCORD_TOKEN**: Ve a https://discord.com/developers/applications, crea una nueva aplicación, ve a "Bot" y copia el token.

2. **CLIENT_ID**: En la misma página, ve a "General Information" y copia el "Application ID".

3. **GUILD_ID**: En Discord, activa el modo desarrollador (Configuración > Avanzado > Modo desarrollador), luego haz clic derecho en tu servidor y selecciona "Copiar ID".

### Registrar comandos

Antes de ejecutar el bot, registra los comandos slash:

```bash
npm run deploy
```

## Uso

### Iniciar el bot

```bash
npm start
```

### Comandos disponibles

- `/give_rolls user amount` - Da rolls a un usuario (solo administradores)
- `/balance` - Muestra tus rolls actuales
- `/roll` - Gasta 1 roll para obtener un ítem aleatorio
- `/collection` - Muestra tu colección de ítems

## Personalizar el Pool

Edita `data/pool.json` para agregar, modificar o eliminar ítems. El formato es:

```json
{
  "id": "identificador_unico",
  "name": "Nombre del ítem",
  "rarity": "common|uncommon|rare|epic|legendary|mythic",
  "weight": 50,
  "imageUrl": "URL_de_la_imagen"
}
```

**Importante**: La probabilidad se calcula por peso (weight). Un ítem con `weight: 50` tiene el doble de probabilidad que uno con `weight: 25`. El pool se recarga automáticamente cada vez que se ejecuta `/roll` o `/collection`, así que no necesitas reiniciar el bot después de editar el archivo.

## Estructura del Proyecto

```
discord-gacha-bot/
  src/
    index.js              # Bot principal
    deploy-commands.js    # Registro de comandos
    lib/
      db.js              # Manejo de base de datos SQLite
      pool.js            # Manejo del pool de ítems
      gacha.js           # Lógica de gacha
  data/
    pool.json            # Pool de ítems (editable)
    data.db              # Base de datos SQLite (generada automáticamente)
  .env                   # Variables de entorno (no incluido en git)
  package.json
```

## Base de Datos

El bot usa SQLite con las siguientes tablas:

- **users**: Almacena los rolls de cada usuario
- **inventory**: Almacena los ítems de cada usuario y sus cantidades

La base de datos se crea automáticamente en `data/data.db` la primera vez que ejecutas el bot.

## Notas

- El bot requiere permisos de administrador para usar `/give_rolls`
- La colección se limita a 40 ítems en la respuesta para evitar exceder límites de Discord
- El pool se valida al cargar, asegurándote de que todos los campos requeridos estén presentes

