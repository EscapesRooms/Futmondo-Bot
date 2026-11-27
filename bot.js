import { sendTelegramMessage } from "./telegram.js";
import { fetchSocialMarket } from "./futbolfantasy.js";
import { buildDailyReport } from "./report.js";

const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId } = process.env;
const market = await fetchSocialMarket();
const text = await buildDailyReport(market);

await sendTelegramMessage({ token, chatId, text });
console.log(`Informe diario enviado (${market.players.length} jugadores; actualización ${market.updatedAt}).`);
