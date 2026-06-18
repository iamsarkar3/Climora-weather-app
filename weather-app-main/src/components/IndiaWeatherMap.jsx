import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { Marker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import {
  Activity,
  Cloud,
  CloudRain,
  Layers3,
  LoaderCircle,
  MapPinned,
  Maximize2,
  Minimize2,
  Radar,
  Thermometer,
  Wind,
} from "lucide-react";
import { indianCities, weatherLayers } from "../data/locations";
import { hasValidCoordinates, locationKey } from "../services/weatherApi";

const mapCenter = [22.9734, 78.6569];

const layerIcons = {
  temperature: Thermometer,
  rainfall: CloudRain,
  wind: Wind,
  clouds: Cloud,
  radar: Radar,
  aqi: Activity,
};

const layerValue = (city, layer) => {
  if (layer === "temperature") return `${city.temp ?? "--"}C`;
  if (layer === "wind") return `${city.wind ?? "--"} km/h`;
  if (layer === "clouds") return `${city.cloudCover ?? "--"}%`;
  if (layer === "aqi") return `AQI ${city.aqi ?? "--"}`;
  return `${city.rain ?? "--"} mm`;
};

const markerTone = (city, layer) => {
  if (layer === "aqi") {
    if ((city.aqi ?? 0) > 200) return "marker-aqi-purple";
    if ((city.aqi ?? 0) > 150) return "marker-aqi-red";
    if ((city.aqi ?? 0) > 100) return "marker-aqi-orange";
    if ((city.aqi ?? 0) > 50) return "marker-aqi-yellow";
    return "marker-aqi-green";
  }

  if (layer === "rainfall" || layer === "radar") {
    if ((city.rain ?? 0) >= 5) return "marker-wet-high";
    if ((city.rain ?? 0) > 0) return "marker-wet";
    return "marker-calm";
  }

  if (layer === "wind") {
    if ((city.wind ?? 0) >= 35) return "marker-windy-high";
    if ((city.wind ?? 0) >= 20) return "marker-windy";
    return "marker-calm";
  }

  if (layer === "clouds") {
    if ((city.cloudCover ?? 0) >= 75) return "marker-cloud-high";
    if ((city.cloudCover ?? 0) >= 40) return "marker-cloud";
    return "marker-calm";
  }

  if ((city.temp ?? 0) >= 38) return "marker-hot-high";
  if ((city.temp ?? 0) >= 32) return "marker-hot";
  if ((city.temp ?? 0) <= 18) return "marker-cool";
  return "marker-good";
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const createWeatherIcon = (city, layer, active) =>
  L.divIcon({
    className: "leaflet-weather-icon",
    html: `
      <div class="weather-map-marker ${markerTone(city, layer)} ${active ? "is-active" : ""}">
        <span class="marker-value">${escapeHtml(layerValue(city, layer))}</span>
        <span class="marker-city">${escapeHtml(city.name)}</span>
      </div>
    `,
    iconAnchor: [42, 36],
    popupAnchor: [0, -32],
  });

const FlyToSelected = ({ selectedLocation }) => {
  const map = useMap();

  useEffect(() => {
    if (hasValidCoordinates(selectedLocation)) {
      map.flyTo([selectedLocation.latitude, selectedLocation.longitude], 6, {
        animate: true,
        duration: 0.8,
      });
      return;
    }

    map.flyTo(mapCenter, 5, {
      animate: true,
      duration: 0.8,
    });
  }, [map, selectedLocation]);

  return null;
};

const ResizeMap = ({ fullscreen }) => {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => window.clearTimeout(timer);
  }, [fullscreen, map]);

  return null;
};

const legendItems = {
  temperature: [
    ["Cool", "marker-cool"],
    ["Comfort", "marker-good"],
    ["Hot", "marker-hot"],
    ["Extreme", "marker-hot-high"],
  ],
  rainfall: [
    ["Dry", "marker-calm"],
    ["Rain", "marker-wet"],
    ["Heavy", "marker-wet-high"],
  ],
  radar: [
    ["Dry", "marker-calm"],
    ["Rain", "marker-wet"],
    ["Heavy", "marker-wet-high"],
  ],
  wind: [
    ["Calm", "marker-calm"],
    ["Breezy", "marker-windy"],
    ["Strong", "marker-windy-high"],
  ],
  clouds: [
    ["Clear", "marker-calm"],
    ["Cloudy", "marker-cloud"],
    ["Overcast", "marker-cloud-high"],
  ],
  aqi: [
    ["Good", "marker-aqi-green"],
    ["Moderate", "marker-aqi-yellow"],
    ["Sensitive", "marker-aqi-orange"],
    ["Unhealthy", "marker-aqi-red"],
    ["Very high", "marker-aqi-purple"],
  ],
};

