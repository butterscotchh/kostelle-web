import React, { useMemo } from 'react';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { Kos, UserCoordinates } from '../types/kostelle';
import { formatRupiah } from '../utils/formatters';
import { formatCoordinates, formatDistanceLabel, getGoogleMapsUrl } from '../utils/location';

interface KosMapViewProps {
  kosList: Kos[];
  selectedKosId?: number;
  userCoordinates?: UserCoordinates;
  onSelectKos?: (kosId: number) => void;
  heightClass?: string;
  showDirectionsLink?: boolean;
}

export const KosMapView: React.FC<KosMapViewProps> = ({
  kosList,
  selectedKosId,
  userCoordinates,
  onSelectKos,
  heightClass = 'h-72',
  showDirectionsLink = true,
}) => {
  const focusedKos = useMemo(
    () => kosList.find((k) => k.id === selectedKosId) || kosList[0],
    [kosList, selectedKosId]
  );

  const plottedPoints = useMemo(() => {
    const allCoords: Array<{ lat: number; lng: number }> = kosList.map((k) => ({
      lat: k.latitude,
      lng: k.longitude,
    }));
    if (userCoordinates) {
      allCoords.push({ lat: userCoordinates.latitude, lng: userCoordinates.longitude });
    }
    if (allCoords.length === 0) {
      return { kosMarkers: [], userMarker: null };
    }

    const lats = allCoords.map((p) => p.lat);
    const lngs = allCoords.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latSpan = Math.max(0.012, maxLat - minLat);
    const lngSpan = Math.max(0.012, maxLng - minLng);

    const project = (lat: number, lng: number) => {
      const x = 14 + ((lng - minLng) / lngSpan) * 72;
      const y = 84 - ((lat - minLat) / latSpan) * 68;
      return {
        leftPct: Math.min(88, Math.max(12, x)),
        topPct: Math.min(84, Math.max(14, y)),
      };
    };

    const kosMarkers = kosList.map((k) => ({
      kos: k,
      ...project(k.latitude, k.longitude),
    }));

    const userMarker = userCoordinates
      ? project(userCoordinates.latitude, userCoordinates.longitude)
      : null;

    return { kosMarkers, userMarker };
  }, [kosList, userCoordinates]);

  return (
    <div className="rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#F4F2EE]">
      <div className={`relative w-full ${heightClass} overflow-hidden select-none`}>
        <img
          src="/images/map.png"
          alt="Peta area Sleman & UGM"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-[#111827]/15"
          aria-hidden="true"
        />

        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur px-3 py-1.5 rounded-lg border border-[#E5E7EB] shadow-xs text-xs font-semibold text-[#111827] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Area Sleman &amp; Kampus UGM</span>
        </div>

        {plottedPoints.userMarker && (
          <div
            style={{
              left: `${plottedPoints.userMarker.leftPct}%`,
              top: `${plottedPoints.userMarker.topPct}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center pointer-events-none"
          >
            <span className="px-2 py-0.5 rounded bg-[#047857] text-white text-[10px] font-bold shadow mb-1 whitespace-nowrap">
              Titik UGM
            </span>
            <span className="w-3.5 h-3.5 rounded-full bg-[#10B981] border-2 border-white shadow-md ring-4 ring-[#10B981]/30" />
          </div>
        )}

        {plottedPoints.kosMarkers.map(({ kos, leftPct, topPct }) => {
          const isSelected = focusedKos?.id === kos.id;
          return (
            <button
              key={kos.id}
              type="button"
              onClick={() => onSelectKos?.(kos.id)}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                isSelected ? 'z-30 scale-105' : 'z-10 hover:z-20 hover:scale-105'
              }`}
              title={`${kos.name} — ${formatRupiah(kos.priceInt)}`}
            >
              <div
                className={`px-2.5 py-1 rounded-lg text-xs font-bold shadow-md border flex items-center gap-1 whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#4B3F35] text-white border-[#3A3028]'
                    : 'bg-white text-[#111827] border-[#E5E7EB]'
                }`}
              >
                <span className="tabular-nums">{formatRupiah(kos.priceInt)}</span>
              </div>
              <div
                className={`w-2 h-2 rotate-45 mx-auto -mt-1 border-r border-b ${
                  isSelected
                    ? 'bg-[#4B3F35] border-[#3A3028]'
                    : 'bg-white border-[#E5E7EB]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {focusedKos && (
        <div className="bg-white px-4 py-3 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[#111827] truncate">
              {focusedKos.name}
            </p>
            <p className="text-xs text-[#6B7280] truncate tabular-nums">
              <span className="font-mono-code">
                {formatCoordinates(focusedKos.latitude, focusedKos.longitude)}
              </span>
              {userCoordinates
                ? ` · ${formatDistanceLabel(focusedKos.distanceMeters)} dari titik kampus`
                : ` · ${focusedKos.distanceToCampus}`}
            </p>
          </div>
          {showDirectionsLink && (
            <a
              href={getGoogleMapsUrl(focusedKos.latitude, focusedKos.longitude, focusedKos.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F2EE] hover:bg-[#EAE5DD] text-[#4B3F35] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Buka Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}
    </div>
  );
};
