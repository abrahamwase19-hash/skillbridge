import { FileSearch } from 'lucide-react';
import ItemReportForm from '../components/ItemReportForm';
import PageHeader from '../components/PageHeader';

export default function ReportLostItemPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Intake Form"
        title="Report a Lost Item"
        description="Provide accurate details and a photo if available. FindBack AI immediately scans active found reports for candidates."
        icon={FileSearch}
      />
      <ItemReportForm mode="lost" />
    </div>
  );
}
