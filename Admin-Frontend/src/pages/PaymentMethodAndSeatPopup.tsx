import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle2, 
  RefreshCw, 
  Users, 
  Save,
  X,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

interface PaymentMethodAndSeatPopupProps {
  isOpen: boolean;
  onClose: () => void;
  booking: any;
  backendUrl: string;
  onUpdate: (updatedBooking: any) => void;
  snacksData: any[];
  setSnacksData?: (data: any) => void;
}

const PaymentMethodAndSeatPopup: React.FC<PaymentMethodAndSeatPopupProps> = ({
  isOpen,
  onClose,
  booking,
  backendUrl,
  onUpdate,
  snacksData,
  setSnacksData,
}) => {
  const [activeTab, setActiveTab] = useState<"payment" | "seats">("payment");
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [collectors, setCollectors] = useState<{ _id: string; name: string }[]>([]);
  const [selectedCollector, setSelectedCollector] = useState("");
  const [seatUpdateData, setSeatUpdateData] = useState<any>(null);
  const [isUpdatingSeats, setIsUpdatingSeats] = useState(false);
  const [paymentReason, setPaymentReason] = useState("");
  const [selectedBankDetail, setSelectedBankDetail] = useState("");
  // Ticket type change (Adult ↔ Extra Seat)
  const [ttAdult, setTtAdult] = useState(0);
  const [ttKids, setTtKids] = useState(0);
  const [unitPrices, setUnitPrices] = useState<{ adultPrice: number; kidsPrice: number } | null>(null);
  const [savingTypes, setSavingTypes] = useState(false);

  useEffect(() => {
    if (!isOpen || !booking?.bookingId) return;
    setTtAdult(Number(booking.adult) || 0);
    setTtKids(Number(booking.kids) || 0);
    axios
      .get(`${backendUrl}/dashboard/booking/${booking.bookingId}/unit-prices`)
      .then((r) => setUnitPrices(r.data?.data || null))
      .catch(() => setUnitPrices(null));
  }, [isOpen, booking?.bookingId, booking?.adult, booking?.kids, backendUrl]);

  // Format date helper
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Fetch collectors
  useEffect(() => {
    const fetchCollectors = async () => {
      try {
        const res = await axios.get(`${backendUrl}/collectors/getcollectors`);
        setCollectors(res.data.collectors || []);
      } catch (err) {
        console.error("Error fetching collectors:", err);
      }
    };
    fetchCollectors();
  }, [backendUrl]);

  // Initialize seat update data
  useEffect(() => {
    if (booking && booking.seatNumbers) {
      // Initialize all seats as selected
      const seatsWithStatus = booking.seatNumbers.map((seat: any, index: number) => ({
        ...seat,
        selected: true, // All seats start as selected
        type: index < booking.adult ? 'adult' : 'extra' // Changed from 'kids' to 'extra'
      }));
      
      setSeatUpdateData({
        ...booking,
        seatNumbers: seatsWithStatus,
      });
    }
  }, [booking]);

  if (!isOpen) return null;

  // Handle payment method change preview
  const handlePreviewChange = async () => {
    if (!selectedCollector) {
      toast.error("Please select a collector");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.get(`${backendUrl}/collectors/previewchange`, {
        params: {
          bookingid: booking.bookingId,
          collector: selectedCollector,
        },
      });
      setPreviewData(res.data);
      setShowPreview(true);
      toast.info("Preview loaded");
    } catch {
      toast.error("Preview failed");
    } finally {
      setLoading(false);
    }
  };

  // Handle confirm payment method change
// Handle confirm payment method change
const handleConfirmChange = async () => {
  if (!selectedBankDetail) {
    toast.error("Please select bank details sender");
    return;
  }

  setLoading(true);
  try {
    const res = await axios.put(`${backendUrl}/collectors/changecollector`, {
      bookingid: booking.bookingId,
      collector: selectedCollector,
      paymentComment: paymentReason,
      BankDetailSendBy: selectedBankDetail,
    });

    // ✅ PRESERVE THE EXISTING COMMENT
    const updatedBooking = {
      ...booking,
      collectorType: res.data.updatedBooking.collectorType,
      ticketType: res.data.updatedBooking.ticketType,
      collectorChangedFrom: res.data.updatedBooking.collectorChangedFrom ?? res.data.updatedBooking.collectorType,
      totalAmount: res.data.updatedBooking.totalAmount,
      paymentStatus: res.data.updatedBooking.paymentStatus,
      BankDetailSendBy: selectedBankDetail,
      paymentComment: booking.paymentComment || paymentReason || "", // ✅ Keep existing comment
    };

    onUpdate(updatedBooking);
    toast.success("✅ Payment method updated successfully!");
    setShowPreview(false);
    setSelectedCollector("");
    setSelectedBankDetail("");
    setPaymentReason("");
    onClose();
  } catch {
    toast.error("Failed to change payment method!");
  } finally {
    setLoading(false);
  }
};

  // Handle seat update
  const handleSeatUpdate = async () => {
    if (!seatUpdateData) return;

    const selectedSeats = seatUpdateData.seatNumbers.filter(
      (s: any) => s.selected !== false
    );

    if (selectedSeats.length === 0) {
      toast.error("❌ You must keep at least one seat.");
      return;
    }

    const selectedAdults = selectedSeats.filter((s: any) => s.type === 'adult').length;
    const selectedExtras = selectedSeats.filter((s: any) => s.type === 'extra').length; // Changed from 'kids' to 'extra'

    setIsUpdatingSeats(true);
    try {
      const response = await axios.put(
        `${backendUrl}/api/update-seats/${booking.bookingId}`,
        {
          updatedSeats: selectedSeats.map((s: any) => ({
            seat: s.seat,
            row: s.row,
          })),
          adult: selectedAdults,
          kids: selectedExtras, // Backend expects 'kids' but we're sending extras count
          totalSeatsSelected: selectedSeats.length,
        }
      );

      if (response.data.success) {
        const seatsRemoved = booking.seatNumbers.length - selectedSeats.length;
        if (seatsRemoved > 0) {
          toast.success(`🎟 ${seatsRemoved} seat(s) removed successfully! ${selectedSeats.length} seat(s) remaining.`);
        } else {
          toast.success("🎟 Seats updated successfully!");
        }

        // Refresh booking data
        const res = await axios.get(`${backendUrl}/api/bookingid/${booking.bookingId}`);
        const freshBooking = res.data.data;
        onUpdate(freshBooking);
        onClose();
      }
    } catch (err: any) {
      console.error(err);
      const errorMessage = err.response?.data?.message || "Seat update failed!";
      toast.error(errorMessage);
    } finally {
      setIsUpdatingSeats(false);
    }
  };

  // Toggle seat selection - Allow removing seats
  const toggleSeat = (index: number) => {
    setSeatUpdateData((prev: any) => {
      if (!prev) return prev;
      
      const newSeatNumbers = [...prev.seatNumbers];
      const seat = newSeatNumbers[index];
      const currentSelectedCount = newSeatNumbers.filter((s: any) => s.selected !== false).length;
      
      // If trying to deselect (remove seat)
      if (seat.selected !== false) {
        // Don't allow removing the last seat
        if (currentSelectedCount <= 1) {
          toast.error(`❌ Cannot remove last seat. At least one seat is required.`);
          return prev;
        }
        
        // Remove the seat
        seat.selected = false;
        newSeatNumbers[index] = seat;
        
        toast.info(`Seat ${seat.row}-${seat.seat} removed. ${currentSelectedCount - 1} seat(s) remaining.`);
      } 
      // If trying to select (add seat back)
      else {
        // Add the seat back
        seat.selected = true;
        newSeatNumbers[index] = seat;
        
        toast.info(`Seat ${seat.row}-${seat.seat} added back. ${currentSelectedCount + 1} seat(s) selected.`);
      }
      
      return {
        ...prev,
        seatNumbers: newSeatNumbers
      };
    });
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-[70] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
          <div>
            <h3 className="text-xl font-bold text-gray-800">Manage Booking</h3>
            <p className="text-sm text-gray-500 mt-1">
              Booking ID: <span className="font-mono font-bold">{booking.bookingId}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab("payment")}
            className={`flex-1 py-3 px-4 text-center font-medium transition-all ${
              activeTab === "payment"
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            <RefreshCw className="h-4 w-4 inline mr-2" />
            Change Payment Method
          </button>
          <button
            onClick={() => setActiveTab("seats")}
            className={`flex-1 py-3 px-4 text-center font-medium transition-all ${
              activeTab === "seats"
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            <Users className="h-4 w-4 inline mr-2" />
            Modify Seats
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Payment Method Tab */}
          {activeTab === "payment" && (
            <div className="space-y-6">
              {/* Booking Info Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Booking ID</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.bookingId}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Name</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.name}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Movie</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.movieName}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Date</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {formatDate(booking.date)}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Time</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.timing}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Ticket Type</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.ticketType}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Adults</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.adult}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Extras</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.kids}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200 col-span-2">
                  <p className="text-xs text-gray-500">Current Seats</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.seatNumbers
                      ?.map((s: { seat: number; row: number }) => `Row ${s.row} - Seat ${s.seat}`)
                      .join(", ")}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Total Seats</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {booking.totalSeatsSelected}
                  </p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500">Total Amount</p>
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    SEK {booking.totalAmount}
                  </p>
                </div>
              </div>

              {/* Payment Section */}
              <div className="p-3 bg-gray-100 rounded-xl border border-gray-300">
                <div className="flex justify-center gap-3 items-center mb-4">
                  <p className="text-sm text-gray-600">Current Payment Status</p>
                  <p
                    className={`font-bold text-lg ${
                      booking.paymentStatus === "paid"
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {booking.paymentStatus?.toUpperCase()}
                  </p>
                </div>

                {/* Reason textarea */}
                <div className="p-3 bg-white rounded-xl border border-gray-200 text-left mb-4">
                  <p className="text-sm font-semibold text-gray-700 mb-2">
                    Reason / Description
                  </p>
                  <textarea
                    value={paymentReason}
                    onChange={(e) => setPaymentReason(e.target.value)}
                    rows={3}
                    maxLength={200}
                    placeholder="Enter reason for changing payment method..."
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-400 outline-none"
                  ></textarea>
                  <p className="text-xs text-gray-500 text-right mt-1">
                    Max 200 characters
                  </p>
                </div>

                {/* Select New Collector */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select New Payment Method
                  </label>
                  <select
                    value={selectedCollector}
                    onChange={(e) => {
                      setSelectedCollector(e.target.value);
                      setShowPreview(false);
                      setPreviewData(null);
                    }}
                    className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">Select Collector</option>
                    <option value="Online">Online</option>
                    <option value="videoSpeed">Video Speed</option>
                    {collectors.map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Bank Details Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Bank Details Sender
                  </label>
                  <select
                    value={selectedBankDetail}
                    onChange={(e) => setSelectedBankDetail(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">Select Bank Sender</option>
                    <option value="Keerthi">Keerthi</option>
                    <option value="Rangan">Rangan</option>
                    <option value="Peter">Peter</option>
                    <option value="Kathisen">Kathisen</option>
                    <option value="Scan Chitram">Scan Chitram</option>
<option value="Bank">Bank</option>
<option value="VS">VS</option>
                  </select>
                </div>

                {/* Preview Button */}
                {selectedCollector && !showPreview && (
                  <Button
                    onClick={handlePreviewChange}
                    disabled={loading}
                    className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-2 rounded-lg mb-4"
                  >
                    {loading ? "Loading..." : "🔁 Preview Changes"}
                  </Button>
                )}

                {/* Preview Section */}
                {showPreview && previewData && (
                  <div className="p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-400 rounded-2xl text-sm shadow-sm transition-all duration-200">
                    <h3 className="text-lg font-bold text-yellow-700 mb-3 flex items-center gap-2">
                      ⚙️ Approve Amount
                    </h3>

                    <div className="grid grid-cols-2 gap-3 text-gray-800">
                      <div className="p-2 bg-white rounded-lg border border-gray-200">
                        <p className="text-xs text-gray-500">Current Collector</p>
                        <p className="font-semibold">{booking.ticketType}</p>
                      </div>
                      <div className="p-2 bg-white rounded-lg border border-gray-200">
                        <p className="text-xs text-gray-500">New Collector</p>
                        <p className="font-semibold text-yellow-700">
                          {previewData?.preview?.newCollectorType || selectedCollector}
                        </p>
                      </div>

                      <div className="p-2 bg-white rounded-lg border border-gray-200">
                        <p className="text-xs text-gray-500">Current Adult Price</p>
                        <p className="font-semibold">
                          SEK {previewData?.preview?.currentAdultPrice}
                        </p>
                      </div>
                      <div className="p-2 bg-white rounded-lg border border-gray-200">
                        <p className="text-xs text-gray-500">New Adult Price</p>
                        <p className="font-semibold text-yellow-700">
                          SEK {previewData?.preview?.newAdultPrice}
                        </p>
                      </div>

                      <div className="p-2 bg-white rounded-lg border border-gray-200">
                        <p className="text-xs text-gray-500">Current Extras Price</p>
                        <p className="font-semibold">
                          SEK {previewData?.preview?.currentKidsPrice}
                        </p>
                      </div>
                      <div className="p-2 bg-white rounded-lg border border-gray-200">
                        <p className="text-xs text-gray-500">New Extras Price</p>
                        <p className="font-semibold text-yellow-700">
                          SEK {previewData?.preview?.newKidsPrice}
                        </p>
                      </div>

                      <div className="col-span-2 p-2 bg-white rounded-lg border border-gray-300 text-center">
                        <p className="text-xs text-gray-500">Total Comparison</p>
                        <p className="font-semibold text-gray-800">
                          {`SEK ${previewData?.preview?.currentTotalAmount} → `}
                          <span className="text-yellow-700 font-bold">
                            SEK {previewData?.preview?.newTotalAmount}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 mt-4">
                      <Button
                        onClick={handleConfirmChange}
                        disabled={loading || !selectedBankDetail}
                        className="bg-green-600 hover:bg-green-700 text-white font-semibold flex-1 py-2"
                      >
                        <CheckCircle2 className="w-5 h-5 mr-2" />
                        Confirm Change
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowPreview(false);
                          setPreviewData(null);
                        }}
                        className="border-gray-300 hover:bg-gray-100 text-gray-700 flex-1"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Seats Tab - Modify Seats */}
          {activeTab === "seats" && seatUpdateData && (
            <div className="space-y-6">
              {/* Instructions */}
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-blue-800 mb-2">How to modify seats:</h4>
                    <ul className="text-xs text-blue-700 space-y-1">
                      <li>• Click on any <span className="bg-green-100 px-2 py-0.5 rounded">green seat</span> to remove it from your booking</li>
                      <li>• Removed seats will appear as <span className="bg-red-100 px-2 py-0.5 rounded line-through">red with strikethrough</span></li>
                      <li>• You can add back removed seats by clicking on them again</li>
                      <li>• You must keep at least <strong>1 seat</strong></li>
                      <li>• Adult and Extras counts will be automatically adjusted</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Change ticket type — works for pending and paid bookings */}
              {(() => {
                const seatCount = booking.seatNumbers?.length || 0;
                const newTotal = unitPrices ? ttAdult * unitPrices.adultPrice + ttKids * unitPrices.kidsPrice : null;
                const diff = newTotal !== null ? newTotal - (Number(booking.totalAmount) || 0) : 0;
                const changed = ttAdult !== Number(booking.adult) || ttKids !== Number(booking.kids);
                const isPaid = booking.paymentStatus?.toLowerCase() === "paid";
                const step = (toAdult: boolean) => {
                  if (toAdult && ttKids > 0) { setTtAdult(ttAdult + 1); setTtKids(ttKids - 1); }
                  if (!toAdult && ttAdult > 0) { setTtAdult(ttAdult - 1); setTtKids(ttKids + 1); }
                };
                return (
                  <div className="bg-white p-4 rounded-xl border border-indigo-200">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Change Ticket Type</h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center justify-between rounded-lg border p-2">
                        <span>Adult{unitPrices ? ` (SEK ${unitPrices.adultPrice})` : ""}</span>
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => step(false)} className="px-2 rounded bg-gray-100">−</button>
                          <span className="font-bold w-6 text-center">{ttAdult}</span>
                          <button type="button" onClick={() => step(true)} className="px-2 rounded bg-gray-100">+</button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border p-2">
                        <span>Extra Seat{unitPrices ? ` (SEK ${unitPrices.kidsPrice})` : ""}</span>
                        <span className="font-bold w-6 text-center">{ttKids}</span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">Total seats stays {seatCount}. Price is recalculated automatically.</p>
                    {changed && newTotal !== null && (
                      <div className="mt-3 rounded-lg bg-indigo-50 p-3 text-sm">
                        <div className="flex justify-between"><span>Current total</span><span>SEK {Number(booking.totalAmount || 0).toFixed(2)}</span></div>
                        <div className="flex justify-between font-bold"><span>New total</span><span>SEK {newTotal.toFixed(2)}</span></div>
                        {diff !== 0 && (
                          <div className={`flex justify-between font-semibold ${diff > 0 ? "text-orange-600" : "text-green-700"}`}>
                            <span>{isPaid ? (diff > 0 ? "Customer must pay" : "Refund to customer") : "Difference"}</span>
                            <span>SEK {Math.abs(diff).toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    )}
                    <Button
                      disabled={!changed || savingTypes || !unitPrices}
                      onClick={async () => {
                        setSavingTypes(true);
                        try {
                          const r = await axios.put(`${backendUrl}/dashboard/booking/${booking.bookingId}/ticket-types`, {
                            adult: ttAdult,
                            kids: ttKids,
                            adminName: sessionStorage.getItem("username") || "Admin",
                          });
                          const d = r.data.data;
                          onUpdate({ ...booking, adult: d.adult, kids: d.kids, totalAmount: d.totalAmount, balanceDue: d.balanceDue });
                          toast.success(
                            d.difference === 0
                              ? "Ticket types updated"
                              : `Ticket types updated — total SEK ${d.totalAmount} (${d.difference > 0 ? "+" : "−"}SEK ${Math.abs(d.difference)})`,
                          );
                          onClose();
                        } catch (err: any) {
                          toast.error(err?.response?.data?.message || "Could not update ticket types");
                        } finally {
                          setSavingTypes(false);
                        }
                      }}
                      className="mt-3 w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      {savingTypes ? "Saving…" : "Save Ticket Types"}
                    </Button>
                  </div>
                );
              })()}

              <div className="bg-gray-50 p-4 rounded-xl border border-gray-300">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  Current Seats ({booking.adult} Adults, {booking.kids} Extras)
                </h3>

                {/* Seat Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {seatUpdateData.seatNumbers?.map((seat: any, idx: number) => (
                    <div
                      key={idx}
                      onClick={() => toggleSeat(idx)}
                      className={`cursor-pointer text-center py-3 text-sm rounded-lg border transition-all ${
                        seat.selected === false
                          ? "bg-red-100 border-red-400 text-red-600 line-through hover:bg-red-200"
                          : seat.type === 'adult'
                          ? "bg-green-100 border-green-400 text-green-800 hover:bg-green-200"
                          : "bg-purple-100 border-purple-400 text-purple-800 hover:bg-purple-200"
                      }`}
                    >
                      <div className="font-bold">Row {seat.row}</div>
                      <div>Seat {seat.seat}</div>
                      <div className="text-[10px] mt-1">
                        {seat.type === 'adult' ? '👤 Adult' : '✨ Extra'}
                      </div>
                      {seat.selected !== false && (
                        <div className="text-[10px] mt-1 text-green-600">✓ Selected</div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Seat Summary */}
                <div className="mt-4 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">Selected Adults:</span>
                      <span className="text-lg font-bold text-green-600">
                        {seatUpdateData.seatNumbers.filter((s: any) => s.selected !== false && s.type === 'adult').length} / {booking.adult}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">Selected Extras:</span>
                      <span className="text-lg font-bold text-purple-600">
                        {seatUpdateData.seatNumbers.filter((s: any) => s.selected !== false && s.type === 'extra').length} / {booking.kids}
                      </span>
                    </div>
                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-700">Total Selected:</span>
                        <span className="text-lg font-bold text-blue-600">
                          {seatUpdateData.seatNumbers.filter((s: any) => s.selected !== false).length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-gray-500">Original Total:</span>
                        <span className="text-xs text-gray-500">{booking.adult + booking.kids} seats</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Update Button */}
                <Button
                  onClick={handleSeatUpdate}
                  disabled={isUpdatingSeats || seatUpdateData.seatNumbers.filter((s: any) => s.selected !== false).length === 0}
                  className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg"
                >
                  {isUpdatingSeats ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Updating Seats...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Update Seats ({seatUpdateData.seatNumbers.filter((s: any) => s.selected !== false).length} seats)
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50">
          <div className="flex justify-end gap-3">
            <Button
              onClick={onClose}
              variant="outline"
              className="border-gray-300 hover:bg-gray-100"
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentMethodAndSeatPopup;