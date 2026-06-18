import {
  Cloud,
  Compass,
  Droplets,
  Eye,
  Gauge,
  HeartPulse,
  LoaderCircle,
  MapPin,
  Moon,
  RefreshCw,
  Star,
  Sunrise,
  Sunset,
  SunMedium,
  Thermometer,
  Umbrella,
  Wind,
} from "lucide-react";
import humidityIcon from "../assets/humidity.png";
import rain from "../assets/rain.png";
import summer from "../assets/summer.png";
import sunWithClouds from "../assets/sun-with-cloud.png";
import windIcon from "../assets/wind.png";
import winter from "../assets/winter.png";

const imageByTone = {
  sunny: summer,
  cloudy: sunWithClouds,
  rainy: rain,
  snowy: winter,
  stormy: rain,
};

const formatDate = (date) =>
  new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date(date));

const formatTime = (date) =>
  date
    ? new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(date))
    : "--";

const valueOrDash = (value, suffix = "") =>
  value === null || value === undefined ? "--" : `${value}${suffix}`;

const aqiClass = (tone) => {
  if (tone === "good") return "bg-emerald-100 text-emerald-800";
  if (tone === "moderate") return "bg-amber-100 text-amber-800";
  if (tone === "warning") return "bg-orange-100 text-orange-800";
  if (tone === "danger") return "bg-rose-100 text-rose-800";
  return "bg-slate-100 text-slate-700";
};

const LoadingCard = () => (
  <article className="rounded-lg border border-white/60 bg-white/40 p-6 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl sm:p-8">
    <div className="flex items-center gap-3 text-sm font-black text-slate-700">
      <LoaderCircle className="h-4 w-4 animate-spin" />
      Loading live weather
    </div>
    <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_18rem]">
      <div>
        <div className="h-10 w-56 animate-pulse rounded-lg bg-white/70" />
        <div className="mt-6 h-28 w-72 animate-pulse rounded-lg bg-white/70" />
      </div>
      <div className="h-56 animate-pulse rounded-lg bg-white/60" />
    </div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="h-24 animate-pulse rounded-lg bg-white/60" />
      ))}
    </div>
  </article>
);

const EmptyCard = ({ error, onRetry }) => (
  <article className="rounded-lg border border-white/60 bg-white/45 p-8 text-center shadow-2xl shadow-slate-900/10 backdrop-blur-2xl">
    <img
      src={sunWithClouds}
      alt=""
      className="mx-auto h-28 w-28 object-contain drop-shadow-xl"
    />
    <h2 className="mt-6 text-2xl font-black text-slate-950">Find your forecast</h2>
    <p className="mx-auto mt-3 max-w-md text-sm font-semibold leading-6 text-slate-600">
      {error || "Search for any location or use GPS to load Climora weather details."}
    </p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-black text-white shadow-lg shadow-slate-950/20 transition hover:-translate-y-0.5"
    >
      <RefreshCw className="h-4 w-4" />
      Load Delhi
    </button>
  </article>
);

const DetailTile = ({ icon, label, value, hint }) => {
  const TileIcon = icon;

  return (
    <div className="group flex min-h-24 items-center gap-3 rounded-lg border border-white/55 bg-white/45 p-4 shadow-lg shadow-slate-900/5 backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white/65">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white/75 text-slate-800 shadow-sm">
        <TileIcon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-black uppercase tracking-wide text-slate-500">
          {label}
        </span>
        <span className="mt-1 block truncate text-lg font-black text-slate-950">
          {value}
        </span>
        {hint ? (
          <span className="mt-0.5 block truncate text-xs font-semibold text-slate-500">
            {hint}
          </span>
        ) : null}
      </span>
    </div>
  );
};

