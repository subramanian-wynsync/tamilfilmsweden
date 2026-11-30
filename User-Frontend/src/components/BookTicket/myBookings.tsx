import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { backend_url } from "@/config";
import { generateBookingPDF } from "../../../utils/pdfGenerator";
import { CheckCircle2, XCircle, Download, Trash2, Eye, Ticket, X } from "lucide-react";

interface SeatType {
  row: number;
  seat: number;
  selected?: boolean;
}

interface BookingType {
  bookingId: string;
  movieName: string;
  seatNumbers: SeatType[];
  totalAmount: number;
  date: string;
  timing: string;
  paymentStatus: "pending" | "paid" | "failed" | "cancelled";
  movieId: string;
  poster?: string;
  snackPaymentStatus?: "pending" | "paid";
  isCancelled?: boolean;
  cancelledBy?: string;
  cancelledAt?: string;
}

const MyBookings: React.FC = () => {
  const navigate = useNavigate();
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);
  const [bookings, setBookings] = useState<BookingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"Upcoming" | "Watched" | "Cancelled">("Upcoming");
  const [showModal, setShowModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingType | null>(null);
  const [selectedSeatsToRemove, setSelectedSeatsToRemove] = useState<SeatType[]>([]);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);
  const [showCancelPopup, setShowCancelPopup] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<BookingType | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [showTicketQR, setShowTicketQR] = useState(false);
  const [ticketQRBooking, setTicketQRBooking] = useState<BookingType | null>(null);

  const formatTimeTo12Hour = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    const ampm = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minute.toString().padStart(2, "0")} ${ampm}`;
  };

  const handleCancelBooking = async () => {
    if (!bookingToCancel) return;

    setCancelling(true);
    try {
      const userData = sessionStorage.getItem("user");
      let user = null;
      
      if (userData) {
        try {
          user = JSON.parse(userData);
        } catch (e) {
          console.error("Error parsing user data:", e);
        }
      }
      
      const userEmail = user?.email || "";
      const userName = user?.fullName || user?.name || "User";
      const userRole = user?.role || "user";
      const userId = user?.id || user?._id || "";

      const response = await axios.post(
        `${backend_url}/api/cancel-booking/${bookingToCancel.bookingId}`,
        {
          userEmail: userEmail,
          userId: userId,
          userName: userName,
          userRole: userRole,
        }
      );

      if (response.data.success) {
        toast.success(response.data.message || "Booking cancelled successfully!");
        await fetchBookingsWithPosters();
        setShowCancelPopup(false);
        setBookingToCancel(null);
      }
    } catch (error: any) {
      console.error("Cancel error:", error);
      let errorMessage = "Failed to cancel booking";
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      toast.error(errorMessage);
      if (errorMessage.includes("paid")) {
        toast.info("Please contact support for refund assistance", { duration: 5000 });
      }
      if (error.response?.status === 400) {
        setShowCancelPopup(false);
        setBookingToCancel(null);
      }
    } finally {
      setCancelling(false);
    }
  };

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

  const handleDownloadPDF = async (booking: BookingType) => {
    try {
      setDownloading(booking.bookingId);
      await generateBookingPDF(booking);
      toast.success("Ticket downloaded successfully!");
    } catch (error) {
      console.error("Failed to generate PDF:", error);
      toast.error("Failed to download ticket");
    } finally {
      setDownloading(null);
    }
  };

  const handleShowTicketQR = (booking: BookingType) => {
    if (booking.paymentStatus !== "paid") {
      toast.error("QR ticket is available after payment is completed.");
      return;
    }

    setTicketQRBooking(booking);
    setShowTicketQR(true);
  };

  const getTicketQRUrl = (booking: BookingType) => {
    const ticketData = JSON.stringify({
      bookingId: booking.bookingId,
      movieName: booking.movieName,
      movieId: booking.movieId,
      date: booking.date,
      timing: booking.timing,
      seats: booking.seatNumbers.map((s) => `R${s.row}-S${s.seat}`),
    });

    return `https://quickchart.io/qr?size=320&margin=2&text=${encodeURIComponent(ticketData)}`;
  };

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

      setSuccessMessage(res.data.message || "Seats updated successfully!");
      setShowSuccessPopup(true);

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
      const res = await axios.get(
        `${backend_url}/api/bookings/by-email/${userEmail}`
      );
      let bookingsData: BookingType[] = res.data.bookings;

      setBookings(bookingsData);
      setLoading(false);

      const updatedBookings = await Promise.all(
        bookingsData.map(async (b) => {
          let poster =
            sessionStorage.getItem(`poster_${b.movieId}`) ||
            "https://cdn.pixabay.com/photo/2015/04/23/22/00/movie-739437_960_720.jpg";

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

      setBookings(updatedBookings);
    } catch (err) {
      console.error("Failed to fetch bookings:", err);
      toast.error("Failed to load bookings!");
      setLoading(false);
    }
  };

  const handleModifySnacks = () => {
    if (!selectedBooking) return;
    const userData = sessionStorage.getItem("user");
    const email = userData ? JSON.parse(userData).email : "guest@example.com";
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
      });
      setShowModal(true);
    } else {
      alert(
        "You cannot modify this booking. Modification allowed only before 24 hours of showtime."
      );
    }
  };

  // Filter bookings based on tab
  const filteredBookings = () => {
    if (activeTab === "Upcoming") {
      return bookings.filter((b) => new Date(b.date) >= new Date() && !b.isCancelled && b.paymentStatus !== "cancelled");
    } else if (activeTab === "Watched") {
      return bookings.filter((b) => new Date(b.date) < new Date() && !b.isCancelled && b.paymentStatus !== "cancelled");
    } else {
      // CANCELLED TAB - show only cancelled bookings
      return bookings.filter((b) => b.isCancelled === true || b.paymentStatus === "cancelled");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center mt-20 text-xl font-semibold">
        Loading bookings...
      </div>
    );
  }

  const currentBookings = filteredBookings();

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
          {/* CANCELLED TAB */}
          <button
            onClick={() => setActiveTab("Cancelled")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "Cancelled"
                ? "bg-gradient-to-r from-red-600 to-red-700 text-white"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Cancelled
          </button>
        </div>
      </div>

      {/* CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {currentBookings.length === 0 ? (
          <div className="col-span-2 text-center py-12 text-gray-500">
            <Eye className="h-12 w-12 mx-auto text-gray-300 mb-4" />
            <p className="text-lg">
              {activeTab === "Cancelled" 
                ? "No cancelled bookings found" 
                : activeTab === "Upcoming" 
                ? "No upcoming bookings" 
                : "No watched bookings"}
            </p>
          </div>
        ) : (
          currentBookings.map((b) => {
            const isCancelled = activeTab === "Cancelled";
            const isWatched = activeTab === "Watched";
            
            return (
              <div
                key={b.bookingId}
                className={`flex flex-col sm:grid sm:grid-cols-[100px_1fr] gap-4 border rounded-lg p-4 shadow-sm transition relative ${
                  isCancelled 
                    ? "bg-gray-50 opacity-90 border-red-300" 
                    : !isWatched
                    ? "cursor-pointer hover:shadow-lg hover:border-blue-400"
                    : "opacity-80"
                }`}
              >
                {/* Cancelled Badge */}
                {isCancelled && (
                  <div className="absolute top-3 left-3 z-10">
                    <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                      CANCELLED
                    </span>
                  </div>
                )}

                {/* Download Button - Only for non-cancelled bookings */}
                {!isCancelled && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadPDF(b);
                    }}
                    disabled={downloading === b.bookingId}
                    className="absolute top-3 right-3 z-10 bg-white/90 hover:bg-white p-2 rounded-full shadow-md transition-all hover:scale-110"
                    title="Download Ticket"
                  >
                    {downloading === b.bookingId ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    ) : (
                      <Download className="w-4 h-4 text-blue-600" />
                    )}
                  </button>
                )}

                {/* SHOW TICKET QR */}
                {!isCancelled && b.paymentStatus === "paid" && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShowTicketQR(b);
                    }}
                    className="absolute top-14 right-3 z-10 bg-slate-950 text-white hover:bg-black p-2 rounded-full shadow-md transition-all hover:scale-110"
                    title="Show Ticket QR"
                  >
                    <Ticket className="w-4 h-4" />
                  </button>
                )}

                <img
                  src={b.poster}
                  alt={b.movieName}
                  className="w-full h-[120px] object-cover rounded-md"
                  onClick={() => !isWatched && !isCancelled && handleCardClick(b)}
                />

                <div onClick={() => !isWatched && !isCancelled && handleCardClick(b)}>
                  <h3 className="text-lg font-semibold">{b.movieName}</h3>

                  <p className="text-sm mt-1 text-gray-600">
                    Booking ID: <strong>{b.bookingId}</strong>
                  </p>
                  <p className="text-sm mt-1 text-gray-600">
                    🎬 {new Date(b.date).toLocaleDateString("en-GB")} | ⏰{" "}
                    <strong>{formatTimeTo12Hour(b.timing)}</strong>
                  </p>
                  <p className="text-sm mt-1 text-gray-600">
                    Seats:{" "}
                    <strong>
                      {Array.isArray(b.seatNumbers)
                        ? b.seatNumbers
                            .map((s) => `R${s.row}-S${s.seat}`)
                            .join(", ")
                        : "No seats"}
                    </strong>
                  </p>
                  <p className="text-sm mt-1 text-gray-600">
                    Amount: <strong>SEK {b.totalAmount}</strong>
                  </p>

                  {/* Cancellation Info for Cancelled Tab */}
                  {isCancelled && (
                    <div className="mt-2 p-2 bg-red-50 rounded-lg text-sm">
                      <p className="text-red-700">
                        <strong>Cancelled by:</strong> {b.cancelledBy || "User"}
                      </p>
                      <p className="text-red-700 text-xs">
                        <strong>Cancelled on:</strong>{" "}
                        {b.cancelledAt 
                          ? new Date(b.cancelledAt).toLocaleString() 
                          : "N/A"}
                      </p>
                    </div>
                  )}

                  {/* Payment Status Badges - Only for non-cancelled */}
                  {!isCancelled && (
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
                          b.snackPaymentStatus === "paid"
                            ? "bg-green-500 text-white"
                            : "bg-yellow-500 text-black"
                        }`}
                      >
                        🍿 Snacks:{" "}
                        {b.snackPaymentStatus
                          ? b.snackPaymentStatus.toUpperCase()
                          : "PENDING"}
                      </span>
                    </div>
                  )}

                  {/* For Cancelled tab - show cancelled status badge */}
                  {isCancelled && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="inline-block px-3 py-1 text-xs rounded-full bg-red-500 text-white">
                        ❌ Booking Cancelled
                      </span>
                    </div>
                  )}

                  {/* Modify Buttons - Only for Upcoming non-cancelled bookings */}
                  {!isCancelled && !isWatched && (
                    <div className="flex flex-wrap gap-3 mt-4">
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
                        disabled={b.snackPaymentStatus === "paid"}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBooking(b);
                          handleModifySnacks();
                        }}
                        className={`px-3 py-1 text-sm rounded-md ${
                          b.snackPaymentStatus === "paid"
                            ? "bg-gray-400 cursor-not-allowed"
                            : "bg-orange-500 hover:bg-orange-600 text-white"
                        }`}
                      >
                        Modify Snacks
                      </Button>

                      {/* Cancel Booking Button - Only for non-cancelled */}
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          setBookingToCancel(b);
                          setShowCancelPopup(true);
                        }}
                        className="px-3 py-1 text-sm rounded-md bg-red-500 hover:bg-red-600 text-white"
                      >
                        <Trash2 className="w-4 h-4 mr-1" /> Cancel Booking
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL - Modify Seats (same as before) */}
      {showModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white w-full max-w-4xl rounded-xl shadow-xl relative p-4 sm:p-6 mx-auto overflow-y-auto max-h-[90vh]">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-4 text-xl font-bold text-gray-700"
            >
              ✖
            </button>

            <h3 className="text-lg sm:text-2xl font-bold mb-3 text-center sm:text-left">
              Modify Booking – {selectedBooking.movieName}
            </h3>

            <div className="flex flex-wrap gap-2 sm:gap-3 mb-4 justify-center sm:justify-start">
              <span
                className={`inline-block px-3 py-1 text-xs sm:text-sm rounded-full ${
                  selectedBooking.paymentStatus === "paid"
                    ? "bg-green-500 text-white"
                    : "bg-yellow-500 text-black"
                }`}
              >
                🎟 Ticket: {selectedBooking.paymentStatus.toUpperCase()}
              </span>

              <span
                className={`inline-block px-3 py-1 text-xs sm:text-sm rounded-full ${
                  selectedBooking.snackPaymentStatus === "paid"
                    ? "bg-green-500 text-white"
                    : "bg-yellow-500 text-black"
                }`}
              >
                🍿 Snacks:{" "}
                {selectedBooking.snackPaymentStatus
                  ? selectedBooking.snackPaymentStatus.toUpperCase()
                  : "PENDING"}
              </span>
            </div>

            {(selectedBooking.paymentStatus === "paid" ||
              selectedBooking.snackPaymentStatus === "paid") && (
              <div className="bg-red-100 text-red-700 border border-red-300 rounded-lg px-3 py-2 sm:px-4 sm:py-3 mb-4 flex items-start sm:items-center gap-2 text-sm sm:text-base">
                <span className="text-lg sm:text-xl">🔒</span>
                <p className="leading-snug">
                  You have already <strong>paid</strong> for this booking —
                  seats or snacks cannot be modified.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="border rounded-lg p-4 shadow-sm">
                <h4 className="text-lg sm:text-xl font-semibold mb-3 text-center sm:text-left">
                  Modify Seats
                </h4>
                <p className="text-gray-600 text-xs sm:text-sm mb-2 text-center sm:text-left">
                  Select seats to remove:
                </p>

                <div className="flex flex-wrap justify-center sm:justify-start gap-2 mb-4">
                  {selectedBooking.seatNumbers.map((s) => {
                    const isSelected = selectedSeatsToRemove.some(
                      (r) => r.row === s.row && r.seat === s.seat
                    );
                    return (
                      <button
                        key={`${s.row}-${s.seat}`}
                        onClick={() => toggleSeatSelection(s)}
                        className={`px-3 py-1 rounded text-xs sm:text-sm ${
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

                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center sm:justify-start">
                  <Button
                    onClick={() => setShowConfirmPopup(true)}
                    className="bg-red-600 hover:bg-red-700 text-white px-3 sm:px-4 py-2 rounded-md text-sm sm:text-base w-full sm:w-auto"
                  >
                    <XCircle className="w-4 sm:w-5 h-4 sm:h-5 mr-2" /> Remove Seats
                  </Button>

                  <Button
                    onClick={() =>
                      navigate(
                        `/book-ticket/editticket/${selectedBooking.movieId}?booking=${selectedBooking.bookingId}`
                      )
                    }
                    className="bg-green-600 hover:bg-green-700 text-white px-3 sm:px-4 py-2 rounded-md text-sm sm:text-base w-full sm:w-auto"
                  >
                    ➕ Add New Seats
                  </Button>
                </div>
              </div>

              <div className="border rounded-lg p-4 shadow-sm">
                <h4 className="text-lg sm:text-xl font-semibold mb-3 text-center sm:text-left">
                  Modify Snacks
                </h4>
                <p className="text-gray-600 text-xs sm:text-sm mb-3 text-center sm:text-left">
                  Add or remove snacks for your movie
                </p>
                <div className="flex justify-center sm:justify-start">
                  <Button
                    onClick={handleModifySnacks}
                    className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md text-sm sm:text-base w-full sm:w-auto"
                  >
                    Modify Snacks
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MOVIE TICKET QR POPUP */}
      {showTicketQR && ticketQRBooking && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-5"
          onClick={() => setShowTicketQR(false)}
        >
          <div
            className="relative w-full max-w-[390px] overflow-hidden rounded-[24px] border border-white/10 bg-slate-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 2:3 movie ticket poster */}
            <div className="relative aspect-[2/3] w-full overflow-hidden">
              <img
                src={
                  ticketQRBooking.poster ||
                  "https://cdn.pixabay.com/photo/2015/04/23/22/00/movie-739437_960_720.jpg"
                }
                alt={ticketQRBooking.movieName}
                className="absolute inset-0 h-full w-full object-cover"
              />

              {/* Cinematic overlay */}
              <div className="absolute inset-0 bg-black/25" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/10 to-black/95" />

              {/* Close */}
              <button
                onClick={() => setShowTicketQR(false)}
                className="absolute right-3 top-3 z-40 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-xl transition hover:bg-white"
                aria-label="Close ticket QR"
              >
                <X className="h-5 w-5" />
              </button>

              {/* EVERYTHING CENTERED */}
              <div className="absolute inset-0 z-20 flex flex-col items-center text-center">
                {/* Header */}
                <div className="w-full px-12 pt-5">
                  <div className="mx-auto inline-flex rounded-full bg-black/60 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.22em] text-white/85 backdrop-blur-sm">
                    Movie Ticket
                  </div>

                  <h2 className="mt-2 break-words text-center text-xl font-extrabold leading-tight text-white drop-shadow-lg sm:text-2xl">
                    {ticketQRBooking.movieName}
                  </h2>

                  <p className="mt-1 text-center text-[10px] font-medium text-white/75">
                    Booking confirmed
                  </p>
                </div>

                {/* QR CENTER */}
                <div className="absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2">
                  <div className="rounded-[20px] bg-white p-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.55)]">
                    <img
                      src={getTicketQRUrl(ticketQRBooking)}
                      alt="Movie ticket QR code"
                      className="h-[205px] w-[205px] object-contain sm:h-[220px] sm:w-[220px]"
                    />
                  </div>
                </div>

                {/* DETAILS CENTERED */}
                <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center px-5 pb-4 sm:pb-5">
                  <div className="w-full rounded-2xl border border-white/10 bg-black/50 p-4 text-center backdrop-blur-md">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                      <div className="text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-white/55">
                          Date
                        </span>
                        <p className="mt-1 text-xs font-bold text-white">
                          {new Date(ticketQRBooking.date).toLocaleDateString("en-GB")}
                        </p>
                      </div>

                      <div className="text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-white/55">
                          Show Time
                        </span>
                        <p className="mt-1 text-xs font-bold text-white">
                          {formatTimeTo12Hour(ticketQRBooking.timing)}
                        </p>
                      </div>

                      <div className="text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-white/55">
                          Seats
                        </span>
                        <p className="mt-1 text-[10px] font-bold leading-snug text-white sm:text-xs">
                          {ticketQRBooking.seatNumbers
                            .map((s) => `R${s.row}-S${s.seat}`)
                            .join(", ")}
                        </p>
                      </div>

                      <div className="text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-white/55">
                          Booking ID
                        </span>
                        <p className="mt-1 break-all text-[10px] font-bold text-white sm:text-xs">
                          {ticketQRBooking.bookingId}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 text-center text-[9px] font-medium text-white/65">
                    Scan this QR code at the theatre entry
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success Popup */}
      {showSuccessPopup && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-sm sm:max-w-md md:max-w-lg p-5 sm:p-6 shadow-2xl text-center mx-auto">
            <CheckCircle2 className="mx-auto w-12 h-12 text-green-500 mb-4" />
            <h2 className="text-lg sm:text-xl font-bold mb-2">Success!</h2>
            <p className="text-gray-700 text-sm sm:text-base mb-4">
              {successMessage}
            </p>
            <button
              onClick={() => setShowSuccessPopup(false)}
              className="mt-2 bg-green-500 text-white px-4 py-2 rounded-full hover:bg-green-600 transition"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Confirm Removal Popup */}
      {showConfirmPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center animate-[fadeIn_0.3s_ease-out]">
            <XCircle className="mx-auto w-12 h-12 text-red-500 mb-4" />
            <h2 className="text-xl font-bold mb-2">Confirm Removal</h2>
            <p className="text-gray-700 mb-4">
              Are you sure you want to remove the selected seats?
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mt-4">
              <button
                onClick={() => {
                  handleRemoveSeats();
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

      {/* Cancel Booking Confirmation Popup */}
      {showCancelPopup && bookingToCancel && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl text-center animate-[fadeIn_0.3s_ease-out]">
            <XCircle className="mx-auto w-12 h-12 text-red-500 mb-4" />
            <h2 className="text-xl font-bold mb-2">Cancel Booking</h2>
            <p className="text-gray-700 mb-4">
              Are you sure you want to cancel this booking?
            </p>
            
            {bookingToCancel.paymentStatus === "paid" && (
              <div className="bg-red-100 border border-red-300 rounded-lg p-3 mb-4">
                <p className="text-red-700 text-sm">
                  ⚠️ This is a <strong>PAID booking</strong>. Paid bookings cannot be cancelled online.
                  Please contact customer support for assistance.
                </p>
              </div>
            )}
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 text-left">
              <p className="text-sm text-yellow-800">
                <strong>Movie:</strong> {bookingToCancel.movieName}
              </p>
              <p className="text-sm text-yellow-800">
                <strong>Date:</strong>{" "}
                {new Date(bookingToCancel.date).toLocaleDateString("en-GB")}
              </p>
              <p className="text-sm text-yellow-800">
                <strong>Time:</strong> {formatTimeTo12Hour(bookingToCancel.timing)}
              </p>
              <p className="text-sm text-yellow-800">
                <strong>Seats:</strong>{" "}
                {bookingToCancel.seatNumbers
                  .map((s) => `R${s.row}-S${s.seat}`)
                  .join(", ")}
              </p>
              <p className="text-sm text-yellow-800">
                <strong>Amount:</strong> SEK {bookingToCancel.totalAmount}
              </p>
            </div>
            
            <p className="text-red-600 text-sm mb-4">
              ⚠️ This action cannot be undone. The seats will be freed up for others to book.
            </p>
            
            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mt-4">
              <button
                onClick={handleCancelBooking}
                disabled={cancelling || bookingToCancel.paymentStatus === "paid"}
                className={`px-4 py-2 rounded-full transition ${
                  bookingToCancel.paymentStatus === "paid"
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-red-500 hover:bg-red-600 text-white"
                }`}
              >
                {cancelling ? "Cancelling..." : "Yes, Cancel Booking"}
              </button>
              <button
                onClick={() => {
                  setShowCancelPopup(false);
                  setBookingToCancel(null);
                }}
                className="bg-gray-300 px-4 py-2 rounded-full hover:bg-gray-400 transition"
              >
                No, Keep Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookings;