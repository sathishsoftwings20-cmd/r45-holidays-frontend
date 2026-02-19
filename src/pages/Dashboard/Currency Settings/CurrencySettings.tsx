import PageMeta from "../../../components/common/PageMeta";
import CurrencySettings from "../../../components/currency/CurrencySettings";

export default function ActivitiesListPage() {
  return (
    <>
      <PageMeta
        title="Currency Settings - R45 Holidays Admin"
        description="Configure exchange rate and admin margin for USD conversion."
      />
      <div className="space-y-6">
        <CurrencySettings />
      </div>
    </>
  );
}
