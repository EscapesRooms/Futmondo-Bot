# Futmondo Bot

Proyecto independiente para preparar un asistente personal de Futmondo. No modifica ni comparte configuración con los demás proyectos de `C:\GitHub-Personal`.

## Requisitos

- Node.js 20 o posterior.
- Un bot de Telegram creado con BotFather.
- El identificador del chat al que el bot enviará mensajes.

## Prueba inicial de Telegram

1. Copia `.env.example` a `.env` y guarda tu token de BotFather y tu chat ID numérico. No compartas el token ni lo subas a GitHub.

   ```powershell
   Copy-Item .env.example .env
   ```

2. En Telegram, abre el chat con tu bot y envíale primero `/start`.
3. Prueba el informe sin enviarlo a Telegram:

   ```powershell
   npm.cmd run preview
   ```

4. Cuando el informe se vea correcto, envíalo a Telegram:

   ```powershell
   npm.cmd start
   ```

La fuente de mercado es la página pública de [FútbolFantasy Fantasy Analytics para Futmondo Social](https://www.futbolfantasy.com/analytics/futmondo/mercado/social). El bot hace una única petición cuando se ejecuta y resume las subidas y bajadas diarias. El ranking de valor es orientativo: no promete beneficios ni ejecuta operaciones.

Para destacar cambios de tu plantilla, crea tu copia local:

```powershell
Copy-Item data\team.example.json data\team.json
notepad data\team.json
```

Reemplaza `Nombre Apellido` con nombres de jugadores tal como aparecen en FútbolFantasy. `data/team.json` está excluido de Git.

## Informe diario a las 08:00

Con `.env` ya configurado y tras comprobar el informe con `npm.cmd run preview`, registra una tarea diaria de Windows:

```powershell
npm.cmd run schedule:install
```

La tarea se ejecuta a las 08:00 cuando tu sesión de Windows está iniciada; el equipo debe estar encendido. Para enviar informes, configura `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID` en `.env`. Node usa el almacén de certificados de Windows (`--use-system-ca`).

## Probabilidades de titularidad los viernes

La instalación de tareas también programa un informe de FútbolFantasy para los viernes a las 19:30 y 20:15. Consulta las alineaciones probables públicas y envía a Telegram los porcentajes disponibles para los jugadores de `data/team.json`. Son estimaciones de salir de inicio, no garantías de jugar minutos; si la fuente no publica un dato para alguien, el informe lo indica.

Para revisar el informe sin enviarlo:

```powershell
npm.cmd run preview:probabilities
```

Para enviarlo manualmente:

```powershell
npm.cmd run probabilities
```

La tarea requiere que Windows esté encendido y la sesión iniciada. Si la instalas antes de las 19:30 de un viernes, la primera ejecución puede ocurrir ese mismo día.

El proyecto utiliza `fetch` integrado en Node.js y no requiere dependencias externas.
