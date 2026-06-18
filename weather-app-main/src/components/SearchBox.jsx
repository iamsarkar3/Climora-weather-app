import { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Cloud,
  CloudRain,
  CloudSun,
  Landmark,
  LoaderCircle,
  MapPin,
  Navigation,
  Plane,
  Search,
  Snowflake,
  SunMedium,
  TrainFront,
  Trash2,
  Zap,
} from "lucide-react";
import {
  attachWeatherPreviews,
  getStaticLocationMatches,
  locationKey,
  searchLocations,
} from "../services/weatherApi";

const WeatherToneIcon = ({ tone }) => {
  const className = "h-4 w-4";

  if (tone === "sunny") return <SunMedium className={className} />;
  if (tone === "rainy") return <CloudRain className={className} />;
  if (tone === "snowy") return <Snowflake className={className} />;
  if (tone === "stormy") return <Zap className={className} />;
  if (tone === "cloudy") return <Cloud className={className} />;
  return <CloudSun className={className} />;
};

const TypeIcon = ({ type }) => {
  const className = "h-4 w-4";

  if (type === "airport") return <Plane className={className} />;
  if (type === "railway") return <TrainFront className={className} />;
  if (type === "landmark") return <Landmark className={className} />;
  if (type === "country") return <Building2 className={className} />;
  return <MapPin className={className} />;
};

const highlightMatch = (text, query) => {
  if (!query.trim()) return text;

  const lowerText = text.toLowerCase();
  const lowerQuery = query.trim().toLowerCase();
  const index = lowerText.indexOf(lowerQuery);

  if (index === -1) return text;

  const before = text.slice(0, index);
  const match = text.slice(index, index + lowerQuery.length);
  const after = text.slice(index + lowerQuery.length);

  return (
    <>
      {before}
      <mark className="rounded bg-amber-200/80 px-0.5 text-slate-950">{match}</mark>
      {after}
    </>
  );
};

