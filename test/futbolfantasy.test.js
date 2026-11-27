import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSocialMarket } from "../futbolfantasy.js";

const samplePage = `
<small>Última actualización: 27/11/2026 05:42</small>
<table><tbody>
<tr class="elemento_jugador filters_ok d-none clickable"
    data-id="123" data-nombre="lamine yamal" data-posicion="Delantero"
    data-valor="140386970" data-diferencia1="737699" data-diferencia-pct1="0.52">
    <td><span class="d-none d-md-inline">Lamine Yamal</span>
    <div class="player-equipo"><span>Barcelona</span></div></td>
</tr>
</tbody></table>`;

test("parses player values and daily movement from the Social public market page", () => {
    const market = parseSocialMarket(samplePage);

    assert.equal(market.updatedAt, "27/11/2026 05:42");
    assert.deepEqual(market.players[0], {
        id: "123",
        name: "Lamine Yamal",
        team: "Barcelona",
        position: "Delantero",
        value: 140386970,
        dailyChange: 737699,
        dailyChangePercent: 0.52
    });
});

test("fails explicitly if the market page layout changes or contains no valid players", () => {
    assert.throws(() => parseSocialMarket("<html>Sin datos</html>"), /No se pudo interpretar/);
});
