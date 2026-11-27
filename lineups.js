export const POSSIBLE_LINEUPS_URL = "https://www.futbolfantasy.com/laliga/posibles-alineaciones";

function attribute(tag, name) {
    const match = tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"));
    return match?.[1] ?? null;
}

function decodeHtml(value) {
    return value
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, "\"")
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function fetchPage(url) {
    return fetch(url, {
        headers: { "User-Agent": "FutmondoPersonalBot/1.0 (public lineup report)" },
        signal: AbortSignal.timeout(20000)
    }).then(response => {
        if (!response.ok) {
            throw new Error(`FútbolFantasy respondió con HTTP ${response.status} al consultar ${url}.`);
        }
        return response.text();
    });
}

export function normalizePlayerSlug(name) {
    return name
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLocaleLowerCase("es")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

export function parsePossibleLineupsPage(html) {
    const round = html.match(/Alineaciones\s+Probables\s+de\s+LaLiga\s*-\s*Jornada\s+(\d+)/i)?.[1];
    const containerPattern = /<div\b[^>]*class="[^"]*\bpartido-container\b[^"]*"[^>]*>([\s\S]*?)(?=<div\b[^>]*class="[^"]*\bpartido-container\b[^"]*"|$)/gi;
    const fixturePattern = /href="(?:https?:\/\/www\.futbolfantasy\.com)?(\/partidos\/\d+-[^"#]+)"/i;
    const fixtures = [...new Set([...html.matchAll(containerPattern)]
        .map(([, container]) => container.match(fixturePattern)?.[1])
        .filter(Boolean)
        .map(path => new URL(path, POSSIBLE_LINEUPS_URL).href))];

    if (!round || fixtures.length === 0) {
        throw new Error("No se pudieron interpretar la jornada y los partidos de FútbolFantasy.");
    }

    return { round: Number(round), fixtures };
}

export function parseMatchPlayerProbabilities(html) {
    const players = new Map();
    const cardPattern = /<a\b[^>]*\bclass="[^"]*\bcamiseta\b[^"]*"[^>]*>/gi;

    for (const [tag] of html.matchAll(cardPattern)) {
        const href = attribute(tag, "href");
        const probability = attribute(tag, "data-probabilidad")?.match(/^(\d{1,3})%$/);
        let playerSlug = href?.match(/\/jugadores\/([^/]+)\//i)?.[1];
        if (!playerSlug) {
            const modalId = attribute(tag, "data-target")?.match(/^#([\w-]+)$/)?.[1];
            const modalIndex = modalId ? html.indexOf(`id="${modalId}"`) : -1;
            if (modalIndex >= 0) {
                const modalTitle = html.slice(modalIndex, modalIndex + 5000)
                    .match(/<h5\b[^>]*class="[^"]*\bmodal-title\b[^"]*"[^>]*>([\s\S]*?)<\/h5>/i)?.[1];
                if (modalTitle) {
                    playerSlug = normalizePlayerSlug(
                        decodeHtml(modalTitle.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim())
                    );
                }
            }
        }
        if (!playerSlug || !probability) {
            continue;
        }

        const value = Number(probability[1]);
        if (value > 100) {
            continue;
        }
        players.set(playerSlug.toLocaleLowerCase("es"), value);
    }

    return players;
}

export async function fetchPlayingProbabilities(playerNames) {
    const lineupPage = await fetchPage(POSSIBLE_LINEUPS_URL);
    const { round, fixtures } = parsePossibleLineupsPage(lineupPage);
    const fixturePages = [];
    for (let index = 0; index < fixtures.length; index += 2) {
        const batch = await Promise.all(fixtures.slice(index, index + 2).map(async url => ({
            url,
            html: await fetchPage(url)
        })));
        fixturePages.push(...batch);
    }
    const probabilities = new Map();

    for (const { url, html } of fixturePages) {
        for (const [slug, percentage] of parseMatchPlayerProbabilities(html)) {
            if (probabilities.has(slug) && probabilities.get(slug).percentage !== percentage) {
                throw new Error(`FútbolFantasy publicó porcentajes contradictorios para ${slug}.`);
            }
            probabilities.set(slug, { percentage, fixtureUrl: url });
        }
    }

    return {
        round,
        players: playerNames.map(name => ({
            name,
            ...probabilities.get(normalizePlayerSlug(name))
        }))
    };
}

export function buildPlayingProbabilityReport({ round, players }, now = new Date()) {
    if (!Array.isArray(players) || players.length === 0) {
        throw new Error("No hay jugadores configurados para consultar.");
    }

    const lines = [
        "⚽ FUTMONDO · Probabilidad de titularidad",
        `LaLiga · Jornada ${round}`,
        `Consultado: ${now.toLocaleString("es-ES")}`,
        ""
    ];

    for (const player of players) {
        const probability = Number.isInteger(player.percentage)
            ? `${player.percentage}%`
            : "Sin estimación disponible";
        lines.push(`• ${player.name}: ${probability}`);
    }

    lines.push(
        "",
        "Porcentajes estimados por FútbolFantasy para salir de inicio; no garantizan minutos ni participación.",
        `Fuente: ${POSSIBLE_LINEUPS_URL}`
    );

    const report = lines.join("\n");
    if (report.length > 3900) {
        throw new Error("El informe supera el límite de Telegram.");
    }
    return report;
}
