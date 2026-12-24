export default function BrandLogo({ dark = false, showSubtitle = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#10b981] shadow-sm ring-1 ring-emerald-400/30">
        <svg
          viewBox="0 0 36 36"
          className="h-5 w-5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M18 6.5L27 10.2V17.2C27 23.1 23.1 28.3 18 29.8C12.9 28.3 9 23.1 9 17.2V10.2L18 6.5Z"
            stroke="white"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="17.5" r="3.2" fill="white" />
        </svg>
      </div>
      <div className="leading-none">
        <div className="flex items-center gap-2">
          <span
            className={`font-display text-lg font-extrabold tracking-tight ${
              dark ? 'text-white' : 'text-slate-900'
            }`}
          >
            FindBack
          </span>
          <span
            className={`hidden rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider sm:inline-block ${
              dark
                ? 'bg-white/10 text-emerald-300 ring-1 ring-white/10'
                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15'
            }`}
          >
            v1.0
          </span>
        </div>
        {showSubtitle && (
          <p className={`mt-0.5 text-[11px] font-medium ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Campus Operations
          </p>
        )}
      </div>
    </div>
  );
}
