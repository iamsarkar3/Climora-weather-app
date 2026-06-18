import { Clock3, CloudRain, Droplets, Wind } from "lucide-react";

const formatHour = (time) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
  }).format(new Date(time));

const toneClass = {
  sunny: "from-amber-200 to-sky-200",
  cloudy: "from-slate-200 to-sky-200",
  rainy: "from-sky-300 to-cyan-500",
  snowy: "from-white to-cyan-100",
  stormy: "from-slate-500 to-indigo-700",
};

const HourlyForecast = ({ hourly, loading }) => {
  if (loading && !hourly.length) {
    return (
      <section className="rounded-lg border border-white/60 bg-white/40 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-white/65" />
        <div className="mt-5 flex gap-3 overflow-hidden">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-44 w-36 shrink-0 animate-pulse rounded-lg bg-white/50" />
          ))}
        </div>
      </section>
    );
  }

  if (!hourly.length) return null;

  return (
    <section className="rounded-lg border border-white/60 bg-white/40 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-slate-600">
            <Clock3 className="h-4 w-4" />
            24-Hour Forecast
          </p>
          <h2 className="mt-2 text-2xl font-black text-slate-950">Hourly Conditions</h2>
        </div>
        <span className="rounded-full bg-white/60 px-3 py-2 text-xs font-black text-slate-700">
          Temp, rain, wind
        </span>
      </div>

      <div className="mt-5 flex gap-3 overflow-x-auto pb-2">
        {hourly.map((hour, index) => (
          <article
            key={hour.time}
            className="min-h-44 w-36 shrink-0 rounded-lg border border-white/55 bg-white/45 p-4 shadow-lg shadow-slate-900/5 backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white/65"
          >
            <div
              className={`grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br ${
                toneClass[hour.tone] ?? toneClass.cloudy
              } text-slate-950 shadow-inner`}
            >
              <CloudRain className="h-5 w-5" />
            </div>
            <p className="mt-4 text-sm font-black text-slate-950">
              {index === 0 ? "Now" : formatHour(hour.time)}
            </p>
            <p className="mt-1 text-3xl font-black text-slate-950">{hour.temp}&deg;</p>
            <p className="mt-1 line-clamp-1 text-xs font-bold capitalize text-slate-600">
              {hour.desc}
            </p>
            <div className="mt-3 space-y-2 text-xs font-black text-slate-700">
              <p className="flex items-center justify-between rounded-lg bg-white/55 px-2 py-1.5">
                <span className="flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5" />
                  Rain
                </span>
                {hour.rainChance ?? "--"}%
              </p>
              <p className="flex items-center justify-between rounded-lg bg-white/55 px-2 py-1.5">
                <span className="flex items-center gap-1">
                  <Wind className="h-3.5 w-3.5" />
                  Wind
                </span>
                {hour.wind ?? "--"}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default HourlyForecast;