const IndiaWeatherMap = ({
  cityWeather,
  weatherData,
  loading,
  activeLayer,
  onLayerChange,
  onSelectCity,
  selectedLocation,
}) => {
  const [fullscreen, setFullscreen] = useState(false);
  const selectedSnapshot = useMemo(() => {
    if (!weatherData?.current || !hasValidCoordinates(weatherData.location)) return null;

    return {
      ...weatherData.location,
      temp: weatherData.current.temp,
      humidity: weatherData.current.humidity,
      wind: weatherData.current.windSpeed,
      rain: weatherData.current.precipitation,
      cloudCover: weatherData.current.cloudCover,
      desc: weatherData.current.desc,
      tone: weatherData.current.tone,
      aqi: weatherData.current.aqi?.value,
      aqiLabel: weatherData.current.aqi?.label,
      aqiTone: weatherData.current.aqi?.tone,
      pm25: weatherData.current.aqi?.pm25,
      pm10: weatherData.current.aqi?.pm10,
    };
  }, [weatherData]);
  const cities = useMemo(() => {
    const base = cityWeather.length ? cityWeather : indianCities;

    if (!selectedSnapshot) return base;

    const selectedKey = locationKey(selectedSnapshot);
    const withoutSelected = base.filter((city) => locationKey(city) !== selectedKey);
    return [selectedSnapshot, ...withoutSelected];
  }, [cityWeather, selectedSnapshot]);
  const selectedKey = selectedLocation?.name?.toLowerCase();
  const markers = useMemo(
    () =>
      cities.map((city) => ({
        city,
        active: city.name.toLowerCase() === selectedKey,
        icon: createWeatherIcon(city, activeLayer, city.name.toLowerCase() === selectedKey),
      })),
    [activeLayer, cities, selectedKey]
  );

  return (
    <section
      className={`rounded-lg border border-white/60 bg-white/40 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl ${
        fullscreen ? "fixed inset-3 z-[900] overflow-auto bg-slate-100/95" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-slate-600">
            <Layers3 className="h-4 w-4" />
            Interactive Weather Map
          </p>
          <h2 className="mt-2 text-2xl font-black text-slate-950">Worldwide Live Markers</h2>
        </div>
        <div className="flex items-center gap-2">
          {loading ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-white/60 px-3 py-2 text-xs font-black text-slate-700">
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Updating
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setFullscreen((value) => !value)}
            className="grid h-10 w-10 place-items-center rounded-lg border border-white/60 bg-white/55 text-slate-800 shadow-lg shadow-slate-900/5 transition hover:-translate-y-0.5 hover:bg-white"
            aria-label={fullscreen ? "Exit fullscreen map" : "Open fullscreen map"}
            title={fullscreen ? "Exit fullscreen map" : "Open fullscreen map"}
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {weatherLayers.map((layer) => {
          const Icon = layerIcons[layer.id];
          const active = activeLayer === layer.id;

          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => onLayerChange(layer.id)}
              className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-black transition hover:-translate-y-0.5 ${
                active
                  ? "border-slate-950 bg-slate-950 text-white"
                  : "border-white/60 bg-white/50 text-slate-700"
              }`}
            >
              <Icon className="h-4 w-4" />
              {layer.label}
            </button>
          );
        })}
      </div>

      <div
        className={`leaflet-map-shell relative mt-5 overflow-hidden rounded-lg border border-white/60 shadow-inner ${
          fullscreen ? "min-h-[calc(100vh-14rem)]" : "min-h-[30rem]"
        }`}
      >
        <MapContainer
          center={mapCenter}
          zoom={4}
          minZoom={2}
          maxZoom={12}
          scrollWheelZoom
          className={fullscreen ? "h-[calc(100vh-14rem)] w-full" : "h-[30rem] w-full"}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FlyToSelected selectedLocation={selectedLocation} />
          <ResizeMap fullscreen={fullscreen} />

          {markers.map(({ city, icon }) => (
            <Marker
              key={city.id}
              position={[city.latitude, city.longitude]}
              icon={icon}
              title={`${city.name}: ${layerValue(city, activeLayer)}`}
              eventHandlers={{
                click: () => onSelectCity(city),
              }}
            >
              <Popup>
                <div className="min-w-44">
                  <p className="text-sm font-black text-slate-950">{city.name}</p>
                  <p className="text-xs font-semibold text-slate-600">
                    {[city.state, city.country].filter(Boolean).join(", ")}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-bold text-slate-700">
                    <span>Temp {city.temp ?? "--"}C</span>
                    <span>AQI {city.aqi ?? "--"}</span>
                    <span>Rain {city.rain ?? "--"} mm</span>
                    <span>Wind {city.wind ?? "--"} km/h</span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-600">
                    {city.desc ?? "Live weather marker"}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {activeLayer === "radar" ? (
          <div className="radar-layer pointer-events-none absolute inset-0 z-[450]">
            <span className="radar-sweep" />
            <span className="radar-band radar-band-one" />
            <span className="radar-band radar-band-two" />
          </div>
        ) : null}

        <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-[500] flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/60 bg-white/80 p-3 text-xs font-black text-slate-700 shadow-xl backdrop-blur-xl">
          <span className="inline-flex items-center gap-2">
            <MapPinned className="h-4 w-4" />
            {weatherLayers.find((layer) => layer.id === activeLayer)?.label} layer
          </span>
          <span className="flex flex-wrap items-center gap-2">
            {(legendItems[activeLayer] ?? []).map(([label, tone]) => (
              <span key={label} className="inline-flex items-center gap-1">
                <span className={`legend-dot ${tone}`} />
                {label}
              </span>
            ))}
          </span>
          <span>{cities.length} locations tracked</span>
        </div>
      </div>
    </section>
  );
};

export default IndiaWeatherMap;
