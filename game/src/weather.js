// The year's weather: one forecast for all 18 days, rolled once from the
// season's seed so the calendar can show every day ahead — the gardener plans
// plantings and waterings against weather they can already see.
import { SEASONS, WEATHER } from './config.js';

/** Seasonal odds: spring is kind, summer is hot and dry, autumn mixes. */
const SEASON_ODDS = {
  spring: ['sun', 'cloud', 'cloud', 'rain', 'sun'],
  summer: ['sun', 'sun', 'sun', 'cloud', 'rain'],
  autumn: ['cloud', 'sun', 'cloud', 'rain', 'cloud'],
};

/** A flat list of weather ids, one per day of the year, in day order. */
export function buildForecast(random) {
  const days = [];
  for (const season of SEASONS) {
    const odds = SEASON_ODDS[season.id];
    for (let day = 0; day < season.days; day += 1) days.push(random.pick(odds));
  }
  return days;
}

/** The weather record for a forecast id. */
export function weatherOf(id) {
  return WEATHER[id];
}
