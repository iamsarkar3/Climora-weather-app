import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  HeartPulse,
  History,
  Newspaper,
  Pin,
  Plane,
  ShieldCheck,
  Shirt,
  Star,
  Thermometer,
  Trash2,
  Umbrella,
  Wind,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { locationKey } from "../services/weatherApi";

const formatShortDate = (date) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(date));

const formatHour = (date) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
  }).format(new Date(date));

const Panel = ({ children, className = "" }) => (
  <section
    className={`rounded-lg border border-white/60 bg-white/40 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl ${className}`}
  >
    {children}
  </section>
);

const SectionTitle = ({ icon, eyebrow, title }) => {
  const TitleIcon = icon;

  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-slate-600">
        <TitleIcon className="h-4 w-4" />
        {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-black text-slate-950">{title}</h2>
    </div>
  );
};

const chartTooltipStyle = {
  border: "1px solid rgb(226 232 240 / 0.9)",
  borderRadius: "8px",
  background: "rgb(255 255 255 / 0.94)",
  boxShadow: "0 18px 45px rgb(15 23 42 / 0.14)",
  fontWeight: 800,
};

const ChartToggle = ({ active, children, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-lg border px-3 py-2 text-xs font-black transition hover:-translate-y-0.5 ${
      active
        ? "border-slate-950 bg-slate-950 text-white"
        : "border-white/60 bg-white/55 text-slate-700"
    }`}
  >
    {children}
  </button>
);

const EmptyChart = ({ message }) => (
  <div className="grid h-full place-items-center rounded-lg bg-white/35 p-6 text-center text-sm font-bold text-slate-600">
    {message}
  </div>
);

const ForecastTrendChart = ({ daily, hourly, aqiTrend }) => {
  const [mode, setMode] = useState("temperature");
  const [range, setRange] = useState(10);
  const dailyData = daily.slice(0, range).map((day) => ({
    label: formatShortDate(day.date),
    high: day.high,
    low: day.low,
    rain: day.rain,
    rainChance: day.rainChance,
    wind: day.wind,
  }));
  const humidityData = hourly
    .filter((_, index) => index % 3 === 0)
    .slice(0, 8)
    .map((hour) => ({
      label: formatHour(hour.time),
      humidity: hour.humidity,
      temp: hour.temp,
      rainChance: hour.rainChance,
    }));
  const aqiData = aqiTrend
    .filter((hour) => hour.aqi !== null && hour.aqi !== undefined)
    .filter((_, index) => index % 3 === 0)
    .slice(0, 8)
    .map((hour) => ({
      label: formatHour(hour.time),
      aqi: hour.aqi,
      pm25: hour.pm25,
      pm10: hour.pm10,
    }));

  return (
    <div className="mt-5 rounded-lg border border-white/50 bg-white/35 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <ChartToggle active={mode === "temperature"} onClick={() => setMode("temperature")}>
            Temp
          </ChartToggle>
          <ChartToggle active={mode === "rain"} onClick={() => setMode("rain")}>
            Rain
          </ChartToggle>
          <ChartToggle active={mode === "humidity"} onClick={() => setMode("humidity")}>
            Humidity
          </ChartToggle>
          <ChartToggle active={mode === "wind"} onClick={() => setMode("wind")}>
            Wind
          </ChartToggle>
          <ChartToggle active={mode === "aqi"} onClick={() => setMode("aqi")}>
            AQI
          </ChartToggle>
        </div>
        {mode !== "humidity" && mode !== "aqi" ? (
          <div className="flex gap-2">
            <ChartToggle active={range === 5} onClick={() => setRange(5)}>
              5D
            </ChartToggle>
            <ChartToggle active={range === 10} onClick={() => setRange(10)}>
              10D
            </ChartToggle>
            <ChartToggle active={range === 14} onClick={() => setRange(14)}>
              14D
            </ChartToggle>
          </div>
        ) : null}
      </div>

      <div className="mt-4 h-72">
        {mode === "aqi" && !aqiData.length ? (
          <EmptyChart message="AQI trend data is not available for this location right now." />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {mode === "temperature" ? (
            <LineChart data={dailyData} margin={{ top: 14, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgb(148 163 184 / 0.24)" strokeDasharray="4 4" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 800 }} />
              <YAxis tick={{ fontSize: 11, fontWeight: 800 }} unit="C" />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend />
              <Line
                type="monotone"
                dataKey="high"
                name="High"
                stroke="#f97316"
                strokeWidth={4}
                dot={{ r: 4 }}
                activeDot={{ r: 7 }}
                animationDuration={800}
              />
              <Line
                type="monotone"
                dataKey="low"
                name="Low"
                stroke="#0284c7"
                strokeWidth={4}
                dot={{ r: 4 }}
                activeDot={{ r: 7 }}
                animationDuration={800}
              />
            </LineChart>
            ) : mode === "rain" ? (
            <BarChart data={dailyData} margin={{ top: 14, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgb(148 163 184 / 0.24)" strokeDasharray="4 4" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 800 }} />
              <YAxis tick={{ fontSize: 11, fontWeight: 800 }} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend />
              <Bar
                dataKey="rain"
                name="Rain mm"
                fill="#0ea5e9"
                radius={[8, 8, 0, 0]}
                animationDuration={800}
              />
              <Bar
                dataKey="rainChance"
                name="Rain chance %"
                fill="#14b8a6"
                radius={[8, 8, 0, 0]}
                animationDuration={800}
              />
            </BarChart>
            ) : mode === "wind" ? (
            <LineChart data={dailyData} margin={{ top: 14, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgb(148 163 184 / 0.24)" strokeDasharray="4 4" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 800 }} />
              <YAxis tick={{ fontSize: 11, fontWeight: 800 }} unit=" km/h" />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend />
              <Line
                type="monotone"
                dataKey="wind"
                name="Max wind"
                stroke="#7c3aed"
                strokeWidth={4}
                dot={{ r: 4 }}
                activeDot={{ r: 7 }}
                animationDuration={800}
              />
            </LineChart>
            ) : mode === "aqi" ? (
            <AreaChart data={aqiData} margin={{ top: 14, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgb(148 163 184 / 0.24)" strokeDasharray="4 4" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 800 }} />
              <YAxis tick={{ fontSize: 11, fontWeight: 800 }} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend />
              <Area
                type="monotone"
                dataKey="aqi"
                name="AQI"
                stroke="#be123c"
                fill="#fb7185"
                fillOpacity={0.22}
                strokeWidth={4}
                animationDuration={800}
              />
              <Line
                type="monotone"
                dataKey="pm25"
                name="PM2.5"
                stroke="#f97316"
                strokeWidth={3}
                dot={false}
              />
            </AreaChart>
            ) : (
            <AreaChart data={humidityData} margin={{ top: 14, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgb(148 163 184 / 0.24)" strokeDasharray="4 4" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 800 }} />
              <YAxis tick={{ fontSize: 11, fontWeight: 800 }} domain={[0, 100]} unit="%" />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend />
              <Area
                type="monotone"
                dataKey="humidity"
                name="Humidity"
                stroke="#0f766e"
                fill="#14b8a6"
                fillOpacity={0.28}
                strokeWidth={4}
                animationDuration={800}
              />
              <Line
                type="monotone"
                dataKey="rainChance"
                name="Rain chance"
                stroke="#0284c7"
                strokeWidth={3}
                dot={false}
              />
            </AreaChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

const RainHumidityBars = ({ hourly }) => {
  const sample = hourly.filter((_, index) => index % 3 === 0).slice(0, 8);

  const data = sample.map((hour) => ({
    label: formatHour(hour.time),
    rainChance: hour.rainChance,
    humidity: hour.humidity,
  }));

  return (
    <div className="mt-5 h-72 rounded-lg border border-white/50 bg-white/35 p-3">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 14, right: 10, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgb(148 163 184 / 0.24)" strokeDasharray="4 4" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 800 }} />
          <YAxis tick={{ fontSize: 11, fontWeight: 800 }} domain={[0, 100]} unit="%" />
          <Tooltip contentStyle={chartTooltipStyle} />
          <Legend />
          <Area
            type="monotone"
            dataKey="rainChance"
            name="Rain chance"
            stroke="#0284c7"
            fill="#0ea5e9"
            fillOpacity={0.24}
            strokeWidth={3}
            animationDuration={800}
          />
          <Area
            type="monotone"
            dataKey="humidity"
            name="Humidity"
            stroke="#0f766e"
            fill="#14b8a6"
            fillOpacity={0.24}
            strokeWidth={3}
            animationDuration={800}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

const aqiBadgeClass = (tone) => {
  if (tone === "good") return "bg-emerald-100 text-emerald-800";
  if (tone === "moderate") return "bg-yellow-100 text-yellow-800";
  if (tone === "warning") return "bg-orange-100 text-orange-800";
  if (tone === "danger") return "bg-rose-100 text-rose-800";
  return "bg-slate-100 text-slate-700";
};

const aqiHealthText = (aqi) => {
  if (!aqi?.value) return "Air quality readings are unavailable for this location right now.";
  if (aqi.value <= 50) return "Safe for normal outdoor activity.";
  if (aqi.value <= 100) return "Acceptable air quality; very sensitive people should watch symptoms.";
  if (aqi.value <= 150) return "Sensitive groups should reduce prolonged outdoor exertion.";
  if (aqi.value <= 200) return "Limit outdoor activity and avoid heavy exercise near traffic.";
  return "Air pollution alert: stay indoors where possible and follow local health guidance.";
};

const PollutantTile = ({ label, value, unit = "ug/m3" }) => (
  <div className="rounded-lg border border-white/55 bg-white/45 p-4">
    <p className="text-xs font-black uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-2 text-2xl font-black text-slate-950">
      {value ?? "--"}
      <span className="ml-1 text-xs font-black text-slate-500">{value === null || value === undefined ? "" : unit}</span>
    </p>
  </div>
);

const mergeComparisonRows = (items) => {
  const seen = new Set();

  return items.filter((item) => {
    if (!item) return false;
    const key = locationKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const WeatherInsights = ({
  data,
  cityWeather,
  favoriteWeather,
  favorites,
  pinnedFavoriteKey,
  onPinFavorite,
  onRemoveFavorite,
  onSelectLocation,
}) => {
  const [historyRange, setHistoryRange] = useState(14);
  if (!data) return null;

  const favoriteSnapshots = new Map(favoriteWeather.map((location) => [locationKey(location), location]));
  const pinnedFavorite = favorites.find((location) => locationKey(location) === pinnedFavoriteKey);
  const favoriteRows = favorites.map((location) => favoriteSnapshots.get(locationKey(location)) ?? location);
  const comparison = mergeComparisonRows([
    {
      ...data.location,
      temp: data.current.temp,
      aqi: data.current.aqi?.value,
      aqiLabel: data.current.aqi?.label,
      humidity: data.current.humidity,
      wind: data.current.windSpeed,
      rain: data.current.precipitation,
      visibilityKm: data.current.visibilityKm,
    },
    pinnedFavorite ? favoriteSnapshots.get(locationKey(pinnedFavorite)) ?? pinnedFavorite : null,
    ...favoriteRows,
    ...cityWeather.filter((city) => city.name !== data.location.name),
  ]).slice(0, 5);

  const rainHistoryMax = Math.max(1, ...data.history.map((day) => day.rain ?? 0));
  const visibleHistory = data.history.slice(-historyRange);

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <Panel className="xl:col-span-4">
        <SectionTitle icon={AlertTriangle} eyebrow="Weather Alerts" title="Risk Monitor" />
        <div className="mt-5 space-y-3">
          {data.alerts.map((alert) => (
            <article
              key={`${alert.type}-${alert.severity}`}
              className="rounded-lg border border-white/55 bg-white/45 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-black text-slate-950">{alert.type}</p>
                <span
                  className={`rounded-full px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wide ${
                    alert.severity === "High"
                      ? "bg-rose-100 text-rose-700"
                      : alert.severity === "Moderate"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {alert.severity}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                {alert.message}
              </p>
              <div className="mt-3 rounded-lg bg-white/45 p-3 text-xs font-bold leading-5 text-slate-600">
                <p>Duration: {alert.duration}</p>
                <p>{alert.recommendation}</p>
              </div>
            </article>
          ))}
        </div>
      </Panel>

      <Panel className="xl:col-span-4">
        <SectionTitle icon={Umbrella} eyebrow="Recommendations" title="Travel Weather" />
        <div className="mt-5 grid gap-3">
          <div className="rounded-lg border border-white/55 bg-white/45 p-4">
            <p className="flex items-center gap-2 text-sm font-black text-slate-950">
              <Plane className="h-4 w-4" />
              Travel
            </p>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
              {data.guidance.travel}
            </p>
          </div>
          <div className="rounded-lg border border-white/55 bg-white/45 p-4">
            <p className="flex items-center gap-2 text-sm font-black text-slate-950">
              <Shirt className="h-4 w-4" />
              Clothing
            </p>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
              {data.guidance.clothing}
            </p>
          </div>
        </div>
      </Panel>

      <Panel className="xl:col-span-4">
        <SectionTitle icon={CalendarDays} eyebrow="Monthly Climate" title="Overview" />
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-white/55 bg-white/45 p-4">
            <p className="text-xs font-black uppercase tracking-wide text-slate-500">
              Avg high
            </p>
            <p className="mt-2 text-2xl font-black text-slate-950">
              {data.monthly.averageHigh ?? "--"}&deg;
            </p>
          </div>
          <div className="rounded-lg border border-white/55 bg-white/45 p-4">
            <p className="text-xs font-black uppercase tracking-wide text-slate-500">
              Avg low
            </p>
            <p className="mt-2 text-2xl font-black text-slate-950">
              {data.monthly.averageLow ?? "--"}&deg;
            </p>
          </div>
          <div className="rounded-lg border border-white/55 bg-white/45 p-4">
            <p className="text-xs font-black uppercase tracking-wide text-slate-500">
              Rain days
            </p>
            <p className="mt-2 text-2xl font-black text-slate-950">
              {data.monthly.rainDays}
            </p>
          </div>
          <div className="rounded-lg border border-white/55 bg-white/45 p-4">
            <p className="text-xs font-black uppercase tracking-wide text-slate-500">
              Days used
            </p>
            <p className="mt-2 text-2xl font-black text-slate-950">
              {data.monthly.observedDays}
            </p>
          </div>
        </div>
        <p className="mt-4 rounded-lg bg-white/45 p-3 text-sm font-semibold text-slate-600">
          Best calm windows:{" "}
          {data.monthly.bestWindow.length
            ? data.monthly.bestWindow.map(formatShortDate).join(", ")
            : "No clear low-rain window in the forecast."}
        </p>
      </Panel>

      <Panel className="xl:col-span-12">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle icon={HeartPulse} eyebrow="Air Quality" title="Pollution And Health" />
          <span
            className={`rounded-full px-3 py-2 text-xs font-black uppercase tracking-wide ${aqiBadgeClass(
              data.airQuality.tone
            )}`}
          >
            AQI {data.airQuality.value ?? "--"} {data.airQuality.label}
          </span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <PollutantTile label="PM2.5" value={data.airQuality.pm25} />
          <PollutantTile label="PM10" value={data.airQuality.pm10} />
          <PollutantTile label="CO" value={data.airQuality.co} />
          <PollutantTile label="NO2" value={data.airQuality.no2} />
          <PollutantTile label="O3" value={data.airQuality.ozone} />
          <PollutantTile label="SO2" value={data.airQuality.so2} />
        </div>
        <p className="mt-4 flex items-center gap-2 rounded-lg border border-white/55 bg-white/45 p-4 text-sm font-bold leading-6 text-slate-600">
          <ShieldCheck className="h-5 w-5 shrink-0 text-slate-800" />
          {aqiHealthText(data.airQuality)}
        </p>
      </Panel>

      <Panel className="xl:col-span-7">
        <SectionTitle icon={BarChart3} eyebrow="Interactive Charts" title="Weather Trends" />
        <ForecastTrendChart daily={data.daily} hourly={data.hourly} aqiTrend={data.aqiTrend} />
      </Panel>

      <Panel className="xl:col-span-5">
        <SectionTitle icon={BarChart3} eyebrow="Hourly Graph" title="Rain And Humidity" />
        <RainHumidityBars hourly={data.hourly} />
      </Panel>

      <Panel className="xl:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle icon={History} eyebrow="Historical Weather" title={`Last ${historyRange} Days`} />
          <div className="flex gap-2">
            {[7, 14, 30].map((range) => (
              <ChartToggle
                key={range}
                active={historyRange === range}
                onClick={() => setHistoryRange(range)}
              >
                {range}D
              </ChartToggle>
            ))}
          </div>
        </div>
        <div className="mt-5 space-y-3">
          {visibleHistory.map((day) => (
            <div key={day.date} className="grid grid-cols-[4.8rem_1fr_auto] items-center gap-3">
              <p className="text-xs font-black text-slate-600">{formatShortDate(day.date)}</p>
              <div className="h-3 overflow-hidden rounded-full bg-white/60">
                <div
                  className="h-full rounded-full bg-sky-500"
                  style={{ width: `${Math.max(4, ((day.rain ?? 0) / rainHistoryMax) * 100)}%` }}
                />
              </div>
              <p className="text-xs font-black text-slate-700">
                {day.low}&deg;/{day.high}&deg;
              </p>
            </div>
          ))}
          {!data.history.length ? (
            <p className="rounded-lg bg-white/45 p-4 text-sm font-semibold text-slate-600">
              Historical archive data is not available for this location right now.
            </p>
          ) : null}
        </div>
      </Panel>

      <Panel className="xl:col-span-7">
        <SectionTitle icon={Thermometer} eyebrow="City Comparison" title="Weather Matchup" />
        <div className="mt-5 overflow-x-auto rounded-lg border border-white/55 bg-white/35">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className="bg-white/45 text-xs font-black uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Temp</th>
                <th className="px-4 py-3">AQI</th>
                <th className="px-4 py-3">Humidity</th>
                <th className="px-4 py-3">Wind</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3">Rainfall</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((city) => (
                <tr
                  key={locationKey(city)}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectLocation(city)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") onSelectLocation(city);
                  }}
                  className="cursor-pointer border-t border-white/45 transition hover:bg-white/55"
                >
                  <td className="min-w-48 px-4 py-3">
                    <span className="block truncate font-black text-slate-950">{city.name}</span>
                    <span className="block truncate text-xs font-bold text-slate-600">
                      {[city.state, city.country].filter(Boolean).join(", ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-black text-slate-950">
                    {city.temp ?? "--"}&deg;C
                  </td>
                  <td className="px-4 py-3 font-black text-slate-700">
                    {city.aqi ?? "--"}
                  </td>
                  <td className="px-4 py-3 font-black text-slate-700">
                    {city.humidity ?? "--"}%
                  </td>
                  <td className="px-4 py-3 font-black text-slate-700">
                    <span className="inline-flex items-center gap-1">
                      <Wind className="h-4 w-4" />
                      {city.wind ?? "--"} km/h
                    </span>
                  </td>
                  <td className="px-4 py-3 font-black text-slate-700">
                    {city.visibilityKm ?? "--"} km
                  </td>
                  <td className="px-4 py-3 font-black text-slate-700">
                    {city.rain ?? "--"} mm
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel className="xl:col-span-5">
        <SectionTitle icon={Star} eyebrow="Saved Places" title="Favorites" />
        <div className="mt-5 grid gap-2">
          {favorites.map((location) => (
            <div
              key={locationKey(location)}
              className="flex items-center gap-2 rounded-lg border border-white/60 bg-white/55 p-2 text-xs font-black text-slate-800 shadow-sm"
            >
              <button
                type="button"
                onClick={() => onSelectLocation(location)}
                className="min-w-0 flex-1 truncate rounded-lg px-2 py-2 text-left transition hover:bg-white/70"
              >
                <Star
                  className={`mr-1 inline h-4 w-4 ${
                    locationKey(location) === pinnedFavoriteKey ? "fill-amber-300 text-amber-500" : ""
                  }`}
                />
                {location.name}
              </button>
              <button
                type="button"
                onClick={() => onPinFavorite(locationKey(location))}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/60 text-slate-700 transition hover:bg-white"
                aria-label={`Pin ${location.name}`}
                title={`Pin ${location.name}`}
              >
                <Pin className={locationKey(location) === pinnedFavoriteKey ? "h-4 w-4 fill-current" : "h-4 w-4"} />
              </button>
              <button
                type="button"
                onClick={() => onRemoveFavorite(location)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/60 text-slate-700 transition hover:bg-white"
                aria-label={`Remove ${location.name}`}
                title={`Remove ${location.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {!favorites.length ? (
            <p className="rounded-lg bg-white/45 p-4 text-sm font-semibold text-slate-600">
              Save locations with the star button to compare them quickly.
            </p>
          ) : null}
        </div>
      </Panel>

      <Panel className="xl:col-span-7">
        <SectionTitle icon={Newspaper} eyebrow="Weather News" title="Insights" />
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {data.guidance.news.map((item) => (
            <article key={item.title} className="rounded-lg border border-white/55 bg-white/45 p-4">
              <p className="font-black text-slate-950">{item.title}</p>
              <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                {item.text}
              </p>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
};

export default WeatherInsights;
