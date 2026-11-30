import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle } from "lucide-react";
import { backend_url } from "@/config";

interface SeatType {
  row: number;
  seat: number;
  selected?: boolean; // for seat modification
}

interface BookingType {
  bookingId: string;
  movieName: string;
  seatNumbers: SeatType[];
  totalAmount: number;
  date: string;
  paymentStatus: "pending" | "paid" | "failed";
  movieId: string; // keep this required
  poster?: string;
   snackPaymentStatus?: "pending" | "paid"; // ✅ NEW
}

const MyBookings: React.FC = () => {
  const navigate = useNavigate();
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);

  const [bookings, setBookings] = useState<BookingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"Upcoming" | "Watched">(
    "Upcoming"
  );

  // ✅ Modal & selected booking
  const [showModal, setShowModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingType | null>(
    null
  );
  const [selectedSeatsToRemove, setSelectedSeatsToRemove] = useState<
    SeatType[]
  >([]);

  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Toggle seat selection
  const toggleSeatSelection = (seat: SeatType) => {
    const exists = selectedSeatsToRemove.some(
      (s) => s.row === seat.row && s.seat === seat.seat
    );
    if (exists) {
      setSelectedSeatsToRemove(
        selectedSeatsToRemove.filter(
          (s) => !(s.row === seat.row && s.seat === seat.seat)
        )
      );
    } else {
      setSelectedSeatsToRemove([...selectedSeatsToRemove, seat]);
    }
  };

  // Remove selected seats API call
  const handleRemoveSeats = async () => {
    if (!selectedBooking || selectedSeatsToRemove.length === 0) {
      toast.error("Select seats to remove first");
      return;
    }

    try {
      const res = await axios.put(
        `${backend_url}/api/update-seats/${selectedBooking.bookingId}`,
        {
          updatedSeats: selectedBooking.seatNumbers.filter(
            (s) =>
              !selectedSeatsToRemove.some(
                (r) => r.row === s.row && r.seat === s.seat
              )
          ),
        }
      );

      // ✅ Show custom success popup
      setSuccessMessage(res.data.message || "Seats updated successfully!");
      setShowSuccessPopup(true);

      // Immediately refresh booking
      const refreshed = await axios.get(
        `${backend_url}/api/bookingid/${selectedBooking.bookingId}`
      );

      const updatedBooking = refreshed.data.data;

      setBookings((prev) =>
        prev.map((b) =>
          b.bookingId === updatedBooking.bookingId
            ? { ...b, ...updatedBooking }
            : b
        )
      );

      setSelectedSeatsToRemove([]);
      setSelectedBooking(updatedBooking);
      setShowModal(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to remove seats");
    }
  };

  useEffect(() => {
    fetchBookingsWithPosters();
  }, []);

const fetchBookingsWithPosters = async () => {
  try {
    const userData = sessionStorage.getItem("user");
    if (!userData) {
      toast.error("User not found in local storage!");
      return;
    }

    const userEmail = JSON.parse(userData).email;

    // ✅ Step 1: Fetch bookings immediately
    const res = await axios.get(`${backend_url}/api/bookings/by-email/${userEmail}`);
    let bookingsData: BookingType[] = res.data.bookings;

    // ✅ Step 2: Show basic bookings right away
    setBookings(bookingsData);
    setLoading(false);

    // ✅ Step 3: Load posters + snack info in background (non-blocking)
    const updatedBookings = await Promise.all(
      bookingsData.map(async (b) => {
        let poster =
          sessionStorage.getItem(`poster_${b.movieId}`) ||
          "https://cdn.pixabay.com/photo/2015/04/23/22/00/movie-739437_960_720.jpg";

        // 🎬 Fetch poster (with cache + short timeout)
        if (!sessionStorage.getItem(`poster_${b.movieId}`) && b.movieId) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 1500);
            const movieRes = await axios.get(
              `${backend_url}/movie/getsinglemovie/${b.movieId}`,
              { signal: controller.signal }
            );
            clearTimeout(timeout);
            if (movieRes?.data?.data?.posters?.[0]) {
              poster = movieRes.data.data.posters[0];
              sessionStorage.setItem(`poster_${b.movieId}`, poster);
            }
          } catch {
            console.warn("Poster fetch failed for:", b.movieId);
          }
        }

        // 🍿 Fetch snack payment status (very fast API)
        let snackPaymentStatus: "pending" | "paid" = "pending";
        try {
          const snackRes = await axios.get(
            `${backend_url}/snacksorder/get/${b.bookingId}`
          );
          if (
            snackRes.data?.orders?.length > 0 &&
            snackRes.data.orders[0].paymentStatus === "paid"
          ) {
            snackPaymentStatus = "paid";
          }
        } catch {
          console.warn("Snack order fetch failed for:", b.bookingId);
        }

        return { ...b, poster, snackPaymentStatus };
      })
    );

    // ✅ Step 4: Update once background fetches complete
    setBookings(updatedBookings);
  } catch (err) {
    console.error("Failed to fetch bookings:", err);
    toast.error("Failed to load bookings!");
    setLoading(false);
  }
};




  const fetchMoviePoster = async (movieId: string) => {
    try {
      const res = await axios.get(
        `${backend_url}/movie/getsinglemovie/${movieId}`
      );
      return (
        res.data.data.posters[0] ||
        "https://cdn.pixabay.com/photo/2015/04/23/22/00/movie-739437_960_720.jpg"
      );
    } catch (error) {
      console.log(error);
      return "https://cdn.pixabay.com/photo/2015/04/23/22/00/movie-739437_960_720.jpg";
    }
  };

  const handleModifySnacks = () => {
    if (!selectedBooking) return;
    const email = "chinraman.v@gmail.com"; // Use logged-in email
    navigate(`/booking/${selectedBooking.bookingId}/${email}/editsnack`);
  };

  const handleCardClick = (booking: BookingType) => {
    if (activeTab !== "Upcoming") return;

    const showTime = new Date(booking.date).getTime();
    const now = new Date().getTime();
    const diffHours = (showTime - now) / (1000 * 60 * 60);

    if (diffHours >= 24) {
      setSelectedBooking({
        ...booking,
        seatNumbers: booking.seatNumbers.map((s) => ({ ...s, selected: true })),
      }); // add selected prop
      setShowModal(true);
    } else {
      alert(
        "You cannot modify this booking. Modification allowed only before 24 hours of showtime."
      );
    }
  };

  const filteredBookings =
    activeTab === "Upcoming"
      ? bookings.filter((b) => new Date(b.date) >= new Date())
      : bookings.filter((b) => new Date(b.date) < new Date());

  if (loading) {
    return (
      <div className="flex justify-center mt-20 text-xl font-semibold">
        Loading bookings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 mt-10 mb-10">
      <h2 className="text-2xl font-bold mb-6">My Bookings</h2>

      {/* TAB BUTTONS */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex rounded-lg border border-gray-300 p-1">
          <button
            onClick={() => setActiveTab("Upcoming")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "Upcoming"
                ? "bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Booked
          </button>
          <button
            onClick={() => setActiveTab("Watched")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "Watched"
                ? "bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Watched
          </button>
        </div>
      </div>

      {/* CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
   {filteredBookings.map((b) => {
  const isWatched = activeTab === "Watched";

  return (
    <div
      key={b.bookingId}
      onClick={() => {
        if (!isWatched) handleCardClick(b); // ✅ only clickable in Upcoming
      }}
      className={`grid grid-cols-[100px_1fr] gap-4 border rounded-lg p-4 shadow-sm transition 
        ${!isWatched ? "cursor-pointer hover:shadow-lg hover:border-blue-400" : "opacity-80"}
      `}
    >
      <img
        src={b.poster}
        alt={b.movieName}
        className="w-full h-[120px] object-cover rounded-md"
      />

      <div>
        <h3 className="text-lg font-semibold">{b.movieName}</h3>

        <p className="text-sm mt-1 text-gray-600">
          Booking ID: <strong>{b.bookingId}</strong>
        </p>
        <p className="text-sm mt-1 text-gray-600">
          Date: <strong>{new Date(b.date).toLocaleString()}</strong>
        </p>
        <p className="text-sm mt-1 text-gray-600">
          Seats:{" "}
          <strong>
            {Array.isArray(b.seatNumbers)
              ? b.seatNumbers.map((s) => `R${s.row}-S${s.seat}`).join(", ")
              : "No seats"}
          </strong>
        </p>
        <p className="text-sm mt-1 text-gray-600">
          Amount: <strong>SEK {b.totalAmount}</strong>
        </p>

        {/* ✅ Show Ticket + Snack Payment Status */}
        <div className="flex flex-wrap gap-2 mt-3">
          <span
            className={`inline-block px-3 py-1 text-xs rounded-full ${
              b.paymentStatus === "paid"
                ? "bg-green-500 text-white"
                : "bg-yellow-500 text-black"
            }`}
          >
            🎟 Ticket: {b.paymentStatus.toUpperCase()}
          </span>

          <span
            className={`inline-block px-3 py-1 text-xs rounded-full ${
              (b as any).snackPaymentStatus === "paid"
                ? "bg-green-500 text-white"
                : "bg-yellow-500 text-black"
            }`}
          >
            🍿 Snacks:{" "}
            {(b as any).snackPaymentStatus
              ? (b as any).snackPaymentStatus.toUpperCase()
              : "PENDING"}
          </span>
        </div>

        {/* ✅ Modify Buttons (hidden in Watched tab) */}
        {!isWatched && (
          <div className="flex gap-3 mt-4">
            <Button
              disabled={b.paymentStatus === "paid"}
              onClick={(e) => {
                e.stopPropagation();
                handleCardClick(b);
              }}
              className={`px-3 py-1 text-sm rounded-md ${
                b.paymentStatus === "paid"
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-blue-500 hover:bg-blue-600 text-white"
              }`}
            >
              Modify Seats
            </Button>

            <Button
              disabled={(b as any).snackPaymentStatus === "paid"}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedBooking(b);
                handleModifySnacks();
              }}
              className={`px-3 py-1 text-sm rounded-md ${
                (b as any).snackPaymentStatus === "paid"
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-orange-500 hover:bg-orange-600 text-white"
              }`}
            >
              Modify Snacks
            </Button>
          </div>
        )}
      </div>
    </div>
  );
})}


      </div>

      {/* MODAL */}
      {showModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 overflow-auto">
          <div className="bg-white w-full max-w-4xl p-6 rounded-xl shadow-xl relative">
            {/* Close */}
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-4 text-xl font-bold text-gray-700"
            >
              ✖
            </button>

          <h3 className="text-2xl font-bold mb-2">
  Modify Booking - {selectedBooking.movieName}
</h3>

{/* ✅ Show Ticket + Snack Payment Status */}
<div className="flex flex-wrap gap-3 mb-4">
  <span
    className={`inline-block px-3 py-1 text-sm rounded-full ${
      selectedBooking.paymentStatus === "paid"
        ? "bg-green-500 text-white"
        : "bg-yellow-500 text-black"
    }`}
  >
    🎟 Ticket: {selectedBooking.paymentStatus.toUpperCase()}
  </span>

  <span
    className={`inline-block px-3 py-1 text-sm rounded-full ${
      (selectedBooking as any).snackPaymentStatus === "paid"
        ? "bg-green-500 text-white"
        : "bg-yellow-500 text-black"
    }`}
  >
    🍿 Snacks:{" "}
    {(selectedBooking as any).snackPaymentStatus
      ? (selectedBooking as any).snackPaymentStatus.toUpperCase()
      : "PENDING"}
  </span>
</div>

{/* 🔒 Show Lock Warning if paid */}
{(selectedBooking.paymentStatus === "paid" ||
  (selectedBooking as any).snackPaymentStatus === "paid") && (
  <div className="bg-red-100 text-red-700 border border-red-300 rounded-lg px-4 py-2 mb-4 flex items-center gap-2">
    <span className="text-xl">🔒</span>
    <p className="text-sm font-medium">
      You have already <strong>paid</strong> for this booking — seats or snacks
      cannot be modified.
    </p>
  </div>
)}


            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left - Seats */}
              <div className="border rounded-lg p-4 shadow-sm">
                <h4 className="text-xl font-semibold mb-3">Modify Seats</h4>
                <p className="text-gray-600 text-sm mb-2">
                  Select seats to remove:
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {selectedBooking.seatNumbers.map((s) => {
                    const isSelected = selectedSeatsToRemove.some(
                      (r) => r.row === s.row && r.seat === s.seat
                    );
                    return (
                      <button
                        key={`${s.row}-${s.seat}`}
                        onClick={() => toggleSeatSelection(s)}
                        className={`px-3 py-1 rounded ${
                          isSelected
                            ? "bg-red-500 text-white"
                            : "bg-gray-300 text-black"
                        }`}
                      >
                        R{s.row}-S{s.seat}
                      </button>
                    );
                  })}
                </div>
                <Button
                  onClick={() => setShowConfirmPopup(true)}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md"
                >
                  <XCircle className="w-5 h-5 mr-2" /> Remove Selected Seats
                </Button>
              </div>

              {/* Right - Snacks */}
              <div className="border rounded-lg p-4 shadow-sm">
                <h4 className="text-xl font-semibold mb-3">Modify Snacks</h4>
                <p className="text-gray-600 text-sm mb-4">
                  Add / Remove snacks for your movie
                </p>
                <Button
                  onClick={handleModifySnacks}
                  className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md"
                >
                  Modify Snacks
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSuccessPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center animate-[fadeIn_0.3s_ease-out]">
            <CheckCircle2 className="mx-auto w-12 h-12 text-green-500 mb-4" />
            <h2 className="text-xl font-bold mb-2">Success!</h2>
            <p className="text-gray-700 mb-4">{successMessage}</p>
            <button
              onClick={() => setShowSuccessPopup(false)}
              className="mt-2 bg-green-500 text-white px-4 py-2 rounded-full hover:bg-green-600 transition"
            >
              OK
            </button>
          </div>
        </div>
      )}
      {showConfirmPopup && (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center animate-[fadeIn_0.3s_ease-out]">
      <XCircle className="mx-auto w-12 h-12 text-red-500 mb-4" />
      <h2 className="text-xl font-bold mb-2">Confirm Removal</h2>
      <p className="text-gray-700 mb-4">
        Are you sure you want to remove the selected seats?
      </p>
      <div className="flex justify-center gap-4">
        <button
          onClick={() => {
            handleRemoveSeats(); // ✅ Call the API
            setShowConfirmPopup(false);
          }}
          className="bg-red-500 text-white px-4 py-2 rounded-full hover:bg-red-600 transition"
        >
          Confirm
        </button>
        <button
          onClick={() => setShowConfirmPopup(false)}
          className="bg-gray-300 px-4 py-2 rounded-full hover:bg-gray-400 transition"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
)}

    </div>
  );
};

export default MyBookings;
