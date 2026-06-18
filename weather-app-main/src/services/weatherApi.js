import { popularLocations } from "../data/locations";

const forecastUrl = "https://api.open-meteo.com/v1/forecast";
const geocodingUrl = "https://geocoding-api.open-meteo.com/v1/search";
const airQualityUrl = "https://air-quality-api.open-meteo.com/v1/air-quality";
const archiveUrl = "https://archive-api.open-meteo.com/v1/archive";
const osmSearchUrl = "https://nominatim.openstreetmap.org/search";

const requestCache = new Map();
const cacheTtl = 5 * 60 * 1000;
const previewCacheTtl = 10 * 60 * 1000;

class WeatherApiError extends Error {
  constructor(message, type = "api", cause) {
    super(message);
    this.name = "WeatherApiError";
    this.type = type;
    this.cause = cause;
  }
}

export const weatherCodes = {
  0: { label: "Clear sky", tone: "sunny" },
  1: { label: "Mainly clear", tone: "sunny" },
  2: { label: "Partly cloudy", tone: "cloudy" },
  3: { label: "Overcast", tone: "cloudy" },
  45: { label: "Fog", tone: "cloudy" },
  48: { label: "Rime fog", tone: "cloudy" },
  51: { label: "Light drizzle", tone: "rainy" },
  53: { label: "Drizzle", tone: "rainy" },
  55: { label: "Heavy drizzle", tone: "rainy" },
  56: { label: "Freezing drizzle", tone: "snowy" },
  57: { label: "Freezing drizzle", tone: "snowy" },
  61: { label: "Light rain", tone: "rainy" },
  63: { label: "Rain", tone: "rainy" },
  65: { label: "Heavy rain", tone: "rainy" },
  66: { label: "Freezing rain", tone: "snowy" },
  67: { label: "Freezing rain", tone: "snowy" },
  71: { label: "Light snow", tone: "snowy" },
  73: { label: "Snow", tone: "snowy" },
  75: { label: "Heavy snow", tone: "snowy" },
  77: { label: "Snow grains", tone: "snowy" },
  80: { label: "Rain showers", tone: "rainy" },
  81: { label: "Rain showers", tone: "rainy" },
  82: { label: "Heavy showers", tone: "rainy" },
  85: { label: "Snow showers", tone: "snowy" },
  86: { label: "Snow showers", tone: "snowy" },
  95: { label: "Thunderstorm", tone: "stormy" },
  96: { label: "Thunderstorm", tone: "stormy" },
  99: { label: "Thunderstorm", tone: "stormy" },
};

export const getWeatherInfo = (code) =>
  weatherCodes[code] ?? { label: "Changing weather", tone: "cloudy" };

const toCoordinate = (value) => {
  const coordinate = Number(value);
  return Number.isFinite(coordinate) ? coordinate : null;
};

export const hasValidCoordinates = (location) => {
  const lat = toCoordinate(location?.latitude);
  const lon = toCoordinate(location?.longitude);
  return lat !== null && lon !== null && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
};

export const locationKey = (location = {}) => {
  const lat = toCoordinate(location.latitude);
  const lon = toCoordinate(location.longitude);
  const latPart = lat === null ? "na" : lat.toFixed(3);
  const lonPart = lon === null ? "na" : lon.toFixed(3);
  return `${location.name ?? "location"}-${location.state ?? ""}-${
    location.country ?? ""
  }-${latPart}-${lonPart}`.toLowerCase();
};

const round = (value, digits = 0) => {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  return Math.round(Number(value) * factor) / factor;
};

const toDateParam = (date) => date.toISOString().slice(0, 10);

