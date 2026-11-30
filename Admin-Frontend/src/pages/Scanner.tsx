import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Html5QrcodeScanner, Html5Qrcode } from "html5-qrcode";
import { Button } from "@/components/ui/button";
import { CheckCircle2, QrCode, XCircle, Search, Camera, UserCheck, Users, LayoutGrid, Maximize2, Minimize2, Calendar as CalendarIcon, Save, CreditCard, Utensils } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { backend_url } from "@/config";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";

const backendurl = backend_url;

const SEAT_LAYOUT_CONFIG = {
  rows: [19, 19, 21, 21, 21, 21, 21, 21, 19, 19, 19, 19, 19, 19, 19, 19, 19, 7],
  gapAfterRow: 7
};

const Scanner = () => {
  const [showModal, setShowModal] = useState(false);
  const [updated, setUpdated] = useState<any>(null);
  const [scannedList, setScannedList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [manualSearch, setManualSearch] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [cameraPermission, setCameraPermission] = useState<boolean | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const urlDate = searchParams.get("date");
  const urlTab = searchParams.get("tab");
  const urlShowId = searchParams.get("showId");
  const urlMovieId = searchParams.get("movieId");
  const urlTiming = searchParams.get("timing");

  const initialDate =
    urlDate && !Number.isNaN(new Date(`${urlDate}T00:00:00`).getTime())
      ? new Date(`${urlDate}T00:00:00`)
      : new Date();

  const [activeTab, setActiveTab] = useState(
    urlTab === "attendance" ? "attendance" : "scanner"
  );
  const [todayShows, setTodayShows] = useState<any[]>([]);
  const [selectedShow, setSelectedShow] = useState<any>(null);
  const [attendanceData, setAttendanceData] = useState<any>(null);
  const [selectedSeat, setSelectedSeat] = useState<any>(null);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [checkingInBookingId, setCheckingInBookingId] = useState<string | null>(null);
  const [checkInStatus, setCheckInStatus] = useState<string | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [isUpdatingSeats, setIsUpdatingSeats] = useState(false);
  const [seatSearch, setSeatSearch] = useState("");
  const [hoveredSeat, setHoveredSeat] = useState<any>(null);
  const [highlightedBookingId, setHighlightedBookingId] = useState<string | null>(null);

  const [showPaymentConfirmModal, setShowPaymentConfirmModal] = useState(false);
  const [bankDetailName, setBankDetailName] = useState("All");
  const [showWaitingModal, setShowWaitingModal] = useState(false);
  const [pendingPaymentArgs, setPendingPaymentArgs] = useState<any>(null);
  const [currentSnackOrder, setCurrentSnackOrder] = useState<any>(null);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);

  const lastScanRef = useRef<string | null>(null);
  const scanLock = useRef(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };

  const formatTime = (timeStr: string) => {
    const date = new Date(`1970-01-01T${timeStr}`);
    return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true });
  };

  const formatCheckInDateTime = (dateTime: string | Date | null | undefined) => {
    if (!dateTime) return "—";
    const date = new Date(dateTime);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const fetchBookingData = async (bookingId: string) => {
    try {
      const res = await axios.get(`${backendurl}/api/bookingid/${bookingId}`);
      return res.data.data;
    } catch (err) {
      throw err;
    }
  };

  const checkCheckInStatus = async (bookingId: string) => {
    try {
      const res = await axios.get(`${backendurl}/api/checkin/checkin/${bookingId}`);
      return res.data.checkedIn;
    } catch (err) {
      return false;
    }
  };

  const fetchBooking = async (bookingId: string) => {
    try {
      const res = await axios.get(`${backendurl}/api/bookingid/${bookingId}`);
      const freshBooking = res.data.data;
      
      // IMPORTANT: Check the actual check-in status from backend
      const isCheckedIn = await checkCheckInStatus(bookingId);
      
      // Update BOTH states
      const updatedBooking = { ...freshBooking, checkedIn: isCheckedIn };
      setUpdated(updatedBooking);
      setCheckInStatus(isCheckedIn ? "checked-in" : "not-checked-in");
      
      setScannedList((prev) =>
        prev.map((item) =>
          item.bookingId === freshBooking.bookingId ? { ...item, ...updatedBooking } : item
        )
      );
      return updatedBooking;
    } catch (err) {
      toast.error("❌ Failed to refresh booking");
      return null;
    }
  };

  const fetchSnackOrderForBooking = async (bookingId: string) => {
    try {
      const res = await axios.get(`${backendurl}/snacksorder/get/${bookingId}`);
      setCurrentSnackOrder(res.data?.orders?.length > 0 ? res.data.orders[0] : null);
    } catch (err) {
      setCurrentSnackOrder(null);
    }
  };

  const getSnackAmount = () => {
    if (!currentSnackOrder) return 0;
    if (currentSnackOrder.totalAmount !== undefined && currentSnackOrder.totalAmount !== null) {
      return Number(currentSnackOrder.totalAmount) || 0;
    }
    return (currentSnackOrder.items || []).reduce((sum: number, item: any) => sum + (item.lineTotal || 0), 0);
  };

const handleCheckIn = async (bookingId: string) => {
  setIsCheckingIn(true);
  setCheckingInBookingId(bookingId);
  try {
    // Call the check-in API
    const response = await axios.post(`${backendurl}/api/checkin/checkin`, {
      bookingId,
      collectorType: sessionStorage.getItem("collectorType"),
      collectorId: sessionStorage.getItem("id")
    });

    console.log("✅ Check-in API response:", response.data);

    // IMMEDIATELY update local state - don't wait for fetchBooking
    setCheckInStatus("checked-in");
    setUpdated((prev: any) => {
      if (!prev) return prev;
      return { ...prev, checkedIn: true };
    });

    // Also update the scanned list
    setScannedList((prev) =>
      prev.map((item) =>
        item.bookingId === bookingId
          ? { ...item, checkedIn: true }
          : item
      )
    );

    toast.success(`✅ Booking ${bookingId} checked in successfully!`);
    
    if (selectedShow) {
      fetchShowAttendance(selectedShow.date, selectedShow.timing, selectedShow.movieId);
    }
    
  } catch (err: any) {
    console.error("Check-in failed:", err);
    const errorMessage = err.response?.data?.message || "Failed to check in.";
    
    // If already checked in, update state to match
    if (errorMessage.toLowerCase().includes("already") || 
        errorMessage.toLowerCase().includes("checked in") ||
        err.response?.status === 400) {
      
      // Fetch fresh status
      const isCheckedIn = await checkCheckInStatus(bookingId);
      if (isCheckedIn) {
        setCheckInStatus("checked-in");
        setUpdated((prev: any) => {
          if (!prev) return prev;
          return { ...prev, checkedIn: true };
        });
        // Don't show error toast, just inform
        toast.info("ℹ️ Booking is already checked in");
      } else {
        toast.error("❌ Failed to check in. Please try again.");
      }
    } else {
      toast.error(errorMessage);
    }
  } finally {
    setIsCheckingIn(false);
    setCheckingInBookingId(null);
  }
};

  const handleBookingData = async (fetchedData: any) => {
    const isCheckedIn = await checkCheckInStatus(fetchedData.bookingId);
    setCheckInStatus(isCheckedIn ? "checked-in" : "not-checked-in");
    const dataWithCheckIn = { ...fetchedData, checkedIn: isCheckedIn };
    setUpdated(dataWithCheckIn);
    setShowModal(true);
    fetchSnackOrderForBooking(fetchedData.bookingId);
    setScannedList((prev) => {
      const exists = prev.find((item) => item.bookingId === fetchedData.bookingId);
      if (exists) {
        return prev.map((item) =>
          item.bookingId === fetchedData.bookingId
            ? { ...item, paymentStatus: fetchedData.paymentStatus, checkedIn: isCheckedIn }
            : item
        );
      }
      return [dataWithCheckIn, ...prev.slice(0, 29)];
    });
  };

  const confirmBookingPayment = async (amountToPay: number, payTicket: boolean, paySnacks: boolean) => {
    if (bankDetailName === "All") {
      toast.error("⚠️ Please select the Bank details sender first");
      setShowModal(true);
      return;
    }
    if (!updated) return;
    setIsConfirmingPayment(true);

    try {
      if (payTicket) {
        await axios.put(`${backendurl}/dashboard/booking/${updated.bookingId}/status`, {
          paymentStatus: "paid",
          collectorType: sessionStorage.getItem("collectorType") || "Admin",
          collectorId: sessionStorage.getItem("id") || "admin",
          BankDetailSendBy: bankDetailName,
        });
        const updatedBooking = { ...updated, paymentStatus: "paid", BankDetailSendBy: bankDetailName, paidAt: new Date().toISOString() };
        setUpdated(updatedBooking);
        setScannedList((prev) =>
          prev.map((item) =>
            item.bookingId === updated.bookingId
              ? { ...item, paymentStatus: "paid", BankDetailSendBy: bankDetailName }
              : item
          )
        );
      }

      if (paySnacks && currentSnackOrder) {
        try {
          await axios.put(`${backendurl}/snacksorder/updatepayment/${updated.bookingId}`, {
            collectorType: "Admin", collectorId: "admin", BankDetailSendBy: bankDetailName,
          });
        } catch (error1) {
          try {
            await axios.put(`${backendurl}/snacksorder/update/${currentSnackOrder._id}/payment-status`, {
              paymentStatus: "paid", collectorType: "Admin", collectorId: "admin", BankDetailSendBy: bankDetailName,
            });
          } catch (error2) {}
        }
        setCurrentSnackOrder((prev: any) => prev ? { ...prev, paymentStatus: "paid", BankDetailSendBy: bankDetailName } : prev);
      }

      toast.success(`✅ Payment confirmed!`);
      await fetchBooking(updated.bookingId);
    } catch (err: any) {
      toast.error("❌ Failed to confirm payment.");
    } finally {
      setIsConfirmingPayment(false);
      setBankDetailName("All");
      setShowPaymentConfirmModal(false);
      setShowModal(true);
    }
  };

  const handleSeatUpdate = async () => {
    if (!updated) return;
    const selectedSeats = updated.seatNumbers?.filter((s: any) => s.selected !== false) || [];
    if (selectedSeats.length === 0) { toast.error("❌ You must keep at least one seat."); return; }
    const selectedAdults = selectedSeats.filter((s: any) => s.type === 'adult').length;
    const selectedKids = selectedSeats.filter((s: any) => s.type === 'kids').length;
    setIsUpdatingSeats(true);
    try {
      const response = await axios.put(`${backendurl}/api/update-seats/${updated.bookingId}`, {
        updatedSeats: selectedSeats.map((s: any) => ({ seat: s.seat, row: s.row })),
        adult: selectedAdults, kids: selectedKids, totalSeatsSelected: selectedSeats.length, ticketType: updated.ticketType
      });
      if (response.data.success) {
        toast.success("🎟 Seats updated successfully!");
        const freshBooking = await fetchBooking(updated.bookingId);
        if (freshBooking) setUpdated(freshBooking);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Seat update failed!");
    } finally {
      setIsUpdatingSeats(false);
    }
  };

  const toggleSeat = (index: number) => {
    setUpdated((prev: any) => {
      if (!prev) return prev;
      const newSeatNumbers = [...prev.seatNumbers];
      newSeatNumbers[index] = { ...newSeatNumbers[index], selected: newSeatNumbers[index].selected === false ? true : false };
      return { ...prev, seatNumbers: newSeatNumbers };
    });
  };

  const handleScan = async (decodedText: string) => {
    if (scanLock.current || !decodedText) return;
    scanLock.current = true;
    try {
      const bookingData = JSON.parse(decodedText);
      if (lastScanRef.current === bookingData.bookingId) return;
      lastScanRef.current = bookingData.bookingId;
      setLoading(true);
      let fetchedData = bookingData;
      try { fetchedData = await fetchBookingData(bookingData.bookingId); } catch (err) {} finally { setLoading(false); }
      await handleBookingData(fetchedData);
      toast.success(`✅ Scanned: ${bookingData.bookingId}`);
    } catch (err) {
      toast.error("Invalid QR code format!");
    } finally {
      setTimeout(() => (scanLock.current = false), 300);
      setTimeout(() => (lastScanRef.current = null), 500);
    }
  };

  const initializeScanner = () => {
    if (scannerRef.current) { scannerRef.current.clear().catch(() => {}); scannerRef.current = null; }
    setTimeout(() => {
      const readerElement = document.getElementById("reader");
      if (!readerElement) { setIsInitializing(false); return; }
      try {
        const scanner = new Html5QrcodeScanner("reader", { fps: 20, qrbox: 250, rememberLastUsedCamera: true, aspectRatio: 1.0 }, false);
        scannerRef.current = scanner;
        scanner.render(
          (decodedText) => handleScan(decodedText),
          (error) => { if (!error.includes("NotFoundException")) console.warn(error); }
        );
      } catch (err) { toast.error("Failed to start camera."); } finally { setIsInitializing(false); }
    }, 100);
  };

  const requestCameraPermission = async () => {
    setIsInitializing(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach(track => track.stop());
      setCameraPermission(true);
      toast.success("Camera ready!");
      initializeScanner();
    } catch (err) {
      setCameraPermission(false);
      toast.error("Camera permission denied!");
      setIsInitializing(false);
    }
  };

  const handleManualSearch = async () => {
    if (!manualSearch.trim()) { toast.error("Please enter a Booking ID"); return; }
    setIsSearching(true);
    try {
      const fetchedData = await fetchBookingData(manualSearch.trim());
      await handleBookingData(fetchedData);
      setManualSearch("");
      toast.success(`✅ Found booking: ${manualSearch.trim()}`);
    } catch (err: any) {
      if (err.response?.status === 404) toast.error("Booking ID not found");
      else toast.error("Failed to fetch booking data");
    } finally { setIsSearching(false); }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => { if (e.key === "Enter") handleManualSearch(); };

  const fetchShowsByDate = async (date: Date) => {
    try {
      const dateStr = format(date, 'yyyy-MM-dd');
      const res = await axios.get(`${backendurl}/api/checkin/shows/date/${dateStr}`);
      if (res.data.shows && res.data.shows.length > 0) setTodayShows(res.data.shows);
      else { setTodayShows([]); }
    } catch (err) { setTodayShows([]); }
  };

  const fetchShowAttendance = async (date: string, timing: string, movieId: string) => {
    try {
      const res = await axios.get(`${backendurl}/api/checkin/shows/attendance`, {
        params: { date, timing, movieId }
      });
      setAttendanceData(res.data.data);
    } catch (err) {
      toast.error("Failed to load attendance data");
    }
  };

  // Keep the selected attendance date/show/tab in the URL so browser refresh
  // returns to the same Seat Map & Attendance view.
  useEffect(() => {
    fetchShowsByDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    if (!todayShows.length || (!urlShowId && !urlMovieId && !urlTiming)) return;

    const restoredShow = todayShows.find((show) => {
      const idMatches = urlShowId ? String(show.id) === String(urlShowId) : true;
      const movieMatches = urlMovieId
        ? String(show.movieId) === String(urlMovieId)
        : true;
      const timingMatches = urlTiming
        ? String(show.timing) === String(urlTiming)
        : true;

      return idMatches && movieMatches && timingMatches;
    });

    if (restoredShow) {
      setSelectedShow(restoredShow);

      if (urlTab === "attendance") {
        fetchShowAttendance(
          restoredShow.date,
          restoredShow.timing,
          restoredShow.movieId
        );
      }
    }
  }, [todayShows]);

  const updateAttendanceUrl = (
    updates: Record<string, string | null>
  ) => {
    const next = new URLSearchParams(searchParams);

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    });

    setSearchParams(next, { replace: true });
  };

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100">
      <div className="text-center mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-blue-700 tracking-tight flex items-center justify-center gap-2">
          <QrCode className="w-8 h-8 text-blue-600" /> Smart QR Ticket Scanner
        </h1>
        <p className="text-gray-500 text-sm mt-2">Scan tickets, check-in attendees, and monitor seat occupancy</p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          setActiveTab(value);
          updateAttendanceUrl({ tab: value });
        }}
        className="space-y-2"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="scanner" className="flex items-center gap-2"><Camera className="w-4 h-4" />Scanner</TabsTrigger>
          <TabsTrigger value="attendance" className="flex items-center gap-2"><LayoutGrid className="w-4 h-4" />Seat Map & Attendance</TabsTrigger>
        </TabsList>

        <TabsContent value="scanner" className="space-y-2">
          {cameraPermission === null && (
            <div className="mb-6 p-6 bg-white rounded-xl shadow-md border border-gray-200 text-center">
              <Camera className="w-12 h-12 text-blue-500 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Camera Access Required</h3>
              <p className="text-gray-500 text-sm mb-4">Allow camera access to scan QR tickets</p>
              <Button onClick={requestCameraPermission} disabled={isInitializing} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-lg">
                {isInitializing ? "Requesting..." : "Request Camera Permissions"}
              </Button>
            </div>
          )}

          {cameraPermission === false && (
            <div className="mb-6 p-3 bg-red-50 rounded-xl border border-red-200 text-center">
              <p className="text-red-600 text-sm mb-3">Camera access denied.</p>
              <Button onClick={requestCameraPermission} className="bg-blue-600 hover:bg-blue-700 text-white">Try Again</Button>
            </div>
          )}

          {cameraPermission === true && <div id="reader" className="rounded-2xl overflow-hidden shadow-xl border border-blue-200 bg-white" style={{ width: "100%" }}></div>}

          <div className="mt-6 bg-white p-3 rounded-xl shadow-md border border-gray-200">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Label htmlFor="manual-search" className="text-sm font-medium text-gray-700 mb-1 block">Search by Booking ID</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input id="manual-search" type="text" placeholder="Enter Booking ID..." value={manualSearch} onChange={(e) => setManualSearch(e.target.value)} onKeyPress={handleKeyPress} className="pl-10 py-2 h-10" disabled={isSearching} />
                </div>
              </div>
              <div className="flex items-end">
                <Button onClick={handleManualSearch} disabled={isSearching || !manualSearch.trim()} className="h-10 px-6 bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
                  {isSearching ? "Searching..." : "Search"}
                </Button>
              </div>
            </div>
          </div>

          {loading && <p className="text-center text-sm mt-3 text-blue-600 animate-pulse font-medium">Verifying ticket...</p>}
        </TabsContent>

      {/* SEAT MAP & ATTENDANCE */}
      <TabsContent value="attendance" className="space-y-2">

        <Card className="bg-white shadow-md border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-blue-600" />
              Select Date
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full sm:w-[280px] justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(selectedDate, "PPP")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    if (date) {
                      setSelectedDate(date);
                      setSelectedShow(null);
                      setAttendanceData(null);
                      setCalendarOpen(false);
                      updateAttendanceUrl({
                        date: format(date, "yyyy-MM-dd"),
                        showId: null,
                        movieId: null,
                        timing: null,
                      });
                    }
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-md border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LayoutGrid className="w-5 h-5 text-blue-600" />
              Shows
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todayShows.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No shows available for{" "}
                <span className="font-semibold">{format(selectedDate, "PPP")}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {todayShows.map((show) => {
                  const isSelected = selectedShow?.id === show.id;

                  return (
                    <button
                      key={show.id}
                      type="button"
                      onClick={async () => {
                        setSelectedShow(show);
                        setAttendanceData(null);

                        updateAttendanceUrl({
                          tab: "attendance",
                          date: show.date,
                          showId: String(show.id),
                          movieId: String(show.movieId),
                          timing: String(show.timing),
                        });

                        setActiveTab("attendance");

                        await fetchShowAttendance(
                          show.date,
                          show.timing,
                          show.movieId
                        );
                      }}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? "border-blue-600 bg-blue-50 shadow-md"
                          : "border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/50"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h3 className="font-bold text-gray-900">
                            {show.movieName}
                          </h3>
                          <p className="text-sm text-gray-500 mt-1">
                            {formatTime(show.timing)}
                          </p>
                        </div>

                        {isSelected && (
                          <Badge className="bg-blue-600">Selected</Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 mt-4">
                        <div className="text-center bg-gray-50 rounded-lg p-2">
                          <p className="text-xs text-gray-500">Booked</p>
                          <p className="font-bold text-gray-800">
                            {show.paidBookings}
                          </p>
                        </div>
                        <div className="text-center bg-green-50 rounded-lg p-2">
                          <p className="text-xs text-gray-500">Checked In</p>
                          <p className="font-bold text-green-600">
                            {show.checkedInCount}
                          </p>
                        </div>
                        <div className="text-center bg-yellow-50 rounded-lg p-2">
                          <p className="text-xs text-gray-500">Waiting</p>
                          <p className="font-bold text-yellow-600">
                            {show.notCheckedInCount}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {attendanceData && (
          <>
            <Card className="bg-white shadow-md border-gray-200">
              <CardContent className="p-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      {attendanceData.movieName}
                    </h2>
                    <p className="text-gray-500">
                      {formatDate(attendanceData.date)} • {formatTime(attendanceData.timing)}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => {
                      if (selectedShow) {
                        fetchShowAttendance(
                          selectedShow.date,
                          selectedShow.timing,
                          selectedShow.movieId
                        );
                      }
                    }}
                  >
                    Refresh
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card>
                <CardContent className="p-3">
                  <p className="text-sm text-gray-500">Total Seats</p>
                  <p className="text-2xl font-bold">{attendanceData.totalSeats}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-3">
                  <p className="text-sm text-gray-500">Booked</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {attendanceData.bookedSeats}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-3">
                  <p className="text-sm text-gray-500">Checked In</p>
                  <p className="text-2xl font-bold text-green-600">
                    {attendanceData.checkedInSeats}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-3">
                  <p className="text-sm text-gray-500">Available</p>
                  <p className="text-2xl font-bold text-gray-600">
                    {attendanceData.availableSeats}
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-white shadow-md">
              <CardHeader>
                <CardTitle>Attendance Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-green-50 border border-green-200">
                    <p className="text-sm text-green-700">Checked In</p>
                    <p className="text-2xl font-bold text-green-700">
                      {attendanceData.checkedInSeats}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                    <p className="text-sm text-blue-700">Not Checked In</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {attendanceData.notCheckedInSeats}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-yellow-50 border border-yellow-200">
                    <p className="text-sm text-yellow-700">Payment Pending</p>
                    <p className="text-2xl font-bold text-yellow-700">
                      {attendanceData.pendingSeats}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                    <p className="text-sm text-gray-700">Available</p>
                    <p className="text-2xl font-bold text-gray-700">
                      {attendanceData.availableSeats}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {(() => {
              const allBookings = attendanceData?.allBookings || [];
              const query = seatSearch.trim().toLowerCase();

              const matchingBookings = query
                ? allBookings.filter((booking: any) => {
                    const searchable = [
                      booking.bookingId,
                      booking.name,
                      booking.email,
                      ...(booking.seatNumbers || []).map((s: any) =>
                        typeof s === "string"
                          ? s
                          : `${s.row || ""} ${s.seat || s.number || ""}`
                      ),
                    ]
                      .filter(Boolean)
                      .join(" ")
                      .toLowerCase();

                    return searchable.includes(query);
                  })
                : [];

              const searchSeatNumbers = matchingBookings.flatMap((booking: any) =>
                (booking.seatNumbers || []).map((s: any) => {
                  if (typeof s === "string") return s;
                  return `${s.row || ""}-${s.seat || s.number || ""}`;
                })
              );

              return (
                <Card className="mb-3 border-blue-100 bg-gradient-to-r from-blue-50/80 via-white to-indigo-50/70 shadow-sm rounded-2xl">
                  <CardContent className="p-3 sm:p-3">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-200">
                          <Search className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-sm">Find a booking on the Seat Map</p>
                          <p className="text-[11px] text-slate-500">Search by audience name, Booking ID, email, or seat</p>
                        </div>
                      </div>

                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          value={seatSearch}
                          onChange={(e) => {
                            setSeatSearch(e.target.value);
                            setHighlightedBookingId(null);
                          }}
                          placeholder="Search name, Booking ID, email or seat..."
                          className="h-11 pl-9 pr-10 rounded-xl border-slate-200 bg-white shadow-sm focus-visible:ring-blue-500"
                        />
                        {seatSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setSeatSearch("");
                              setHighlightedBookingId(null);
                              setHoveredSeat(null);
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                            aria-label="Clear seat search"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {query && (
                      <div className="mt-3">
                        {matchingBookings.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {matchingBookings.slice(0, 8).map((booking: any) => {
                              const isActive = highlightedBookingId === booking.bookingId;
                              const seats = (booking.seatNumbers || []).map((s: any) =>
                                typeof s === "string"
                                  ? s
                                  : `${s.row ? `R${s.row} ` : ""}${s.seat || s.number || ""}`
                              );

                              return (
                                <button
                                  key={booking.bookingId}
                                  type="button"
                                  onClick={() => setHighlightedBookingId(booking.bookingId)}
                                  className={`group rounded-xl border px-3 py-2 text-left transition-all duration-200 ${
                                    isActive
                                      ? "border-blue-500 bg-blue-600 text-white shadow-lg shadow-blue-200 scale-[1.02]"
                                      : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 hover:-translate-y-0.5"
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                                      isActive ? "bg-white/20 text-white" : "bg-blue-100 text-blue-700"
                                    }`}>
                                      {(booking.name || "?").charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      <p className="text-xs font-bold">{booking.name || "Audience"}</p>
                                      <p className={`text-[10px] ${isActive ? "text-blue-100" : "text-slate-500"}`}>
                                        {booking.bookingId} · {seats.join(", ") || "No seats"}
                                      </p>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-3 text-sm text-slate-500">
                            No booking found for <span className="font-semibold text-slate-700">"{seatSearch}"</span>
                          </div>
                        )}

                        {matchingBookings.length > 0 && (
                          <div className="mt-2 flex items-center gap-2 text-[11px] text-blue-700">
                            <span className="inline-flex w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                            Select a booking above to highlight all seats belonging to the same booking.
                          </div>
                        )}
                      </div>
                    )}

                    {highlightedBookingId && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-white shadow-lg shadow-blue-200 animate-in fade-in slide-in-from-top-1 duration-200">
                        <Users className="w-4 h-4" />
                        <span className="text-xs font-semibold">
                          Highlighting all seats for {allBookings.find((b: any) => b.bookingId === highlightedBookingId)?.name || highlightedBookingId}
                        </span>
                        <button
                          type="button"
                          onClick={() => setHighlightedBookingId(null)}
                          className="ml-auto text-xs font-semibold rounded-lg bg-white/15 px-2 py-1 hover:bg-white/25"
                        >
                          Clear highlight
                        </button>
                      </div>
                    )}

                  </CardContent>
                </Card>
              );
            })()}

            <Card className="bg-white/95 border border-slate-200/80 shadow-sm overflow-hidden rounded-2xl">
              <CardHeader className="py-3 px-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-blue-50/50">
                <div className="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg text-slate-900">
                      <div className="p-2 rounded-xl bg-blue-600 shadow-md shadow-blue-200">
                        <LayoutGrid className="w-5 h-5 text-white" />
                      </div>
                      Seat Map
                    </CardTitle>
                    <p className="text-[10px] text-slate-500 mt-0.5 ml-10">
                      Click a seat for details · Search a booking to highlight its seats
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5">
                      <span className="w-3 h-3 rounded-full bg-slate-300 border border-slate-400" />
                      Available
                    </div>
                    <div className="flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-blue-700">
                      <span className="w-3 h-3 rounded-full bg-blue-500" />
                      Booked
                    </div>
                    <div className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-green-700">
                      <span className="w-3 h-3 rounded-full bg-green-500" />
                      Checked In
                    </div>
                    <div className="flex items-center gap-2 rounded-full bg-yellow-50 px-3 py-1.5 text-yellow-700">
                      <span className="w-3 h-3 rounded-full bg-yellow-400" />
                      Payment Pending
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-3 sm:p-7 bg-gradient-to-b from-white to-slate-50/70">
                {/* Seat map - fixed viewport, seats scroll inside */}
                <div className="overflow-hidden -mx-1 px-1">
                  <div className="relative max-w-[1250px] mx-auto rounded-2xl border border-slate-200 bg-white/80 shadow-inner">
                    <div
                      className="relative w-full px-2 py-3 sm:px-3 sm:py-4"
                    >
                      <div className="min-w-[760px] w-max mx-auto">
                    {(() => {
                      const seatsByRow: Record<number, any[]> = {};
                      (attendanceData.seats || []).forEach((seat: any) => {
                        if (!seatsByRow[seat.row]) seatsByRow[seat.row] = [];
                        seatsByRow[seat.row].push(seat);
                      });

                      const seatMapQuery = seatSearch.trim().toLowerCase();

                      const renderRow = (row: string, seats: any[], rowIndex: number) => {
                        return (
                          <div
                            key={row}
                            className="group flex items-center justify-center gap-0.5 sm:gap-1 mb-1.5"
                            style={{ animationDelay: `${rowIndex * 35}ms` }}
                          >
                            <div className="w-8 sm:w-12 shrink-0 text-right">
                              <span className="inline-flex items-center justify-center rounded-md bg-slate-100 px-1.5 sm:px-2 py-1 text-[9px] sm:text-[10px] font-bold text-slate-500">
                                R{row}
                              </span>
                            </div>

                            <div className="flex items-center justify-center">
                              {seats.map((seat: any, seatIndex: number) => {
                                let seatClass = "bg-slate-100 border-slate-300 text-slate-500 hover:bg-slate-200 hover:border-slate-400";
                                let statusLabel = "Available";

                                if (seat.status === "booked-not-checked-in") {
                                  seatClass = "bg-blue-500 border-blue-600 text-white shadow-md shadow-blue-200 hover:bg-blue-600 hover:-translate-y-1";
                                  statusLabel = "Booked - Not Checked In";
                                } else if (seat.status === "checked-in") {
                                  seatClass = "bg-green-500 border-green-600 text-white shadow-md shadow-green-200 hover:bg-green-600 hover:-translate-y-1";
                                  statusLabel = "Checked In";
                                } else if (seat.status === "payment-pending") {
                                  seatClass = "bg-yellow-400 border-yellow-500 text-slate-900 shadow-md shadow-yellow-200 hover:bg-yellow-500 hover:-translate-y-1";
                                  statusLabel = "Payment Pending";
                                }

                                const isHighlighted = highlightedBookingId && seat.bookingId === highlightedBookingId;
                                const hasActiveHighlight = !!highlightedBookingId;
                                const isSearchMatch = seatMapQuery && (
                                  String(seat.bookingId || "").toLowerCase().includes(seatMapQuery) ||
                                  String(seat.bookedBy || "").toLowerCase().includes(seatMapQuery) ||
                                  `${seat.row}-${seat.number}`.toLowerCase().includes(seatMapQuery) ||
                                  `r${seat.row} ${seat.number}`.toLowerCase().includes(seatMapQuery)
                                );

                                const visualClass = hasActiveHighlight
                                  ? isHighlighted
                                    ? "ring-4 ring-blue-500 ring-offset-2 scale-110 z-20 shadow-2xl"
                                    : "opacity-25 grayscale"
                                  : seatMapQuery
                                  ? isSearchMatch
                                    ? "ring-2 ring-blue-400 ring-offset-1 scale-105 z-10"
                                    : "opacity-45"
                                  : "";

                                return (
                                  <React.Fragment key={`${row}-${seat.number}`}>
                                    <button
                                      type="button"
                                      onMouseEnter={() => setHoveredSeat(seat)}
                                      onMouseLeave={() => setHoveredSeat(null)}
                                      onClick={() => {
                                        setHoveredSeat(null);
                                                                                setSelectedSeat(seat);
                                      }}
                                      title={`${statusLabel} • Row ${row}, Seat ${seat.number}${seat.bookedBy ? ` • ${seat.bookedBy}` : ""}`}
                                      className={`relative w-6 h-6 sm:w-7 sm:h-7 rounded-[7px] border flex items-center justify-center text-[8px] sm:text-[9px] font-bold transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 ${seatClass} ${visualClass}`}
                                    >
                                      <span>{seat.number}</span>

                                      {seat.bookingId && (
                                        <span className="absolute -bottom-1 -left-1 -right-1 mx-auto w-2 h-2 rounded-full bg-white border border-current shadow-sm" />
                                      )}

                                      {hoveredSeat === seat && (
                                        <span
                                          className="pointer-events-none absolute left-1/2 bottom-[calc(100%+8px)] -translate-x-1/2 z-[200] w-max max-w-[260px] rounded-xl border border-white/10 bg-slate-950/95 px-3 py-2.5 text-left text-[10px] leading-tight text-white shadow-2xl backdrop-blur-sm animate-in fade-in zoom-in-95 duration-100"
                                        >
                                          <span className="block font-bold text-white">
                                            Row {seat.row} · Seat {seat.number}
                                          </span>
                                          {seat.bookingId ? (
                                            <>
                                              <span className="mt-1 block text-slate-200 font-medium">
                                                {seat.bookedBy || "Audience"}
                                              </span>
                                              <span className="block text-slate-400">
                                                Booking: {seat.bookingId}
                                              </span>
                                              <span className="mt-1 block text-blue-300">
                                                {(() => {
                                                  const b = (attendanceData?.allBookings || []).find(
                                                    (x: any) => x.bookingId === seat.bookingId
                                                  );
                                                  const sameSeats = (b?.seatNumbers || []).map((s: any) =>
                                                    typeof s === "string"
                                                      ? s
                                                      : `${s.row ? `R${s.row} ` : ""}${s.seat || s.number || ""}`
                                                  );
                                                  return sameSeats.length
                                                    ? `Same booking: ${sameSeats.join(", ")}`
                                                    : "Same booking: —";
                                                })()}
                                              </span>
                                            </>
                                          ) : (
                                            <span className="mt-1 block text-slate-300">Available</span>
                                          )}
                                        </span>
                                      )}

                                      {seat.status === "checked-in" && (
                                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow">
                                          <CheckCircle2 className="w-3 h-3 text-green-600" />
                                        </span>
                                      )}
                                    </button>
                                  </React.Fragment>
                                );
                              })}
                            </div>

                            <div className="w-8 sm:w-12 shrink-0 text-left">
                              <span className="text-[9px] sm:text-[10px] font-semibold text-slate-300">R{row}</span>
                            </div>
                          </div>
                        );
                      };

                      const rows = Object.entries(seatsByRow);

                      return (
                        <div className="space-y-1 sm:space-y-1.5">
                          {rows.map(([row, seats], i) => renderRow(row, seats, i))}
                        </div>
                      );
                    })()}
                      </div>
                    </div>
                  </div>
                </div>

              </CardContent>
            </Card>

            {attendanceData.notCheckedInBookings?.length > 0 && (
              <Card className="bg-white shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-orange-500" />
                    Booked but Not Checked In
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <div className="space-y-2">
                    {attendanceData.notCheckedInBookings.map((booking: any) => (
                      <div
                        key={booking.bookingId}
                        className="p-3 rounded-xl border bg-orange-50"
                      >
                        <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                          <div>
                            <p className="font-bold text-gray-900">
                              {booking.name}
                            </p>
                            <p className="text-sm text-gray-500">
                              {booking.bookingId}
                            </p>
                            <p className="text-sm text-gray-500">
                              {booking.email}
                            </p>
                          </div>

                          <div className="sm:text-right flex flex-col sm:items-end gap-2">
                            <div>
                              <p className="text-sm text-gray-500">Seats</p>
                              <p className="font-semibold">
                                {booking.seats?.map((s: any) => s.number).join(", ")}
                              </p>
                            </div>
                            <Button onClick={() => handleCheckIn(booking.bookingId)} disabled={isCheckingIn} size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                              {isCheckingIn && checkingInBookingId === booking.bookingId ? "Checking In..." : <><UserCheck className="w-4 h-4 mr-2" />Check In</>}
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </TabsContent>

      </Tabs>
      {/* SEAT DETAILS MODAL */}
      <Dialog open={!!selectedSeat} onOpenChange={(open) => !open && setSelectedSeat(null)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-3xl p-0 overflow-hidden rounded-3xl border-0 bg-white shadow-2xl animate-in zoom-in-95 fade-in-0 duration-300">
          {selectedSeat && (() => {
            const seatBooking = attendanceData?.allBookings?.find(
              (booking: any) => booking.bookingId === selectedSeat.bookingId
            );
            const isCheckedIn = selectedSeat.status === "checked-in";
            const isPending = selectedSeat.status === "payment-pending";
            const isBooked = !!selectedSeat.bookingId;

            return (
              <div className="relative">
                <div className={`h-2 w-full ${isCheckedIn ? "bg-green-500" : isPending ? "bg-yellow-400" : isBooked ? "bg-blue-500" : "bg-slate-300"}`} />
                <div className="p-6 sm:p-8">
                  <DialogHeader className="mb-6">
                    <DialogTitle className="flex items-center gap-3 text-2xl font-bold text-slate-900">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${isCheckedIn ? "bg-green-100 text-green-600" : isPending ? "bg-yellow-100 text-yellow-600" : isBooked ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-500"}`}>
                        <LayoutGrid className="w-7 h-7" />
                      </div>
                      <div>
                        <div>Row {selectedSeat.row} · Seat {selectedSeat.number}</div>
                        <p className="text-sm font-medium text-slate-500 mt-1">Seat details & attendance</p>
                      </div>
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid sm:grid-cols-[180px_1fr] gap-6">
                    <div className="rounded-3xl bg-gradient-to-br from-slate-50 to-blue-50 border border-slate-200 p-3 flex flex-col items-center justify-center min-h-[190px]">
                      <div className={`relative w-24 h-24 rounded-[28px] border-4 flex items-center justify-center text-2xl font-extrabold shadow-xl ${isCheckedIn ? "bg-green-500 border-green-300 text-white shadow-green-200" : isPending ? "bg-yellow-400 border-yellow-200 text-slate-900 shadow-yellow-200" : isBooked ? "bg-blue-500 border-blue-300 text-white shadow-blue-200" : "bg-slate-200 border-slate-300 text-slate-600"}`}>
                        {selectedSeat.number}
                        {isCheckedIn && <CheckCircle2 className="absolute -right-3 -top-3 w-8 h-8 p-1 rounded-full bg-white text-green-600 shadow-lg" />}
                      </div>
                      <p className="mt-4 text-sm font-bold text-slate-700">Row {selectedSeat.row}</p>
                      <Badge className={`mt-2 ${isCheckedIn ? "bg-green-100 text-green-700" : isPending ? "bg-yellow-100 text-yellow-700" : isBooked ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>
                        {isCheckedIn ? "Checked In" : isPending ? "Payment Pending" : isBooked ? "Booked" : "Available"}
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      {isBooked ? (
                        <>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                              <p className="text-[11px] uppercase tracking-wide text-slate-400">Booking ID</p>
                              <p className="font-bold text-slate-800 text-sm mt-1 break-all">{selectedSeat.bookingId}</p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                              <p className="text-[11px] uppercase tracking-wide text-slate-400">Customer</p>
                              <p className="font-bold text-slate-800 text-sm mt-1 truncate">{selectedSeat.bookedBy || seatBooking?.name || "—"}</p>
                            </div>
                          </div>

                          <div className="rounded-2xl bg-slate-950 p-3.5 shadow-lg shadow-slate-200/60 text-white">
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-[10px] uppercase tracking-[0.12em] text-slate-400">Same Booking</p>
                                <p className="font-bold text-white text-sm mt-0.5 truncate">
                                  {selectedSeat.bookedBy || seatBooking?.name || "Audience"}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-lg bg-white/10 border border-white/10 px-2 py-1 text-[10px] font-semibold text-slate-200">
                                {selectedSeat.bookingId}
                              </span>
                            </div>

                            <div className="mt-3">
                              <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Seats in this booking</p>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {(() => {
                                  const sameSeats = (seatBooking?.seatNumbers || []).map((seat: any) =>
                                    typeof seat === "string"
                                      ? seat
                                      : `${seat.row ? `R${seat.row} ` : ""}${seat.seat || seat.number || ""}`
                                  );

                                  return sameSeats.length ? (
                                    sameSeats.map((seatLabel: string) => {
                                      const isCurrent =
                                        seatLabel === String(selectedSeat.number) ||
                                        seatLabel === `R${selectedSeat.row} ${selectedSeat.number}`;

                                      return (
                                        <span
                                          key={seatLabel}
                                          className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                                            isCurrent
                                              ? "bg-white text-slate-950 border-white"
                                              : "bg-white/10 text-slate-200 border-white/10"
                                          }`}
                                        >
                                          {seatLabel}
                                        </span>
                                      );
                                    })
                                  ) : (
                                    <span className="text-xs text-slate-400">No seat information available</span>
                                  );
                                })()}
                              </div>
                            </div>
                          </div>

                          <div className="rounded-2xl bg-white border border-slate-200 p-3 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-xs text-slate-400">Attendance</p>
                                <p className="font-bold text-slate-800 mt-1">
                                  {isCheckedIn ? "Audience entered" : "Audience has not checked in"}
                                </p>
                                {isCheckedIn && (
                                  <div className="mt-2">
                                    <p className="text-[11px] uppercase tracking-wide text-slate-400">Audience entered time</p>
                                    <p className="font-semibold text-slate-700 text-sm mt-0.5">
                                      {formatCheckInDateTime(seatBooking?.checkInTime || selectedSeat.checkInTime)}
                                    </p>
                                  </div>
                                )}
                              </div>
                              {isCheckedIn ? (
                                <Badge className="bg-green-100 text-green-700 border border-green-200 shrink-0">
                                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />Checked In
                                </Badge>
                              ) : isPending ? (
                                <Badge className="bg-yellow-100 text-yellow-700 border border-yellow-200 shrink-0">Payment Pending</Badge>
                              ) : (
                                <Badge className="bg-blue-100 text-blue-700 border border-blue-200 shrink-0">Ready</Badge>
                              )}
                            </div>
                          </div>

                          {!isCheckedIn && !isPending && (
                            <Button
                              onClick={async () => {
                                await handleCheckIn(selectedSeat.bookingId);
                                setSelectedSeat(null);
                                                                  }}
                              disabled={isCheckingIn}
                              className="w-full h-12 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg shadow-green-200 transition-all hover:-translate-y-0.5"
                            >
                              <UserCheck className="w-5 h-5 mr-2" />
                              {isCheckingIn && checkingInBookingId === selectedSeat.bookingId ? "Checking In..." : "Check In Audience"}
                            </Button>
                          )}
                        </>
                      ) : (
                        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                          <p className="font-bold text-slate-800">Seat is available</p>
                          <p className="text-sm text-slate-500 mt-1">No booking is currently assigned to this seat.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* TICKET DETAILS MODAL */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-lg w-full p-0 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 rounded-2xl shadow-2xl border-0 overflow-hidden">
          <DialogHeader className="p-3 pb-0">
            <DialogTitle className="flex items-center gap-3 text-green-600 text-2xl font-bold">
              <div className="p-2 bg-green-100 rounded-full"><CheckCircle2 className="h-6 w-6 text-green-600" /></div>
              Ticket Verified
            </DialogTitle>
          </DialogHeader>

          {updated && (
            <div className="mt-2 space-y-2 p-3 pt-0 max-h-[80vh] overflow-y-auto">
          
              <div className={`px-4 py-3 rounded-lg flex justify-between items-center ${updated.checkedIn || checkInStatus === 'checked-in' ? 'bg-green-50 border-l-4 border-green-500' : 'bg-yellow-50 border-l-4 border-yellow-500'}`}>
                {/* <div className="flex items-center gap-2">
                  {updated.checkedIn || checkInStatus === 'checked-in' ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <span className="font-semibold text-green-800">✅ Already Checked In</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-yellow-600" />
                      <span className="font-semibold text-yellow-800">⏳ Not Checked In</span>
                    </>
                  )}
                </div> */}
                
                {!updated.checkedIn && checkInStatus === "not-checked-in" && updated.paymentStatus === "paid" && (
                  <Button onClick={() => handleCheckIn(updated.bookingId)} disabled={isCheckingIn} className="bg-green-600 hover:bg-green-700 text-white" size="sm">
                    {isCheckingIn && checkingInBookingId === updated.bookingId ? "Checking In..." : <><UserCheck className="w-4 h-4 mr-2" />Check In</>}
                  </Button>
                )}
                {(updated.checkedIn || checkInStatus === "checked-in") && (
                  <Badge className="bg-green-100 text-green-700 border border-green-300"><CheckCircle2 className="w-4 h-4 mr-1" />Checked In</Badge>
                )}
                {!updated.checkedIn && checkInStatus === "not-checked-in" && updated.paymentStatus !== "paid" && (
                  <Badge className="bg-yellow-100 text-yellow-700 border border-yellow-300">Payment Required</Badge>
                )}
              </div>

              <div className="bg-blue-100 border-l-4 border-blue-500 px-4 py-3 rounded-lg flex justify-between items-center">
                <span className="font-semibold text-blue-800">Booking ID:</span>
                <span className="font-bold text-blue-900">{updated.bookingId}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  ["Name", updated.name], ["Email", updated.email], ["Movie", updated.movieName],
                  ["Date", formatDate(updated.date)], ["Time", formatTime(updated.timing)],
                  ["Ticket Type", updated.ticketType], ["Adult", updated.adult], ["Extras", updated.kids],
                  ["Total Seats", updated.totalSeatsSelected], ["Total Amount", `SEK ${updated.totalAmount}`],
                ].map(([label, value], i) => (
                  <div key={i} className="p-2 bg-white/70 rounded-lg border border-gray-200">
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="font-semibold text-gray-800 text-xs truncate">{value}</p>
                  </div>
                ))}
                <div className="col-span-2 p-3 bg-white/70 rounded-xl border border-gray-200 flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-600">Payment Status</p>
                    <p className={`font-bold text-lg ${updated.paymentStatus === "paid" ? "text-green-600" : "text-red-600"}`}>
                      {updated.paymentStatus?.toUpperCase()}
                    </p>
                  </div>
                  {updated.paymentStatus !== 'paid' ? (
                    <Button
                      onClick={() => { 
                        setBankDetailName("All"); 
                        setShowModal(false);
                        setTimeout(() => setShowPaymentConfirmModal(true), 300);
                      }}
                      className="bg-green-600 hover:bg-green-700 text-white"
                      size="sm"
                    >
                      <CreditCard className="w-4 h-4 mr-1" /> Mark as Paid
                    </Button>
                  ) : (
                    <Badge className="bg-green-100 text-green-700">Paid</Badge>
                  )}
                </div>
              </div>

              {updated.paymentStatus === "pending" && updated.seatNumbers && (
                <div className="mt-4 bg-gray-50 p-3 rounded-xl border border-gray-300">
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Update Selected Seats</h3>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[300px] overflow-y-auto">
                    {updated.seatNumbers?.map((seat: any, idx: number) => (
                      <div key={idx} onClick={() => toggleSeat(idx)} className={`cursor-pointer text-center py-2 text-xs rounded-lg border ${seat.selected === false ? "bg-red-100 border-red-400 text-red-600 line-through" : "bg-green-100 border-green-400 text-green-800"}`}>
                        <div className="font-bold">Row {seat.row}</div>
                        <div>Seat {seat.seat}</div>
                      </div>
                    ))}
                  </div>
                  <Button onClick={handleSeatUpdate} disabled={isUpdatingSeats} className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white">
                    {isUpdatingSeats ? "Updating..." : "Update Seats"}
                  </Button>
                </div>
              )}

              <div className="mt-6 bg-yellow-50 border border-yellow-400 rounded-xl p-3">
                <h3 className="text-lg font-bold text-yellow-700 mb-3">🍿 Snack Orders</h3>
                {updated?.bookingId && <SnackDetails bookingId={updated.bookingId} backend_url={backendurl} />}
              </div>

              <Button onClick={() => setShowModal(false)} className="w-full mt-5 bg-gray-600 text-white">Close</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* PAYMENT MODAL */}
      {showPaymentConfirmModal && !showModal && updated && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-70 p-3" style={{ zIndex: 1000 }}>
          <div className="bg-white p-6 rounded-lg shadow-2xl max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">Confirm Payment</h3>
              <button 
                onClick={() => {
                  setShowPaymentConfirmModal(false);
                  setTimeout(() => setShowModal(true), 100);
                }} 
                className="text-gray-400 hover:text-gray-600 p-2"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <div className="mb-4 p-3 bg-gray-50 rounded-lg border">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-600">Booking ID:</span>
                <span className="font-bold text-blue-600">{updated.bookingId}</span>
              </div>
              <div className="flex items-center gap-2 p-2 bg-white rounded border mb-3">
                <Users className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-700">{updated.name}</span>
              </div>

              <div className="flex justify-between items-center p-3 bg-white rounded border mb-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Ticket Amount</p>
                    <p className="text-xs text-gray-500">Pending payment</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-lg">SEK {updated.totalAmount}</span>
                  <input type="checkbox" id="payTicketScanner" defaultChecked className="h-5 w-5 text-green-600 rounded cursor-pointer" />
                </div>
              </div>

              {getSnackAmount() > 0 && (
                <div className="flex justify-between items-center p-3 bg-white rounded border">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-100">
                      <Utensils className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">Snacks Amount</p>
                      <p className="text-xs text-gray-500">Pending payment</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-lg">SEK {getSnackAmount().toFixed(2)}</span>
                    <input type="checkbox" id="paySnacksScanner" className="h-5 w-5 text-green-600 rounded cursor-pointer" />
                  </div>
                </div>
              )}
            </div>

            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select the Bank details sender</label>
              <select
                value={bankDetailName}
                onChange={(e) => setBankDetailName(e.target.value)}
                className="w-full border-2 rounded-lg px-3 py-2.5 bg-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
              >
                <option value="All">Select Bank Sender</option>
                <option value="Keerthi">Keerthi</option>
                <option value="Rangan">Rangan</option>
                <option value="Peter">Peter</option>
                <option value="Kathisen">Kathisen</option>
              </select>
            </div>

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => {
                  setShowPaymentConfirmModal(false);
                  setTimeout(() => setShowModal(true), 100);
                }} 
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (bankDetailName === "All") {
                    toast.error("⚠️ Please select the Bank details sender first");
                    return;
                  }
                  const payTicketChecked = (document.getElementById("payTicketScanner") as HTMLInputElement)?.checked ?? false;
                  const paySnacksChecked = (document.getElementById("paySnacksScanner") as HTMLInputElement)?.checked ?? false;
                  let amountToPay = 0;
                  if (payTicketChecked) amountToPay += updated.totalAmount || 0;
                  if (paySnacksChecked) amountToPay += getSnackAmount();
                  if (!payTicketChecked && !paySnacksChecked) {
                    toast.error("⚠️ Please select at least one item to pay");
                    return;
                  }
                  setPendingPaymentArgs({ amountToPay, payTicket: payTicketChecked, paySnacks: paySnacksChecked });
                  setShowPaymentConfirmModal(false);
                  setTimeout(() => setShowWaitingModal(true), 100);
                }}
                className="px-4 py-2 rounded-lg text-white bg-green-600 hover:bg-green-700 font-semibold"
              >
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WAITING MODAL */}
      {showWaitingModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-80 p-3" style={{ zIndex: 2000 }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
            <div className="p-8 text-center">
              <div className="relative mx-auto mb-6" style={{ width: 72, height: 72 }}>
                <div className="absolute inset-0 rounded-full bg-green-100 animate-pulse" />
                <div className="absolute inset-0 rounded-full bg-green-50 border-2 border-green-200 flex items-center justify-center">
                  <CreditCard className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">Ticket Payment</p>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Waiting for your confirmation</h3>
              <p className="text-sm text-gray-500 mb-6">
                Confirm that you have already sent the bank payment details to the customer externally before marking this as paid
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => { 
                    setShowWaitingModal(false); 
                    setPendingPaymentArgs(null);
                    setTimeout(() => setShowModal(true), 100);
                  }}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowWaitingModal(false);
                    if (pendingPaymentArgs) {
                      const { amountToPay, payTicket, paySnacks } = pendingPaymentArgs;
                      setPendingPaymentArgs(null);
                      confirmBookingPayment(amountToPay, payTicket, paySnacks);
                    }
                  }}
                  disabled={isConfirmingPayment}
                  className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold"
                >
                  {isConfirmingPayment ? "Confirming..." : "Confirm & Pay"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scanned History */}
      <div className="mt-6 bg-white border border-gray-200 rounded-2xl shadow-sm p-3 max-h-72 overflow-y-auto">
        <div className="flex justify-between items-center mb-2">
          <h3 className="font-semibold text-lg text-gray-800">Recent Scans ({scannedList.length})</h3>
          {scannedList.length > 0 && <Button variant="ghost" size="sm" onClick={() => setScannedList([])} className="text-xs text-red-500">Clear All</Button>}
        </div>
        {scannedList.length === 0 ? <p className="text-center text-gray-500 text-sm py-2.5">No tickets scanned yet.</p> : scannedList.map((data, idx) => (
          <div key={idx} className="p-2 border-b last:border-b-0 hover:bg-gray-50 rounded cursor-pointer" onClick={async () => {
            // Fetch fresh check-in status
            const isCheckedIn = await checkCheckInStatus(data.bookingId);
            
            // Update BOTH states
            setCheckInStatus(isCheckedIn ? "checked-in" : "not-checked-in");
            
            try {
              const res = await axios.get(`${backendurl}/api/bookingid/${data.bookingId}`);
              const freshData = res.data.data;
              setUpdated({ ...freshData, checkedIn: isCheckedIn });
            } catch (err) {
              setUpdated({ ...data, checkedIn: isCheckedIn });
            }
            
            setShowModal(true);
            fetchSnackOrderForBooking(data.bookingId);
          }}>
            <div className="flex justify-between items-center">
              <div className="flex-1 min-w-0">
                <span className="font-bold text-gray-800 text-sm truncate">{data.bookingId}</span>
                <span className="text-gray-500 text-xs block">- {data.name}</span>
              </div>
              <span className={`font-semibold text-xs ${data.paymentStatus === "paid" ? "text-green-600" : "text-red-600"}`}>
                {data.paymentStatus?.toUpperCase() || "PENDING"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Scanner;

// SnackDetails Component
const SnackDetails = ({ bookingId, backend_url }: { bookingId: string; backend_url: string }) => {
  const [snacks, setSnacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState("pending");

  useEffect(() => {
    const fetchSnacks = async () => {
      try {
        const res = await axios.get(`${backendurl}/snacksorder/get/${bookingId}`);
        if (res.data?.orders?.length > 0) {
          const order = res.data.orders[0];
          setSnacks(order.items);
          setPaymentStatus(order.paymentStatus);
        } else {
          setError("No snack orders found for this booking.");
        }
      } catch (err) {
        setError("No snack orders found for this booking.");
      } finally {
        setLoading(false);
      }
    };
    fetchSnacks();
  }, [bookingId, backendurl]);

  if (loading) return <p className="text-sm text-gray-500 italic">Loading snack details...</p>;
  if (error) return <p className="text-sm text-gray-500 italic">{error}</p>;

  return (
    <div className="space-y-2">
      <div className="space-y-2">
        {snacks.map((item, i) => (
          <div key={i} className="p-3 bg-white rounded-lg border border-yellow-300 shadow-sm flex justify-between items-center">
            <div><p className="font-semibold text-gray-800">{item.name}</p><p className="text-xs text-gray-500">Qty: {item.qty} × SEK {item.price} = <span className="font-medium">SEK {item.lineTotal}</span></p></div>
          </div>
        ))}
      </div>
      <div className="flex justify-between items-center mt-2">
        <p className="font-semibold text-gray-700">Status: <span className={paymentStatus === "paid" ? "text-green-600" : "text-red-600"}>{paymentStatus.toUpperCase()}</span></p>
      </div>
    </div>
  );
};
