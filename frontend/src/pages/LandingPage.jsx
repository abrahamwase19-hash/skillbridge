import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    document.title = 'FindBack — Campus Lost & Found Intelligence';
  }, []);

  const scoreBars = [
    { label: 'Text & Synonym Similarity (25%)', value: 88, tone: 'bg-indigo-400' },
    { label: 'Category & Color Alignment (25%)', value: 100, tone: 'bg-sky-400' },
    { label: 'Campus Location & Date Proximity (20%)', value: 94, tone: 'bg-emerald-400' },
  ];

  const steps = [
    {
      step: '01',
      title: 'Structured Intake & Indexing',
      description:
        'Submit lost or found reports with campus location presets, photos, and private verification markers hidden from public browsing.',
      icon: FileSearch,
    },
    {
      step: '02',
      title: 'Multi-Factor AI Triage',
      description:
        'Our 6-factor engine evaluates TF-IDF semantics, OpenCV visual descriptors, category taxonomy, color, distance, and temporal decay.',
      icon: Sparkles,
    },
    {
      step: '03',
      title: 'Moderator-Verified Handover',
      description:
        'Claimants provide hidden proof reviewed by campus staff before releasing holding desk details and recording recovery.',
      icon: ClipboardCheck,
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 py-20 text-white sm:py-24 lg:py-28">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.35) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="pointer-events-none absolute -left-24 top-0 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                Enterprise Campus Lost &amp; Found Operations
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Reuniting Campus Items{' '}
                <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                  Intelligently
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                FindBack pairs multi-factor computer vision and semantic matching with
                moderator-verified ownership workflows—protecting sensitive item details while
                accelerating campus recovery.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to={isAuthenticated ? '/report-lost' : '/register'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                  {isAuthenticated ? 'Report Lost Item' : 'Create Campus Account'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/browse"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  <Search className="h-4 w-4" /> Browse Found Catalog
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-6 sm:max-w-lg">
                <div>
                  <p className="font-mono text-xl font-bold text-white">6-Factor</p>
                  <p className="mt-0.5 text-xs text-slate-400">Explainable AI scoring</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-bold text-white">100%</p>
                  <p className="mt-0.5 text-xs text-slate-400">Human-verified claims</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-bold text-white">Real-Time</p>
                  <p className="mt-0.5 text-xs text-slate-400">WebSocket alerts</p>
                </div>
              </div>
            </div>

            {/* AI Example Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-slate-900/80 p-6 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Live AI Matching Preview
                    </span>
                  </div>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                    84.6% Match
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <span className="inline-block rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-300">
                      Lost Report
                    </span>
                    <h3 className="mt-2 font-bold text-white">Black backpack</h3>
                    <p className="mt-1 text-xs text-slate-300">
                      University Library &bull; Contains spiral notebooks
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <span className="inline-block rounded-md bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-300">
                      Found Report
                    </span>
                    <h3 className="mt-2 font-bold text-white">Black school bag</h3>
                    <p className="mt-1 text-xs text-slate-300">
                      Near University Library &bull; Books inside
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  {scoreBars.map((bar) => (
                    <div key={bar.label} className="text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>{bar.label}</span>
                        <span className="font-mono font-semibold text-white">{bar.value}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full ${bar.tone}`}
                          style={{ width: `${bar.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-sky-400" />
                    Private proof fields masked
                  </span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ready for claim triage
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="border-b border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="section-kicker">Operational Workflow</p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              From Intake to Verified Custody in Three Steps
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.step} className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-400">{s.step}</span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="section-kicker">Architecture &amp; Governance</p>
          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Built for Trust, Speed &amp; Accuracy
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
            Every workflow protects reporter privacy while combining multi-factor AI matching with
            audit-logged ownership verification.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-600/15">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-slate-900">6-Factor AI Matching</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Combines Scikit-learn TF-IDF text matching, OpenCV HSV &amp; ORB image similarity,
              category taxonomy, color, Haversine distance, and date proximity.
            </p>
          </div>

          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/15">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-slate-900">Verified Ownership Claims</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              AI matches remain strictly advisory. Claimants submit hidden proof reviewed by campus
              moderators and administrators before custody handover.
            </p>
          </div>

          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-600/15">
              <BellRing className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-slate-900">Real-Time WebSocket Alerts</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Receive instant browser notifications the moment a high-confidence match appears, a
              claim is reviewed, or an item is cleared for pickup.
            </p>
          </div>
        </div>

        <div className="mt-14 overflow-hidden rounded-3xl bg-slate-900 p-8 text-white shadow-xl sm:flex sm:items-center sm:justify-between sm:p-10">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Campus Operations Ready
            </p>
            <h3 className="mt-2 text-2xl font-extrabold">
              Lost or found something on campus today?
            </h3>
            <p className="mt-1.5 text-sm text-slate-300">
              File a structured report in under a minute and let FindBack scan active campus
              inventory automatically.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 sm:mt-0">
            <Link
              to="/report-lost"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-900 transition hover:bg-slate-100"
            >
              Report Lost
            </Link>
            <Link
              to="/report-found"
              className="rounded-xl border border-white/25 bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
            >
              Report Found
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
