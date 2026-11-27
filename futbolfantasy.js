export const SOCIAL_MARKET_URL = "https://www.futbolfantasy.com/analytics/futmondo/mercado/social";

function decodeHtml(value) {
    return value
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, "\"")
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function textFromHtml(value) {
    return decodeHtml(value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}

function attribute(tag, name) {
    const match = tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"));
    return match?.[1] ?? null;
}

function numericAttribute(tag, name) {
    const value = attribute(tag, name);
    if (value === null || !Number.isFinite(Number(value))) {
        return null;
    }

    return Number(value);
}

export function parseSocialMarket(html) {
    const updatedAt = html.match(/Última actualización:\s*(\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2})/i)?.[1];
    const rows = html.match(/<tr\b(?=[^>]*\bclass="[^"]*\belemento_jugador\b)[^>]*>[\s\S]*?<\/tr>/gi) ?? [];
    const players = rows.map(row => {
        const openingTag = row.match(/^<tr\b[^>]*>/i)?.[0];
        if (!openingTag) {
            return null;
        }

        const id = attribute(openingTag, "data-id");
        const name = textFromHtml(
            row.match(/<span class="d-none d-md-inline">([\s\S]*?)<\/span>/i)?.[1]
                ?? attribute(openingTag, "data-nombre")
                ?? ""
        );
        const team = textFromHtml(
            row.match(/<div class="player-equipo">[\s\S]*?<span>([\s\S]*?)<\/span>/i)?.[1] ?? ""
        );
        const value = numericAttribute(openingTag, "data-valor");
        const dailyChange = numericAttribute(openingTag, "data-diferencia1");
        const dailyChangePercent = numericAttribute(openingTag, "data-diferencia-pct1");

        if (!id || !name || value === null || dailyChange === null || dailyChangePercent === null) {
            return null;
        }

        return {
            id,
            name,
            team,
            position: attribute(openingTag, "data-posicion"),
            value,
            dailyChange,
            dailyChangePercent
        };
    }).filter(Boolean);

    if (!updatedAt || players.length === 0) {
        throw new Error("No se pudo interpretar el mercado Social de FútbolFantasy; puede haber cambiado su página.");
    }

    return { updatedAt, players };
}

export async function fetchSocialMarket() {
    const response = await fetch(SOCIAL_MARKET_URL, {
        headers: { "User-Agent": "FutmondoPersonalBot/1.0 (daily public-market report)" },
        signal: AbortSignal.timeout(20000)
    });

    if (!response.ok) {
        throw new Error(`FútbolFantasy respondió con HTTP ${response.status}.`);
    }

    return parseSocialMarket(await response.text());
}
