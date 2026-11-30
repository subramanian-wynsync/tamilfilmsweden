import React, { useEffect, useState } from "react";
import {
  Users,
  TrendingUp,
  Clock,
  Download,
  BookOpen,
  Hash,
  Calculator,
  User,
  Users as ExtraUsers,
  Utensils,
  Ticket,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import axios from "axios";
import { Link } from "react-router-dom";
import { backend_url } from "@/config";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import CancelledTicketsModal from "./CancelledTicketsModal"
import PaymentMethodAndSeatPopup from "./PaymentMethodAndSeatPopup";
import { toast } from "sonner";  // Added
interface Booking {
  bookingId: string;
  name: string;
  email: string;
  phone: string;
  seatNumbers: { row: number; seat: number }[];
  date: string;
  timing: string;
  paymentStatus: string;
  ticketType: string;
  collectorChangedFrom: string;
  totalAmount: number;
  collectorType?: string;
  adult?: number;
  kids?: number;
  extra?: number;
  totalSeatsSelected?: number;
  paymentComment?: string;
  BankDetailSendBy?: string;
  paidAt?: string; // ✅ ADD THIS
  ticketNumber?: number;
  assignTo?: string;
  createdAt?: string;
  movieName?: string;
  movieId?: string;
  isCancelled?: boolean;
  cancelledAt?: string;
  cancelledBy?: string;
  statusBeforeCancel?: string;
  paymentReminderSentAt?: string;
  paymentReminderCount?: number;
  balanceDue?: number;
}

interface BookingStats {
  totalBookings: number;
  totalSeats: number;
  totalAdultTickets: number;
  totalKidsTickets: number;
  totalExtraTickets: number;
  totalAmount: number;
  totalPaidAmount: number;
  totalPendingAmount: number;
}

interface Order {
  _id: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  bookingId: string;
  Seats: any[];
  movieName: string;
  showdate: string;
  showTime: string;
  items: Array<{
    name: string;
    price: number;
    qty: number;
    lineTotal: number;
  }>;
  totalAmount: number;
  paymentStatus: string;
  collectorType: string;
  collectorId: string;
  userdetails: {
    totalAmount: number;
    adult: number;
    kids: number;
    totalSeatsSelected: number;
    paymentStatus: string;
    collectorChangedFrom: string;
  };
  createdAt: string;
}

const Dashboard = () => {
  const backendurl = backend_url;
  // Add these with your other state declarations
  const [selectedAssignTo, setSelectedAssignTo] = useState("All");
  const [filterMode, setFilterMode] = useState("account"); // "account" or "assign"

  // Add these lines with your other state declarations
  // Add these with your other state declarations
  const [selectedAccountType, setSelectedAccountType] = useState("All");
  const [showSeatModal, setShowSeatModal] = useState(false);
  const [selectedSeatBooking, setSelectedSeatBooking] = useState<any>(null);
  const [showSnackPaymentModal, setShowSnackPaymentModal] = useState(false);
  const [selectedSnackBooking, setSelectedSnackBooking] = useState<any>(null);
  const [snackPaymentBankDetail, setSnackPaymentBankDetail] = useState("All");
  // State Variables
  const [allMovies, setAllMovies] = useState<any[]>([]);
  const [selectedMovie, setSelectedMovie] = useState<any>(null);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [paymentStatus, setPaymentStatus] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingToggleIndex, setPendingToggleIndex] = useState<number | null>(
    null,
  );
  const [showWaitingModal, setShowWaitingModal] = useState(false);
  const [waitingModalType, setWaitingModalType] = useState<"payment" | "snacks">("payment");
  const [pendingPaymentArgs, setPendingPaymentArgs] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [totalShow, setTotalShows] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [selectedShow, setSelectedShow] = useState("All");
  const [showsList, setShowsList] = useState<any[]>([]);
  const [userId, setuserId] = useState("");
  const role = sessionStorage.getItem("role") || "";
  const [BankdetailName, setBankdetailName] = useState("All");
  const [selectedAccountName, setSelectedAccountName] = useState("All");
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear().toString(),
  );
  const [overallYearStats, setOverallYearStats] = useState({
    totalBookings: 0,
    totalRevenue: 0,
    paidRevenue: 0,
    pendingRevenue: 0,
  });
  const [collectors, setCollectors] = useState<{ _id: string; name: string }[]>(
    [],
  );
  const [selectedCollector, setSelectedCollector] = useState("All");

  const [showCancelledTicketsModal, setShowCancelledTicketsModal] = useState(false);
  const [selectedMovieForCancelled, setSelectedMovieForCancelled] = useState<any>(null);
  const [cancelledBookings, setCancelledBookings] = useState<any[]>([]);
  // Dynamic Stats based on filtered data
  const [filteredStats, setFilteredStats] = useState<BookingStats>({
    totalBookings: 0,
    totalSeats: 0,
    totalAdultTickets: 0,
    totalKidsTickets: 0,
    totalExtraTickets: 0,
    totalAmount: 0,
    totalPaidAmount: 0,
    totalPendingAmount: 0,
  });
  const [showRevenueModal, setShowRevenueModal] = useState(false);
  // Add this with your other state declarations
  // Add with your other state declarations
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingBookingId, setDeletingBookingId] = useState<string | null>(
    null,
  );
  const [deletingBookingIndex, setDeletingBookingIndex] = useState<
    number | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteStep, setDeleteStep] = useState(1); // 1: confirm, 2: type confirm, 3: deleting
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterModalValues, setFilterModalValues] = useState({
    movie: selectedMovie?._id || "All",
    year: new Date().getFullYear().toString(),
    show: "All",
    accountDetails: "All",
    paymentStatus: "All",
    accountType: "All",
    collector: "All",
    search: "",
  });
  // Add these state variables
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [showErrorToast, setShowErrorToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [showOnlyAvailableMovies, setShowOnlyAvailableMovies] = useState(true);
  const [availableMovies, setAvailableMovies] = useState<any[]>([]);
  const [showPaymentMethodPopup, setShowPaymentMethodPopup] = useState(false);
  const [selectedBookingForPopup, setSelectedBookingForPopup] = useState<any>(null);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [editingCommentBooking, setEditingCommentBooking] = useState<any>(null);
  const [commentText, setCommentText] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [, setShowFullComment] = useState(false);


  // Add these helper functions
  const showSuccessMessage = (message: string) => {
    setToastMessage(message);
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3000);
  };

  const showErrorMessage = (message: string) => {
    setToastMessage(message);
    setShowErrorToast(true);
    setTimeout(() => setShowErrorToast(false), 3000);
  };

  // ── Admin: Cancel Booking (keeps data, frees seats) ─────────────
  const [bookingActionBusy, setBookingActionBusy] = useState<string | null>(null);
  const adminDisplayName = () =>
    sessionStorage.getItem("username") || sessionStorage.getItem("name") || "Admin";

  const patchBookingLocally = (bookingId: string, patch: Partial<Booking>) => {
    const apply = (list: Booking[]) =>
      list.map((bk) => (bk.bookingId === bookingId ? { ...bk, ...patch } : bk));
    setBookings((prev) => apply(prev));
    setAllBookings((prev) => apply(prev));
  };

  const handleAdminCancelBooking = async (bookingId: string, customerName?: string) => {
    const ok = window.confirm(
      `Cancel booking ${bookingId}${customerName ? ` for ${customerName}` : ""}?\n\n` +
        "The customer's details and booking history are kept, the status becomes Cancelled, " +
        "and the seats become available for new bookings.",
    );
    if (!ok) return false;
    setBookingActionBusy(bookingId);
    try {
      const res = await axios.put(`${backendurl}/dashboard/booking/${bookingId}/cancel`, {
        adminName: adminDisplayName(),
      });
      const d = res.data?.data || {};
      patchBookingLocally(bookingId, {
        isCancelled: true,
        paymentStatus: "cancelled",
        cancelledAt: d.cancelledAt,
        cancelledBy: d.cancelledBy,
        statusBeforeCancel: d.statusBeforeCancel,
      });
      toast.success(`Booking ${bookingId} cancelled — seats released`);
      return true;
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Could not cancel booking");
      return false;
    } finally {
      setBookingActionBusy(null);
    }
  };

  // ── Admin: Send Payment Reminder (pending bookings only) ────────
  const handleSendPaymentReminder = async (bookingId: string) => {
    setBookingActionBusy(bookingId);
    try {
      const res = await axios.post(`${backendurl}/dashboard/booking/${bookingId}/payment-reminder`, {
        adminName: adminDisplayName(),
      });
      const d = res.data?.data || {};
      patchBookingLocally(bookingId, {
        paymentReminderSentAt: d.paymentReminderSentAt,
        paymentReminderCount: d.paymentReminderCount,
      });
      toast.success(res.data?.message || "Payment reminder sent");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Could not send payment reminder");
    } finally {
      setBookingActionBusy(null);
    }
  };

  const fetchCancelledTickets = async (movieId: string, movieName: string) => {
    try {
      const response = await axios.get(`${backendurl}/dashboard/pending`, {
        params: {
          movieId: movieId === "All" ? "All" : movieId,
          movieName: movieName === "All" ? "All" : movieName,
        },
      });

      const allBookings = response.data.data || [];
      const cancelled = allBookings.filter(
        (booking: any) => booking.isCancelled === true || booking.paymentStatus === "cancelled"
      );

      setCancelledBookings(cancelled);
    } catch (error) {
      console.error("Error fetching cancelled tickets:", error);
      setCancelledBookings([]);
    }
  };

  // Add toast components at the end of your main return, before the last </div>
  {
    showSuccessToast && (
      <div className="fixed top-4 right-4 z-50 animate-slide-in">
        <div className="bg-green-50 border border-green-200 rounded-lg shadow-lg p-4 max-w-sm">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <svg
                  className="h-5 w-5 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-green-800">
                {toastMessage}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  {
    showErrorToast && (
      <div className="fixed top-4 right-4 z-50 animate-slide-in">
        <div className="bg-red-50 border border-red-200 rounded-lg shadow-lg p-4 max-w-sm">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                <svg
                  className="h-5 w-5 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">{toastMessage}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Snacks data state
  const [snacksData, setSnacksData] = useState<any[]>([]);

  // Utility formatters
  const formatTime = (timeString: string) => {
    if (!timeString) return "";
    const [hour, minute] = timeString.split(":").map(Number);
    const date = new Date();
    date.setHours(hour, minute, 0, 0);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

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

  // Fetch snacks data
  useEffect(() => {
    const fetchSnacksData = async () => {
      try {
        const response = await axios.get(`${backendurl}/snacksorder/all`);
        if (response.data.success) {
          setSnacksData(response.data.orders || []);
        }
      } catch (error) {
        console.error("Error fetching snacks data:", error);
      }
    };
    fetchSnacksData();
  }, [backendurl]);

  // Get snacks amount for a specific booking - ADD SAFE ACCESS
  const getSnacksAmount = (bookingId: string) => {
    const order = snacksData.find((order) => order.bookingId === bookingId);
    if (
      order &&
      order.totalAmount !== undefined &&
      order.totalAmount !== null
    ) {
      return Number(order.totalAmount) || 0;
    }
    return 0;
  };

  // Get ticket amount for a specific booking - ADD SAFE ACCESS
  // Get ticket amount for a specific booking - UPDATED to handle both types
  const getTicketAmount = (booking: any) => {
    if (!booking) return 0;

    // If it's a Booking object from the main table
    if (booking.totalAmount !== undefined && booking.totalAmount !== null) {
      return Number(booking.totalAmount) || 0;
    }

    // If it's a seat modal object, try to find the original booking
    if (booking.bookingId) {
      const originalBooking = bookings.find(
        (b) => b.bookingId === booking.bookingId,
      );
      if (originalBooking && originalBooking.totalAmount !== undefined) {
        return Number(originalBooking.totalAmount) || 0;
      }
    }

    return 0;
  };
  // Mark only ticket as unpaid (from seat modal)
  const handleMarkTicketUnpaid = async (bookingId: string, index: number) => {
    try {
      const booking = bookings[index];
      const snackOrder = snacksData.find(
        (order) => order.bookingId === bookingId,
      );
      const snackAmount = snackOrder ? getSnacksAmount(bookingId) : 0;
      const isSnackPending =
        snackOrder && snackOrder.paymentStatus?.toLowerCase() === "pending";

      let confirmMsg = `Mark TICKET ONLY as PENDING?\n\n`;
      confirmMsg += `Booking ID: ${bookingId}\n`;
      confirmMsg += `Customer: ${booking.name}\n`;
      confirmMsg += `Ticket Amount: SEK ${booking.totalAmount || 0}\n`;

      if (snackAmount > 0) {
        if (isSnackPending) {
          confirmMsg += `Snacks: SEK ${snackAmount.toFixed(2)} (already pending)\n`;
        } else {
          confirmMsg += `Snacks: SEK ${snackAmount.toFixed(2)} (will remain paid)\n`;
        }
      }

      confirmMsg += `\nThis will mark only the TICKET as pending. Continue?`;

      if (!window.confirm(confirmMsg)) {
        return;
      }

      // Update only ticket payment status
      const bookingRes = await axios.put(
        `${backendurl}/dashboard/booking/${bookingId}/update`,
        {
          paymentStatus: "pending",
          unPaidByID: "Admin",
          unPaidByName: "Online",
          collectorType: "Admin",
        },
      );

      if (bookingRes.data.success) {
        // Update local booking state
        const updatedBooking = {
          ...booking,
          paymentStatus: "pending",
          collectorType: "Admin",
        };

        // Update bookings state
        const updatedBookings = bookings.map((b) =>
          b.bookingId === bookingId ? updatedBooking : b,
        );

        setBookings(updatedBookings);
        setAllBookings((prev) =>
          prev.map((b) => (b.bookingId === bookingId ? updatedBooking : b)),
        );

        // Recalculate stats
        const newStats = calculateFilteredStats(updatedBookings);
        setFilteredStats(newStats);

        // Success message
        let successMsg = `✅ Ticket marked as PENDING\n\n`;
        successMsg += `Booking ID: ${bookingId}\n`;
        successMsg += `Ticket: SEK ${booking.totalAmount || 0}\n`;

        if (snackAmount > 0) {
          if (isSnackPending) {
            successMsg += `Snacks: Already pending\n`;
          } else {
            successMsg += `Snacks: Remain paid\n`;
          }
        }

        alert(successMsg);
      }
    } catch (err) {
      console.error("Error marking ticket as pending:", err);
      alert("❌ Error marking ticket as pending. Please try again.");
    }
  };
  // Add this function with your other functions (like handleMarkUnpaid, handleDownloadExcel, etc.)
  // Update the handleDeleteBooking function
  // Update the handleDeleteBooking function - no reason needed
  // Update the handleDeleteBooking function to send user info
  const handleDeleteBooking = async () => {
    if (!deletingBookingId || deletingBookingIndex === null) return;

    setIsDeleting(true);

    try {
      // Get user info from session storage
      const userRole = sessionStorage.getItem("role");
      const userId = sessionStorage.getItem("id");
      const userName = sessionStorage.getItem("name");

      // Double check admin role
      if (userRole !== "admin") {
        showErrorMessage("❌ Only Admin can delete bookings!");
        setIsDeleting(false);
        setDeleteStep(1);
        return;
      }

      // Call the delete API with user info
      const response = await axios.delete(
        `${backendurl}/dashboard/booking/${deletingBookingId}/delete`,
        {
          data: {
            userRole,
            userId,
            userName,
          },
        },
      );

      if (response.data.success) {
        // Success - close all modals and update state
        const bookingIndex = deletingBookingIndex;

        // Remove from bookings
        const updatedBookings = bookings.filter((_, i) => i !== bookingIndex);
        const updatedAllBookings = allBookings.filter(
          (b) => b.bookingId !== deletingBookingId,
        );

        setBookings(updatedBookings);
        setAllBookings(updatedAllBookings);

        // Remove snack orders
        setSnacksData((prev) =>
          prev.filter((order) => order.bookingId !== deletingBookingId),
        );

        // Recalculate stats
        const newStats = calculateFilteredStats(updatedBookings);
        setFilteredStats(newStats);

        // Close payment modal if open
        setShowModal(false);
        setPendingToggleIndex(null);

        // Show success message in a small centered alert
        setTimeout(() => {
          setShowDeleteModal(false);
          setDeletingBookingId(null);
          setDeletingBookingIndex(null);
          setIsDeleting(false);
          setDeleteStep(1);

          // Show success toast/message
          showSuccessMessage(
            `✅ Booking ${deletingBookingId} deleted successfully by ${userName || "Admin"}!`,
          );
        }, 1500);
      } else {
        throw new Error(response.data.message || "Delete failed");
      }
    } catch (err) {
      console.error("Error deleting booking:", err);

      // Show error
      setShowDeleteModal(false);
      setDeletingBookingId(null);
      setDeletingBookingIndex(null);
      setIsDeleting(false);
      setDeleteStep(1);

      // Show error message
      showErrorMessage(
        `❌ ${err.response?.data?.message || err.message || "Failed to delete booking"}`,
      );
    }
  };

  // Calculate total paid snacks amount from filtered bookings - ADD SAFE ACCESS
  const getTotalPaidSnacksAmount = () => {
    if (!bookings || !Array.isArray(bookings)) return 0;

    return bookings.reduce((total, booking) => {
      const snackOrder = snacksData.find(
        (order) => order.bookingId === booking?.bookingId,
      );
      if (snackOrder && snackOrder.paymentStatus?.toLowerCase() === "paid") {
        return total + (getSnacksAmount(booking.bookingId) || 0);
      }
      return total;
    }, 0);
  };

  // Calculate total pending snacks amount from filtered bookings - ADD SAFE ACCESS
  const getTotalPendingSnacksAmount = () => {
    if (!bookings || !Array.isArray(bookings)) return 0;

    return bookings.reduce((total, booking) => {
      const snackOrder = snacksData.find(
        (order) => order.bookingId === booking?.bookingId,
      );
      if (snackOrder && snackOrder.paymentStatus?.toLowerCase() !== "paid") {
        return total + (getSnacksAmount(booking.bookingId) || 0);
      }
      return total;
    }, 0);
  };

  // Calculate filtered stats dynamically
  const calculateFilteredStats = (filteredBookings: Booking[]) => {
    let totalBookings = filteredBookings.length;
    let totalSeats = 0;
    let totalAdultTickets = 0;
    let totalExtraTickets = 0;
    let totalAmount = 0;
    let totalPaidAmount = 0;
    let totalPendingAmount = 0;

    filteredBookings.forEach((booking) => {
      totalSeats +=
        booking.totalSeatsSelected || booking.seatNumbers?.length || 0;
      totalAdultTickets += booking.adult || 0;
      totalExtraTickets += booking.kids || 0;
      totalAmount += booking.totalAmount || 0;

      if (booking.paymentStatus?.toLowerCase() === "paid") {
        totalPaidAmount += booking.totalAmount || 0;
      } else {
        totalPendingAmount += booking.totalAmount || 0;
      }
    });

    return {
      totalBookings,
      totalSeats,
      totalAdultTickets,
      totalKidsTickets: totalExtraTickets,
      totalExtraTickets: totalExtraTickets,
      totalAmount,
      totalPaidAmount,
      totalPendingAmount,
    };
  };

  // Fetch overall year revenue
  useEffect(() => {
    if (!selectedYear) return;

    const fetchOverallYearRevenue = async () => {
      try {
        const res = await axios.get(
          `${backendurl}/dashboard/overall-year-revenue`,
          {
            params: { year: selectedYear },
          },
        );

        if (res.data.success) {
          setOverallYearStats(res.data.data);
        }
      } catch (err) {
        console.error("Overall year revenue error", err);
      }
    };

    fetchOverallYearRevenue();
  }, [selectedYear]);

  // Fetch collectors
  useEffect(() => {
    const fetchCollectors = async () => {
      try {
        const res = await axios.get(`${backendurl}/collectors/getcollectors`);
        setCollectors(res.data.collectors || []);
      } catch (err) {
        console.error("Error fetching collectors:", err);
      }
    };
    fetchCollectors();
  }, [backendurl]);

  // Fetch movies

  // Update the fetchMovies useEffect:
  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const userId = sessionStorage.getItem("id");

        if (showOnlyAvailableMovies) {
          // Fetch only available movies from MovieGroup
          const response = await axios.get(
            `${backendurl}/movie/get-available-movies`,
            {
              params: { userId },
            },
          );
          setAllMovies(response.data?.data || []);
          setAvailableMovies(response.data?.data || []);
        } else {
          // Fetch all movies (existing logic)
          const response = await axios.post(`${backendurl}/movie/getmovie`, {
            userId,
          });
          setuserId(userId || "");
          const data = response.data?.data || [];
          const reversedData = [...data].reverse();
          setAllMovies(reversedData);
          setAvailableMovies([]); // Clear available movies when showing all
        }
      } catch (err: any) {
        console.error("❌ Error fetching movies:", err.message);
      }
    };

    fetchMovies();
  }, [backendurl, showOnlyAvailableMovies]); // Add showOnlyAvailableMovies as dependency

  // Fetch dashboard data when movie changes
  useEffect(() => {
    const movieId = selectedMovie?._id || "All";
    const movieName = selectedMovie?.title || "All";

    const fetchData = async () => {
      try {
        // Fetch bookings data using movieId
        // 🧠 Decide what to send based on toggle state
        const currentMovieId = showOnlyAvailableMovies
          ? "current"
          : selectedMovie?._id || "All";
        const currentMovieName = selectedMovie?.title || "All";

        // 🧾 Fetch pending bookings
        const pendingResp = await axios.get(`${backendurl}/dashboard/pending`, {
          params: {
            movieId: currentMovieId,
            movieName: currentMovieName,
            paymentStatus: "pending",
          },
        });

        // 🧾 Fetch paid bookings
        const paidResp = await axios.get(`${backendurl}/dashboard/pending`, {
          params: {
            movieId: currentMovieId,
            movieName: currentMovieName,
            paymentStatus: "paid",
          },
        });

        const combined = [
          ...(pendingResp.data.data || []),
          ...(paidResp.data.data || []),
        ];
        console.log('🔍 DEBUG - Combined bookings:', combined.map(b => ({
          bookingId: b.bookingId,
          name: b.name,
          paymentComment: b.paymentComment,
          hasComment: !!b.paymentComment,
          allKeys: Object.keys(b)
        })));

        setAllBookings(combined);
        setBookings(combined);

        // Calculate initial stats
        const initialStats = calculateFilteredStats(combined);
        setFilteredStats(initialStats);

        // Total shows - Use movieId
        const totalShowResp = await axios.get(
          `${backendurl}/dashboard/totalshow`,
          {
            params: {
              movieId: movieId, // Use movieId directly

              filterType: showOnlyAvailableMovies ? "current" : "all",
              showOnlyAvailable: showOnlyAvailableMovies,
            },
          },
        );

        if (totalShowResp.data.success) {
          const showsData = totalShowResp.data;
          setTotalShows(showsData.totalShows);
          setShowsList(showsData.shows || []);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      }
    };

    fetchData();
  }, [selectedMovie, backendurl, showOnlyAvailableMovies]); // Add showOnlyAvailableMovies as dependency

  // Filtering logic
  //   useEffect(() => {
  //     let filtered = [...allBookings];

  //     // Apply filters
  //     if (paymentStatus !== "All") {
  //       filtered = filtered.filter(
  //         (b) => b.paymentStatus?.toLowerCase() === paymentStatus.toLowerCase()
  //       );
  //     }

  //     if (searchQuery.trim()) {
  //       const q = searchQuery.toLowerCase();
  //       filtered = filtered.filter(
  //         (b) =>
  //           b.bookingId?.toLowerCase().includes(q) ||
  //           b.name?.toLowerCase().includes(q) ||
  //           b.email?.toLowerCase().includes(q) ||
  //           b.phone?.toLowerCase().includes(q)
  //       );
  //     }

  //     if (selectedYear !== "All") {
  //       filtered = filtered.filter(
  //         (b) => new Date(b.date).getFullYear().toString() === selectedYear
  //       );
  //     }

  //     if (selectedShow !== "All") {
  //       const selectedShowObj = showsList.find((s) => s._id === selectedShow);
  //       if (selectedShowObj) {
  //         filtered = filtered.filter(
  //           (b) =>
  //             new Date(b.date).toDateString() ===
  //               new Date(selectedShowObj.date).toDateString() &&
  //             b.timing === selectedShowObj.time
  //         );
  //       }
  //     }

  //     if (selectedCollector !== "All") {
  //       if (selectedCollector === "Online") {
  //         filtered = filtered.filter((b) => b.collectorChangedFrom === "Online");
  //       } else if (selectedCollector === "videoSpeed") {
  //         filtered = filtered.filter(
  //           (b) => b.collectorChangedFrom === "videoSpeed"
  //         );
  //       } else {
  //         filtered = filtered.filter(
  //           (b) => b.collectorChangedFrom === selectedCollector
  //         );
  //       }
  //     }

  //   // In your filtering useEffect, update this section:
  // if (selectedAccountName !== "All") {
  //   if (selectedAccountName === "NotReceived") {
  //     // Not Received: BankDetailSendBy is empty/null
  //     filtered = filtered.filter(
  //       (b) => !b.BankDetailSendBy || b.BankDetailSendBy.trim() === ""
  //     );
  //   } else if (selectedAccountName === "Received") {
  //     // Received: BankDetailSendBy has any value
  //     filtered = filtered.filter(
  //       (b) => b.BankDetailSendBy && b.BankDetailSendBy.trim() !== ""
  //     );
  //   }
  // }

  //     setBookings(filtered);

  //     // Update filtered stats
  //     const newStats = calculateFilteredStats(filtered);
  //     setFilteredStats(newStats);
  //   }, [
  //     paymentStatus,
  //     searchQuery,
  //     allBookings,
  //     selectedYear,
  //     selectedShow,
  //     selectedCollector,
  //     selectedAccountName,
  //     showsList,
  //   ]);

  useEffect(() => {
    let filtered = [...allBookings];

    // 🎬 Filter by selected movie
    if (selectedMovie) {
      const movieId = selectedMovie._id;
      if (movieId) {
        filtered = filtered.filter((b) => {
          const bMovieId = (b as any).movieId;
          if (bMovieId) {
            return bMovieId === movieId;
          }
          if ((b as any).movieName && selectedMovie.title) {
            return (b as any).movieName.toLowerCase() === selectedMovie.title.toLowerCase();
          }
          return true;
        });
      }
    }

    // Apply payment status filter
    if (paymentStatus !== "All") {
      filtered = filtered.filter(
        (b) => b.paymentStatus?.toLowerCase() === paymentStatus.toLowerCase(),
      );
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (b) =>
          b.bookingId?.toLowerCase().includes(q) ||
          b.name?.toLowerCase().includes(q) ||
          b.email?.toLowerCase().includes(q) ||
          b.phone?.toLowerCase().includes(q),
      );
    }

    // Apply year filter
    if (selectedYear !== "All") {
      filtered = filtered.filter(
        (b) => new Date(b.date).getFullYear().toString() === selectedYear,
      );
    }

    // Apply show filter
    if (selectedShow !== "All") {
      const selectedShowObj = showsList.find((s) => s._id === selectedShow);
      if (selectedShowObj) {
        filtered = filtered.filter(
          (b) =>
            new Date(b.date).toDateString() ===
            new Date(selectedShowObj.date).toDateString() &&
            b.timing === selectedShowObj.time,
        );
      }
    }

    // Apply collector filter
    if (selectedCollector !== "All") {
      // Normalise spellings ("online"/"Online"/"Admin", "video speed"/"videoSpeed")
      const methodKey = (v?: string) => {
        const l = (v || "").toLowerCase().replace(/\s+/g, "");
        if (l === "online" || l === "admin") return "online";
        if (l === "videospeed" || l === "video") return "videospeed";
        return l;
      };
      const wanted = methodKey(selectedCollector);
      filtered = filtered.filter((b) => methodKey(b.collectorChangedFrom || b.ticketType) === wanted);
    }

    // Apply account type filter
    if (selectedAccountType !== "All") {
      if (selectedAccountType === "NotReceived") {
        filtered = filtered.filter(
          (b) => !b.BankDetailSendBy || b.BankDetailSendBy.trim() === "",
        );
      } else if (selectedAccountType === "Received") {
        filtered = filtered.filter(
          (b) => b.BankDetailSendBy && b.BankDetailSendBy.trim() !== "",
        );
      }
    }

    // ✅ Apply Account Name OR Assign To based on filterMode
    if (filterMode === "account") {
      if (selectedAccountName !== "All") {
        filtered = filtered.filter(
          (b) => b.BankDetailSendBy === selectedAccountName,
        );
      }
    } else {
      if (selectedAssignTo !== "All") {
        filtered = filtered.filter(
          (b) => b.assignTo === selectedAssignTo,
        );
      }
    }

    setBookings(filtered);

    // Update filtered stats
    const newStats = calculateFilteredStats(filtered);
    setFilteredStats(newStats);
  }, [
    allBookings,
    selectedMovie,
    paymentStatus,
    searchQuery,
    selectedYear,
    selectedShow,
    selectedCollector,
    selectedAccountType,
    selectedAccountName,
    selectedAssignTo,
    filterMode,
    showsList,
  ]);

  // Reset BankdetailName when modal opens
  useEffect(() => {
    if (showModal) {
      setBankdetailName("All");
    }
  }, [showModal]);

  // Mark unpaid
  // Mark unpaid - update to handle both ticket and snacks
  const handleMarkUnpaid = async (bookingId: string, index: number) => {
    try {
      const booking = bookings[index];
      const snackOrder = snacksData.find(
        (order) => order.bookingId === bookingId,
      );

      // Check if snack is already pending
      const isSnackPending =
        snackOrder && snackOrder.paymentStatus?.toLowerCase() === "pending";
      const snackAmount = snackOrder ? getSnacksAmount(bookingId) : 0;

      let confirmMsg = `Mark booking ${bookingId} as PENDING?\n\n`;
      confirmMsg += `Ticket: SEK ${booking.totalAmount || 0}\n`;

      if (snackAmount > 0) {
        if (isSnackPending) {
          confirmMsg += `Snacks: SEK ${snackAmount.toFixed(
            2,
          )} (already pending)\n`;
        } else {
          confirmMsg += `Snacks: SEK ${snackAmount.toFixed(2)}\n`;
        }
      }

      confirmMsg += `\nThis will mark ${snackAmount > 0 && !isSnackPending ? "BOTH ticket and snacks" : "ticket"
        } as pending. Continue?`;

      if (!window.confirm(confirmMsg)) {
        return;
      }

      // 1. Update booking payment status (ticket)
      const bookingRes = await axios.put(
        `${backendurl}/dashboard/booking/${bookingId}/update`,
        {
          paymentStatus: "pending",
          unPaidByID: "Admin",
          unPaidByName: "Online",
          collectorType: "Admin",
        },
      );

      // 2. Update snacks order payment status if exists and not already pending
      if (snackOrder && !isSnackPending) {
        try {
          await axios.put(
            `${backendurl}/snacksorder/mark-unpaid/${bookingId}`,
            {
              collectorType: "Admin",
              collectorId: "admin",
            },
          );
          console.log("✅ Snack order marked as PENDING");
        } catch (error) {
          console.error("Error marking snack as pending:", error);
          // Continue even if snack update fails
        }
      }

      if (bookingRes.data.success) {
        // Update local booking state
        const updatedBooking = {
          ...booking,
          paymentStatus: "pending",
          collectorType: "Admin",
        };

        // Update bookings state
        const updatedBookings = bookings.map((b) =>
          b.bookingId === bookingId ? updatedBooking : b,
        );

        setBookings(updatedBookings);
        setAllBookings((prev) =>
          prev.map((b) => (b.bookingId === bookingId ? updatedBooking : b)),
        );

        // Update snacks data state if exists and not already pending
        if (snackOrder && !isSnackPending) {
          setSnacksData((prev) =>
            prev.map((order) =>
              order.bookingId === bookingId
                ? {
                  ...order,
                  paymentStatus: "pending",
                  collectorType: "Admin",
                  collectorId: "admin",
                  BankDetailSendBy: "Unpaid",
                  userdetails: order.userdetails
                    ? {
                      ...order.userdetails,
                      paymentStatus: "pending",
                    }
                    : order.userdetails,
                }
                : order,
            ),
          );
        }

        // Recalculate stats
        const newStats = calculateFilteredStats(updatedBookings);
        setFilteredStats(newStats);

        // Show success message based on what was updated
        let successMsg = `✅ Booking ${bookingId} marked as PENDING\n\nTicket is now pending`;
        if (snackAmount > 0) {
          if (isSnackPending) {
            successMsg += `\nSnacks were already pending`;
          } else {
            successMsg += `\nSnacks are now pending`;
          }
        }
        alert(successMsg);
      }
    } catch (err) {
      console.error("Error marking as pending:", err);
      alert("❌ Error marking as pending. Please try again.");
    }
  };

  // Mark paid
  // Mark paid - CORRECTED to handle separate ticket and snack payments
  const confirmToggleStatus = async (amountToPay, payTicket, paySnacks) => {
    if (pendingToggleIndex === null || BankdetailName === "All") return;

    const booking = bookings[pendingToggleIndex];

    try {
      // Only update ticket status if ticket is being paid
      if (payTicket) {
        const bookingRes = await axios.put(
          `${backendurl}/dashboard/booking/${booking.bookingId}/payment-status`,
          {
            paymentStatus: "paid",
            collectorType: "Admin",
            BankDetailSendBy: BankdetailName,
            amountPaid: amountToPay,
            paidTicket: payTicket,
            paidSnacks: paySnacks,
          },
        );

        if (bookingRes.data.success) {
          // Update local booking state - only if ticket is paid
          const updatedBooking = {
            ...booking,
            paymentStatus: "paid",
            collectorType: "Admin",
            BankDetailSendBy: BankdetailName,
            paidAt: new Date().toISOString(), // ✅ update locally so modal shows immediately
          };

          // Update bookings state
          const updatedBookings = bookings.map((b) =>
            b.bookingId === booking.bookingId ? updatedBooking : b,
          );

          setBookings(updatedBookings);
          setAllBookings((prev) =>
            prev.map((b) =>
              b.bookingId === booking.bookingId ? updatedBooking : b,
            ),
          );

          // Recalculate stats
          const newStats = calculateFilteredStats(updatedBookings);
          setFilteredStats(newStats);
        }
      }

      // Update snacks order payment status if snacks are paid
      if (paySnacks) {
        try {
          // Try first API endpoint
          await axios.put(
            `${backendurl}/snacksorder/updatepayment/${booking.bookingId}`,
            {
              collectorType: "Admin",
              collectorId: "admin",
              BankDetailSendBy: BankdetailName,
            },
          );
          console.log("✅ Snack order marked as PAID via /updatepayment");

          // Update snacks data state
          setSnacksData((prev) =>
            prev.map((order) =>
              order.bookingId === booking.bookingId
                ? {
                  ...order,
                  paymentStatus: "paid",
                  collectorType: "Admin",
                  collectorId: "admin",
                  BankDetailSendBy: BankdetailName,
                  userdetails: order.userdetails
                    ? {
                      ...order.userdetails,
                      paymentStatus: "paid",
                    }
                    : order.userdetails,
                }
                : order,
            ),
          );
        } catch (error1) {
          console.log("First snack API failed, trying second endpoint...");
          try {
            // Try second API endpoint (alternative)
            const snacksOrder = snacksData.find(
              (order) => order.bookingId === booking.bookingId,
            );
            if (snacksOrder) {
              await axios.put(
                `${backendurl}/snacksorder/update/${snacksOrder._id}/payment-status`,
                {
                  paymentStatus: "paid",
                  collectorType: "Admin",
                  collectorId: "admin",
                  BankDetailSendBy: BankdetailName,
                },
              );
              console.log(
                "✅ Snack order marked as PAID via /update/{id}/payment-status",
              );

              // Update snacks data state
              setSnacksData((prev) =>
                prev.map((order) =>
                  order._id === snacksOrder._id
                    ? {
                      ...order,
                      paymentStatus: "paid",
                      collectorType: "Admin",
                      collectorId: "admin",
                      BankDetailSendBy: BankdetailName,
                      userdetails: order.userdetails
                        ? {
                          ...order.userdetails,
                          paymentStatus: "paid",
                        }
                        : order.userdetails,
                    }
                    : order,
                ),
              );
            }
          } catch (error2) {
            console.error("❌ Both snack payment APIs failed:", error1, error2);
            // Don't fail the whole process if snack update fails
          }
        }
      }

      // Show success message with breakdown
      const breakdown = [];
      if (payTicket)
        breakdown.push(`🎟️ Ticket: SEK ${getTicketAmount(booking).toFixed(2)}`);
      if (paySnacks)
        breakdown.push(
          `🍿 Snacks: SEK ${getSnacksAmount(booking.bookingId).toFixed(2)}`,
        );

      alert(
        `✅ Payment confirmed successfully!\n\n${breakdown.join(
          "\n",
        )}\n💰 Total: SEK ${amountToPay.toFixed(2)}`,
      );
    } catch (err) {
      console.error("Error confirming payment:", err);

      // More specific error message
      if (err.response) {
        if (err.response.status === 400) {
          alert("❌ Bad request. Please check the payment details.");
        } else if (err.response.status === 404) {
          alert("❌ Booking not found. Please refresh and try again.");
        } else {
          alert(
            "❌ Failed to confirm payment. Server error: " +
            err.response.status,
          );
        }
      } else {
        alert(
          "❌ Failed to confirm payment. Please check your connection and try again.",
        );
      }
    } finally {
      setPendingToggleIndex(null);
      setShowModal(false);
      setBankdetailName("All");
    }
  };

  // Download Excel
  const handleDownloadExcel = () => {
    if (bookings.length === 0) {
      alert("No data to download");
      return;
    }

    const formattedData = bookings.map((b, index) => {
      const snacksAmount = getSnacksAmount(b.bookingId);
      const ticketAmount = getTicketAmount(b);

      return {
        "S.No": index + 1,
        "Booking ID": b.bookingId,
        Name: b.name,
        Email: b.email,
        Phone: b.phone || "N/A",
        Seats:
          b.seatNumbers?.map((s) => `R${s.row}-S${s.seat}`).join(", ") || "N/A",
        "Total Seats": b.totalSeatsSelected || b.seatNumbers?.length || 0,
        "Show Date": formatDate(b.date),
        "Show Time": formatTime(b.timing),
        "Chosen Method": b.collectorChangedFrom || "N/A",
        "Paid Method": b.collectorType || "N/A",
        Adult: b.adult || 0,
        Extra: b.kids || 0,
        "Ticket Amount": ticketAmount,
        "Snacks Amount": snacksAmount,
        "Total Amount": b.totalAmount,
        Status: b.paymentStatus,
        Comment: b.paymentComment || "—",
      };
    });

    const ws = XLSX.utils.json_to_sheet(formattedData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Bookings");

    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], {
      type: "application/octet-stream",
    });

    saveAs(
      blob,
      `Bookings_${selectedMovie?.title || "AllMovies"}_${new Date().toISOString().split("T")[0]
      }.xlsx`,
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-red-700 bg-clip-text text-transparent">
            Dashboard
          </h1>
          <div className="text-lg font-semibold bg-blue-50 px-4 py-2 rounded-lg">
            Total Bookings:{" "}
            <span className="text-blue-700">{filteredStats.totalBookings}</span>
          </div>
        </div>

        {/* 🔥 OVERALL YEAR REVENUE – ALL MOVIES */}
        {role !== "agency" && (
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl p-6 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm opacity-90">Overall Revenue (All Movies)</p>
              <p className="text-3xl font-extrabold mt-1">
                SEK {overallYearStats.totalRevenue}
              </p>
              <p className="text-xs opacity-90 mt-1">
                Year: {selectedYear} (Movie Ticket)
              </p>
            </div>

            <div className="flex gap-6 text-sm">
              <div>
                <p className="opacity-80">Paid</p>
                <p className="font-bold text-green-300">
                  SEK {overallYearStats.paidRevenue}
                </p>
              </div>

              <div>
                <p className="opacity-80">Pending</p>
                <p className="font-bold text-yellow-300">
                  SEK {overallYearStats.pendingRevenue}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 🔥 OVERALL YEAR REVENUE – ALL MOVIES */}
        {/* {role !== "agency" && (
  <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl p-6 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <p className="text-sm opacity-90">Overall Revenue (All Movies)</p>
      <p className="text-3xl font-extrabold mt-1">
        SEK {(
          overallYearStats.totalRevenue + 
          getTotalPaidSnacksAmount() + 
          getTotalPendingSnacksAmount()
        ).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </p>
      <p className="text-xs opacity-90 mt-1">Year: {selectedYear}</p>
      <p className="text-xs opacity-80 mt-1">(Ticket + Snacks)</p>
    </div>

    <div className="flex gap-6 text-sm">
      <div>
        <p className="opacity-80">Paid</p>
        <p className="font-bold text-green-300">
          SEK {(
            overallYearStats.paidRevenue + 
            getTotalPaidSnacksAmount()
          ).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
      </div>

      <div>
        <p className="opacity-80">Pending</p>
        <p className="font-bold text-yellow-300">
          SEK {(
            overallYearStats.pendingRevenue + 
            getTotalPendingSnacksAmount()
          ).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
      </div>
    </div>
  </div>
)} */}

        {/* Stats Cards - NOW DYNAMIC */}
        {/* Stats Cards - 4 cards in first row, 5 cards in second row */}
        <div className="space-y-4">
          {/* First Row - 4 cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-2 border-blue-300 shadow-lg">
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Bookings
                  </p>
                  <p className="text-3xl font-bold mt-2 text-blue-700">
                    {filteredStats.totalBookings}
                  </p>
                </div>
                <BookOpen className="h-8 w-8 text-blue-600" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Total Members</p>
                  <p className="text-3xl font-bold mt-2">
                    {filteredStats.totalSeats}
                  </p>
                </div>
                <Users className="h-6 w-6 text-blue-600" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Adult Tickets</p>
                  <p className="text-3xl font-bold mt-2">
                    {filteredStats.totalAdultTickets}
                  </p>
                </div>
                <User className="h-6 w-6 text-pink-600" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Extra Tickets</p>
                  <p className="text-3xl font-bold mt-2">
                    {filteredStats.totalExtraTickets}
                  </p>
                </div>
                <ExtraUsers className="h-6 w-6 text-amber-600" />
              </CardContent>
            </Card>
          </div>

          {/* Second Row - 5 cards */}
          {/* First Row - 4 cards */}
          {/* Second Row - 5 cards */}
          {/* First Row - 4 cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Collected Card */}
            {/* Total Collected Card - SIMPLER FIX */}
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div
                    onClick={() => setShowRevenueModal(true)}
                    className="cursor-pointer"
                  >
                    <p className="text-sm text-muted-foreground">
                      Total Collected
                      <span className="block text-xs text-purple-600 mt-1">
                        (tap for breakdown)
                      </span>
                    </p>
                    <p className="text-3xl font-bold mt-2">
                      SEK{" "}
                      {(() => {
                        const paid = Number(
                          filteredStats?.totalPaidAmount || 0,
                        );
                        const snacks = Number(
                          getTotalPaidSnacksAmount?.() || 0,
                        );
                        const total = paid + snacks;
                        return isNaN(total) ? "0.00" : total.toFixed(2);
                      })()}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowRevenueModal(true)}
                    className="text-purple-600 hover:text-purple-800 transition"
                  >
                    <TrendingUp className="h-6 w-6" />
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* Pending Amount Card - SIMPLER FIX */}
            <Card>
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-3xl font-bold mt-2">
                    SEK{" "}
                    {(() => {
                      const pending = Number(
                        filteredStats?.totalPendingAmount || 0,
                      );
                      const snacks = Number(
                        getTotalPendingSnacksAmount?.() || 0,
                      );
                      const total = pending + snacks;
                      return isNaN(total) ? "0.00" : total.toFixed(2);
                    })()}
                  </p>
                </div>
                <Clock className="h-6 w-6 text-orange-600" />
              </CardContent>
            </Card>

            {/* Total Shows Card */}
            <Card>
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">Total Shows</p>
                  <p className="text-3xl font-bold mt-2">{totalShow}</p>
                </div>
                <Clock className="h-6 w-6 text-indigo-600" />
              </CardContent>
            </Card>

            {/* Pending Amount Card */}
            {/* <Card>
    <CardContent className="p-6 flex justify-between items-center">
      <div>
        <p className="text-sm text-muted-foreground">Pending</p>
        <p className="text-3xl font-bold mt-2">
          SEK {((filteredStats?.totalPendingAmount || 0) + (getTotalPendingSnacksAmount() || 0)).toFixed(2)}
        </p>
      </div>
      <Clock className="h-6 w-6 text-orange-600" />
    </CardContent>
  </Card> */}

            {/* Collectors Card */}
            {role !== "agency" ? (
              <Link to="/collectors">
                <Card className="p-3">
                  <CardContent className="p-6 flex justify-between items-center h-full">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Collectors
                      </p>
                      <p className="text-3xl font-bold mt-2">
                        {collectors.length}
                      </p>
                    </div>
                    <TrendingUp className="h-6 w-6 text-purple-600" />
                  </CardContent>
                </Card>
              </Link>
            ) : (
              <Card>
                <CardContent className="p-6 flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">Agency View</p>
                    <p className="text-3xl font-bold mt-2">-</p>
                  </div>
                  <User className="h-6 w-6 text-gray-600" />
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Bookings Table */}
        <Card className="shadow-lg">
          <CardContent className="p-6">
            {/* Top row */}
            {/* Top row - in the CardContent header */}
            {/* Top row - in the CardContent header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
              <div className="w-full sm:w-auto">
                <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-primary to-red-700 bg-clip-text text-transparent">
                  Bookings List
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Showing{" "}
                  <span className="font-semibold">{bookings.length}</span> of{" "}
                  <span className="font-semibold">{allBookings.length}</span>{" "}
                  bookings
                </p>
              </div>

              <div className="w-full sm:w-auto flex flex-col sm:flex-row items-start sm:items-center gap-3">
                {/* Toggle for Available Movies - Mobile optimized */}
                <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-2 p-2 sm:p-0 bg-gray-50 sm:bg-transparent rounded-lg sm:rounded-none">
                  <span className="text-sm font-medium text-gray-700 whitespace-nowrap">
                    Current Movies
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setShowOnlyAvailableMovies(!showOnlyAvailableMovies)
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${showOnlyAvailableMovies ? "bg-blue-600" : "bg-gray-300"
                        }`}
                      aria-label={
                        showOnlyAvailableMovies
                          ? "Show all movies"
                          : "Show only available movies"
                      }
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showOnlyAvailableMovies
                          ? "translate-x-6"
                          : "translate-x-1"
                          }`}
                      />
                    </button>
                    {showOnlyAvailableMovies && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded hidden sm:inline">
                        Available Only
                      </span>
                    )}
                  </div>
                </div>

                {allMovies.length > 0 && (
                  <button
                    onClick={() => {
                      if (showOnlyAvailableMovies) {
                        setSelectedMovieForCancelled({ _id: "current", title: "All Current Movies" });
                        fetchCancelledTickets("current", "All");
                      } else {
                        setSelectedMovieForCancelled({ _id: "All", title: "All Movies" });
                        fetchCancelledTickets("All", "All");
                      }
                      setShowCancelledTicketsModal(true);
                    }}
                    className="flex items-center gap-2 px-3 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-sm transition"
                  >
                    <Ticket className="h-4 w-4" />
                    <span>View Cancelled</span>
                    {/* <span className="bg-red-600 text-white rounded-full px-2 py-0.5 text-xs ml-1">
      {allBookings.filter(b => b.isCancelled).length}
    </span> */}
                  </button>
                )}
                {/* Action buttons - Stack on mobile, row on tablet+ */}
                <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2 w-full sm:w-auto">
                  {/* Filter button with responsive icon/text */}
                  <button
                    onClick={() => {
                      setFilterModalValues({
                        movie: selectedMovie?.title || "All",
                        year: selectedYear,
                        show: selectedShow,
                        accountDetails: selectedAccountName,
                        accountType: selectedAccountType,
                        paymentStatus: paymentStatus,
                        collector: selectedCollector,
                        search: searchQuery,
                      });
                      setShowFilterModal(true);
                    }}
                    className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition flex-1 xs:flex-none"
                  >
                    <span className="hidden sm:inline">Filter</span>
                    <span className="inline sm:hidden">Filter Bookings</span>
                  </button>

                  {/* Download Excel button */}
                  <button
                    onClick={handleDownloadExcel}
                    className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg transition flex-1 xs:flex-none"
                  >
                    <Download size={16} />
                    <span className="hidden xs:inline">Download Excel</span>
                    <span className="inline xs:hidden">Excel</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Top row - 4 filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {showOnlyAvailableMovies
                    ? "Select Available Movie"
                    : "Select Movie"}
                </label>
                <select
                  value={selectedMovie?._id || "All"}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === "All") {
                      setSelectedMovie(null);
                    } else {
                      // ✅ Find the movie by _id
                      const movie = allMovies.find((m) => m._id === value);
                      setSelectedMovie(movie || null);
                    }
                  }}
                  className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none"
                >
                  <option value="All">
                    {showOnlyAvailableMovies ? "All Available Movies" : "All Movies"}
                  </option>
                  {allMovies.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.title} {showOnlyAvailableMovies && " (Available)"}
                    </option>
                  ))}
                </select>
                {showOnlyAvailableMovies && allMovies.length === 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    No Current movies found
                  </p>
                )}
              </div>

              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">
                  Select Year (All Movies)
                </label>
                <input
                  type="number"
                  min="2020"
                  max={new Date().getFullYear()}
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Select Show Date
                </label>
                <select
                  value={selectedShow}
                  onChange={(e) => setSelectedShow(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none"
                >
                  <option value="All">All Shows</option>
                  {showsList.map((s) => (
                    <option key={s._id} value={s._id}>
                      {formatDate(s.date)} - {formatTime(s.time)}
                    </option>
                  ))}
                </select>
              </div>

              {/* NEW: Simple Account Details Filter */}
              {/* NEW: Simple Account Details Filter */}
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Account Status
                </label>
                <select
                  value={selectedAccountType}
                  onChange={(e) => setSelectedAccountType(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none"
                >
                  <option value="All">All</option>
                  <option value="Received">Received</option>
                  <option value="NotReceived">Not Received</option>
                </select>
              </div>
            </div>

            {/* Search + filters */}
            {/* Search + filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  SEARCH BOOKING
                </label>
                <input
                  type="text"
                  placeholder="Search by ID, Name, Email, or Phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary outline-none"
                />
              </div>

              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 bg-white"
                >
                  <option value="All">All</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Collector(choosen method)
                </label>
                <select
                  value={selectedCollector}
                  onChange={(e) => setSelectedCollector(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 bg-white"
                >
                  <option value="All">All</option>
                  <option value="online">Online</option>
                  <option value="videoSpeed">Video Speed</option>
                  {collectors.map((c) => (
                    <option key={c._id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* ✅ UPDATED: Account Name / Assign To with animated toggle switch */}
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm font-medium text-gray-700">
                    {filterMode === "account" ? "Account Name" : "Assign To"}
                  </label>
                  {/* ✅ ANIMATED TOGGLE SWITCH */}
                  <button
                    onClick={() => setFilterMode(filterMode === "account" ? "assign" : "account")}
                    className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-300 ease-in-out flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    style={{ backgroundColor: filterMode === "assign" ? "#3b82f6" : "#d1d5db" }}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-md transition-all duration-300 ease-in-out ${filterMode === "assign" ? "translate-x-[18px]" : "translate-x-0.5"
                        }`}
                    />
                  </button>
                </div>

                {filterMode === "account" ? (
                  <select
                    value={selectedAccountName}
                    onChange={(e) => setSelectedAccountName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none transition-all duration-200"
                  >
                    <option value="All">All Accounts</option>
                    <option value="Keerthi">Keerthi</option>
                    <option value="Rangan">Rangan</option>
                    <option value="Peter">Peter</option>
                    <option value="Kathisen">Kathisen</option>
                    <option value="Scan Chitram">Scan Chitram</option>
                    <option value="Bank">Bank</option>
                    <option value="VS">VS</option>
                  </select>
                ) : (
                  <select
                    value={selectedAssignTo}
                    onChange={(e) => setSelectedAssignTo(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none transition-all duration-200"
                  >
                    <option value="All">All Assignees</option>
                    <option value="Keerthi">Keerthi</option>
                    <option value="Rangan">Rangan</option>
                    <option value="Peter">Peter</option>
                    <option value="Kathisen">Kathisen</option>
                    <option value="Scan Chitram">Scan Chitram</option>
                    <option value="Bank">Bank</option>
                    <option value="VS">VS</option>
                  </select>
                )}
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              {bookings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <BookOpen className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                  <p className="text-lg">
                    No bookings found for the selected filters.
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop */}
                  {/* DESKTOP VIEW - Only shows on large screens */}
                  {/* DESKTOP VIEW - Only shows on large screens */}
                  <div className="hidden lg:block ">
                    <div className="lg:h-[calc(100vh-200px)] overflow-auto">
                      <table className="min-w-[2200px]">
                        {/* HEADER */}
                        <thead>
                          <tr className="sticky top-0 z-40 bg-gray-50">
                            <th className="font-bold p-4 sticky left-0 bg-gray-50 z-20 min-w-[120px] text-left">
                              Ticket #
                            </th>
                            <th className="font-bold p-4 min-w-[180px] text-left">
                              Booking ID
                            </th>
                            <th className="font-bold p-4 min-w-[200px] text-left">
                              Name
                            </th>
                            {/* ✅ NEW COLUMN: Assign To */}
                            <th className="font-bold p-4 min-w-[160px] text-left">
                              Assign To
                            </th>
                            <th className="font-bold p-4 min-w-[280px] text-left">
                              Email
                            </th>
                            <th className="font-bold p-4 min-w-[150px] text-left">
                              Phone
                            </th>
                            <th className="font-bold p-4 min-w-[180px] text-left">
                              Show
                            </th>
                            <th className="font-bold p-4 min-w-[250px] text-left">
                              Seats
                            </th>
                            <th className="font-bold p-4 min-w-[300px] text-left">
                              Snacks
                            </th>
                            <th className="font-bold p-4 min-w-[150px] text-left">
                              Ticket+Snacks
                            </th>
                            <th className="font-bold p-4 min-w-[150px] text-left">
                              Chosen Method
                            </th>
                            <th className="font-bold p-4 min-w-[150px] text-left">
                              Paid Method
                            </th>
                            <th className="font-bold p-4 min-w-[80px] text-left">
                              Adult
                            </th>
                            <th className="font-bold p-4 min-w-[80px] text-left">
                              Extra
                            </th>
                            <th className="font-bold p-4 min-w-[120px] text-right">
                              Amount
                            </th>
                            <th className="font-bold p-4 min-w-[250px] text-left">
                              Comment
                            </th>
                            <th className="font-bold p-4 min-w-[180px] text-left">
                              Account Details
                            </th>
                            <th className="font-bold p-4 text-center sticky right-0 z-20 bg-gray-50 min-w-[150px]">
                              Status
                            </th>
                          </tr>
                        </thead>

                        {/* BODY */}
                        <tbody>
                          {bookings.map((b, i) => {
                            const snacksAmount = getSnacksAmount(b.bookingId);
                            const ticketAmount = getTicketAmount(b);

                            return (
                              <tr key={b.bookingId} className="hover:bg-gray-50">
                                {/* Ticket Number */}
                                <td className="p-4 sticky left-0 bg-white min-w-[120px]">
                                  <div className="flex items-center">
                                    <Ticket className="h-4 w-4 mr-2 text-blue-500" />
                                    <span className="font-bold text-blue-700">
                                      #{b.ticketNumber || (i + 1)}
                                    </span>
                                  </div>
                                </td>

                                {/* Booking ID */}
                                <td className="p-4 min-w-[180px] font-medium">
                                  <span
                                    className="text-blue-600 hover:underline cursor-pointer"
                                    onClick={() => {
                                      setSelectedSeatBooking({
                                        bookingId: b.bookingId,
                                        name: b.name,
                                        seats: b.seatNumbers,
                                        totalSeats: b.seatNumbers?.length,
                                        movie: b.movieName,
                                        date: b.date,
                                        time: b.timing,
                                        ticketStatus: b.paymentStatus,
                                        email: b.email,
                                        phone: b.phone,
                                        totalAmount: b.totalAmount,
                                      });
                                      setShowSeatModal(true);
                                    }}
                                  >
                                    {b.bookingId}
                                  </span>
                                </td>

                                {/* Name */}
                                <td className="p-4 min-w-[200px]">{b.name}</td>

                                {/* ✅ NEW COLUMN: Assign To Dropdown */}
                                <td className="p-4 min-w-[160px]">
                                  <select
                                    value={b.assignTo || ""}
                                    onChange={async (e) => {
                                      const selectedValue = e.target.value;

                                      // Update local state immediately for UI responsiveness
                                      const updatedBookings = bookings.map((booking) =>
                                        booking.bookingId === b.bookingId
                                          ? { ...booking, assignTo: selectedValue }
                                          : booking
                                      );
                                      setBookings(updatedBookings);
                                      setAllBookings((prev) =>
                                        prev.map((booking) =>
                                          booking.bookingId === b.bookingId
                                            ? { ...booking, assignTo: selectedValue }
                                            : booking
                                        )
                                      );

                                      // ✅ Save to backend
                                      try {
                                        await axios.put(
                                          `${backendurl}/dashboard/booking/${b.bookingId}/assign`,
                                          { assignTo: selectedValue }
                                        );
                                        toast.success(`Assigned to ${selectedValue || 'unassigned'}`);
                                      } catch (error) {
                                        console.error('Failed to save assignment:', error);
                                        toast.error('Failed to save assignment');

                                        // Revert on error
                                        setBookings(bookings);
                                        setAllBookings(allBookings);
                                      }
                                    }}
                                    className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                  >
                                    <option value="">Select...</option>
                                    <option value="Keerthi">Keerthi</option>
                                    <option value="Rangan">Rangan</option>
                                    <option value="Peter">Peter</option>
                                    <option value="Kathisen">Kathisen</option><option value="Scan Chitram">Scan Chitram</option>
                                    <option value="Bank">Bank</option>
                                    <option value="VS">VS</option>
                                  </select>
                                </td>

                                {/* Email */}
                                <td className="p-4 min-w-[280px]">
                                  <div className="whitespace-nowrap">{b.email}</div>
                                </td>

                                {/* Phone */}
                                <td className="p-4 min-w-[150px]">{b.phone || "N/A"}</td>

                                {/* Show */}
                                <td className="p-4 min-w-[180px]">
                                  <div>{formatDate(b.date)}</div>
                                  <div className="text-sm text-muted-foreground">{b.timing}</div>
                                </td>

                                {/* Seats */}
                                <td className="p-4 min-w-[250px]">
                                  {b.seatNumbers?.length ? (
                                    <div className="flex flex-col">
                                      <span className="text-xs text-gray-600 font-medium mt-1 mb-2">
                                        ({b.seatNumbers.length} seats)
                                      </span>
                                      <div className="flex flex-wrap gap-1">
                                        {b.seatNumbers.map((s: any, idx: number) => (
                                          <span
                                            key={idx}
                                            className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer hover:bg-blue-200 transition-colors"
                                            onClick={() => {
                                              setSelectedSeatBooking({
                                                bookingId: b.bookingId,
                                                name: b.name,
                                                seats: b.seatNumbers,
                                                totalSeats: b.seatNumbers.length,
                                                movie: b.movieName,
                                                date: b.date,
                                                time: b.timing,
                                                ticketStatus: b.paymentStatus,
                                                email: b.email,
                                                phone: b.phone,
                                                totalAmount: b.totalAmount,
                                              });
                                              setShowSeatModal(true);
                                            }}
                                            title="Click to view seat details"
                                          >
                                            R{s.row}-S{s.seat}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  ) : (
                                    "—"
                                  )}
                                </td>

                                {/* Snacks */}
                                <td className="p-4 min-w-[300px]">
                                  {(() => {
                                    const order = snacksData.find((order) => order.bookingId === b.bookingId);
                                    const isPaid = order?.paymentStatus?.toLowerCase() === "paid";
                                    const hasSnacks = order && order.items && order.items.length > 0;

                                    if (hasSnacks) {
                                      return (
                                        <div className="text-xs">
                                          <div className="flex flex-wrap gap-1">
                                            {order.items.map((item: any, idx: number) => {
                                              const itemName = item.name || item.snackId?.name || "Item";
                                              return (
                                                <div
                                                  key={idx}
                                                  className="relative group"
                                                  title={`${itemName}: ${item.qty} × SEK ${item.price} = SEK ${item.lineTotal}`}
                                                  onClick={() => {
                                                    const totalSnacks = order.items.reduce(
                                                      (total: number, item: any) => total + (item.lineTotal || 0),
                                                      0
                                                    );
                                                    setSelectedSnackBooking({
                                                      bookingId: b.bookingId,
                                                      name: b.name,
                                                      snacksOrder: order,
                                                      totalSnacks,
                                                      isPaid,
                                                      ticketStatus: b.paymentStatus?.toLowerCase(),
                                                    });
                                                    setShowSnackPaymentModal(true);
                                                  }}
                                                >
                                                  <div
                                                    className={`px-2.5 py-1.5 rounded-lg shadow-sm border cursor-pointer ${isPaid
                                                      ? "border-green-300 bg-green-50 hover:bg-green-100"
                                                      : "border-red-300 bg-red-50 hover:bg-red-100"
                                                      } transition-colors`}
                                                  >
                                                    <div className="flex items-center gap-1.5">
                                                      <span className="font-semibold text-xs">{itemName}</span>
                                                      <span
                                                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isPaid
                                                          ? "bg-green-100 text-green-800"
                                                          : "bg-red-100 text-red-800"
                                                          }`}
                                                      >
                                                        {item.qty}
                                                      </span>
                                                    </div>
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      );
                                    }

                                    return (
                                      <div className="text-center text-gray-400 cursor-not-allowed" title="No snacks ordered">
                                        <Utensils className="h-4 w-4 mx-auto mb-1" />
                                        <span className="text-xs">No snacks</span>
                                      </div>
                                    );
                                  })()}
                                </td>

                                {/* Ticket+Snacks */}
                                <td className="p-4 min-w-[150px] text-right">
                                  <div className="flex flex-col items-end">
                                    <div className="text-xs">
                                      SEK ({b.totalAmount}+{getSnacksAmount(b.bookingId)})
                                    </div>
                                  </div>
                                </td>

                                {/* Chosen Method */}
                                <td className="p-4 min-w-[150px]">{b.collectorChangedFrom || "N/A"}</td>

                                {/* Paid Method */}
                                <td className="p-4 min-w-[150px]">{b.collectorType || "N/A"}</td>

                                {/* Adult */}
                                <td className="p-4 min-w-[80px]">{b.adult || 0}</td>

                                {/* Extra */}
                                <td className="p-4 min-w-[80px]">{b.kids || 0}</td>

                                {/* Amount */}
                                <td className="p-4 min-w-[120px] text-right">
                                  <div className="text-gray-800">
                                    SEK {Number(b.totalAmount) + Number(getSnacksAmount(b.bookingId))}
                                  </div>
                                </td>

                                {/* Comment */}
                                {/* Comment - Updated to be clickable */}
                                <td className="p-4 min-w-[250px]">
                                  {b.paymentComment?.trim() ? (
                                    <div
                                      className="whitespace-nowrap cursor-pointer hover:text-blue-600 transition-colors flex items-center gap-2 group"
                                      onClick={() => {
                                        setEditingCommentBooking(b);
                                        setCommentText(b.paymentComment || "");
                                        setShowCommentModal(true);
                                      }}
                                      title="Click to edit comment"
                                    >
                                      <span className="truncate max-w-[180px]">{b.paymentComment}</span>
                                      <svg className="h-3.5 w-3.5 text-gray-400 group-hover:text-blue-500 transition-colors flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                      </svg>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setEditingCommentBooking(b);
                                        setCommentText("");
                                        setShowCommentModal(true);
                                      }}
                                      className="text-gray-400 hover:text-blue-500 transition-colors flex items-center gap-1 text-sm"
                                    >
                                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                      </svg>
                                      <span>Add comment</span>
                                    </button>
                                  )}
                                </td>

                                {/* Account Details */}
                                <td className="p-4 min-w-[180px] text-center">{b.BankDetailSendBy}</td>

                                {/* Status */}
                                <td className="p-4 sticky right-0 bg-white min-w-[150px] text-center space-y-2">
                                  <button
                                    onClick={() => {
                                      if (b.paymentStatus?.toLowerCase() === "pending") {
                                        setPendingToggleIndex(i);
                                        setShowModal(true);
                                      }
                                    }}
                                    disabled={b.paymentStatus?.toLowerCase() === "paid"}
                                    className={`px-3 py-1 rounded text-white ${b.paymentStatus?.toLowerCase() === "paid"
                                      ? "bg-green-500 cursor-default"
                                      : "bg-orange-500 hover:bg-orange-600"
                                      }`}
                                  >
                                    {b.paymentStatus}
                                  </button>

                                  {b.paymentStatus?.toLowerCase() === "paid" && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMarkUnpaid(b.bookingId, i);
                                      }}
                                      className="flex-1 px-4 py-1 text-sm rounded border border-red-600 bg-red-500 text-white hover:bg-red-600"
                                    >
                                      Mark unpaid
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Table for Desktop */}
                  {/* Mobile/Tablet View */}
                  <div className="lg:hidden space-y-4">
                    {bookings.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <BookOpen className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                        <p className="text-lg">No bookings found</p>
                      </div>
                    ) : (
                      bookings.map((b, i) => {
                        const snacksAmount = getSnacksAmount(b.bookingId);
                        const ticketAmount = getTicketAmount(b);
                        const isExpanded = openIndex === i;

                        return (
                          <div
                            key={b.bookingId}
                            className="border rounded-xl bg-white shadow-sm hover:shadow-md transition-shadow"
                          >
                            {/* Header - Always visible */}
                            <div
                              className="p-4 cursor-pointer border-b"
                              onClick={() => setOpenIndex(isExpanded ? null : i)}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold flex items-center gap-1">
                                      <Ticket className="h-3 w-3" />
                                      #{b.ticketNumber || (i + 1)}
                                    </div>
                                    <div
                                      className={`px-3 py-1 rounded-full text-xs font-bold ${b.paymentStatus?.toLowerCase() === "paid"
                                        ? "bg-green-100 text-green-700 border border-green-200"
                                        : "bg-orange-100 text-orange-700 border border-orange-200"
                                        }`}
                                    >
                                      {b.paymentStatus?.toUpperCase()}
                                    </div>
                                  </div>

                                  <div className="space-y-1">
                                    <h3 className="font-bold text-lg text-gray-800">{b.name}</h3>

                                    {/* ✅ Assign To Dropdown in Mobile */}
                                    <div className="flex items-center gap-2 mt-1">
                                      <span className="text-xs text-gray-500">Assign to:</span>
                                      <select
                                        value={b.assignTo || ""}
                                        onChange={async (e) => {
                                          const selectedValue = e.target.value;
                                          const updatedBookings = bookings.map((booking) =>
                                            booking.bookingId === b.bookingId
                                              ? { ...booking, assignTo: selectedValue }
                                              : booking
                                          );
                                          setBookings(updatedBookings);
                                          setAllBookings((prev) =>
                                            prev.map((booking) =>
                                              booking.bookingId === b.bookingId
                                                ? { ...booking, assignTo: selectedValue }
                                                : booking
                                            )
                                          );

                                          // ✅ Save to backend
                                          try {
                                            await axios.put(
                                              `${backendurl}/dashboard/booking/${b.bookingId}/assign`,
                                              { assignTo: selectedValue }
                                            );
                                            toast.success(`Assigned to ${selectedValue || 'unassigned'}`);
                                          } catch (error) {
                                            console.error('Failed to save assignment:', error);
                                            toast.error('Failed to save assignment');
                                            // Revert on error
                                            setBookings(bookings);
                                            setAllBookings(allBookings);
                                          }
                                        }}
                                        className="text-sm border rounded px-2 py-1 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <option value="">Select...</option>
                                        <option value="Keerthi">Keerthi</option>
                                        <option value="Rangan">Rangan</option>
                                        <option value="Peter">Peter</option>
                                        <option value="Kathisen">Kathisen</option>
                                        <option value="Scan Chitram">Scan Chitram</option>
                                        <option value="Bank">Bank</option>
                                        <option value="VS">VS</option>
                                      </select>
                                    </div>

                                    <p className="text-sm text-gray-600 truncate">{b.email}</p>
                                    <p className="text-sm text-gray-500">{b.phone || "No phone"}</p>
                                    <div className="flex items-center gap-2 text-sm text-gray-500">
                                      <Hash className="h-3 w-3" />
                                      <span>ID: {b.bookingId}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right">
                                  <div className="text-lg font-bold text-blue-700">
                                    SEK {(ticketAmount + snacksAmount).toFixed(2)}
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                    {isExpanded ? <span>▲ Less</span> : <span>▼ More</span>}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Expandable Details */}
                            {isExpanded && (
                              <div className="p-4 space-y-5">
                                {/* Quick Stats Row */}
                                <div className="grid grid-cols-4 gap-2">
                                  <div className="bg-blue-50 p-3 rounded-lg text-center">
                                    <BookOpen className="h-4 w-4 text-blue-600 mx-auto mb-1" />
                                    <p className="text-xs text-gray-500">Seats</p>
                                    <p className="text-lg font-bold">{b.totalSeatsSelected || b.seatNumbers?.length || 0}</p>
                                  </div>
                                  <div className="bg-green-50 p-3 rounded-lg text-center">
                                    <User className="h-4 w-4 text-green-600 mx-auto mb-1" />
                                    <p className="text-xs text-gray-500">Adult</p>
                                    <p className="text-lg font-bold">{b.adult || 0}</p>
                                  </div>
                                  <div className="bg-purple-50 p-3 rounded-lg text-center">
                                    <ExtraUsers className="h-4 w-4 text-purple-600 mx-auto mb-1" />
                                    <p className="text-xs text-gray-500">Extra</p>
                                    <p className="text-lg font-bold">{b.kids || 0}</p>
                                  </div>
                                  <div className="bg-amber-50 p-3 rounded-lg text-center">
                                    <Clock className="h-4 w-4 text-amber-600 mx-auto mb-1" />
                                    <p className="text-xs text-gray-500">Time</p>
                                    <p className="text-sm font-bold">{b.timing}</p>
                                  </div>
                                </div>

                                {/* Show Details */}
                                <div className="bg-gray-50 p-4 rounded-lg">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Ticket className="h-4 w-4 text-blue-600" />
                                    <h4 className="text-sm font-semibold text-gray-700">Show Details</h4>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <p className="text-xs text-gray-500">Date</p>
                                      <p className="font-medium">{formatDate(b.date)}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-500">Movie</p>
                                      <p className="font-medium truncate">{b.movieName || "N/A"}</p>
                                    </div>
                                  </div>
                                </div>

                                {/* Amount Breakdown */}
                                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100">
                                  <div className="flex items-center gap-2 mb-3">
                                    <Calculator className="h-4 w-4 text-blue-600" />
                                    <h4 className="text-sm font-semibold text-gray-700">Amount Breakdown</h4>
                                  </div>
                                  <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-600">Ticket:</span>
                                      <span className="font-bold text-blue-700">SEK {ticketAmount.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-600">Snacks:</span>
                                      <span className="font-bold text-green-700">SEK {snacksAmount.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between items-center border-t pt-2">
                                      <span className="font-semibold text-gray-800 text-lg">Total:</span>
                                      <span className="font-bold text-xl text-blue-700">
                                        SEK {(ticketAmount + snacksAmount).toFixed(2)}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Seats with Clickable Modal */}
                                {b.seatNumbers?.length > 0 && (
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2 mb-2">
                                      <Users className="h-4 w-4 text-purple-600" />
                                      <h4 className="text-sm font-semibold text-gray-700">Seats ({b.seatNumbers.length})</h4>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                      {b.seatNumbers.map((s: any, idx: number) => (
                                        <span
                                          key={idx}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedSeatBooking({
                                              bookingId: b.bookingId,
                                              name: b.name,
                                              seats: b.seatNumbers,
                                              totalSeats: b.seatNumbers.length,
                                              movie: b.movieName,
                                              date: b.date,
                                              time: b.timing,
                                              ticketStatus: b.paymentStatus,
                                              email: b.email,
                                              phone: b.phone,
                                              totalAmount: b.totalAmount,
                                            });
                                            setShowSeatModal(true);
                                          }}
                                          className="px-3 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium cursor-pointer hover:bg-blue-200 transition-colors active:scale-95"
                                        >
                                          R{s.row}-S{s.seat}
                                        </span>
                                      ))}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">Tap any seat to view details</p>
                                  </div>
                                )}

                                {/* Snacks with Clickable Modal */}
                                {(() => {
                                  const order = snacksData.find((order) => order.bookingId === b.bookingId);
                                  if (order && order.items && order.items.length > 0) {
                                    return (
                                      <div className="space-y-2">
                                        <div className="flex items-center gap-2 mb-2">
                                          <Utensils className="h-4 w-4 text-green-600" />
                                          <h4 className="text-sm font-semibold text-gray-700">Snacks ({order.items.length})</h4>
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                          {order.items.map((item: any, idx: number) => {
                                            const itemName = item.name || item.snackId?.name || "Item";
                                            const isPaid = order.paymentStatus?.toLowerCase() === "paid";
                                            return (
                                              <div
                                                key={idx}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  const totalSnacks = order.items.reduce(
                                                    (total: number, item: any) => total + (item.lineTotal || 0),
                                                    0
                                                  );
                                                  setSelectedSnackBooking({
                                                    bookingId: b.bookingId,
                                                    name: b.name,
                                                    snacksOrder: order,
                                                    totalSnacks,
                                                    isPaid,
                                                    ticketStatus: b.paymentStatus?.toLowerCase(),
                                                  });
                                                  setShowSnackPaymentModal(true);
                                                }}
                                                className={`px-3 py-2 rounded-lg cursor-pointer transition-colors active:scale-95 ${isPaid
                                                  ? "bg-green-100 text-green-800 border border-green-200 hover:bg-green-200"
                                                  : "bg-red-100 text-red-800 border border-red-200 hover:bg-red-200"
                                                  }`}
                                              >
                                                <div className="flex items-center gap-2">
                                                  <span className="font-medium text-sm">{itemName}</span>
                                                  <span
                                                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${isPaid
                                                      ? "bg-green-200 text-green-900"
                                                      : "bg-red-200 text-red-900"
                                                      }`}
                                                  >
                                                    {item.qty}
                                                  </span>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">Tap any snack to view/pay</p>
                                      </div>
                                    );
                                  }
                                  return (
                                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                                      <Utensils className="h-6 w-6 text-gray-400 mx-auto mb-2" />
                                      <p className="text-sm text-gray-500">No snacks ordered</p>
                                    </div>
                                  );
                                })()}

                                {/* Payment Info */}
                                <div className="bg-gray-50 p-4 rounded-lg">
                                  <div className="flex items-center gap-2 mb-3">
                                    <CreditCard className="h-4 w-4 text-gray-600" />
                                    <h4 className="text-sm font-semibold text-gray-700">Payment Info</h4>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <p className="text-xs text-gray-500">Paid Method</p>
                                      <p className="font-medium">{b.collectorType || "N/A"}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-500">Chosen Method</p>
                                      <p className="font-medium">{b.collectorChangedFrom || "N/A"}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-500">Bank Sender</p>
                                      <p className="font-medium">{b.BankDetailSendBy || "—"}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-500">Status</p>
                                      <p className={`font-bold ${b.paymentStatus?.toLowerCase() === "paid" ? "text-green-600" : "text-orange-600"}`}>
                                        {b.paymentStatus?.toUpperCase()}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* Comment */}
                                {/* Comment - Mobile */}
                                {b.paymentComment?.trim() && (
                                  <div className="space-y-2">
                                    <h4 className="text-sm font-semibold text-gray-700">Comment</h4>
                                    <p
                                      className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors flex items-center justify-between group"
                                      onClick={() => {
                                        setEditingCommentBooking(b);
                                        setCommentText(b.paymentComment || "");
                                        setShowCommentModal(true);
                                      }}
                                    >
                                      <span>{b.paymentComment}</span>
                                      <svg className="h-4 w-4 text-gray-400 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                      </svg>
                                    </p>
                                  </div>
                                )}

                                {/* Add Comment Button - Mobile (when no comment) */}
                                {!b.paymentComment?.trim() && (
                                  <button
                                    onClick={() => {
                                      setEditingCommentBooking(b);
                                      setCommentText("");
                                      setShowCommentModal(true);
                                    }}
                                    className="w-full py-2 text-sm rounded border border-dashed border-gray-300 text-gray-500 hover:text-blue-600 hover:border-blue-400 transition flex items-center justify-center gap-2"
                                  >
                                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                    Add Comment
                                  </button>
                                )}

                                {/* Actions */}
                                <div className="pt-4 border-t">
                                  <div className="space-y-2">
                                    {/* Status Button */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (b.paymentStatus?.toLowerCase() === "pending") {
                                          setPendingToggleIndex(i);
                                          setShowModal(true);
                                        }
                                      }}
                                      disabled={b.paymentStatus?.toLowerCase() === "paid"}
                                      className={`w-full py-3 rounded-lg text-white font-bold transition ${b.paymentStatus?.toLowerCase() === "paid"
                                        ? "bg-green-500 cursor-default"
                                        : "bg-orange-500 hover:bg-orange-600"
                                        }`}
                                    >
                                      {b.paymentStatus?.toUpperCase()}
                                    </button>

                                    {/* Mark Unpaid Button */}
                                    {b.paymentStatus?.toLowerCase() === "paid" && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleMarkUnpaid(b.bookingId, i);
                                        }}
                                        className="w-full py-2 text-sm rounded border border-red-600 bg-red-500 text-white hover:bg-red-600 transition"
                                      >
                                        Mark Unpaid
                                      </button>
                                    )}

                                    {/* View Seat Details Button */}
                                    {b.seatNumbers?.length > 0 && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedSeatBooking({
                                            bookingId: b.bookingId,
                                            name: b.name,
                                            seats: b.seatNumbers,
                                            totalSeats: b.seatNumbers.length,
                                            movie: b.movieName,
                                            date: b.date,
                                            time: b.timing,
                                            ticketStatus: b.paymentStatus,
                                            email: b.email,
                                            phone: b.phone,
                                            totalAmount: b.totalAmount,
                                          });
                                          setShowSeatModal(true);
                                        }}
                                        className="w-full py-2 text-sm rounded border border-blue-600 bg-blue-500 text-white hover:bg-blue-600 transition"
                                      >
                                        View Seat Details
                                      </button>
                                    )}

                                    {/* Snack Payment Button */}
                                    {(() => {
                                      const order = snacksData.find((order) => order.bookingId === b.bookingId);
                                      if (order && order.items && order.items.length > 0) {
                                        const isSnackPaid = order.paymentStatus?.toLowerCase() === "paid";
                                        return (
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              const totalSnacks = order.items.reduce(
                                                (total: number, item: any) => total + (item.lineTotal || 0),
                                                0
                                              );
                                              setSelectedSnackBooking({
                                                bookingId: b.bookingId,
                                                name: b.name,
                                                snacksOrder: order,
                                                totalSnacks,
                                                isPaid: isSnackPaid,
                                                ticketStatus: b.paymentStatus?.toLowerCase(),
                                              });
                                              setShowSnackPaymentModal(true);
                                            }}
                                            className={`w-full py-2 text-sm rounded border ${isSnackPaid
                                              ? "border-gray-600 bg-gray-500 text-white hover:bg-gray-600"
                                              : "border-amber-600 bg-amber-500 text-white hover:bg-amber-600"
                                              } transition`}
                                          >
                                            {isSnackPaid ? "View Snack Details" : "Pay for Snacks"}
                                          </button>
                                        );
                                      }
                                      return null;
                                    })()}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Seat Details Modal */}
        {showSeatModal && selectedSeatBooking && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
              {/* Header */}
              <div className="flex justify-between items-center p-4 border-b">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">
                    Seat Details
                  </h3>
                  <p className="text-sm text-gray-600">
                    Booking: {selectedSeatBooking.bookingId}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowSeatModal(false);
                    setSelectedSeatBooking(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  ✕
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-4">
                {/* Customer Info */}
                <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-full">
                      <User className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">
                        {selectedSeatBooking.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {selectedSeatBooking.phone || "No phone"} •{" "}
                        {selectedSeatBooking.email || "No email"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Show Info */}
                {/* Show Info */}
                <div className="mb-4 grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500">Movie</p>
                    <p className="font-bold">{selectedSeatBooking.movie || "N/A"}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500">Show Time</p>
                    <p className="font-bold">{selectedSeatBooking.time}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500">Date</p>
                    <p className="font-bold">{formatDate(selectedSeatBooking.date)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500">Total Seats</p>
                    <p className="font-bold">{selectedSeatBooking.totalSeats}</p>
                  </div>
                </div>

                {/* Payment Info - how paid, to whom, when */}
                {(() => {
                  const originalBooking = bookings.find(
                    (b) => b.bookingId === selectedSeatBooking.bookingId
                  );
                  if (!originalBooking) return null;
                  return (
                    <div className="mb-4 p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                      <p className="text-xs font-semibold text-indigo-700 mb-2 uppercase tracking-wide">
                        Payment Details
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-xs text-gray-500">Paid via (Chosen)</p>
                          <p className="font-bold">{originalBooking.collectorChangedFrom || "N/A"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Paid to (Collector)</p>
                          <p className="font-bold">{originalBooking.collectorType || "N/A"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Bank Sent By</p>
                          {originalBooking.BankDetailSendBy && originalBooking.BankDetailSendBy !== "Unpaid" ? (
                            <select
                              value={originalBooking.BankDetailSendBy}
                              onChange={async (e) => {
                                const value = e.target.value;
                                const prevBookings = bookings;
                                const prevAll = allBookings;
                                const patch = (list: Booking[]) =>
                                  list.map((bk) =>
                                    bk.bookingId === originalBooking.bookingId ? { ...bk, BankDetailSendBy: value } : bk
                                  );
                                setBookings(patch(bookings));
                                setAllBookings(patch(allBookings));
                                try {
                                  await axios.put(
                                    `${backendurl}/dashboard/booking/${originalBooking.bookingId}/bank-sender`,
                                    { BankDetailSendBy: value }
                                  );
                                  toast.success(`Bank sender changed to ${value}`);
                                } catch (err) {
                                  console.error("Failed to update bank sender:", err);
                                  toast.error("Could not change bank sender");
                                  setBookings(prevBookings);
                                  setAllBookings(prevAll);
                                }
                              }}
                              className="w-full border rounded-md px-2 py-1 text-sm font-bold bg-white"
                            >
                              {["Keerthi", "Rangan", "Peter", "Kathisen", "Scan Chitram", "Bank", "VS"].map((n) => (
                                <option key={n} value={n}>{n}</option>
                              ))}
                            </select>
                          ) : (
                            <p className="font-bold">{originalBooking.BankDetailSendBy || "—"}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Paid At</p>
                          <p className="font-bold">
                            {originalBooking.paidAt
                              ? new Date(originalBooking.paidAt).toLocaleString("en-SE", {
                                day: "numeric", month: "short", year: "numeric",
                                hour: "2-digit", minute: "2-digit",
                              })
                              : "—"}
                          </p>
                        </div>
                        {!!originalBooking.balanceDue && (
                          <div className={`col-span-2 rounded-md px-2 py-1 font-semibold ${originalBooking.balanceDue > 0 ? "bg-orange-100 text-orange-700" : "bg-green-100 text-green-700"}`}>
                            {originalBooking.balanceDue > 0
                              ? `Customer owes SEK ${originalBooking.balanceDue.toFixed(2)} after a ticket change`
                              : `Refund due to customer: SEK ${Math.abs(originalBooking.balanceDue).toFixed(2)}`}
                          </div>
                        )}
                        <div className="col-span-2">
                          <p className="text-xs text-gray-500">Booked On (customer booking date & time)</p>
                          <p className="font-bold">
                            {originalBooking.createdAt
                              ? new Date(originalBooking.createdAt).toLocaleString("en-SE", {
                                weekday: "short", day: "numeric", month: "short", year: "numeric",
                                hour: "2-digit", minute: "2-digit",
                              })
                              : "—"}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Payment Status - FIXED AMOUNT DISPLAY */}
                <div className="mb-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-600">
                        Ticket Status
                      </p>
                      <p
                        className={`text-lg font-bold ${selectedSeatBooking.ticketStatus === "paid"
                          ? "text-green-600"
                          : "text-orange-600"
                          }`}
                      >
                        {selectedSeatBooking.ticketStatus?.toUpperCase() ||
                          "PENDING"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-600">
                        Ticket Amount
                      </p>
                      <p className="text-xl font-bold text-blue-700">
                        {/* Get the correct ticket amount */}
                        SEK{" "}
                        {(() => {
                          // Try to find the original booking to get the amount
                          const originalBooking = bookings.find(
                            (b) =>
                              b.bookingId === selectedSeatBooking.bookingId,
                          );
                          if (originalBooking) {
                            return (originalBooking.totalAmount || 0).toFixed(
                              2,
                            );
                          }
                          return "0.00";
                        })()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Seats Grid */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold text-gray-800">Selected Seats</h4>
                    <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      {selectedSeatBooking.totalSeats} seats
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {selectedSeatBooking.seats.map((seat: any, idx: number) => (
                      <div
                        key={idx}
                        className="bg-blue-50 border border-blue-200 p-3 rounded-lg text-center"
                      >
                        <div className="text-xs text-blue-600 font-medium">
                          Row {seat.row}
                        </div>
                        <div className="text-lg font-bold text-blue-800">
                          Seat {seat.seat}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Payment Action - FIXED LOGIC */}
                <div className="mt-6">
                  {selectedSeatBooking.ticketStatus === "pending" ? (
                    <button
                      onClick={() => {
                        setShowSeatModal(false);
                        setSelectedSeatBooking(null);
                        // Find the booking index and open payment modal
                        const bookingIndex = bookings.findIndex(
                          (b) => b.bookingId === selectedSeatBooking.bookingId,
                        );
                        if (bookingIndex !== -1) {
                          setPendingToggleIndex(bookingIndex);
                          setShowModal(true);
                        }
                      }}
                      className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition flex items-center justify-center gap-2"
                    >
                      <CreditCard className="h-5 w-5" />
                      Mark as PAID
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        const originalBooking = bookings.find(
                          (b) => b.bookingId === selectedSeatBooking.bookingId,
                        );
                        const ticketAmount = originalBooking
                          ? originalBooking.totalAmount || 0
                          : 0;

                        // Find booking index
                        const bookingIndex = bookings.findIndex(
                          (b) => b.bookingId === selectedSeatBooking.bookingId,
                        );

                        if (bookingIndex !== -1) {
                          handleMarkTicketUnpaid(
                            selectedSeatBooking.bookingId,
                            bookingIndex,
                          );
                          setShowSeatModal(false);
                          setSelectedSeatBooking(null);
                        }
                      }}
                      className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition flex items-center justify-center gap-2"
                    >
                      <Clock className="h-5 w-5" />
                      Mark Ticket as PENDING (Ticket Only)
                    </button>
                  )}
                </div>

                {/* Reminder + Cancel actions */}
                {(() => {
                  const ob = bookings.find((b) => b.bookingId === selectedSeatBooking.bookingId)
                    || allBookings.find((b) => b.bookingId === selectedSeatBooking.bookingId);
                  if (!ob) return null;
                  if (ob.isCancelled || ob.paymentStatus === "cancelled") {
                    return (
                      <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                        <p className="font-bold">CANCELLED</p>
                        <p>
                          {ob.cancelledBy ? `By ${ob.cancelledBy}` : ""}
                          {ob.cancelledAt ? ` on ${new Date(ob.cancelledAt).toLocaleString("en-SE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}` : ""}
                        </p>
                      </div>
                    );
                  }
                  const isPending = ob.paymentStatus?.toLowerCase() === "pending";
                  const busy = bookingActionBusy === ob.bookingId;
                  return (
                    <div className="mt-3 space-y-2">
                      {isPending && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => handleSendPaymentReminder(ob.bookingId)}
                            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold rounded-lg transition"
                          >
                            {busy ? "Sending…" : ob.paymentReminderSentAt ? "Send Payment Reminder Again" : "Send Payment Reminder"}
                          </button>
                          <p className="text-xs text-gray-500 text-center">
                            {ob.paymentReminderSentAt
                              ? `Reminder sent ${ob.paymentReminderCount || 1}× · last ${new Date(ob.paymentReminderSentAt).toLocaleString("en-SE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`
                              : "No payment reminder sent yet"}
                          </p>
                        </>
                      )}
                      {sessionStorage.getItem("role") === "admin" && (
                        <button
                          disabled={busy}
                          onClick={async () => {
                            const done = await handleAdminCancelBooking(ob.bookingId, ob.name);
                            if (done) {
                              setShowSeatModal(false);
                              setSelectedSeatBooking(null);
                            }
                          }}
                          className="w-full py-2.5 border-2 border-red-500 text-red-600 hover:bg-red-50 disabled:opacity-60 font-bold rounded-lg transition"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Footer */}
              <div className="border-t p-4">
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setShowSeatModal(false);
                      setSelectedSeatBooking(null);
                    }}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      // Copy booking ID to clipboard
                      navigator.clipboard.writeText(
                        selectedSeatBooking.bookingId,
                      );
                      alert("Booking ID copied to clipboard!");
                    }}
                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
                  >
                    Copy Booking ID
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Comment Edit Modal */}
        {/* Comment Edit Modal - WIDER */}
        {showCommentModal && editingCommentBooking && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
              <div className="p-6 overflow-y-auto flex-1">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-800">Edit Comment</h3>
                  <button
                    onClick={() => {
                      setShowCommentModal(false);
                      setEditingCommentBooking(null);
                      setCommentText("");
                    }}
                    className="text-gray-400 hover:text-gray-600 p-1"
                  >
                    ✕
                  </button>
                </div>

                {/* Booking Info */}
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Booking ID</p>
                      <p className="font-bold text-blue-600">{editingCommentBooking.bookingId}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">Customer</p>
                      <p className="font-bold">{editingCommentBooking.name}</p>
                    </div>
                  </div>

                  {/* Current Comment with better display */}
                  <div className="mt-2">
                    <p className="text-sm font-medium text-gray-700">Current Comment:</p>
                    <div className="mt-1 p-2 bg-white rounded border border-gray-200 max-h-32 overflow-y-auto">
                      {editingCommentBooking.paymentComment?.trim() ? (
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                          {editingCommentBooking.paymentComment}
                        </p>
                      ) : (
                        <p className="text-sm text-gray-400 italic">No comment</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Comment Input */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Comment
                  </label>
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Enter your comment here..."
                    rows={6}
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-y min-h-[120px]"
                  />
                  <div className="flex justify-between items-center mt-1">
                    <p className={`text-xs ${commentText.length > 200 ? 'text-orange-500' : 'text-gray-500'}`}>
                      {commentText.length} characters
                      {commentText.length > 200 && ' (Long comment)'}
                    </p>
                    {commentText.length > 200 && (
                      <p className="text-xs text-orange-500">⚠️ Long comment may not display fully in table</p>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end gap-3 pt-2 border-t">
                  <button
                    onClick={() => {
                      setShowCommentModal(false);
                      setEditingCommentBooking(null);
                      setCommentText("");
                      setShowFullComment(false);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (!commentText.trim()) {
                        toast.error("Please enter a comment");
                        return;
                      }

                      setIsSubmittingComment(true);

                      try {
                        const response = await axios.put(
                          `${backendurl}/dashboard/booking/${editingCommentBooking.bookingId}/update`,
                          {
                            paymentComment: commentText.trim(),
                            collectorType: "Admin",
                            collectorId: "admin",
                          }
                        );

                        if (response.data.success) {
                          // Update local state
                          const updatedBookings = bookings.map((b) =>
                            b.bookingId === editingCommentBooking.bookingId
                              ? { ...b, paymentComment: commentText.trim() }
                              : b
                          );
                          setBookings(updatedBookings);
                          setAllBookings((prev) =>
                            prev.map((b) =>
                              b.bookingId === editingCommentBooking.bookingId
                                ? { ...b, paymentComment: commentText.trim() }
                                : b
                            )
                          );

                          toast.success("Comment updated successfully!");
                          setShowCommentModal(false);
                          setEditingCommentBooking(null);
                          setCommentText("");
                          setShowFullComment(false);
                        }
                      } catch (error) {
                        console.error("Error updating comment:", error);
                        toast.error("Failed to update comment");
                      } finally {
                        setIsSubmittingComment(false);
                      }
                    }}
                    disabled={isSubmittingComment}
                    className={`px-6 py-2 rounded-lg text-white transition flex items-center gap-2 ${isSubmittingComment
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-blue-600 hover:bg-blue-700"
                      }`}
                  >
                    {isSubmittingComment ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Saving...
                      </>
                    ) : (
                      <>
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Save Comment
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Snack Payment Modal */}
        {/* Snack Payment Modal */}
        {showSnackPaymentModal && selectedSnackBooking && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold">
                  {selectedSnackBooking.isPaid
                    ? "Snack Payment Details"
                    : "Pay for Snacks"}
                </h3>
                <button
                  onClick={() => {
                    setShowSnackPaymentModal(false);
                    setSelectedSnackBooking(null);
                    setSnackPaymentBankDetail("All");
                  }}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  ✕
                </button>
              </div>

              {/* Booking Info */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-gray-500">Booking ID</p>
                    <p className="font-bold">
                      {selectedSnackBooking.bookingId}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Customer</p>
                    <p className="font-bold">{selectedSnackBooking.name}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Ticket Status</p>
                    <p
                      className={`font-bold ${selectedSnackBooking.ticketStatus === "paid"
                        ? "text-green-600"
                        : "text-orange-600"
                        }`}
                    >
                      {selectedSnackBooking.ticketStatus?.toUpperCase() ||
                        "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Snack Status</p>
                    <p
                      className={`font-bold ${selectedSnackBooking.isPaid
                        ? "text-green-600"
                        : "text-orange-600"
                        }`}
                    >
                      {selectedSnackBooking.isPaid ? "PAID" : "PENDING"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Snack Items */}
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-green-600" />
                  Snack Items
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedSnackBooking.snacksOrder.items.map(
                    (item: any, idx: number) => {
                      const itemName =
                        item.name || item.snackId?.name || "Item";
                      return (
                        <div
                          key={idx}
                          className="flex justify-between items-center p-3 bg-white rounded border"
                        >
                          <div>
                            <p className="text-sm font-medium">{itemName}</p>
                            <p className="text-xs text-gray-500">
                              {item.qty} × SEK {item.price}
                            </p>
                          </div>
                          <p className="font-bold">SEK {item.lineTotal}</p>
                        </div>
                      );
                    },
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <p className="text-lg font-bold">Total Snack Amount</p>
                    <p className="text-2xl font-bold text-green-600">
                      SEK {(selectedSnackBooking?.totalSnacks || 0).toFixed(2)}{" "}
                      {/* FIXED THIS LINE */}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bank Details Selection */}
              {!selectedSnackBooking.isPaid && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Bank Details Sender
                  </label>
                  <select
                    value={snackPaymentBankDetail}
                    onChange={(e) => setSnackPaymentBankDetail(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  >
                    <option value="All">Select Bank Sender</option>
                    <option value="Keerthi">Keerthi</option>
                    <option value="Rangan">Rangan</option>
                    <option value="Peter">Peter</option>
                    <option value="Kathisen">Kathisen</option>
                    <option value="Scan Chitram">Scan Chitram</option>
                    <option value="Bank">Bank</option>
                    <option value="VS">VS</option>
                  </select>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowSnackPaymentModal(false);
                    setSelectedSnackBooking(null);
                    setSnackPaymentBankDetail("All");
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  {selectedSnackBooking.isPaid ? "Close" : "Cancel"}
                </button>

                {!selectedSnackBooking.isPaid && (
                  <button
                    onClick={async () => {
                      if (snackPaymentBankDetail === "All") {
                        alert("Please select bank details sender");
                        return;
                      }
                      // ✅ Show waiting modal
                      setWaitingModalType("snacks");
                      setShowWaitingModal(true);
                    }}
                    disabled={snackPaymentBankDetail === "All"}
                    className={`px-4 py-2 rounded-lg text-white transition ${snackPaymentBankDetail !== "All"
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-gray-300 cursor-not-allowed"
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Pay for Snacks
                    </div>
                  </button>
                )}

                {selectedSnackBooking.isPaid && (
                  <button
                    onClick={async () => {
                      const totalSnacks =
                        selectedSnackBooking?.totalSnacks || 0;

                      if (
                        !window.confirm(
                          `Are you sure you want to mark snack as UNPAID?\n\nBooking ID: ${selectedSnackBooking.bookingId
                          }\nAmount: SEK ${totalSnacks.toFixed(2)}`,
                        )
                      ) {
                        return;
                      }

                      try {
                        // Use the new unpaid endpoint
                        const response = await axios.put(
                          `${backendurl}/snacksorder/mark-unpaid/${selectedSnackBooking.bookingId}`,
                          {
                            collectorType: "Admin",
                            collectorId: "admin",
                          },
                        );

                        if (response.data.success) {
                          // Update local state
                          setSnacksData((prev) =>
                            prev.map((order) =>
                              order.bookingId === selectedSnackBooking.bookingId
                                ? {
                                  ...order,
                                  paymentStatus: "pending",
                                  collectorType: "Admin",
                                  collectorId: "admin",
                                  BankDetailSendBy: "Unpaid",
                                  userdetails: order.userdetails
                                    ? {
                                      ...order.userdetails,
                                      paymentStatus: "pending",
                                    }
                                    : order.userdetails,
                                }
                                : order,
                            ),
                          );

                          alert(
                            `✅ Snack marked as UNPAID!\n\nBooking ID: ${selectedSnackBooking.bookingId}`,
                          );

                          setShowSnackPaymentModal(false);
                          setSelectedSnackBooking(null);
                          setSnackPaymentBankDetail("All");
                        } else {
                          alert(
                            "❌ Failed to update snack payment status. Please try again.",
                          );
                        }
                      } catch (err) {
                        console.error(
                          "Error updating snack payment status:",
                          err,
                        );
                        alert(
                          "❌ Error updating snack payment status. Please try again.",
                        );
                      }
                    }}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition flex items-center gap-2"
                  >
                    <Clock className="h-4 w-4" />
                    Mark as Unpaid
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Confirm Modal */}
        {showModal &&
          pendingToggleIndex !== null &&
          (() => {
            const booking = bookings[pendingToggleIndex];

            // Get current statuses
            const isTicketPaid =
              booking.paymentStatus?.toLowerCase() === "paid";
            const snacksOrder = snacksData.find(
              (order) => order.bookingId === booking.bookingId,
            );
            const isSnackPaid =
              snacksOrder?.paymentStatus?.toLowerCase() === "paid";

            // Get amounts
            const ticketAmount = booking.totalAmount || 0;
            const snacksAmount = snacksOrder?.totalAmount || 0;

            // Determine what to show based on what's pending
            const showTicketOnly =
              !isTicketPaid && (isSnackPaid || snacksAmount === 0);
            const showSnacksOnly =
              !isSnackPaid && snacksAmount > 0 && isTicketPaid;
            const showBoth = !isTicketPaid && !isSnackPaid && snacksAmount > 0;

            return (
              <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
                <div className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full mx-4">
                  {/* Header with Delete Button */}
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-bold">Confirm Payment</h3>
                    {/* In your payment modal header, update the delete button */}
                    {/* In your payment modal header, update the delete button */}
                    <button
                      onClick={() => {
                        const role = sessionStorage.getItem("role");
                        if (role === "admin") {
                          setDeletingBookingId(booking.bookingId);
                          setDeletingBookingIndex(pendingToggleIndex);
                          setShowDeleteModal(true);
                          setDeleteStep(1);
                        } else {
                          showErrorMessage(
                            "❌ Only Admin can delete bookings!",
                          );
                        }
                      }}
                      className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-300 rounded-lg text-sm font-medium transition flex items-center gap-1.5"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      Delete Booking
                    </button>
                  </div>
                  {sessionStorage.getItem("role") === "admin" && (
                    <div className="flex flex-wrap gap-2 -mt-2 mb-4">
                      <button
                        disabled={bookingActionBusy === booking.bookingId}
                        onClick={async () => {
                          const done = await handleAdminCancelBooking(booking.bookingId, booking.name);
                          if (done) {
                            setShowModal(false);
                            setPendingToggleIndex(null);
                          }
                        }}
                        className="px-3 py-1.5 bg-white hover:bg-red-50 text-red-600 border border-red-300 rounded-lg text-sm font-medium transition"
                        title="Mark as Cancelled without deleting customer data"
                      >
                        Cancel Booking
                      </button>
                      {booking.paymentStatus?.toLowerCase() === "pending" && (
                        <button
                          disabled={bookingActionBusy === booking.bookingId}
                          onClick={() => handleSendPaymentReminder(booking.bookingId)}
                          className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 rounded-lg text-sm font-medium transition"
                        >
                          {booking.paymentReminderSentAt ? "Send Reminder Again" : "Send Payment Reminder"}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Payment Breakdown */}
                  <div className="mb-6 bg-gray-50 p-4 rounded-lg border">
                    <div className="flex flex-col gap-3 mb-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-700">
                          Booking ID:
                        </span>
                        <span className="font-bold">{booking.bookingId}</span>
                      </div>

                      {/* Customer Info */}
                      <div className="flex items-center gap-2 p-2 bg-white rounded border">
                        <User className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-700">
                          {booking.name}
                        </span>
                        <span className="text-xs text-gray-500">•</span>
                        <span className="text-xs text-gray-500">
                          {booking.email}
                        </span>
                      </div>

                      {/* Status Badges */}
                      <div className="flex gap-2">
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${isTicketPaid
                            ? "bg-green-100 text-green-800 border border-green-200"
                            : "bg-orange-100 text-orange-800 border border-orange-200"
                            }`}
                        >
                          🎟️ Ticket: {isTicketPaid ? "✅ Paid" : "⏳ Pending"}
                        </span>
                        {snacksAmount > 0 && (
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${isSnackPaid
                              ? "bg-green-100 text-green-800 border border-green-200"
                              : "bg-orange-100 text-orange-800 border border-orange-200"
                              }`}
                          >
                            🍿 Snacks: {isSnackPaid ? "✅ Paid" : "⏳ Pending"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 mb-3">
                      {/* Ticket Amount - Only show if pending */}
                      {!isTicketPaid && (
                        <div className="flex justify-between items-center p-3 bg-white rounded border">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-blue-100">
                              <Ticket className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-700">
                                Ticket Amount
                              </p>
                              <p className="text-xs text-gray-500">
                                Pending payment
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-lg">
                              SEK {ticketAmount.toFixed(2)}
                            </span>
                            <input
                              type="checkbox"
                              id="payTicket"
                              defaultChecked={showTicketOnly || showBoth}
                              className="h-5 w-5 text-green-600 rounded cursor-pointer border-2"
                            />
                          </div>
                        </div>
                      )}

                      {/* Snacks Amount - Only show if pending and exists */}
                      {!isSnackPaid && snacksAmount > 0 && (
                        <div className="flex justify-between items-center p-3 bg-white rounded border">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-green-100">
                              <Utensils className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-700">
                                Snacks Amount
                              </p>
                              <p className="text-xs text-gray-500">
                                Pending payment
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-lg">
                              SEK {snacksAmount.toFixed(2)}
                            </span>
                            <input
                              type="checkbox"
                              id="paySnacks"
                              defaultChecked={showSnacksOnly || showBoth}
                              className="h-5 w-5 text-green-600 rounded cursor-pointer border-2"
                            />
                          </div>
                        </div>
                      )}

                      {/* Summary - Only show if there's something to pay */}
                      {(showTicketOnly || showSnacksOnly || showBoth) && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium text-gray-600">
                              Amount to Pay:
                            </span>
                            <span
                              className="text-lg font-bold text-blue-700"
                              id="selectedTotal"
                            >
                              SEK{" "}
                              {(
                                (showTicketOnly || showBoth
                                  ? ticketAmount
                                  : 0) +
                                (showSnacksOnly || showBoth ? snacksAmount : 0)
                              ).toFixed(2)}
                            </span>
                          </div>
                          <p
                            className="text-xs text-gray-500"
                            id="paymentDescription"
                          >
                            {showTicketOnly && "Ticket payment only"}
                            {showSnacksOnly && "Snacks payment only"}
                            {showBoth && "Ticket + Snacks payment"}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Message based on status */}
                    <p className="text-xs text-gray-500 mt-2">
                      {isTicketPaid && (isSnackPaid || snacksAmount === 0)
                        ? "✅ All payments are already completed"
                        : "Check items you want to pay for"}
                    </p>
                  </div>

                  {/* Bank Details - Always show */}
                  <div className="flex-1 mb-5">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Select the Bank details sender
                    </label>
                    <select
                      value={BankdetailName}
                      onChange={(e) => setBankdetailName(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    >
                      <option value="All">Select Bank Sender</option>
                      <option value="Keerthi">Keerthi</option>
                      <option value="Rangan">Rangan</option>
                      <option value="Peter">Peter</option>
                      <option value="Kathisen">Kathisen</option>
                      <option value="Scan Chitram">Scan Chitram</option>
                      <option value="Bank">Bank</option>
                      <option value="VS">VS</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-4">
                    <button
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                    >
                      Cancel
                    </button>

                    {/* NEW BUTTON - Manage Payment & Seats */}
                    <button
                      onClick={() => {
                        setSelectedBookingForPopup(booking);
                        setShowPaymentMethodPopup(true);
                        setShowModal(false); // Close payment modal
                      }}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition flex items-center gap-2"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Manage Payment & Seats
                    </button>

                    <button
                      onClick={() => {
                        const payTicketChecked = isTicketPaid
                          ? false
                          : (document.getElementById("payTicket")?.checked ?? false);
                        const paySnacksChecked = isSnackPaid
                          ? false
                          : (document.getElementById("paySnacks")?.checked ?? false);

                        let amountToPay = 0;
                        if (payTicketChecked) amountToPay += ticketAmount;
                        if (paySnacksChecked) amountToPay += snacksAmount;

                        if (!payTicketChecked && !paySnacksChecked) {
                          alert("⚠️ Please select at least one item to pay");
                          return;
                        }

                        setPendingPaymentArgs({ amountToPay, payTicket: payTicketChecked, paySnacks: paySnacksChecked });
                        setWaitingModalType("payment");
                        setShowWaitingModal(true);
                      }}
                      className={`px-4 py-2 rounded-lg text-white transition ${BankdetailName !== "All"
                        ? "bg-green-600 hover:bg-green-700"
                        : "bg-gray-300 cursor-not-allowed"
                        }`}
                      disabled={BankdetailName === "All"}
                    >
                      Confirm Payment
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        {/* Filter Modal */}
        {showFilterModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
              {/* Header */}
              <div className="flex justify-between items-center p-4 border-b">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">
                    Filter Bookings
                  </h3>
                  <p className="text-sm text-gray-600">
                    Set all filters in one place
                  </p>
                </div>
                <button
                  onClick={() => setShowFilterModal(false)}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  ✕
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Column 1 */}
                  <div className="space-y-4">
                    {/* Movie Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Movie
                      </label>
                      <select
                        value={filterModalValues.movie}
                        onChange={(e) =>
                          setFilterModalValues({
                            ...filterModalValues,
                            movie: e.target.value,
                          })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      >
                        <option value="All">All Movies</option>
                        {showOnlyAvailableMovies
                          ? // Show only available movies when toggle is ON
                          availableMovies.map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.title}
                            </option>
                          ))
                          : // Show all movies when toggle is OFF
                          allMovies.map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.title}
                            </option>
                          ))}
                      </select>
                    </div>

                    {/* Year Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Year
                      </label>
                      <input
                        type="number"
                        min="2020"
                        max={new Date().getFullYear()}
                        value={filterModalValues.year}
                        onChange={(e) =>
                          setFilterModalValues((prev) => ({
                            ...prev,
                            year: e.target.value,
                          }))
                        }
                        className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary outline-none"
                      />
                    </div>

                    {/* Show Date Filter */}
                    {/* <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Show Date
              </label>
              <select
                value={filterModalValues.show}
                onChange={(e) => setFilterModalValues(prev => ({...prev, show: e.target.value}))}
                className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none"
              >
                <option value="All">All Shows</option>
                {showsList.map((s) => (
                  <option key={s._id} value={s._id}>
                    {formatDate(s.date)} - {formatTime(s.time)}
                  </option>
                ))}
              </select>
            </div> */}

                    {/* Search Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Search
                      </label>
                      <input
                        type="text"
                        placeholder="Search by ID, Name, Email, Phone..."
                        value={filterModalValues.search}
                        onChange={(e) =>
                          setFilterModalValues((prev) => ({
                            ...prev,
                            search: e.target.value,
                          }))
                        }
                        className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary outline-none"
                      />
                    </div>
                  </div>

                  {/* Column 2 */}
                  <div className="space-y-4">
                    {/* Account Details Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Account Details
                      </label>
                      <select
                        value={filterModalValues.accountDetails}
                        onChange={(e) =>
                          setFilterModalValues((prev) => ({
                            ...prev,
                            accountDetails: e.target.value,
                          }))
                        }
                        className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none"
                      >
                        <option value="All">All</option>
                        <option value="Received">Received</option>
                        <option value="NotReceived">Not Received</option>
                      </select>
                    </div>

                    {/* Payment Status Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Payment Status
                      </label>
                      <select
                        value={filterModalValues.paymentStatus}
                        onChange={(e) =>
                          setFilterModalValues((prev) => ({
                            ...prev,
                            paymentStatus: e.target.value,
                          }))
                        }
                        className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none"
                      >
                        <option value="All">All</option>
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    {/* Collector Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Collector
                      </label>
                      <select
                        value={filterModalValues.collector}
                        onChange={(e) =>
                          setFilterModalValues((prev) => ({
                            ...prev,
                            collector: e.target.value,
                          }))
                        }
                        className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary outline-none"
                      >
                        <option value="All">All</option>
                        <option value="Online">Online</option>
                        <option value="videoSpeed">Video Speed</option>
                        {collectors.map((c) => (
                          <option key={c._id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Stats Preview */}
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">
                        Filter Preview
                      </h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p>
                          • Movie:{" "}
                          {filterModalValues.movie === "All"
                            ? "All Movies"
                            : filterModalValues.movie}
                        </p>
                        <p>• Year: {filterModalValues.year}</p>
                        <p>• Account: {filterModalValues.accountDetails}</p>
                        <p>• Status: {filterModalValues.paymentStatus}</p>
                        {filterModalValues.search && (
                          <p>• Search: "{filterModalValues.search}"</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="border-t p-4">
                <div className="flex justify-between items-center">
                  <button
                    onClick={() => {
                      // Reset to default values
                      setFilterModalValues({
                        movie: selectedMovie?._id || "All",
                        year: new Date().getFullYear().toString(),
                        show: "All",
                        accountDetails: "All",
                        paymentStatus: "All",
                        accountType: "All",
                        collector: "All",
                        search: "",
                      });
                    }}
                    className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
                  >
                    Reset All
                  </button>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowFilterModal(false)}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        // Apply all filters

                        // Handle movie selection based on showOnlyAvailableMovies toggle
                        if (filterModalValues.movie === "All") {
                          setSelectedMovie(null);
                        } else {
                          // Find the movie by ID - IMPORTANT: Use the correct movie list based on toggle
                          const movieList = showOnlyAvailableMovies
                            ? availableMovies
                            : allMovies;
                          const foundMovie = movieList.find(
                            (m) => m._id === filterModalValues.movie,
                          );

                          if (foundMovie) {
                            setSelectedMovie(foundMovie);
                          } else {
                            // Fallback: try to find in allMovies
                            const fallbackMovie = allMovies.find(
                              (m) => m._id === filterModalValues.movie,
                            );
                            setSelectedMovie(fallbackMovie || null);
                          }
                        }

                        setSelectedYear(filterModalValues.year);
                        setSelectedShow(filterModalValues.show);
                        setSelectedAccountName(
                          filterModalValues.accountDetails,
                        );
                        setPaymentStatus(filterModalValues.paymentStatus);
                        setSelectedCollector(filterModalValues.collector);
                        setSearchQuery(filterModalValues.search);

                        setShowFilterModal(false);
                      }}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Delete Booking Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50 p-2 sm:p-4">
            {/* Check if user is admin from session storage */}
            {sessionStorage.getItem("role") !== "admin" ? (
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-2 sm:mx-4 p-4 sm:p-6">
                <div className="text-center">
                  <div className="mx-auto w-12 h-12 sm:w-16 sm:h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                    <svg
                      className="h-6 w-6 sm:h-8 sm:w-8 text-red-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">
                    Access Denied
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Only Admin users can delete bookings.
                  </p>
                  <button
                    onClick={() => {
                      setShowDeleteModal(false);
                      setDeletingBookingId(null);
                      setDeletingBookingIndex(null);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-sm sm:text-base"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-2 sm:mx-4">
                {/* Step 1: Initial Confirmation */}
                {deleteStep === 1 && (
                  <>
                    <div className="p-4 sm:p-6">
                      <div className="text-center mb-4">
                        <div className="mx-auto w-12 h-12 sm:w-16 sm:h-16 bg-red-100 rounded-full flex items-center justify-center mb-3">
                          <svg
                            className="h-6 w-6 sm:h-8 sm:w-8 text-red-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                            />
                          </svg>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">
                          Delete Booking?
                        </h3>
                        <p className="text-sm text-gray-600">
                          This action cannot be undone
                        </p>
                        <div className="mt-1 text-xs text-gray-500">
                          Admin: {sessionStorage.getItem("name") || "Admin"}
                        </div>
                      </div>

                      {/* Booking Info Card */}
                      <div className="mb-4 p-3 sm:p-4 bg-red-50 rounded-lg border border-red-200">
                        <div className="text-center mb-2">
                          <div className="inline-block bg-white px-2 py-1 sm:px-3 sm:py-1 rounded-full border border-red-300">
                            <span className="font-mono text-xs sm:text-sm font-bold text-red-700">
                              {deletingBookingId}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1 text-xs sm:text-sm">
                          {(() => {
                            const booking = bookings.find(
                              (b) => b.bookingId === deletingBookingId,
                            );
                            if (!booking) return null;

                            const ticketAmount = getTicketAmount(booking);
                            const snacksAmount = getSnacksAmount(
                              deletingBookingId || "",
                            );
                            const totalAmount = ticketAmount + snacksAmount;

                            return (
                              <>
                                <div className="flex justify-between">
                                  <span className="text-gray-700">
                                    Customer:
                                  </span>
                                  <span className="font-semibold truncate ml-2 max-w-[120px] sm:max-w-none">
                                    {booking.name}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-700">
                                    Total Amount:
                                  </span>
                                  <span className="font-semibold text-red-600">
                                    SEK {totalAmount.toFixed(2)}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-700">
                                    Show Date:
                                  </span>
                                  <span className="font-semibold">
                                    {formatDate(booking.date)}
                                  </span>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Warning Box */}
                      <div className="mb-4 sm:mb-6 p-3 bg-red-50 rounded-lg">
                        <h4 className="font-semibold text-red-700 mb-2 text-sm sm:text-base">
                          ⚠️ What will be deleted:
                        </h4>
                        <ul className="text-xs sm:text-sm text-red-600 space-y-1">
                          <li className="flex items-start gap-2">
                            <svg
                              className="h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            <span>Ticket booking & seat reservations</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <svg
                              className="h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            <span>All snack orders</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <svg
                              className="h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            <span>Payment & collector records</span>
                          </li>
                        </ul>
                      </div>
                    </div>

                    <div className="border-t p-4">
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                        <button
                          onClick={() => {
                            setShowDeleteModal(false);
                            setDeletingBookingId(null);
                            setDeletingBookingIndex(null);
                          }}
                          className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm sm:text-base"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => {
                            setDeleteStep(2);
                            handleDeleteBooking();
                          }}
                          className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition font-medium text-sm sm:text-base"
                        >
                          Delete Booking
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* Step 2: Deleting with Rotating Icon */}
                {deleteStep === 2 && (
                  <>
                    <div className="p-4 sm:p-6">
                      <div className="text-center mb-4 sm:mb-6">
                        {/* Rotating Icon */}
                        <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 mb-4">
                          <div className="relative">
                            <div className="absolute inset-0 border-4 border-red-200 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-red-600 rounded-full border-t-transparent animate-spin"></div>
                            <div className="absolute inset-2 flex items-center justify-center">
                              <svg
                                className="h-6 w-6 sm:h-8 sm:w-8 text-red-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </div>
                          </div>
                        </div>

                        <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">
                          Deleting Booking
                        </h3>
                        <p className="text-sm text-gray-600">
                          Please wait while we delete the booking...
                        </p>
                        <div className="mt-2 text-xs sm:text-sm text-gray-500">
                          <p>This may take a few seconds</p>
                          <p className="text-xs text-gray-400 mt-1">
                            Admin: {sessionStorage.getItem("name") || "Admin"}
                          </p>
                        </div>
                      </div>

                      <div className="mb-4 sm:mb-6 p-3 bg-gray-50 rounded-lg text-center">
                        <div className="inline-block bg-white px-3 py-2 sm:px-4 sm:py-2 rounded-lg border">
                          <p className="font-mono text-sm sm:text-base font-bold text-gray-800">
                            {deletingBookingId}
                          </p>
                        </div>
                      </div>

                      <div className="text-center">
                        <p className="text-xs sm:text-sm text-gray-500">
                          Do not close this window
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
        {showRevenueModal &&
          (() => {
            // Calculate ticket revenue breakdown
            const totalTicketRevenue = bookings.reduce((total, booking) => {
              return total + getTicketAmount(booking);
            }, 0);

            const paidTicketRevenue = bookings
              .filter((b) => b.paymentStatus?.toLowerCase() === "paid")
              .reduce((total, booking) => total + getTicketAmount(booking), 0);

            const pendingTicketRevenue = totalTicketRevenue - paidTicketRevenue;

            // Calculate snack revenue breakdown
            const totalSnackRevenue = bookings.reduce((total, booking) => {
              return total + getSnacksAmount(booking.bookingId);
            }, 0);

            // Get paid snacks
            const paidSnackRevenue = bookings.reduce((total, booking) => {
              const snackOrder = snacksData.find(
                (s) => s.bookingId === booking.bookingId,
              );
              if (
                snackOrder &&
                snackOrder.paymentStatus?.toLowerCase() === "paid"
              ) {
                return total + getSnacksAmount(booking.bookingId);
              }
              return total;
            }, 0);

            const pendingSnackRevenue = totalSnackRevenue - paidSnackRevenue;

            // Combined totals
            const totalRevenue = totalTicketRevenue + totalSnackRevenue;
            const totalPaidRevenue = paidTicketRevenue + paidSnackRevenue;
            const totalPendingRevenue =
              pendingTicketRevenue + pendingSnackRevenue;

            // Percentages
            const paidPercentage =
              totalRevenue > 0 ? (totalPaidRevenue / totalRevenue) * 100 : 0;
            const pendingPercentage =
              totalRevenue > 0 ? (totalPendingRevenue / totalRevenue) * 100 : 0;

            return (
              <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
                <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold">Revenue Breakdown</h3>
                    <button
                      onClick={() => setShowRevenueModal(false)}
                      className="text-gray-400 hover:text-gray-600 p-1"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Summary Card */}
                  <div className="bg-gradient-to-r from-purple-50 to-indigo-50 p-5 rounded-lg mb-6 border border-purple-100">
                    <div className="text-center">
                      <p className="text-sm text-gray-600 mb-1">
                        Total Revenue
                      </p>
                      <p className="text-3xl font-bold text-purple-700">
                        SEK {totalRevenue.toFixed(2)}
                      </p>
                      <div className="flex justify-center gap-4 mt-3">
                        <div className="text-center">
                          <p className="text-xs text-gray-500">Collected</p>
                          <p className="text-lg font-bold text-green-600">
                            SEK {totalPaidRevenue.toFixed(2)}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500">Pending</p>
                          <p className="text-lg font-bold text-orange-600">
                            SEK {totalPendingRevenue.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        From {bookings.length} bookings
                      </p>
                    </div>
                  </div>

                  {/* TICKET BREAKDOWN */}
                  <div className="mb-6">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <Ticket className="h-4 w-4 text-blue-600" />
                      Ticket Revenue
                    </h4>

                    <div className="space-y-3">
                      {/* Ticket Collected */}
                      <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-green-500"></div>
                            <p className="text-sm font-medium text-gray-800">
                              Ticket Collected
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-green-700">
                              SEK {paidTicketRevenue.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-600">
                              {totalTicketRevenue > 0
                                ? Math.round(
                                  (paidTicketRevenue / totalTicketRevenue) *
                                  100,
                                )
                                : 0}
                              % of tickets
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Ticket Pending */}
                      <div className="p-3 bg-orange-50 rounded-lg border border-orange-100">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                            <p className="text-sm font-medium text-gray-800">
                              Ticket Pending
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-orange-700">
                              SEK {pendingTicketRevenue.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-600">
                              {totalTicketRevenue > 0
                                ? Math.round(
                                  (pendingTicketRevenue /
                                    totalTicketRevenue) *
                                  100,
                                )
                                : 0}
                              % of tickets
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Ticket Total */}
                      <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-medium text-gray-800">
                            Ticket Total
                          </p>
                          <div className="text-right">
                            <p className="text-lg font-bold text-blue-700">
                              SEK {totalTicketRevenue.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SNACKS BREAKDOWN */}
                  <div className="mb-6">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <Utensils className="h-4 w-4 text-green-600" />
                      Snack Revenue
                    </h4>

                    <div className="space-y-3">
                      {/* Snack Collected */}
                      <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-green-500"></div>
                            <p className="text-sm font-medium text-gray-800">
                              Snack Collected
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-green-700">
                              SEK {paidSnackRevenue.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-600">
                              {totalSnackRevenue > 0
                                ? Math.round(
                                  (paidSnackRevenue / totalSnackRevenue) *
                                  100,
                                )
                                : 0}
                              % of snacks
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Snack Pending */}
                      <div className="p-3 bg-orange-50 rounded-lg border border-orange-100">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                            <p className="text-sm font-medium text-gray-800">
                              Snack Pending
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-orange-700">
                              SEK {pendingSnackRevenue.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-600">
                              {totalSnackRevenue > 0
                                ? Math.round(
                                  (pendingSnackRevenue / totalSnackRevenue) *
                                  100,
                                )
                                : 0}
                              % of snacks
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Snack Total */}
                      <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-medium text-gray-800">
                            Snack Total
                          </p>
                          <div className="text-right">
                            <p className="text-lg font-bold text-green-700">
                              SEK {totalSnackRevenue.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* COMBINED SUMMARY */}
                  <div className="mb-6">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-purple-600" />
                      Combined Summary
                    </h4>

                    <div className="space-y-3">
                      {/* Overall Collected */}
                      <div className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-medium text-gray-800">
                            Total Collected (Ticket+Snack)
                          </p>
                          <div className="text-right">
                            <p className="text-lg font-bold text-green-700">
                              SEK {totalPaidRevenue.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-600">
                              {Math.round(paidPercentage)}% of total
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Overall Pending */}
                      <div className="p-3 bg-gradient-to-r from-orange-50 to-amber-50 rounded-lg border border-orange-200">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-medium text-gray-800">
                            Total Pending (Ticket+Snack)
                          </p>
                          <div className="text-right">
                            <p className="text-lg font-bold text-orange-700">
                              SEK {totalPendingRevenue.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-600">
                              {Math.round(pendingPercentage)}% of total
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  {totalRevenue > 0 && (
                    <div className="mb-6">
                      <div className="flex justify-between text-sm text-gray-600 mb-2">
                        <span>Payment Status</span>
                        <span>100%</span>
                      </div>
                      <div className="h-4 bg-gray-200 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-gradient-to-r from-green-500 to-green-600"
                          style={{ width: `${paidPercentage}%` }}
                          title={`Collected: ${Math.round(paidPercentage)}%`}
                        ></div>
                        <div
                          className="h-full bg-gradient-to-r from-orange-500 to-orange-600"
                          style={{ width: `${pendingPercentage}%` }}
                          title={`Pending: ${Math.round(pendingPercentage)}%`}
                        ></div>
                      </div>
                      <div className="flex justify-between mt-2 text-xs">
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 rounded-full bg-green-500"></div>
                          <span>Collected ({Math.round(paidPercentage)}%)</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                          <span>
                            Pending ({Math.round(pendingPercentage)}%)
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Statistics Summary */}
                  <div className="bg-gray-50 p-4 rounded-lg mb-6">
                    <h5 className="text-xs font-semibold text-gray-600 mb-2">
                      Quick Stats
                    </h5>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-gray-500">Ticket Collection Rate</p>
                        <p className="font-bold">
                          {totalTicketRevenue > 0
                            ? Math.round(
                              (paidTicketRevenue / totalTicketRevenue) * 100,
                            )
                            : 0}
                          %
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">Snack Collection Rate</p>
                        <p className="font-bold">
                          {totalSnackRevenue > 0
                            ? Math.round(
                              (paidSnackRevenue / totalSnackRevenue) * 100,
                            )
                            : 0}
                          %
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">Overall Collection</p>
                        <p className="font-bold">
                          {Math.round(paidPercentage)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">Booking Count</p>
                        <p className="font-bold">{bookings.length}</p>
                      </div>
                    </div>
                  </div>

                  {/* Close Button */}
                  <button
                    onClick={() => setShowRevenueModal(false)}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            );
          })()}
      </div>
      {/* ✅ WAITING CONFIRMATION MODAL */}
      {showWaitingModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-60 z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
            <div className="h-1.5 bg-gray-100 relative overflow-hidden">
              <div className="absolute h-full bg-green-500"
                style={{ width: "55%", animation: "waitSlide 1.8s ease-in-out infinite" }} />
            </div>
            <style>{`
        @keyframes waitSlide { 0%{transform:translateX(-100%)} 100%{transform:translateX(280%)} }
        @keyframes waitPulse { 0%,100%{transform:scale(0.85);opacity:0.6} 50%{transform:scale(1.05);opacity:0.2} }
        @keyframes waitDot { 0%,80%,100%{transform:translateY(0);opacity:0.4} 40%{transform:translateY(-6px);opacity:1} }
      `}</style>
            <div className="p-8 text-center">
              <div className="relative mx-auto mb-6" style={{ width: 72, height: 72 }}>
                <div className="absolute inset-0 rounded-full bg-green-100"
                  style={{ animation: "waitPulse 2s ease-in-out infinite" }} />
                <div className="absolute inset-0 rounded-full bg-green-50 border-2 border-green-200 flex items-center justify-center">
                  {waitingModalType === "snacks" ? (
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 8h1a4 4 0 0 1 0 8h-1" /><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                      <line x1="6" y1="1" x2="6" y2="4" /><line x1="10" y1="1" x2="10" y2="4" /><line x1="14" y1="1" x2="14" y2="4" />
                    </svg>
                  ) : (
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" />
                    </svg>
                  )}
                </div>
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">
                {waitingModalType === "snacks" ? "Snack Payment" : "Ticket Payment"}
              </p>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Waiting for your confirmation</h3>
              <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                Confirm that you have <span className="font-semibold text-gray-700">already sent the bank payment details</span> to the customer externally before marking this as paid
              </p>
              <div className="flex justify-center gap-2 mb-8">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="w-2 h-2 rounded-full bg-green-400"
                    style={{ animation: `waitDot 1.4s ease-in-out ${i * 0.2}s infinite` }} />
                ))}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => { setShowWaitingModal(false); setPendingPaymentArgs(null); }}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    setShowWaitingModal(false);
                    if (waitingModalType === "payment" && pendingPaymentArgs) {
                      const { amountToPay, payTicket, paySnacks } = pendingPaymentArgs;
                      setPendingPaymentArgs(null);
                      confirmToggleStatus(amountToPay, payTicket, paySnacks);
                    } else if (waitingModalType === "snacks") {
                      const totalSnacks = selectedSnackBooking?.totalSnacks || 0;
                      try {
                        let success = false;
                        try {
                          await axios.put(`${backendurl}/snacksorder/updatepayment/${selectedSnackBooking.bookingId}`, { collectorType: "Admin", collectorId: "admin", BankDetailSendBy: snackPaymentBankDetail });
                          success = true;
                        } catch (e1) {
                          try {
                            await axios.put(`${backendurl}/snacksorder/update/${selectedSnackBooking.snacksOrder._id}/payment-status`, { paymentStatus: "paid", collectorType: "Admin", collectorId: "admin", BankDetailSendBy: snackPaymentBankDetail });
                            success = true;
                          } catch (e2) { console.error(e1, e2); }
                        }
                        if (success) {
                          setSnacksData(prev => prev.map(order => order.bookingId === selectedSnackBooking.bookingId ? { ...order, paymentStatus: "paid", BankDetailSendBy: snackPaymentBankDetail } : order));
                          alert(`✅ Snack payment confirmed!\n\nAmount: SEK ${totalSnacks.toFixed(2)}`);
                          setShowSnackPaymentModal(false);
                          setSelectedSnackBooking(null);
                          setSnackPaymentBankDetail("All");
                        } else { alert("❌ Failed to update snack payment. Please try again."); }
                      } catch (err) { alert("❌ Error updating snack payment."); }
                    }
                  }}
                  className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-bold transition flex items-center justify-center gap-2"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Confirm & Pay
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Payment Method & Seat Management Popup */}
      // In Dashboard component - PaymentMethodAndSeatPopup onUpdate prop
      <PaymentMethodAndSeatPopup
        isOpen={showPaymentMethodPopup}
        onClose={() => {
          setShowPaymentMethodPopup(false);
          setSelectedBookingForPopup(null);
        }}
        booking={selectedBookingForPopup}
        backendUrl={backendurl}
        onUpdate={(updatedBooking) => {
          // ✅ Update the booking in your state - PRESERVE COMMENT
          const updatedBookings = bookings.map((b) =>
            b.bookingId === updatedBooking.bookingId
              ? {
                ...updatedBooking,
                // ✅ Make sure comment is preserved if not provided in updatedBooking
                paymentComment: updatedBooking.paymentComment || b.paymentComment || ""
              }
              : b
          );
          setBookings(updatedBookings);
          setAllBookings((prev) =>
            prev.map((b) =>
              b.bookingId === updatedBooking.bookingId
                ? {
                  ...updatedBooking,
                  paymentComment: updatedBooking.paymentComment || b.paymentComment || ""
                }
                : b
            )
          );
          // Recalculate stats
          const newStats = calculateFilteredStats(updatedBookings);
          setFilteredStats(newStats);
          toast.success("Booking updated successfully!");
        }}
        snacksData={snacksData}
        setSnacksData={setSnacksData}
      />


      {/* 👇 ADD THIS MODAL RIGHT BEFORE THE FINAL CLOSING DIV 👇 */}
      <CancelledTicketsModal
        isOpen={showCancelledTicketsModal}
        onClose={() => {
          setShowCancelledTicketsModal(false);
          setSelectedMovieForCancelled(null);
          setCancelledBookings([]);
        }}
        movieTitle={selectedMovieForCancelled?.title || "Current Movies"}
        cancelledBookings={cancelledBookings}
      />
    </div>
  );
};

export default Dashboard;
