import { readFile } from "node:fs/promises";

const TEAM_FILE = new URL("./data/team.json", import.meta.url);
const MAX_TELEGRAM_LENGTH = 3900;

function normalizeName(name) {
    return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es").trim();
}

function formatMillions(value) {
    return `${(value / 1_000_000).toLocaleString("es-ES", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })} M`;
}

function formatChange(value) {
    const sign = value > 0 ? "+" : "";
    return `${sign}${Math.round(value).toLocaleString("es-ES")} €`;
}

function updateAgeHours(updatedAt, now) {
    const match = updatedAt.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})$/);
    if (!match) {
        return Infinity;
    }

    const [, day, month, year, hour, minute] = match;
    const updatedDate = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
    return (now.getTime() - updatedDate.getTime()) / (60 * 60 * 1000);
}

async function loadTeam() {
    try {
        const content = await readFile(TEAM_FILE, "utf8");
        const team = JSON.parse(content);
        if (!Array.isArray(team.players) || team.players.some(player => typeof player !== "string")) {
            throw new Error("data/team.json debe incluir players como una lista de nombres.");
        }
        return team;
    } catch (error) {
        if (error.code === "ENOENT") {
            return null;
        }
        throw error;
    }
}

function formatPlayer(player) {
    const team = player.team ? ` · ${player.team}` : "";
    return `• ${player.name}${team}: ${formatChange(player.dailyChange)} (${player.dailyChangePercent > 0 ? "+" : ""}${player.dailyChangePercent.toFixed(2)}%) · ${formatMillions(player.value)}`;
}

export async function buildDailyReport(market, now = new Date()) {
    const team = await loadTeam();
    const gainers = market.players
        .filter(player => player.dailyChange > 0)
        .sort((left, right) => right.dailyChange - left.dailyChange)
        .slice(0, 5);
    const fallers = market.players
        .filter(player => player.dailyChange < 0)
        .sort((left, right) => left.dailyChange - right.dailyChange)
        .slice(0, 5);
    const trackedNames = new Set((team?.players ?? []).map(normalizeName));
    const trackedPlayers = market.players
        .filter(player => trackedNames.has(normalizeName(player.name)))
        .sort((left, right) => Math.abs(right.dailyChange) - Math.abs(left.dailyChange));

    const lines = [
        "📊 FUTMONDO SOCIAL · LaLiga",
        `Actualizado por FútbolFantasy: ${market.updatedAt}`,
        "",
        "📈 Mayores subidas (variación diaria)"
    ];

    lines.push(...(gainers.length ? gainers.map(formatPlayer) : ["• Sin subidas disponibles."]));
    lines.push("", "📉 Mayores bajadas (variación diaria)");
    lines.push(...(fallers.length ? fallers.map(formatPlayer) : ["• Sin bajadas disponibles."]));

    if (updateAgeHours(market.updatedAt, now) > 30) {
        lines.push("", "⚠️ La fuente lleva más de 30 horas sin actualizarse; confirma los valores en FútbolFantasy antes de decidir.");
    }

    if (team) {
        lines.push("", "👥 Jugadores de tu plantilla");
        lines.push(...(trackedPlayers.length
            ? trackedPlayers.slice(0, 8).map(formatPlayer)
            : ["• No hay coincidencias; revisa los nombres de data/team.json."]));
    } else {
        lines.push("", "ℹ️ Para comparar con tu plantilla, copia data/team.example.json como data/team.json y añade tus jugadores.");
    }

    lines.push(
        "",
        "Radar orientativo basado en cambios públicos de valor; no garantiza subidas futuras ni sustituye revisar mercado, lesiones y alineaciones."
    );

    const report = lines.join("\n");
    if (report.length > MAX_TELEGRAM_LENGTH) {
        throw new Error("El informe supera el límite de Telegram; reduce el número de jugadores incluidos.");
    }
    return report;
}
