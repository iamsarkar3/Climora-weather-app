import { CalendarDays, Droplets, SunMedium, Wind } from "lucide-react";
import rain from "../assets/rain.png";
import summer from "../assets/summer.png";
import sunWithClouds from "../assets/sun-with-cloud.png";
import winter from "../assets/winter.png";

const imageByTone = {
  sunny: summer,
  cloudy: sunWithClouds,
  rainy: rain,
  snowy: winter,
  stormy: rain,
};

const formatDay = (date) =>
  new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(date));

const ForecastSkeleton = () => (
  <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-7">
    {Array.from({ length: 14 }).map((_, index) => (
      <div key={index} className="h-40 animate-pulse rounded-lg bg-white/45" />
    ))}
  </div>
);

const ForecastList = ({ forecast, loading }) => {
  if (loading && !forecast.length) return <ForecastSkeleton />;

  if (!forecast.length) {
    return (
      <p className="mt-5 rounded-lg bg-white/35 p-5 text-sm font-bold text-slate-600">
        Search a location to fill the 14-day forecast.
      </p>
    );
  }

  return (
    <section className="rounded-lg border border-white/60 bg-white/40 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-slate-600">
            <CalendarDays className="h-4 w-4" />
            14-Day Forecast
          </p>
          <h2 className="mt-2 text-2xl font-black text-slate-950">Extended Outlook</h2>
        </div>
        <span className="rounded-full bg-white/60 px-3 py-2 text-xs font-black text-slate-700">
          Open-Meteo daily model
        </span>
      </div>

      <div className="mt-5 flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible xl:grid-cols-7">
        {forecast.map((day, index) => (
          <article
            key={day.date}
            className="min-h-44 min-w-64 rounded-lg border border-white/55 bg-white/45 p-4 shadow-lg shadow-slate-900/5 backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white/65 md:min-w-0"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-black text-slate-950">
                  {index === 0 ? "Today" : formatDay(day.date)}
                </p>
                <p className="mt-1 line-clamp-1 text-xs font-bold capitalize text-slate-600">
                  {day.desc}
                </p>
              </div>
              <img
                src={imageByTone[day.tone] ?? sunWithClouds}
                alt={day.desc}
                className="h-12 w-12 object-contain drop-shadow-lg"
              />
            </div>

            <div className="mt-4 flex items-end gap-1">
              <span className="text-3xl font-black text-slate-950">{day.high}&deg;</span>
              <span className="pb-1 text-base font-black text-slate-500">
                /{day.low}&deg;
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-xs font-black text-slate-700">
              <span className="flex items-center gap-1 rounded-lg bg-white/55 px-2 py-2">
                <Droplets className="h-3.5 w-3.5" />
                {day.rainChance ?? "--"}%
              </span>
              <span className="flex items-center gap-1 rounded-lg bg-white/55 px-2 py-2">
                <Wind className="h-3.5 w-3.5" />
                {day.wind ?? "--"}
              </span>
              <span className="flex items-center gap-1 rounded-lg bg-white/55 px-2 py-2">
                <SunMedium className="h-3.5 w-3.5" />
                {day.uvIndex ?? "--"}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default ForecastList;
