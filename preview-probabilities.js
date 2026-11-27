import { readFile } from "node:fs/promises";
import { buildPlayingProbabilityReport, fetchPlayingProbabilities } from "./lineups.js";

const TEAM_FILE = new URL("./data/team.json", import.meta.url);
const team = JSON.parse(await readFile(TEAM_FILE, "utf8"));
if (!Array.isArray(team.players) || team.players.some(player => typeof player !== "string")) {
    throw new Error("data/team.json debe incluir players como una lista de nombres.");
}

console.log(buildPlayingProbabilityReport(await fetchPlayingProbabilities(team.players)));
