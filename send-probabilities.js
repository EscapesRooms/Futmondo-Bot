import { readFile } from "node:fs/promises";
import { buildPlayingProbabilityReport, fetchPlayingProbabilities } from "./lineups.js";
import { sendTelegramMessage } from "./telegram.js";

const TEAM_FILE = new URL("./data/team.json", import.meta.url);
const team = JSON.parse(await readFile(TEAM_FILE, "utf8"));
if (!Array.isArray(team.players) || team.players.some(player => typeof player !== "string")) {
    throw new Error("data/team.json debe incluir players como una lista de nombres.");
}

const reportData = await fetchPlayingProbabilities(team.players);
const text = buildPlayingProbabilityReport(reportData);
await sendTelegramMessage({
    token: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_CHAT_ID,
    text
});

console.log(`Informe de titularidad enviado (${team.players.length} jugadores; jornada ${reportData.round}).`);
