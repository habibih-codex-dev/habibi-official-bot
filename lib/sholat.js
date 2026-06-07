/**
 * Prayer-times helper using the free MyQuran API (source: Kemenag Bimas Islam).
 *   - search city : https://api.myquran.com/v2/sholat/kota/cari/<keyword>
 *   - schedule    : https://api.myquran.com/v2/sholat/jadwal/<id>/<yyyy>/<mm>/<dd>
 * No API key required.
 */
const axios = require('axios');

const BASE = 'https://api.myquran.com/v2/sholat';

const client = axios.create({
  baseURL: BASE,
  timeout: 15_000,
  headers: { 'User-Agent': 'Habibi-Official-Bot' },
});

/** Search a city/regency by keyword -> [{ id, lokasi }] */
async function searchCity(keyword) {
  const { data } = await client.get(`/kota/cari/${encodeURIComponent(keyword)}`);
  if (!data?.status || !Array.isArray(data.data)) return [];
  return data.data; // [{ id, lokasi }]
}

/** Resolve a keyword to the first matching city id, or null */
async function resolveCityId(keyword) {
  const list = await searchCity(keyword);
  return list.length ? { id: list[0].id, lokasi: list[0].lokasi } : null;
}

/** Pad a number to 2 digits */
const p2 = (n) => String(n).padStart(2, '0');

/**
 * Get today's (or a given date's) schedule for a city id.
 * Returns { lokasi, daerah, jadwal: { tanggal, imsak, subuh, terbit, dhuha, dzuhur, ashar, maghrib, isya, date } }
 */
async function getSchedule(cityId, date = new Date()) {
  const y = date.getFullYear();
  const m = p2(date.getMonth() + 1);
  const d = p2(date.getDate());
  const { data } = await client.get(`/jadwal/${cityId}/${y}/${m}/${d}`);
  if (!data?.status) throw new Error(data?.message || 'Failed to fetch prayer schedule');
  return data.data; // { id, lokasi, daerah, koordinat, jadwal: {...} }
}

/** The five obligatory prayers in order, mapped from the API fields */
const PRAYERS = [
  { key: 'subuh', label: 'Subuh', emoji: '🌅' },
  { key: 'dzuhur', label: 'Dzuhur', emoji: '🌞' },
  { key: 'ashar', label: 'Ashar', emoji: '🌤️' },
  { key: 'maghrib', label: 'Maghrib', emoji: '🌇' },
  { key: 'isya', label: 'Isya', emoji: '🌙' },
];

module.exports = { searchCity, resolveCityId, getSchedule, PRAYERS };
