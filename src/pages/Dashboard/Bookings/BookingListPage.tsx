import PageMeta from "../../../components/common/PageMeta";
import BookingList from "../../../components/booking/BookingList";

export default function BookingListPage() {
  return (
    <>
      <PageMeta
        title="Bookings - R45 Holidays Admin"
        description="Manage all bookings – view, filter, and track booking status."
      />
      <div className="space-y-6">
        <BookingList />
      </div>
    </>
  );
}
