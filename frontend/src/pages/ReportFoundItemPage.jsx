import { PackageCheck } from 'lucide-react';
import ItemReportForm from '../components/ItemReportForm';
import PageHeader from '../components/PageHeader';

export default function ReportFoundItemPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Intake Form"
        title="Report a Found Item"
        description="Keep sensitive identifiers private so only the legitimate owner can verify ownership during claim review."
        icon={PackageCheck}
      />
      <ItemReportForm mode="found" />
    </div>
  );
}
