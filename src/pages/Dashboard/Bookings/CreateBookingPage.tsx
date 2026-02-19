import PageMeta from "../../../components/common/PageMeta";
import CreateBooking from "../../../components/booking/CreateBooking";

export default function CreateBookingPage() {
  return (
    <>
      <PageMeta
        title="Bookings - R45 Holidays Admin"
        description="Create a new booking by selecting an itinerary and adding traveler details."
      />
      <div className="space-y-6">
        <CreateBooking />
      </div>
    </>
  );
}
