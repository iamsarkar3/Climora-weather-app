import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  HeartPulse,
  LocateFixed,
  Moon,
  RefreshCw,
  SunMedium,
  WifiOff,
  Wind,
} from "lucide-react";
import ForecastList from "./components/ForecastList";
import HourlyForecast from "./components/HourlyForecast";
import IndiaWeatherMap from "./components/IndiaWeatherMap";
import SearchBox from "./components/SearchBox";
import WeatherCard from "./components/WeatherCard";
import { mapLocations, popularLocations } from "./data/locations";
import {
  fetchCitySnapshot,
  fetchWeatherBundle,
  hasValidCoordinates,
  locationKey,
  normalizeLocation,
} from "./services/weatherApi";

const WeatherInsights = lazy(() => import("./components/WeatherInsights"));

const defaultLocation =
  popularLocations.find((location) => location.id === "india-delhi") ?? popularLocations[0];
const defaultFavoriteIds = ["india-delhi", "india-mumbai", "india-kolkata", "india-aizawl"];
const defaultFavorites = defaultFavoriteIds
  .map((id) => popularLocations.find((location) => location.id === id))
  .filter(Boolean);

const getWeatherErrorMessage = (error) => {
  if (navigator.onLine === false || error?.type === "network") {
    return "Internet connection appears to be offline. Climora will retry when the network returns.";
  }

  if (error?.type === "rate-limit") {
    return "The weather service is rate-limited for a moment. Please wait and try again.";
  }

  if (error?.type === "invalid-location") {
    return "That location has invalid coordinates. Please choose another result.";
  }

  if (error?.type === "timeout") {
    return "The weather service took too long to respond. Please retry in a moment.";
  }

  return "Climora could not load weather for that location. Please try another place.";
};

const readStoredValue = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const useStoredState = (key, fallback) => {
  const [value, setValue] = useState(() => readStoredValue(key, fallback));

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
};