const WeatherCard = ({
  data,
  loading,
  error,
  onRetry,
  isFavorite,
  onToggleFavorite,
}) => {
  if (loading && !data) return <LoadingCard />;
  if (!data) return <EmptyCard error={error} onRetry={onRetry} />;

  const { current, location, guidance } = data;
  const weatherImage = imageByTone[current.tone] ?? sunWithClouds;
  const locationLabel = [location.state, location.country].filter(Boolean).join(", ");
  const dateLabel = formatDate(current.time);
  const timeLabel = formatTime(current.time);
  const aqi = current.aqi;

  return (
    <article className="relative overflow-hidden rounded-lg border border-white/60 bg-white/40 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl sm:p-8">
      <div className="relative grid gap-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-slate-600">
              <MapPin className="h-4 w-4" />
              Current Weather
            </p>
            <h2 className="mt-3 truncate text-4xl font-black leading-none text-slate-950 sm:text-5xl">
              {location.name}
            </h2>
            <p className="mt-2 truncate text-sm font-bold text-slate-600">
              {locationLabel || "Detected location"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-lg border border-white/60 bg-white/55 px-4 py-3 text-sm shadow-lg shadow-slate-900/5 backdrop-blur-xl">
              <p className="font-black text-slate-950">{dateLabel}</p>
              <p className="text-xs font-semibold text-slate-600">{timeLabel}</p>
            </div>
            <button
              type="button"
              onClick={onToggleFavorite}
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-white/60 shadow-lg shadow-slate-900/5 transition hover:-translate-y-0.5 ${
                isFavorite
                  ? "bg-amber-300 text-slate-950"
                  : "bg-white/55 text-slate-700"
              }`}
              aria-label={isFavorite ? "Remove favorite" : "Save favorite"}
              title={isFavorite ? "Remove favorite" : "Save favorite"}
            >
              <Star className={isFavorite ? "h-5 w-5 fill-current" : "h-5 w-5"} />
            </button>
          </div>
        </div>

        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div>
            <div className="flex items-start">
              <span className="text-[6rem] font-black leading-none text-slate-950 sm:text-[8rem]">
                {current.temp}
              </span>
              <span className="mt-3 text-4xl font-black text-slate-900">&deg;C</span>
            </div>
            <p className="text-2xl font-black capitalize text-slate-900">{current.desc}</p>
            <p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-slate-600">
              {guidance.summary}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/60 px-3 py-2 text-xs font-black text-slate-800 shadow-sm">
                <img src={humidityIcon} alt="" className="h-4 w-4" />
                {valueOrDash(current.humidity, "%")} humidity
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/60 px-3 py-2 text-xs font-black text-slate-800 shadow-sm">
                <img src={windIcon} alt="" className="h-4 w-4" />
                {valueOrDash(current.windSpeed, " km/h")} {current.windDirection}
              </span>
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-black shadow-sm ${aqiClass(
                  aqi.tone
                )}`}
              >
                <HeartPulse className="h-4 w-4" />
                AQI {valueOrDash(aqi.value)} {aqi.label}
              </span>
            </div>
          </div>

          <div className="weather-art-shell relative mx-auto grid h-64 w-full max-w-80 place-items-center rounded-lg border border-white/60 bg-white/35 shadow-xl shadow-slate-900/5 backdrop-blur-xl">
            <img
              src={weatherImage}
              alt={current.desc}
              className="relative h-48 w-48 object-contain drop-shadow-2xl"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <DetailTile
            icon={Thermometer}
            label="Temperature"
            value={
              <>
                {valueOrDash(current.temp)}&deg;C
              </>
            }
            hint={current.desc}
          />
          <DetailTile
            icon={Thermometer}
            label="Feels like"
            value={
              <>
                {valueOrDash(current.feelsLike)}&deg;C
              </>
            }
            hint={
              <>
                Dew point {valueOrDash(current.dewPoint)}&deg;C
              </>
            }
          />
          <DetailTile
            icon={Droplets}
            label="Humidity"
            value={valueOrDash(current.humidity, "%")}
            hint="Relative humidity"
          />
          <DetailTile
            icon={Wind}
            label="Wind"
            value={valueOrDash(current.windSpeed, " km/h")}
            hint={`${current.windDirection} gusts ${valueOrDash(
              current.windGusts,
              " km/h"
            )}`}
          />
          <DetailTile
            icon={Compass}
            label="Direction"
            value={current.windDirection}
            hint={`${valueOrDash(current.windDegrees)} degrees`}
          />
          <DetailTile
            icon={Gauge}
            label="Pressure"
            value={valueOrDash(current.pressure, " hPa")}
            hint={`Surface ${valueOrDash(current.surfacePressure, " hPa")}`}
          />
          <DetailTile
            icon={Eye}
            label="Visibility"
            value={valueOrDash(current.visibilityKm, " km")}
            hint="Nearest hourly reading"
          />
          <DetailTile
            icon={Umbrella}
            label="Rain chance"
            value={valueOrDash(current.chanceOfRain, "%")}
            hint={`${valueOrDash(current.precipitation, " mm")} now`}
          />
          <DetailTile
            icon={SunMedium}
            label="UV Index"
            value={valueOrDash(current.uvIndex)}
            hint={current.uvIndex >= 8 ? "High exposure" : "Manageable"}
          />
          <DetailTile
            icon={Cloud}
            label="Cloud cover"
            value={valueOrDash(current.cloudCover, "%")}
            hint={current.tone}
          />
          <DetailTile
            icon={Sunrise}
            label="Sunrise"
            value={formatTime(current.sunrise)}
            hint={`${data.daily[0]?.daylightHours ?? "--"} daylight hrs`}
          />
          <DetailTile
            icon={Sunset}
            label="Sunset"
            value={formatTime(current.sunset)}
            hint={`${data.daily[0]?.sunshineHours ?? "--"} sunshine hrs`}
          />
          <DetailTile
            icon={Moon}
            label="Moon phase"
            value={current.moonPhase?.label ?? "--"}
            hint={current.moonPhase?.value !== undefined ? `${current.moonPhase.value} lunar cycle` : ""}
          />
          <DetailTile
            icon={HeartPulse}
            label="AQI"
            value={valueOrDash(aqi.value)}
            hint={aqi.label}
          />
          <DetailTile
            icon={Droplets}
            label="Air particles"
            value={`${valueOrDash(aqi.pm25)} PM2.5`}
            hint={`${valueOrDash(aqi.pm10)} PM10`}
          />
        </div>
      </div>
    </article>
  );
};

export default WeatherCard;
