import React from 'react';
import { Heart, MapPin, Star } from 'lucide-react';
import { Kos } from '../types/kostelle';
import { formatRupiah, resolveKosImageSrc } from '../utils/formatters';
import { formatDistanceLabel } from '../utils/location';

interface KosCardProps {
  kos: Kos;
  onSelect: (kosId: number) => void;
  onToggleFavorite: (kosId: number) => void;
  hasLiveGps: boolean;
}

export const KosCard: React.FC<KosCardProps> = ({
  kos,
  onSelect,
  onToggleFavorite,
  hasLiveGps,
}) => {
  const imgSrc = resolveKosImageSrc(kos.id, kos.imageRes, kos.imageUri);
  const isFull = kos.availableRooms <= 0;
  const distanceText = hasLiveGps
    ? `${formatDistanceLabel(kos.distanceMeters)} dari titik`
    : kos.distanceToCampus;

  return (
    <article
      onClick={() => onSelect(kos.id)}
      className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden hover:border-[#4B3F35]/40 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(17,24,39,0.06)] transition-all duration-200 cursor-pointer flex flex-col"
    >
      {/* Top 65% Media Area */}
      <div className="relative aspect-[4/3] bg-[#F4F2EE] overflow-hidden">
        <img
          src={imgSrc}
          alt={`${kos.name} — ${kos.address}`}
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/images/kos1.jpg';
          }}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />

        <span
          className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-bold shadow-xs whitespace-nowrap ${
            isFull
              ? 'bg-[#991B1B] text-white'
              : 'bg-white/95 text-[#047857] border border-[#E5E7EB]'
          }`}
        >
          {isFull ? 'Kamar Penuh' : `Sisa ${kos.availableRooms} kamar`}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(kos.id);
          }}
          aria-label={kos.isFavorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-white border border-[#E5E7EB] flex items-center justify-center shadow-xs transition-colors"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              kos.isFavorite ? 'fill-[#DC2626] text-[#DC2626]' : 'text-[#6B7280]'
            }`}
          />
        </button>
      </div>

      {/* Product Body: Unboxed metadata + crisp title + tabular price */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs mb-1">
            <span className="font-semibold text-[#4B3F35]">
              Kos {kos.roomType}
            </span>
            <span className="inline-flex items-center gap-1 text-[#111827] font-semibold tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              {kos.rating.toFixed(1)}
              <span className="text-[#6B7280] font-normal">({kos.reviewCount})</span>
            </span>
          </div>

          <h3 className="font-display text-[15px] font-bold text-[#111827] line-clamp-1 group-hover:text-[#4B3F35] transition-colors">
            {kos.name}
          </h3>

          <p className="text-xs text-[#6B7280] line-clamp-1 mt-0.5">{kos.address}</p>

          <p className="text-xs text-[#4B5563] mt-2 line-clamp-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
            <span className="truncate">{distanceText}</span>
          </p>

          <p className="text-[11px] text-[#6B7280] mt-1.5 line-clamp-1">
            {kos.facilities.slice(0, 4).join(' · ')}
          </p>
        </div>

        <div className="pt-2.5 border-t border-[#F3F4F6] flex items-baseline justify-between gap-2">
          <div>
            <span className="font-display text-[17px] font-extrabold text-[#111827] tabular-nums">
              {formatRupiah(kos.priceInt)}
            </span>
            <span className="text-xs text-[#6B7280] ml-1">/bln</span>
          </div>
          <span className="text-xs font-semibold text-[#047857] group-hover:underline whitespace-nowrap">
            Detail →
          </span>
        </div>
      </div>
    </article>
  );
};
