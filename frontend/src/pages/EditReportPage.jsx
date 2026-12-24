import { Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { itemsAPI } from '../api/endpoints';
import EmptyState from '../components/EmptyState';
import ItemReportForm from '../components/ItemReportForm';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';

export default function EditReportPage() {
  const { type, id } = useParams();
  const { user, isStaff } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (type !== 'lost' && type !== 'found') {
      setError('Invalid report type.');
      setLoading(false);
      return;
    }
    setLoading(true);
    const req = type === 'lost' ? itemsAPI.getLost(id) : itemsAPI.getFound(id);
    req
      .then(({ data }) => {
        if (!isStaff && user?.id !== data.user_id) {
          setError('You are not authorized to edit this report.');
        } else {
          setItem(data);
          document.title = `Edit ${data.item_name} — FindBack`;
        }
      })
      .catch(() => setError('Item report could not be found.'))
      .finally(() => setLoading(false));
  }, [type, id, user?.id, isStaff]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="card h-96 animate-pulse bg-slate-100" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          icon={Pencil}
          title={error || 'Report unavailable'}
          description="Return to the catalog or your dashboard to manage your active reports."
          action={
            <Link to="/dashboard" className="btn-primary">
              Back to Dashboard
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Update Submission"
        title={`Edit ${type === 'lost' ? 'Lost' : 'Found'} Item Report`}
        description="Updating metadata or adding photos automatically refreshes AI match scores."
        icon={Pencil}
      />
      <ItemReportForm mode={type} initialItem={item} />
    </div>
  );
}