const getJson = async (url, params, options = {}) => {
  const requestUrl = new URL(url);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      requestUrl.searchParams.set(key, value);
    }
  });

  const cacheKey = requestUrl.toString();
  const ttl = options.ttl ?? cacheTtl;
  const cached = requestCache.get(cacheKey);

  if (cached && Date.now() - cached.time < ttl) {
    return cached.data;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), options.timeout ?? 12000);

  let response;

  try {
    response = await fetch(requestUrl, { signal: controller.signal });
  } catch (error) {
    const isAbort = error?.name === "AbortError";
    const message = isAbort
      ? "Weather service took too long to respond."
      : navigator.onLine === false
        ? "Internet connection appears to be offline."
        : "Weather service is unavailable right now.";
    throw new WeatherApiError(message, isAbort ? "timeout" : "network", error);
  } finally {
    window.clearTimeout(timeout);
  }

  if (!response.ok) {
    const type = response.status === 429 ? "rate-limit" : "api";
    throw new WeatherApiError(
      response.status === 429
        ? "Weather service rate limit reached. Please wait a moment and try again."
        : "Weather service could not complete the request.",
      type
    );
  }

  const data = await response.json();
  requestCache.set(cacheKey, { time: Date.now(), data });
  return data;
};

const mapGeocodeResult = (result) => ({
  id: `geo-${result.id ?? `${result.latitude}-${result.longitude}`}`,
  name: result.name,
  state: result.admin1 || result.admin2 || result.admin3 || "",
  country: result.country || "",
  latitude: toCoordinate(result.latitude),
  longitude: toCoordinate(result.longitude),
  type: result.feature_code?.startsWith("AIRP") ? "airport" : "city",
  population: result.population ?? 0,
});

const osmType = (result) => {
  const display = `${result.class ?? ""} ${result.type ?? ""}`.toLowerCase();

  if (display.includes("airport") || display.includes("aerodrome")) return "airport";
  if (display.includes("railway") || display.includes("station")) return "railway";
  if (display.includes("tourism") || display.includes("monument") || display.includes("attraction")) {
    return "landmark";
  }
  if (display.includes("country")) return "country";
  if (display.includes("state")) return "state";
  if (display.includes("county") || display.includes("district")) return "district";
  if (display.includes("village")) return "village";
  return "city";
};

const mapOsmResult = (result) => {
  const address = result.address ?? {};
  const name =
    result.name ||
    address.city ||
    address.town ||
    address.village ||
    address.hamlet ||
    result.display_name?.split(",")[0] ||
    "Selected place";
  const state =
    address.state ||
    address.region ||
    address.county ||
    address.state_district ||
    address.city_district ||
    "";

  return {
    id: `osm-${result.osm_type ?? "place"}-${result.osm_id ?? `${result.lat}-${result.lon}`}`,
    name,
    state,
    country: address.country || "",
    latitude: toCoordinate(result.lat),
    longitude: toCoordinate(result.lon),
    type: osmType(result),
    population: 0,
  };
};

