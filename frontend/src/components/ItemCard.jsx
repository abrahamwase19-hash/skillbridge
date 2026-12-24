import { Calendar, MapPin, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../api/client';
import StatusBadge from './StatusBadge';

export default function ItemCard({ item, view = 'grid' }) {
  const imgUrl = resolveImageUrl(item.primary_image_url);

  if (view === 'list') {
    return (
      <Link
        to={`/items/${item.item_type}/${item.id}`}
        className="card-interactive group flex flex-col gap-4 overflow-hidden p-4 sm:flex-row sm:items-center"
      >
        <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-36">
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={item.item_name}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 text-slate-400">
              <Package className="h-7 w-7" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={item.item_type} />
            <StatusBadge status={item.status} />
            <span className="text-xs font-semibold text-indigo-600">
              {item.category?.name || 'General'}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {item.color}
            </span>
          </div>
          <h3 className="mt-2 truncate text-base font-bold text-slate-900 group-hover:text-indigo-600">
            {item.item_name}
          </h3>
          <p className="mt-1 line-clamp-1 text-sm text-slate-600">{item.description}</p>
        </div>

        <div className="flex shrink-0 flex-row gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {item.location_name}
          </span>
          <span className="flex items-center gap-1.5 font-mono">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {item.item_date}
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/items/${item.item_type}/${item.id}`}
      className="card-interactive group flex flex-col overflow-hidden"
    >
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        {imgUrl ? (
          <>
            <img
              src={imgUrl}
              alt={item.item_name}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/35 to-transparent" />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/60 text-slate-400">
            <Package className="h-9 w-9 stroke-[1.5]" />
            <span className="mt-1.5 text-[11px] font-medium text-slate-500">No photo provided</span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusBadge status={item.item_type} />
          <StatusBadge status={item.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-indigo-600">{item.category?.name || 'General'}</span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
            {item.color}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-1 text-base font-bold text-slate-900 group-hover:text-indigo-600">
          {item.item_name}
        </h3>
        <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {item.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{item.location_name}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1 font-mono text-[11px]">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>{item.item_date}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
