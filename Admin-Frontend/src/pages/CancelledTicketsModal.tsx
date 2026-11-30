// src/components/Dashboard/CancelledTicketsModal.tsx
import React, { useEffect, useMemo, useState } from "react";
import { X, Ticket, Users, TrendingUp, Calendar, Clock } from "lucide-react";

interface SeatType {
  row: number;
  seat: number;
}

interface CancelledBooking {
  bookingId: string;
  name: string;
  email: string;
  phone: string;
  movieName: string;
  date: string;
  timing: string;
  seatNumbers: SeatType[];
  totalAmount: number;
  paymentStatus: string;
  cancelledBy?: string;
  cancelledAt?: string;
  totalSeatsSelected?: number;
}

interface CancelledTicketsModalProps {
  isOpen: boolean;
  onClose: () => void;
  movieTitle: string;
  cancelledBookings: CancelledBooking[];
}

const CancelledTicketsModal: React.FC<CancelledTicketsModalProps> = ({
  isOpen,
  onClose,
  movieTitle,
  cancelledBookings: allCancelled,
}) => {
  const [movieFilter, setMovieFilter] = useState("All");
  const [screeningFilter, setScreeningFilter] = useState("All");

  // Reset filters each time the modal opens
  useEffect(() => {
    if (isOpen) {
      setMovieFilter("All");
      setScreeningFilter("All");
    }
  }, [isOpen]);

  const screeningKey = (b: CancelledBooking) =>
    `${new Date(b.date).toISOString().slice(0, 10)}|${b.timing}`;

  const movieOptions = useMemo(
    () => Array.from(new Set(allCancelled.map((b) => b.movieName).filter(Boolean))).sort(),
    [allCancelled],
  );

  const byMovie = useMemo(
    () => (movieFilter === "All" ? allCancelled : allCancelled.filter((b) => b.movieName === movieFilter)),
    [allCancelled, movieFilter],
  );

  const screeningOptions = useMemo(() => {
    const keys = Array.from(new Set(byMovie.filter((b) => b.date).map(screeningKey)));
    return keys.sort();
  }, [byMovie]);

  const cancelledBookings = useMemo(
    () => (screeningFilter === "All" ? byMovie : byMovie.filter((b) => b.date && screeningKey(b) === screeningFilter)),
    [byMovie, screeningFilter],
  );

  if (!isOpen) return null;

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const totalSeats = cancelledBookings.reduce(
    (sum, b) => sum + (b.totalSeatsSelected || b.seatNumbers?.length || 0),
    0
  );

  const totalAmount = cancelledBookings.reduce(
    (sum, b) => sum + (b.totalAmount || 0),
    0
  );

  const uniqueMovies = new Set(cancelledBookings.map((b) => b.movieName)).size;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b bg-gradient-to-r from-red-600 to-red-700 text-white rounded-t-lg">
          <div>
            <div className="flex items-center gap-2">
              <Ticket className="h-5 w-5" />
              <h3 className="text-xl font-bold">Cancelled Tickets</h3>
            </div>
            <p className="text-sm opacity-90 mt-1">
              {movieTitle} • {cancelledBookings.length} cancelled booking(s)
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 p-1 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Filters: movie → screening */}
        <div className="flex flex-col sm:flex-row gap-3 px-6 pt-4">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">Movie</label>
            <select
              value={movieFilter}
              onChange={(e) => {
                setMovieFilter(e.target.value);
                setScreeningFilter("All");
              }}
              className="w-full border rounded-lg px-3 py-2 bg-white text-sm"
            >
              <option value="All">All Movies</option>
              {movieOptions.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">Screening Date &amp; Time</label>
            <select
              value={screeningFilter}
              onChange={(e) => setScreeningFilter(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 bg-white text-sm"
            >
              <option value="All">All Screenings</option>
              {screeningOptions.map((k) => {
                const [d, t] = k.split("|");
                return (
                  <option key={k} value={k}>
                    {formatDate(d)} · {t}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="sm:w-48 flex items-end">
            <div className="w-full rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-center">
              <p className="text-xs text-red-600 font-medium">Total Cancelled Tickets</p>
              <p className="text-xl font-bold text-red-700">{totalSeats}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {cancelledBookings.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🎟️</div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No Cancelled Tickets
              </h3>
              <p className="text-gray-500">
                There are no cancelled tickets for {movieFilter === "All" ? movieTitle : movieFilter}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-red-600 font-medium">
                        Total Cancelled
                      </p>
                      <p className="text-2xl font-bold text-red-700">
                        {cancelledBookings.length}
                      </p>
                    </div>
                    <Ticket className="h-8 w-8 text-red-500 opacity-50" />
                  </div>
                </div>

                <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-orange-600 font-medium">
                        Total Seats
                      </p>
                      <p className="text-2xl font-bold text-orange-700">
                        {totalSeats}
                      </p>
                    </div>
                    <Users className="h-8 w-8 text-orange-500 opacity-50" />
                  </div>
                </div>

                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-yellow-600 font-medium">
                        Total Amount
                      </p>
                      <p className="text-2xl font-bold text-yellow-700">
                        SEK {totalAmount.toFixed(2)}
                      </p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-yellow-500 opacity-50" />
                  </div>
                </div>

                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-purple-600 font-medium">
                        Unique Movies
                      </p>
                      <p className="text-2xl font-bold text-purple-700">
                        {uniqueMovies}
                      </p>
                    </div>
                    <Calendar className="h-8 w-8 text-purple-500 opacity-50" />
                  </div>
                </div>
              </div>

              {/* Cancelled Bookings Table */}
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        S.No
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Booking ID
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Customer
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Movie
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Show Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Time
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Seats
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Cancelled By
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Cancelled At
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {cancelledBookings.map((booking, idx) => (
                      <tr key={booking.bookingId} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3 text-sm font-mono font-medium text-red-600">
                          {booking.bookingId}
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {booking.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {booking.email}
                            </p>
                            <p className="text-xs text-gray-500">
                              {booking.phone || "No phone"}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {booking.movieName}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-gray-400" />
                            {formatDate(booking.date)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-gray-400" />
                            {booking.timing}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {booking.seatNumbers?.map((seat, i) => (
                              <span
                                key={i}
                                className="inline-block px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-medium"
                              >
                                R{seat.row}-S{seat.seat}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-red-600">
                          SEK {(booking.totalAmount || 0).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {booking.cancelledBy || "User"}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {formatDateTime(booking.cancelledAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50 rounded-b-lg">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
            <div className="text-sm text-gray-600">
              Total Cancelled Amount:{" "}
              <span className="font-bold text-red-600">
                SEK {totalAmount.toFixed(2)}
              </span>
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CancelledTicketsModal;