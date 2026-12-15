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
    ? `${formatDistanceLabel(kos.distanceMeters)} dari Anda`
    : kos.distanceToCampus;

  return (
    <article
      onClick={() => onSelect(kos.id)}
      className="group bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden hover:border-[#6F5E4E]/50 hover:shadow-md transition-all cursor-pointer flex flex-col"
    >
      <div className="relative aspect-[16/10] bg-[#EFEAE4] overflow-hidden">
        <img
          src={imgSrc}
          alt={kos.name}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/images/kos1.jpg';
          }}
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
        />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-lg text-xs font-bold shadow-sm whitespace-nowrap ${
              isFull
                ? 'bg-red-700 text-white'
                : 'bg-white/95 text-[#1E293B] border border-[#E2E8F0]/70'
            }`}
          >
            {isFull ? 'Penuh' : `Sisa ${kos.availableRooms} kamar`}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(kos.id);
          }}
          aria-label={kos.isFavorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-[#E2E8F0]/80 flex items-center justify-center shadow-sm transition-colors"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              kos.isFavorite ? 'fill-red-600 text-red-600' : 'text-[#64748B]'
            }`}
          />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#64748B] mb-1">
            <span>{kos.roomType}</span>
            <span className="inline-flex items-center gap-1 text-[#1E293B] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#B7791F] text-[#B7791F]" />
              {kos.rating.toFixed(1)}
              <span className="text-[#64748B] font-normal">({kos.reviewCount})</span>
            </span>
          </div>

          <h3 className="text-base font-bold text-[#1E293B] line-clamp-1 group-hover:text-[#6F5E4E] transition-colors">
            {kos.name}
          </h3>

          <p className="text-xs text-[#64748B] line-clamp-1 mt-0.5">{kos.address}</p>

          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6F5E4E] mt-2">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{distanceText}</span>
          </div>

          <p className="text-xs text-[#64748B] mt-2 line-clamp-1">
            {kos.facilities.slice(0, 4).join(' · ')}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] flex items-baseline justify-between gap-2">
          <div>
            <span className="text-base font-extrabold text-[#1E293B] tabular-nums">
              {formatRupiah(kos.priceInt)}
            </span>
            <span className="text-xs text-[#64748B] ml-1">/bulan</span>
          </div>
          <span className="text-xs font-semibold text-[#6F5E4E] whitespace-nowrap">
            Lihat detail →
          </span>
        </div>
      </div>
    </article>
  );
};
