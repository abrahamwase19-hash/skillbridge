export default function BrandLogo({ dark = false, showSubtitle = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-indigo-900 to-indigo-600 shadow-sm ring-1 ring-white/15">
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
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="17.5" r="3.2" fill="#38BDF8" />
          <path d="M18 11.5V14.3M18 20.7V23.5" stroke="#A5B4FC" strokeWidth="1.6" strokeLinecap="round" />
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
            className={`hidden rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider sm:inline-block ${
              dark
                ? 'bg-white/10 text-sky-300 ring-1 ring-white/15'
                : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/15'
            }`}
          >
            Campus
          </span>
        </div>
        {showSubtitle && (
          <p className={`mt-0.5 text-[11px] font-medium ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Verified Recovery Platform
          </p>
        )}
      </div>
    </div>
  );
}