const mergeLocations = (locations) => {
  const seen = new Set();

  return locations.filter((location) => {
    if (!hasValidCoordinates(location)) return false;
    const key = locationKey(location);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const getStaticLocationMatches = (query, recentSearches = []) => {
  const normalized = query.trim().toLowerCase();
  const source = mergeLocations([...recentSearches, ...popularLocations]);

  if (!normalized) {
    return source.slice(0, 8);
  }

  return source
    .map((location) => {
      const searchable = [
        location.name,
        location.state,
        location.country,
        location.type,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const name = location.name.toLowerCase();
      let score = 0;

      if (name.startsWith(normalized)) score += 5;
      if (searchable.includes(normalized)) score += 2;
      if (location.country.toLowerCase() === "india") score += 0.4;
      if (location.type === "airport" || location.type === "landmark") score += 0.2;

      return { location, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.location.name.localeCompare(b.location.name))
    .map((item) => item.location)
    .slice(0, 8);
};

export const searchLocations = async (query, recentSearches = []) => {
  const trimmed = query.trim();
  const staticMatches = getStaticLocationMatches(trimmed, recentSearches);

  if (!trimmed) {
    return staticMatches;
  }

  const [geoResult, osmResult] = await Promise.allSettled([
    getJson(
      geocodingUrl,
      {
        name: trimmed,
        count: 10,
        language: "en",
        format: "json",
      },
      { ttl: previewCacheTtl }
    ),
    getJson(
      osmSearchUrl,
      {
        q: trimmed,
        format: "jsonv2",
        addressdetails: 1,
        limit: 8,
        "accept-language": "en",
      },
      { ttl: previewCacheTtl }
    ),
  ]);

  const geoMatches =
    geoResult.status === "fulfilled" ? (geoResult.value.results ?? []).map(mapGeocodeResult) : [];
  const osmMatches =
    osmResult.status === "fulfilled" && Array.isArray(osmResult.value)
      ? osmResult.value.map(mapOsmResult)
      : [];

  const matches = mergeLocations([...staticMatches, ...geoMatches, ...osmMatches]);

  return matches
    .map((location) => {
      const name = location.name.toLowerCase();
      const exact = name === trimmed.toLowerCase();
      const starts = name.startsWith(trimmed.toLowerCase());
      return { location, score: (exact ? 10 : 0) + (starts ? 5 : 0) + (location.population ?? 0) / 1000000 };
    })
    .sort((a, b) => b.score - a.score || a.location.name.localeCompare(b.location.name))
    .map((item) => item.location)
    .slice(0, 10);
};

export const fetchLocationPreview = async (location) => {
  if (!hasValidCoordinates(location)) {
    throw new WeatherApiError("Invalid location coordinates.", "invalid-location");
  }

  const data = await getJson(forecastUrl, {
    latitude: location.latitude,
    longitude: location.longitude,
    current: "temperature_2m,weather_code,is_day",
    timezone: "auto",
    forecast_days: 1,
  }, { ttl: previewCacheTtl });

  const info = getWeatherInfo(data.current.weather_code);

  return {
    temp: round(data.current.temperature_2m),
    desc: info.label,
    tone: info.tone,
    isDay: data.current.is_day === 1,
  };
};

export const attachWeatherPreviews = async (locations) => {
  const limited = locations.slice(0, 6);
  const results = await Promise.allSettled(limited.map(fetchLocationPreview));

  return locations.map((location, index) => ({
    ...location,
    preview: results[index]?.status === "fulfilled" ? results[index].value : null,
  }));
};

const findNearestIndex = (times, targetTime) => {
  if (!times?.length) return 0;

  const target = new Date(targetTime).getTime();
  let bestIndex = 0;
  let bestDelta = Number.POSITIVE_INFINITY;

  times.forEach((time, index) => {
    const delta = Math.abs(new Date(time).getTime() - target);
    if (delta < bestDelta) {
      bestDelta = delta;
      bestIndex = index;
    }
  });

  return bestIndex;
};

const compassDirection = (degrees) => {
  if (!Number.isFinite(Number(degrees))) return "Variable";
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(Number(degrees) / 45) % directions.length;
  return directions[index];
};

const getAqiStatus = (value) => {
  if (!Number.isFinite(Number(value))) {
    return { value: null, label: "Unavailable", tone: "neutral" };
  }

  if (value <= 50) return { value: round(value), label: "Good", tone: "good" };
  if (value <= 100) return { value: round(value), label: "Moderate", tone: "moderate" };
  if (value <= 150) {
    return { value: round(value), label: "Sensitive groups", tone: "warning" };
  }
  if (value <= 200) return { value: round(value), label: "Unhealthy", tone: "danger" };
  return { value: round(value), label: "Very unhealthy", tone: "danger" };
};

const moonPhaseForDate = (dateString) => {
  const date = new Date(`${dateString}T00:00:00Z`);
  const synodicMonth = 29.530588853;
  const knownNewMoon = new Date("2000-01-06T18:14:00Z");
  const daysSince = (date.getTime() - knownNewMoon.getTime()) / 86400000;
  const phase = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
  const fraction = phase / synodicMonth;

  if (fraction < 0.03 || fraction > 0.97) return { value: round(fraction, 2), label: "New moon" };
  if (fraction < 0.22) return { value: round(fraction, 2), label: "Waxing crescent" };
  if (fraction < 0.28) return { value: round(fraction, 2), label: "First quarter" };
  if (fraction < 0.47) return { value: round(fraction, 2), label: "Waxing gibbous" };
  if (fraction < 0.53) return { value: round(fraction, 2), label: "Full moon" };
  if (fraction < 0.72) return { value: round(fraction, 2), label: "Waning gibbous" };
  if (fraction < 0.78) return { value: round(fraction, 2), label: "Last quarter" };
  return { value: round(fraction, 2), label: "Waning crescent" };
};

const extractAirQuality = (airQuality, currentTime) => {
  if (!airQuality?.hourly?.time?.length) {
    return getAqiStatus(null);
  }

  const index = findNearestIndex(airQuality.hourly.time, currentTime);

  return {
    ...getAqiStatus(airQuality.hourly.us_aqi?.[index]),
    pm25: round(airQuality.hourly.pm2_5?.[index], 1),
    pm10: round(airQuality.hourly.pm10?.[index], 1),
    co: round(airQuality.hourly.carbon_monoxide?.[index], 1),
    no2: round(airQuality.hourly.nitrogen_dioxide?.[index], 1),
    ozone: round(airQuality.hourly.ozone?.[index], 1),
    so2: round(airQuality.hourly.sulphur_dioxide?.[index], 1),
  };
};

const extractAqiTrend = (airQuality, startTime) => {
  if (!airQuality?.hourly?.time?.length) return [];

  const startIndex = findNearestIndex(airQuality.hourly.time, startTime);

  return airQuality.hourly.time.slice(startIndex, startIndex + 24).map((time, offset) => {
    const index = startIndex + offset;

    return {
      time,
      aqi: round(airQuality.hourly.us_aqi?.[index]),
      pm25: round(airQuality.hourly.pm2_5?.[index], 1),
      pm10: round(airQuality.hourly.pm10?.[index], 1),
    };
  });
};

const extractHourly = (forecast, startIndex) => {
  const { hourly } = forecast;

  return hourly.time.slice(startIndex, startIndex + 24).map((time, offset) => {
    const index = startIndex + offset;
    const info = getWeatherInfo(hourly.weather_code[index]);

    return {
      time,
      temp: round(hourly.temperature_2m[index]),
      feelsLike: round(hourly.apparent_temperature[index]),
      humidity: round(hourly.relative_humidity_2m[index]),
      rainChance: round(hourly.precipitation_probability[index]),
      precipitation: round(hourly.precipitation[index], 1),
      wind: round(hourly.wind_speed_10m[index]),
      windDirection: compassDirection(hourly.wind_direction_10m[index]),
      pressure: round(hourly.pressure_msl[index]),
      cloudCover: round(hourly.cloud_cover[index]),
      visibilityKm: round((hourly.visibility[index] ?? 0) / 1000, 1),
      uvIndex: round(hourly.uv_index[index], 1),
      dewPoint: round(hourly.dew_point_2m[index]),
      desc: info.label,
      tone: info.tone,
      isDay: hourly.is_day[index] === 1,
    };
  });
};

const extractDaily = (forecast) =>
  forecast.daily.time.slice(0, 14).map((date, index) => {
    const info = getWeatherInfo(forecast.daily.weather_code[index]);

    return {
      date,
      desc: info.label,
      tone: info.tone,
      high: round(forecast.daily.temperature_2m_max[index]),
      low: round(forecast.daily.temperature_2m_min[index]),
      feelsHigh: round(forecast.daily.apparent_temperature_max[index]),
      feelsLow: round(forecast.daily.apparent_temperature_min[index]),
      sunrise: forecast.daily.sunrise[index],
      sunset: forecast.daily.sunset[index],
      uvIndex: round(forecast.daily.uv_index_max[index], 1),
      rain: round(forecast.daily.precipitation_sum[index], 1),
      rainChance: round(forecast.daily.precipitation_probability_max[index]),
      wind: round(forecast.daily.wind_speed_10m_max[index]),
      windDirection: compassDirection(forecast.daily.wind_direction_10m_dominant[index]),
      daylightHours: round((forecast.daily.daylight_duration[index] ?? 0) / 3600, 1),
      sunshineHours: round((forecast.daily.sunshine_duration[index] ?? 0) / 3600, 1),
      moonPhase: moonPhaseForDate(date),
    };
  });

const extractHistory = (history) => {
  if (!history?.daily?.time?.length) return [];

  return history.daily.time.map((date, index) => ({
    date,
    high: round(history.daily.temperature_2m_max[index]),
    low: round(history.daily.temperature_2m_min[index]),
    rain: round(history.daily.precipitation_sum[index], 1),
  }));
};

const getMonthlyOverview = (history, daily) => {
  const days = [...history, ...daily.map((day) => ({ ...day, rain: day.rain ?? 0 }))];
  const highs = days.map((day) => day.high).filter(Number.isFinite);
  const lows = days.map((day) => day.low).filter(Number.isFinite);
  const rainDays = days.filter((day) => (day.rain ?? 0) > 1).length;
  const averageHigh = highs.length
    ? round(highs.reduce((total, value) => total + value, 0) / highs.length, 1)
    : null;
  const averageLow = lows.length
    ? round(lows.reduce((total, value) => total + value, 0) / lows.length, 1)
    : null;
  const calmDays = daily.filter((day) => day.rainChance < 40 && day.wind < 28);

  return {
    averageHigh,
    averageLow,
    rainDays,
    observedDays: days.length,
    bestWindow: calmDays.slice(0, 3).map((day) => day.date),
  };
};

const createAlerts = ({ current, daily, hourly, airQuality }) => {
  const alerts = [];
  const today = daily[0];
  const thunderstormSoon = hourly.some((hour) => hour.desc.toLowerCase().includes("thunder"));

  if (current.temp >= 40 || current.feelsLike >= 43) {
    alerts.push({
      type: "Heatwave",
      severity: "High",
      duration: "Next 24 hours",
      message: "Extreme heat is likely. Stay hydrated and avoid harsh afternoon sun.",
      recommendation: "Avoid peak afternoon exposure, drink water often, and check on vulnerable people.",
    });
  }

  if ((today?.rainChance ?? 0) >= 70 || (today?.rain ?? 0) >= 30) {
    alerts.push({
      type: "Heavy rainfall",
      severity: "Moderate",
      duration: "Today",
      message: "Heavy rain risk is elevated. Keep extra travel time for low-lying areas.",
      recommendation: "Avoid flooded roads and keep devices charged before travel.",
    });
  }

  if (current.windSpeed >= 45 || current.windGusts >= 60) {
    alerts.push({
      type: "Strong wind",
      severity: "Moderate",
      duration: "Next 12 hours",
      message: "Gusty wind may affect outdoor plans and exposed routes.",
      recommendation: "Secure loose outdoor items and use caution on elevated roads.",
    });
  }

  if (current.windGusts >= 75 && (today?.rainChance ?? 0) >= 60) {
    alerts.push({
      type: "Cyclone watch",
      severity: "High",
      duration: "Next 24-48 hours",
      message: "Wind and rain signals are elevated. Follow official local advisories.",
      recommendation: "Track official warnings and avoid coastal or flood-prone routes.",
    });
  }

  if (thunderstormSoon) {
    alerts.push({
      type: "Storm",
      severity: "Moderate",
      duration: "Next 24 hours",
      message: "Thunderstorm conditions appear in the next 24 hours.",
      recommendation: "Move indoors if thunder is heard and avoid open fields or exposed rooftops.",
    });
  }

  if (current.uvIndex >= 8) {
    alerts.push({
      type: "UV Index",
      severity: "Moderate",
      duration: "Daytime",
      message: "UV levels are high. Use sunscreen and eye protection outside.",
      recommendation: "Use SPF 30+, sunglasses, and shade during midday hours.",
    });
  }

  if ((airQuality.value ?? 0) > 100) {
    alerts.push({
      type: "Air quality",
      severity: airQuality.value > 150 ? "High" : "Moderate",
      duration: "Current reading",
      message: "Air quality is reduced. Sensitive groups should limit prolonged outdoor activity.",
      recommendation: "Reduce long outdoor workouts and consider a mask if pollution feels irritating.",
    });
  }

  if (!alerts.length) {
    alerts.push({
      type: "All clear",
      severity: "Low",
      duration: "Current forecast",
      message: "No severe heat, storm, rainfall, wind, or AQI alert is detected right now.",
      recommendation: "Normal outdoor activity looks reasonable from available weather signals.",
    });
  }

  return alerts;
};

const createGuidance = ({ current, daily, hourly, airQuality }) => {
  const rainSoon = hourly.slice(0, 8).some((hour) => hour.rainChance >= 55);
  const hot = current.feelsLike >= 34;
  const cool = current.temp <= 16;
  const windy = current.windSpeed >= 30;
  const clearWindow = daily.find((day) => day.rainChance < 35 && day.wind < 28);

  const clothing = hot
    ? "Light cotton layers, sunglasses, and strong hydration."
    : cool
      ? "A light jacket or hoodie will feel comfortable."
      : rainSoon
        ? "Carry an umbrella or quick-dry outer layer."
        : "Breathable everyday clothing should work well.";

  const travel = clearWindow
    ? `Best outdoor window: ${new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(new Date(clearWindow.date))}.`
    : "Keep plans flexible; rain or wind may interrupt outdoor travel.";

  const news = [
    {
      title: rainSoon ? "Rain-ready commute" : "Commute outlook",
      text: rainSoon
        ? "Short bursts of rain are possible in the next few hours."
        : "The next few hours look manageable for normal travel.",
    },
    {
      title: windy ? "Wind impact" : "Outdoor comfort",
      text: windy
        ? "Secure loose items and expect exposed roads to feel gusty."
        : "Wind speeds are not showing a major disruption signal.",
    },
    {
      title: "Health note",
      text:
        (airQuality.value ?? 0) > 100
          ? "AQI is elevated; reduce long outdoor workouts if you are sensitive."
          : "Air quality is within a comfortable range from available data.",
    },
  ];

  return {
    summary: `${current.desc} with ${current.temp}C now, ${daily[0]?.high ?? "--"}C high, and ${
      daily[0]?.rainChance ?? "--"
    }% rain chance today.`,
    clothing,
    travel,
    news,
  };
};

export const fetchWeatherBundle = async (location) => {
  if (!hasValidCoordinates(location)) {
    throw new WeatherApiError("Invalid location coordinates.", "invalid-location");
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const start = new Date();
  start.setDate(start.getDate() - 30);

  const forecastRequest = getJson(forecastUrl, {
    latitude: location.latitude,
    longitude: location.longitude,
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    hourly:
      "temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,rain,weather_code,pressure_msl,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,uv_index,is_day",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,rain_sum,wind_speed_10m_max,wind_direction_10m_dominant,daylight_duration,sunshine_duration",
    timezone: "auto",
    forecast_days: 14,
  });

  const airQualityRequest = getJson(airQualityUrl, {
    latitude: location.latitude,
    longitude: location.longitude,
    hourly: "pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,ozone,sulphur_dioxide,us_aqi",
    timezone: "auto",
    forecast_days: 5,
  });

  const historyRequest = getJson(archiveUrl, {
    latitude: location.latitude,
    longitude: location.longitude,
    start_date: toDateParam(start),
    end_date: toDateParam(yesterday),
    daily: "temperature_2m_max,temperature_2m_min,precipitation_sum",
    timezone: "auto",
  });

  const [forecastResult, airQualityResult, historyResult] = await Promise.allSettled([
    forecastRequest,
    airQualityRequest,
    historyRequest,
  ]);

  if (forecastResult.status === "rejected") {
    throw forecastResult.reason;
  }

  const forecast = forecastResult.value;
  const currentIndex = findNearestIndex(forecast.hourly.time, forecast.current.time);
  const hourly = extractHourly(forecast, currentIndex);
  const daily = extractDaily(forecast);
  const history =
    historyResult.status === "fulfilled" ? extractHistory(historyResult.value) : [];
  const currentInfo = getWeatherInfo(forecast.current.weather_code);
  const airQuality =
    airQualityResult.status === "fulfilled"
      ? extractAirQuality(airQualityResult.value, forecast.current.time)
      : getAqiStatus(null);
  const aqiTrend =
    airQualityResult.status === "fulfilled"
      ? extractAqiTrend(airQualityResult.value, forecast.current.time)
      : [];
  const nearestHour = hourly[0] ?? {};

  const current = {
    time: forecast.current.time,
    temp: round(forecast.current.temperature_2m),
    feelsLike: round(forecast.current.apparent_temperature),
    desc: currentInfo.label,
    tone: currentInfo.tone,
    isDay: forecast.current.is_day === 1,
    humidity: round(forecast.current.relative_humidity_2m),
    windSpeed: round(forecast.current.wind_speed_10m),
    windDirection: compassDirection(forecast.current.wind_direction_10m),
    windDegrees: round(forecast.current.wind_direction_10m),
    windGusts: round(forecast.current.wind_gusts_10m),
    pressure: round(forecast.current.pressure_msl ?? nearestHour.pressure),
    surfacePressure: round(forecast.current.surface_pressure),
    visibilityKm: nearestHour.visibilityKm ?? null,
    uvIndex: nearestHour.uvIndex ?? daily[0]?.uvIndex ?? null,
    sunrise: daily[0]?.sunrise,
    sunset: daily[0]?.sunset,
    chanceOfRain: nearestHour.rainChance ?? daily[0]?.rainChance ?? null,
    dewPoint: nearestHour.dewPoint ?? null,
    cloudCover: round(forecast.current.cloud_cover),
    precipitation: round(forecast.current.precipitation, 1),
    rain: round(forecast.current.rain, 1),
    aqi: airQuality,
    moonPhase: daily[0]?.moonPhase,
  };

  const payload = {
    location,
    current,
    hourly,
    daily,
    history,
    monthly: getMonthlyOverview(history, daily),
    airQuality,
    aqiTrend,
  };

  return {
    ...payload,
    alerts: createAlerts(payload),
    guidance: createGuidance(payload),
  };
};

export const fetchCitySnapshot = async (location) => {
  const weatherRequest = getJson(forecastUrl, {
    latitude: location.latitude,
    longitude: location.longitude,
    current:
      "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,cloud_cover",
    timezone: "auto",
    forecast_days: 1,
  });

  const airQualityRequest = getJson(airQualityUrl, {
    latitude: location.latitude,
    longitude: location.longitude,
    hourly: "pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,ozone,sulphur_dioxide,us_aqi",
    timezone: "auto",
    forecast_days: 1,
  });

  const [weatherResult, airQualityResult] = await Promise.allSettled([
    weatherRequest,
    airQualityRequest,
  ]);

  if (weatherResult.status === "rejected") {
    throw weatherResult.reason;
  }

  const data = weatherResult.value;
  const info = getWeatherInfo(data.current.weather_code);
  const airQuality =
    airQualityResult.status === "fulfilled"
      ? extractAirQuality(airQualityResult.value, data.current.time)
      : getAqiStatus(null);

  return {
    ...location,
    temp: round(data.current.temperature_2m),
    humidity: round(data.current.relative_humidity_2m),
    wind: round(data.current.wind_speed_10m),
    rain: round(data.current.precipitation, 1),
    cloudCover: round(data.current.cloud_cover),
    desc: info.label,
    tone: info.tone,
    aqi: airQuality.value,
    aqiLabel: airQuality.label,
    aqiTone: airQuality.tone,
    pm25: airQuality.pm25,
    pm10: airQuality.pm10,
  };
};

export const normalizeLocation = (location) => ({
  id: location.id ?? locationKey(location),
  name: location.name ?? "Selected location",
  state: location.state ?? "",
  country: location.country ?? "",
  latitude: toCoordinate(location.latitude),
  longitude: toCoordinate(location.longitude),
  type: location.type ?? "city",
  x: location.x,
  y: location.y,
});
