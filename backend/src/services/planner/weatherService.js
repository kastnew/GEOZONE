import { logger } from '../../utils/logger.js';

const CITY_COORDINATES = {
  'da nang': { lat: 16.0544, lng: 108.2022 },
  'đà nẵng': { lat: 16.0544, lng: 108.2022 },
  'ha noi': { lat: 21.0285, lng: 105.8542 },
  'hà nội': { lat: 21.0285, lng: 105.8542 },
  'ho chi minh': { lat: 10.8231, lng: 106.6297 },
  'hồ chí minh': { lat: 10.8231, lng: 106.6297 },
  'hoi an': { lat: 15.8801, lng: 108.3380 },
  'hội an': { lat: 15.8801, lng: 108.3380 },
  'hue': { lat: 16.4637, lng: 107.5909 },
  'huế': { lat: 16.4637, lng: 107.5909 },
  'nha trang': { lat: 12.2388, lng: 109.1967 },
  'da lat': { lat: 11.9404, lng: 108.4583 },
  'đà lạt': { lat: 11.9404, lng: 108.4583 },
  'phu quoc': { lat: 10.2899, lng: 103.9840 },
  'phú quốc': { lat: 10.2899, lng: 103.9840 },
  'ha long': { lat: 20.9500, lng: 107.0700 },
  'hạ long': { lat: 20.9500, lng: 107.0700 },
  'ninh binh': { lat: 20.2506, lng: 105.9745 },
  'ninh bình': { lat: 20.2506, lng: 105.9745 }
};

function formatDateYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYMD(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function addDaysToDate(dateObj, offset) {
  const copy = new Date(dateObj.getTime());
  copy.setDate(copy.getDate() + offset);
  return copy;
}

function buildDateList(days, startDateStr, endDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const parsedStart = parseYMD(startDateStr) || today;
  const parsedEnd = parseYMD(endDateStr);

  let totalDays = Math.max(1, Math.min(Number(days) || 2, 14));
  if (parsedStart && parsedEnd && parsedEnd >= parsedStart) {
    const diff = Math.round((parsedEnd - parsedStart) / (1000 * 60 * 60 * 24)) + 1;
    totalDays = Math.max(1, Math.min(diff, 14));
  }

  const dates = [];
  for (let i = 0; i < totalDays; i++) {
    dates.push(formatDateYMD(addDaysToDate(parsedStart, i)));
  }
  return dates;
}

/**
 * Chuyển mã WMO weather_code từ Open-Meteo sang trạng thái đơn giản cho Planner
 * @param {number} code
 * @returns {'SUNNY' | 'CLOUDY' | 'RAINY'}
 */
function mapWmoCodeToCondition(code) {
  if (code === 0 || code === 1) return 'SUNNY';
  if (code === 2 || code === 3 || code === 45 || code === 48) return 'CLOUDY';
  return 'RAINY';
}

function buildAdvice(condition, isHistorical = false) {
  const prefix = isHistorical ? '(Tham khảo cùng kỳ năm trước) ' : '';
  if (condition === 'RAINY') {
    return `${prefix}Dự báo có mưa, ưu tiên các điểm tham quan trong nhà, bảo tàng hoặc ẩm thực.`;
  }
  if (condition === 'SUNNY') {
    return `${prefix}Thời tiết nắng đẹp, rất thích hợp cho các hoạt động ngoài trời và biển đảo.`;
  }
  return `${prefix}Thời tiết mát mẻ dễ chịu, phù hợp cho cả tham quan ngoài trời lẫn trong nhà.`;
}

function buildFallbackForecast(dateList) {
  return dateList.map((dateStr, i) => ({
    dayNumber: i + 1,
    date: dateStr,
    condition: 'CLOUDY',
    tempMax: 28,
    rainProb: 20,
    advice: buildAdvice('CLOUDY'),
    isFallback: true
  }));
}

/**
 * Lấy dự báo thời tiết đúng theo khoảng ngày (startDate -> endDate) từ Open-Meteo.
 * - Trong khoảng [-90 ngày .. +15 ngày] tính từ hôm nay: gọi trực tiếp Forecast API theo start_date & end_date.
 * - Nếu ngày đi xa hơn 15 ngày tới: tự động tham khảo dữ liệu khí hậu cùng kỳ năm trước từ Open-Meteo Archive API.
 * - Có timeout 2 giây và fallback an toàn khi mất mạng.
 *
 * @param {string} city
 * @param {number} days
 * @param {string} [startDate] - "YYYY-MM-DD"
 * @param {string} [endDate] - "YYYY-MM-DD"
 */
export async function getWeatherForecast(city = 'Da Nang', days = 2, startDate = null, endDate = null) {
  const dateList = buildDateList(days, startDate, endDate);
  const reqStart = dateList[0];
  const reqEnd = dateList[dateList.length - 1];

  const normalizedCity = String(city || 'Da Nang').trim().toLowerCase();
  const coords = CITY_COORDINATES[normalizedCity] || CITY_COORDINATES['da nang'];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maxForecastDate = addDaysToDate(today, 15);
  const endDt = parseYMD(reqEnd) || today;

  // Nếu ngày kết thúc nằm xa hơn 15 ngày tới -> lấy thời tiết tham khảo cùng kỳ 1 năm trước từ Archive API
  const useArchive = endDt > maxForecastDate;
  let queryStart = reqStart;
  let queryEnd = reqEnd;
  let apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&daily=weather_code,temperature_2m_max,precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&start_date=${queryStart}&end_date=${queryEnd}`;

  if (useArchive) {
    const startDt = parseYMD(reqStart) || today;
    const prevStart = new Date(startDt.getFullYear() - 1, startDt.getMonth(), startDt.getDate());
    const prevEnd = new Date(endDt.getFullYear() - 1, endDt.getMonth(), endDt.getDate());
    queryStart = formatDateYMD(prevStart);
    queryEnd = formatDateYMD(prevEnd);
    apiUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${coords.lat}&longitude=${coords.lng}&daily=weather_code,temperature_2m_max&timezone=Asia%2FHo_Chi_Minh&start_date=${queryStart}&end_date=${queryEnd}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(apiUrl, { signal: controller.signal });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const data = await response.json();
    const codes = data?.daily?.weather_code || [];
    const temps = data?.daily?.temperature_2m_max || [];
    const probs = data?.daily?.precipitation_probability_max || [];

    if (!Array.isArray(codes) || codes.length === 0) {
      return buildFallbackForecast(dateList);
    }

    const forecast = dateList.map((dateStr, i) => {
      const idx = Math.min(i, codes.length - 1);
      const condition = mapWmoCodeToCondition(Number(codes[idx]));
      const rainProb = probs[idx] !== undefined ? Number(probs[idx]) : (condition === 'RAINY' ? 80 : 15);
      return {
        dayNumber: i + 1,
        date: dateStr,
        condition,
        tempMax: Number(temps[idx] ?? 28),
        rainProb,
        advice: buildAdvice(condition, useArchive),
        isHistoricalEstimate: useArchive,
        isFallback: false
      };
    });

    logger.info(`[WeatherService] Thời tiết ${city} (${reqStart} -> ${reqEnd}): ${forecast.map(f => `${f.date}:${f.condition}`).join(', ')}`);
    return forecast;
  } catch (error) {
    clearTimeout(timer);
    logger.warn(`[WeatherService] Không thể lấy dự báo thời tiết (${error.message}), sử dụng fallback mặc định.`);
    return buildFallbackForecast(dateList);
  }
}
