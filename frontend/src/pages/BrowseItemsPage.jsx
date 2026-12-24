import { Filter, LayoutGrid, List, PlusCircle, RotateCcw, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { categoriesAPI, itemsAPI } from '../api/endpoints';
import EmptyState from '../components/EmptyState';
import ItemCard from '../components/ItemCard';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';

const INITIAL_FILTERS = {
  q: '',
  item_type: 'all',
  category_id: '',
  location: '',
  date_from: '',
  date_to: '',
  sort: 'newest',
  page: 1,
};

export default function BrowseItemsPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [filters, setFilters] = useState(() => ({ ...INITIAL_FILTERS, q: initialQuery }));

  useEffect(() => {
    const urlQuery = searchParams.get('q') || '';
    setSearchInput(urlQuery);
    setFilters((f) => (f.q === urlQuery ? f : { ...f, q: urlQuery, page: 1 }));
  }, [searchParams]);

  useEffect(() => {
    categoriesAPI
      .list()
      .then(({ data }) => setCategories(data || []))
      .catch(() => {});
  }, []);

  // Debounce text search so typing does not fire redundant API requests
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((f) => (f.q === searchInput ? f : { ...f, q: searchInput, page: 1 }));
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setLoading(true);
    const params = {
      item_type: filters.item_type,
      sort: filters.sort,
      page: filters.page,
      page_size: 12,
    };
    if (filters.q) params.q = filters.q;
    if (filters.category_id) params.category_id = Number(filters.category_id);
    if (filters.location) params.location = filters.location;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;

    itemsAPI
      .browse(params)
      .then(({ data }) => {
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.total_pages || 1);
      })
      .finally(() => setLoading(false));
  }, [filters]);

  const updateFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value, page: key === 'page' ? value : 1 }));
  };

  const resetAll = () => {
    setSearchInput('');
    setFilters(INITIAL_FILTERS);
  };

  const hasActiveFilters =
    filters.q ||
    filters.item_type !== 'all' ||
    filters.category_id ||
    filters.location ||
    filters.date_from ||
    filters.date_to;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Campus Inventory"
        title="Browse Lost & Found Catalog"
        description={`${total} active campus report${total === 1 ? '' : 's'} indexed`}
        icon={Search}
        actions={
          <>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'grid'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'list'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                aria-label="List view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            {isAuthenticated && (
              <Link to="/report-lost" className="btn-accent !py-2 text-xs shadow-lg shadow-indigo-950/40">
                <PlusCircle className="h-4 w-4" /> New Report
              </Link>
            )}
          </>
        }
      />

      {/* Filters Toolbar */}
      <div className="card p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search item name, description, brand..."
              className="input-field !pl-9 pr-8"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            className="input-field"
            value={filters.item_type}
            onChange={(e) => updateFilter('item_type', e.target.value)}
            aria-label="Filter by item type"
          >
            <option value="all">Lost &amp; Found</option>
            <option value="lost">Lost Only</option>
            <option value="found">Found Only</option>
          </select>

          <select
            className="input-field"
            value={filters.category_id}
            onChange={(e) => updateFilter('category_id', e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Location (e.g. Library)"
            className="input-field"
            value={filters.location}
            onChange={(e) => updateFilter('location', e.target.value)}
          />

          <select
            className="input-field"
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            aria-label="Sort results"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
          <span className="flex items-center gap-1.5 font-semibold text-slate-700">
            <Filter className="h-3.5 w-3.5 text-indigo-600" /> Date Range
          </span>
          <input
            type="date"
            aria-label="Date from"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
            value={filters.date_from}
            onChange={(e) => updateFilter('date_from', e.target.value)}
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            aria-label="Date to"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
            value={filters.date_to}
            onChange={(e) => updateFilter('date_to', e.target.value)}
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="ml-auto inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div
          className={
            viewMode === 'grid'
              ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'
              : 'space-y-3'
          }
        >
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className={`card animate-pulse bg-slate-100 ${viewMode === 'grid' ? 'h-80' : 'h-28'}`}
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching items found"
          description="Try clearing active filters, expanding the date range, or searching with broader item keywords."
          action={
            <>
              {hasActiveFilters && (
                <button type="button" onClick={resetAll} className="btn-secondary">
                  Reset Filters
                </button>
              )}
              <Link to={isAuthenticated ? '/report-lost' : '/register'} className="btn-primary">
                Report Lost Item
              </Link>
            </>
          }
        />
      ) : (
        <>
          <div
            className={
              viewMode === 'grid'
                ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'
                : 'space-y-3'
            }
          >
            {items.map((item) => (
              <ItemCard key={`${item.item_type}-${item.id}`} item={item} view={viewMode} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200/80 pt-6">
              <p className="text-xs font-medium text-slate-500">
                Showing page <span className="font-mono font-bold text-slate-800">{filters.page}</span>{' '}
                of <span className="font-mono font-bold text-slate-800">{totalPages}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={filters.page <= 1}
                  onClick={() => updateFilter('page', filters.page - 1)}
                  className="btn-secondary !py-2 text-xs"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={filters.page >= totalPages}
                  onClick={() => updateFilter('page', filters.page + 1)}
                  className="btn-secondary !py-2 text-xs"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
