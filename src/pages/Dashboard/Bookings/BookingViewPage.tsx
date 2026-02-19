import PageMeta from "../../../components/common/PageMeta";
import BookingView from "../../../components/booking/BookingView";

export default function BookingDetailsPage() {
  return (
    <>
      <PageMeta
        title="Booking Details - R45 Holidays Admin"
        description="View complete booking information, travelers, and payment details."
      />
      <div className="space-y-6">
        <BookingView />
      </div>
    </>
  );
}
