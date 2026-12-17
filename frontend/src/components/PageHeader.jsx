import { useEffect } from 'react';

export default function PageHeader({ kicker, title, description, icon: Icon, actions }) {
  useEffect(() => {
    if (title) {
      document.title = `${title} — FindBack`;
    }
  }, [title]);

  return (
    <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3.5">
        {Icon && (
          <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-600/15">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div>
          {kicker && <p className="section-kicker mb-1">{kicker}</p>}
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[26px]">
            {title}
          </h1>
          {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