function App() {
  const [weatherData, setWeatherData] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(defaultLocation);
  const [cityWeather, setCityWeather] = useState([]);
  const [favoriteWeather, setFavoriteWeather] = useState([]);
  const [activeLayer, setActiveLayer] = useState("temperature");
  const [loading, setLoading] = useState(false);
  const [mapLoading, setMapLoading] = useState(false);
  const [error, setError] = useState("");
  const [online, setOnline] = useState(() => navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [theme, setTheme] = useStoredState("climora-theme", "light");
  const [favorites, setFavorites] = useStoredState("climora-favorites", defaultFavorites);
  const [recentSearches, setRecentSearches] = useStoredState("climora-recent", []);
  const [pinnedFavoriteKey, setPinnedFavoriteKey] = useStoredState(
    "climora-pinned-favorite",
    locationKey(defaultLocation)
  );

  const backgroundClass = useMemo(() => {
    const tone = weatherData?.current?.tone ?? "cloudy";
    const isNight = theme === "dark" || weatherData?.current?.isDay === false;

    if (isNight) return "from-slate-950 via-cyan-950 to-zinc-900";

    return {
      sunny: "from-sky-200 via-amber-100 to-emerald-100",
      cloudy: "from-slate-200 via-sky-100 to-teal-100",
      rainy: "from-slate-600 via-sky-700 to-cyan-800",
      snowy: "from-cyan-50 via-white to-sky-100",
      stormy: "from-zinc-900 via-slate-800 to-cyan-950",
    }[tone];
  }, [theme, weatherData]);

  const atmosphereTone = useMemo(() => {
    if (theme === "dark" || weatherData?.current?.isDay === false) return "night";
    return weatherData?.current?.tone ?? "cloudy";
  }, [theme, weatherData]);

  const heroStats = useMemo(
    () => [
      {
        label: "AQI",
        value: weatherData?.current?.aqi?.value ?? "--",
        hint: weatherData?.current?.aqi?.label ?? "Air quality",
        icon: HeartPulse,
      },
      {
        label: "UV",
        value: weatherData?.current?.uvIndex ?? "--",
        hint:
          weatherData?.current?.uvIndex >= 8
            ? "High exposure"
            : "Daily index",
        icon: SunMedium,
      },
      {
        label: "Wind",
        value:
          weatherData?.current?.windSpeed === null ||
          weatherData?.current?.windSpeed === undefined
            ? "--"
            : `${weatherData.current.windSpeed} km/h`,
        hint: weatherData?.current?.windDirection ?? "Wind speed",
        icon: Wind,
      },
    ],
    [weatherData]
  );

  const loadWeather = useCallback(
    async (location) => {
      const normalized = normalizeLocation(location);

      if (!hasValidCoordinates(normalized)) {
        setError("That location has invalid coordinates. Please choose another result.");
        return;
      }

      setSelectedLocation(normalized);
      setLoading(true);
      setError("");

      try {
        const data = await fetchWeatherBundle(normalized);
        setWeatherData(data);
        setRecentSearches((items) => {
          const key = locationKey(normalized);
          const withoutDuplicate = items.filter((item) => locationKey(item) !== key);
          return [normalized, ...withoutDuplicate].slice(0, 10);
        });
      } catch (caughtError) {
        setWeatherData(null);
        setError(getWeatherErrorMessage(caughtError));
      } finally {
        setLoading(false);
      }
    },
    [setRecentSearches]
  );

  const loadMapWeather = useCallback(async () => {
    setMapLoading(true);

    try {
      const results = await Promise.allSettled(mapLocations.map(fetchCitySnapshot));
      const snapshots = results
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

      setCityWeather(snapshots);
    } finally {
      setMapLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(defaultLocation);
  }, [loadWeather]);

  useEffect(() => {
    loadMapWeather();
  }, [loadMapWeather]);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadFavoriteWeather = async () => {
      const targets = favorites.filter(hasValidCoordinates).slice(0, 5);

      if (!targets.length) {
        setFavoriteWeather([]);
        return;
      }

      const results = await Promise.allSettled(targets.map(fetchCitySnapshot));

      if (mounted) {
        setFavoriteWeather(
          results
            .filter((result) => result.status === "fulfilled")
            .map((result) => result.value)
        );
      }
    };

    loadFavoriteWeather();

    return () => {
      mounted = false;
    };
  }, [favorites]);

  const handleUseCurrentLocation = useCallback((options = {}) => {
    const silent = Boolean(options.silent);

    if (!navigator.geolocation) {
      if (!silent) setError("GPS is not available in this browser.");
      return;
    }

    setLoading(true);
    if (!silent) setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        loadWeather({
          id: "gps-current-location",
          name: "Current Location",
          state: "GPS detected",
          country: "",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          type: "gps",
        });
      },
      () => {
        setLoading(false);
        if (!silent) {
          setError("Location access was blocked or timed out. Search a city instead.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  }, [loadWeather]);

  useEffect(() => {
    const storageKey = "climora-location-auto-detected";

    if (window.localStorage.getItem(storageKey) === "true") return;
    if (!navigator.geolocation) return;

    window.localStorage.setItem(storageKey, "true");

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((permission) => {
          if (permission.state !== "denied") {
            handleUseCurrentLocation({ silent: true });
          }
        })
        .catch(() => handleUseCurrentLocation({ silent: true }));
      return;
    }

    handleUseCurrentLocation({ silent: true });
  }, [handleUseCurrentLocation]);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;

    installPrompt.prompt();

    try {
      await installPrompt.userChoice;
    } finally {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const selectedKey = selectedLocation ? locationKey(selectedLocation) : "";
  const isFavorite = favorites.some((location) => locationKey(location) === selectedKey);

  const toggleFavorite = useCallback(() => {
    if (!selectedLocation) return;

    setFavorites((items) => {
      const exists = items.some((location) => locationKey(location) === selectedKey);

      if (exists) {
        return items.filter((location) => locationKey(location) !== selectedKey);
      }

      return [normalizeLocation(selectedLocation), ...items].slice(0, 10);
    });
  }, [selectedKey, selectedLocation, setFavorites]);

  const removeFavorite = useCallback(
    (location) => {
      const key = locationKey(location);
      setFavorites((items) => items.filter((item) => locationKey(item) !== key));
      if (pinnedFavoriteKey === key) {
        setPinnedFavoriteKey("");
      }
    },
    [pinnedFavoriteKey, setFavorites, setPinnedFavoriteKey]
  );

  return (
    <main
      className={`app-shell ${
        theme === "dark" ? "dark-mode" : ""
      } min-h-screen overflow-hidden bg-gradient-to-br ${backgroundClass} px-4 py-5 text-slate-950 transition-colors duration-700 sm:px-6 lg:px-10`}
    >
      <div className="pointer-events-none fixed inset-0 app-atmosphere" />
      <div
        className={`pointer-events-none fixed inset-0 weather-effects weather-effects-${atmosphereTone}`}
        aria-hidden="true"
      />

      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-5">
        <header className="sticky top-3 z-50 grid gap-4 rounded-lg border border-white/50 bg-white/25 p-4 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl lg:static lg:grid-cols-[minmax(12rem,1fr)_minmax(20rem,42rem)_auto] lg:items-center xl:grid-cols-[minmax(12rem,0.75fr)_minmax(20rem,40rem)_minmax(17rem,0.7fr)_auto]">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-slate-600">
              Live Weather OS
            </p>
            <h1 className="mt-2 text-3xl font-black leading-none text-slate-950 sm:text-4xl">
              <span aria-hidden="true">🌤️</span> Climora
            </h1>
            <p className="mt-2 text-sm font-bold leading-5 text-slate-600">
              Smart Weather Intelligence for Every Journey
            </p>
          </div>

          <SearchBox
            onSelectLocation={loadWeather}
            onUseCurrentLocation={handleUseCurrentLocation}
            onClearRecent={() => setRecentSearches([])}
            loading={loading}
            selectedLocation={selectedLocation}
            recentSearches={recentSearches}
          />

          <div className="grid grid-cols-3 gap-2 lg:col-span-3 xl:col-span-1">
            {heroStats.map((stat) => {
              const StatIcon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="min-h-16 rounded-lg border border-white/60 bg-white/45 px-3 py-2 shadow-lg shadow-slate-900/5 backdrop-blur-xl"
                >
                  <p className="flex items-center gap-1.5 text-[0.65rem] font-black uppercase tracking-wide text-slate-500">
                    <StatIcon className="h-3.5 w-3.5" />
                    {stat.label}
                  </p>
                  <p className="mt-1 truncate text-lg font-black text-slate-950">
                    {stat.value}
                  </p>
                  <p className="truncate text-[0.68rem] font-bold text-slate-600">
                    {stat.hint}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 lg:justify-end">
            {installPrompt ? (
              <button
                type="button"
                onClick={handleInstallApp}
                className="grid h-11 w-11 place-items-center rounded-lg border border-white/60 bg-white/50 text-slate-800 shadow-lg shadow-slate-900/5 transition hover:-translate-y-0.5 hover:bg-white"
                aria-label="Install Climora"
                title="Install Climora"
              >
                <Download className="h-5 w-5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="grid h-11 w-11 place-items-center rounded-lg border border-white/60 bg-white/50 text-slate-800 shadow-lg shadow-slate-900/5 transition hover:-translate-y-0.5 hover:bg-white"
              aria-label="Use current location"
              title="Use current location"
            >
              <LocateFixed className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => loadWeather(selectedLocation)}
              disabled={loading}
              className="grid h-11 w-11 place-items-center rounded-lg border border-white/60 bg-white/50 text-slate-800 shadow-lg shadow-slate-900/5 transition hover:-translate-y-0.5 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              aria-label="Refresh weather"
              title="Refresh weather"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
              className="grid h-11 w-11 place-items-center rounded-lg border border-white/60 bg-slate-950 text-white shadow-lg shadow-slate-950/20 transition hover:-translate-y-0.5"
              aria-label="Toggle dark mode"
              title="Toggle dark mode"
            >
              {theme === "dark" ? (
                <SunMedium className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>
          </div>
        </header>

        {!online ? (
          <div className="rounded-lg border border-rose-200 bg-rose-100/85 px-4 py-3 text-sm font-black text-rose-900 shadow-lg">
            <span className="inline-flex items-center gap-2">
              <WifiOff className="h-4 w-4" />
              You are offline. Saved UI shell remains available, but live weather needs internet.
            </span>
          </div>
        ) : null}

        {error && weatherData ? (
          <div className="rounded-lg border border-amber-200 bg-amber-100/80 px-4 py-3 text-sm font-black text-amber-900 shadow-lg">
            {error}
          </div>
        ) : null}

        <section className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(28rem,0.9fr)]">
          <WeatherCard
            data={weatherData}
            loading={loading}
            error={error}
            onRetry={() => loadWeather(defaultLocation)}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
          />
          <IndiaWeatherMap
            cityWeather={cityWeather}
            weatherData={weatherData}
            loading={mapLoading}
            activeLayer={activeLayer}
            onLayerChange={setActiveLayer}
            onSelectCity={loadWeather}
            selectedLocation={selectedLocation}
          />
        </section>

        <HourlyForecast hourly={weatherData?.hourly ?? []} loading={loading} />
        <ForecastList forecast={weatherData?.daily ?? []} loading={loading} />
        <Suspense
          fallback={
            <section className="rounded-lg border border-white/60 bg-white/40 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl">
              <div className="h-7 w-60 animate-pulse rounded-lg bg-white/65" />
              <div className="mt-5 grid gap-3 md:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="h-40 animate-pulse rounded-lg bg-white/50" />
                ))}
              </div>
            </section>
          }
        >
          <WeatherInsights
            data={weatherData}
            cityWeather={cityWeather}
            favoriteWeather={favoriteWeather}
            favorites={favorites}
            pinnedFavoriteKey={pinnedFavoriteKey}
            onPinFavorite={setPinnedFavoriteKey}
            onRemoveFavorite={removeFavorite}
            onSelectLocation={loadWeather}
          />
        </Suspense>
      </div>
    </main>
  );
}

export default App;
