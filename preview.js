import { fetchSocialMarket } from "./futbolfantasy.js";
import { buildDailyReport } from "./report.js";

const market = await fetchSocialMarket();
console.log(await buildDailyReport(market));