const SearchBox = ({
  onSelectLocation,
  onUseCurrentLocation,
  onClearRecent,
  loading,
  selectedLocation,
  recentSearches,
}) => {
  const [query, setQuery] = useState(selectedLocation?.name ?? "");
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searching, setSearching] = useState(false);
  const containerRef = useRef(null);
  const searchId = useRef(0);

  useEffect(() => {
    setQuery(selectedLocation?.name ?? "");
  }, [selectedLocation]);

  const recentKeys = useMemo(
    () => new Set(recentSearches.map((location) => locationKey(location))),
    [recentSearches]
  );

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const id = searchId.current + 1;
    searchId.current = id;
    const trimmed = query.trim();
    const immediate = getStaticLocationMatches(trimmed, recentSearches);

    setSuggestions(immediate);

    const timer = window.setTimeout(async () => {
      if (!mounted || searchId.current !== id) return;

      try {
        setSearching(true);
        const matches = trimmed
          ? await searchLocations(trimmed, recentSearches)
          : immediate;
        const withPreview = await attachWeatherPreviews(matches);

        if (mounted && searchId.current === id) {
          setSuggestions(withPreview);
        }
      } catch {
        if (mounted && searchId.current === id) {
          setSuggestions(immediate);
        }
      } finally {
        if (mounted && searchId.current === id) {
          setSearching(false);
        }
      }
    }, trimmed ? 160 : 40);

    return () => {
      mounted = false;
      window.clearTimeout(timer);
    };
  }, [query, recentSearches]);

  const handleSelect = (location) => {
    setQuery(location.name);
    setOpen(false);
    setActiveIndex(-1);
    onSelectLocation(location);
  };

  const handleUseCurrentLocation = () => {
    setOpen(false);
    setActiveIndex(-1);
    onUseCurrentLocation();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading || searching) return;

    if (activeIndex === 0 && open) {
      handleUseCurrentLocation();
      return;
    }

    if (activeIndex > 0 && suggestions[activeIndex - 1] && open) {
      handleSelect(suggestions[activeIndex - 1]);
      return;
    }

    const trimmed = query.trim();
    if (!trimmed) {
      handleUseCurrentLocation();
      return;
    }

    try {
      setSearching(true);
      const matches = await searchLocations(trimmed, recentSearches);
      if (matches[0]) {
        handleSelect(matches[0]);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleKeyDown = (event) => {
    const optionCount = suggestions.length + 1;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index + 1) % optionCount);
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index <= 0 ? optionCount - 1 : index - 1));
    }

    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <form ref={containerRef} onSubmit={handleSubmit} className="relative w-full max-w-2xl">
      <label htmlFor="climora-search" className="sr-only">
        Search city, state, country, airport, or landmark
      </label>
      <div className="flex h-14 items-center gap-2 rounded-full border border-white/60 bg-white/55 px-3 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl transition focus-within:border-white focus-within:bg-white/70">
        <Search className="ml-2 h-5 w-5 shrink-0 text-slate-600" />
        <input
          id="climora-search"
          type="search"
          placeholder="Search city, state, country, airport..."
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          className="min-w-0 flex-1 bg-transparent px-1 text-sm font-bold text-slate-950 outline-none placeholder:text-slate-500 sm:text-base"
        />
        <button
          type="submit"
          disabled={loading}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-950 text-white shadow-lg shadow-slate-950/20 transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="Search weather"
          title="Search weather"
        >
          {loading || searching ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </button>
      </div>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+0.65rem)] z-40 overflow-hidden rounded-lg border border-white/70 bg-white/85 shadow-2xl shadow-slate-950/20 backdrop-blur-2xl">
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={handleUseCurrentLocation}
            className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
              activeIndex === 0 ? "bg-sky-100" : "hover:bg-white"
            }`}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-950 text-white">
              <Navigation className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black text-slate-950">
                Use My Current Location
              </span>
              <span className="block truncate text-xs font-semibold text-slate-600">
                Detect weather with GPS
              </span>
            </span>
          </button>

          <div className="max-h-96 overflow-y-auto border-t border-slate-200/70">
            <div className="flex items-center justify-between gap-3 px-4 py-2">
              <p className="text-[0.65rem] font-black uppercase tracking-wide text-slate-500">
                {query.trim() ? "Worldwide Matches" : "Popular And Recent"}
              </p>
              {recentSearches.length ? (
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={onClearRecent}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wide text-slate-600 transition hover:bg-slate-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              ) : null}
            </div>

            {suggestions.map((location, index) => {
              const key = locationKey(location);
              const isRecent = recentKeys.has(key);
              const active = activeIndex === index + 1;

              return (
                <button
                  key={key}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSelect(location)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                    active ? "bg-sky-100" : "hover:bg-white"
                  }`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700">
                    <TypeIcon type={location.type} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black text-slate-950">
                      {highlightMatch(location.name, query)}
                    </span>
                    <span className="block truncate text-xs font-semibold text-slate-600">
                      {[location.state, location.country].filter(Boolean).join(", ")}
                    </span>
                  </span>
                  {isRecent ? (
                    <span className="hidden rounded-full bg-slate-100 px-2 py-1 text-[0.65rem] font-black uppercase tracking-wide text-slate-600 sm:inline">
                      Recent
                    </span>
                  ) : null}
                  {location.preview ? (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1.5 text-xs font-black text-slate-900 shadow-sm">
                      <WeatherToneIcon tone={location.preview.tone} />
                      {location.preview.temp}&deg;
                    </span>
                  ) : null}
                </button>
              );
            })}

            {!suggestions.length && searching ? (
              <p className="px-4 py-5 text-sm font-semibold text-slate-600">
                Searching worldwide locations...
              </p>
            ) : null}

            {!suggestions.length && !searching ? (
              <p className="px-4 py-5 text-sm font-semibold text-slate-600">
                No matching location yet. Try a city, village, station, airport, or landmark.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </form>
  );
};

export default SearchBox;
