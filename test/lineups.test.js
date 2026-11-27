import assert from "node:assert/strict";
import { test } from "node:test";
import {
    buildPlayingProbabilityReport,
    normalizePlayerSlug,
    parseMatchPlayerProbabilities,
    parsePossibleLineupsPage
} from "../lineups.js";

test("parses the current round and unique match pages", () => {
    const page = `
        <h1>Alineaciones Probables de LaLiga - Jornada 14</h1>
        <div class="partido-container">
            <a href="/partidos/22557-levante-racing">Levante - Racing</a>
        </div>
        <div class="partido-container">
            <a href="https://www.futbolfantasy.com/partidos/22557-levante-racing">Repeated</a>
        </div>
        <div class="partido-container extra">
            <a href="/partidos/22559-betis-rayo">Betis - Rayo</a>
        </div>
        <div class="jornada jornada2">
            <a href="/partidos/24186-feyenoord-porto">Other competition</a>
        </div>`;

    assert.deepEqual(parsePossibleLineupsPage(page), {
        round: 14,
        fixtures: [
            "https://www.futbolfantasy.com/partidos/22557-levante-racing",
            "https://www.futbolfantasy.com/partidos/22559-betis-rayo"
        ]
    });
});

test("parses player starting probabilities and ignores unrelated lineup cards", () => {
    const page = `
        <a class="camiseta "
            data-probabilidad="80%"
            href="https://www.futbolfantasy.com/jugadores/roger-brugue/laliga-26-27"></a>
        <a class="camiseta" data-probabilidad="50%" data-target="#opcion-jugador-123" href="#"></a>
        <a class="camiseta suplente" data-probabilidad="0%" href="#"></a>
        <a class="camiseta" data-probabilidad="120%"
            href="https://www.futbolfantasy.com/jugadores/other/laliga-26-27"></a>
        <div id="opcion-jugador-123"><h5 class="modal-title">Arnaut Danjuma</h5></div>`;

    assert.deepEqual([...parseMatchPlayerProbabilities(page)], [
        ["roger-brugue", 80],
        ["arnaut-danjuma", 50]
    ]);
});

test("normalizes player names and labels missing source values instead of inventing one", () => {
    assert.equal(normalizePlayerSlug("Roger Brugué"), "roger-brugue");

    const report = buildPlayingProbabilityReport({
        round: 14,
        players: [
            { name: "Roger Brugué", percentage: 80 },
            { name: "Lamine Yamal" }
        ]
    }, new Date("2026-11-27T18:30:00+01:00"));

    assert.match(report, /Roger Brugué: 80%/);
    assert.match(report, /Lamine Yamal: Sin estimación disponible/);
});
