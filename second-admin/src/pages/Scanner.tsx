

import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner, Html5Qrcode } from "html5-qrcode";
import { Button } from "@/components/ui/button";
import { CheckCircle2, QrCode, XCircle, Camera, Image as ImageIcon, Edit3, Upload, Scan } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { backend_url } from "@/config";

const Scanner = () => {
  const backendurl = backend_url;

  const [showModal, setShowModal] = useState(false);
  const [updated, setUpdated] = useState<any>(null);
  const [scannedList, setScannedList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [cameraPermission, setCameraPermission] = useState<boolean | null>(null);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualBookingId, setManualBookingId] = useState("");
  const [isProcessingManual, setIsProcessingManual] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [selectedImageName, setSelectedImageName] = useState<string>("");
  const [isScanningImage, setIsScanningImage] = useState(false);
  const [isUpdatingSeats, setIsUpdatingSeats] = useState(false);
  const [showUnpaidReason, setShowUnpaidReason] = useState(false);
  const [unpaidReason, setUnpaidReason] = useState("");
  const [isMarkingUnpaid, setIsMarkingUnpaid] = useState(false);
  const [isMarkingPaid, setIsMarkingPaid] = useState(false);
  const [isChangingAmount, setIsChangingAmount] = useState(false);
  const [isConfirmingChange, setIsConfirmingChange] = useState(false);

  const lastScanRef = useRef<string | null>(null);
  const scanLock = useRef(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  // Function to re-fetch a single booking by ID
  const fetchBooking = async (bookingId: string) => {
    try {
      const res = await axios.get(`${backendurl}/api/bookingid/${bookingId}`);
      const freshBooking = res.data.data;
      
      // Initialize seat numbers with proper types
      if (freshBooking && freshBooking.seatNumbers) {
        const seatsWithTypes = freshBooking.seatNumbers.map((seat: any, index: number) => ({
          ...seat,
          selected: true,
          type: index < freshBooking.adult ? 'adult' : 'kids'
        }));
        freshBooking.seatNumbers = seatsWithTypes;
      }
      
      setUpdated(freshBooking);
      setScannedList((prev) =>
        prev.map((item) =>
          item.bookingId === freshBooking.bookingId
            ? { ...item, ...freshBooking }
            : item
        )
      );
      return freshBooking;
    } catch (err) {
      console.error("Booking refresh failed:", err);
      toast.error("❌ Failed to refresh booking");
      return null;
    }
  };

  // Format date
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Format time
  const formatTime = (timeStr: string) => {
    const date = new Date(`1970-01-01T${timeStr}`);
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Toggle seat selection
  const toggleSeat = (index: number) => {
    setUpdated((prev: any) => {
      if (!prev) return prev;
      const newSeatNumbers = [...prev.seatNumbers];
      const clickedSeat = { ...newSeatNumbers[index] };
      clickedSeat.selected = clickedSeat.selected === false ? true : false;
      newSeatNumbers[index] = clickedSeat;
      return { ...prev, seatNumbers: newSeatNumbers };
    });
  };

  // Handle QR scan
  const handleScan = async (decodedText: string) => {
    if (scanLock.current || !decodedText) return;
    scanLock.current = true;

    try {
      const bookingData = JSON.parse(decodedText);
      if (lastScanRef.current === bookingData.bookingId) return;
      lastScanRef.current = bookingData.bookingId;

      setLoading(true);

      let fetchedData = bookingData;
      try {
        const res = await axios.get(`${backendurl}/api/bookingid/${bookingData.bookingId}`);
        fetchedData = res.data.data;
        
        if (fetchedData && fetchedData.seatNumbers) {
          const seatsWithTypes = fetchedData.seatNumbers.map((seat: any, index: number) => ({
            ...seat,
            selected: true,
            type: index < fetchedData.adult ? 'adult' : 'kids'
          }));
          fetchedData.seatNumbers = seatsWithTypes;
        }
      } catch (err) {
        toast.error("Booking not found in system!");
        setLoading(false);
        scanLock.current = false;
        return;
      } finally {
        setUpdated(fetchedData);
        setLoading(false);
        setShowModal(true);
      }

      setScannedList((prev) => {
        const exists = prev.find((item) => item.bookingId === fetchedData.bookingId);
        if (exists) {
          return prev.map((item) =>
            item.bookingId === fetchedData.bookingId
              ? { ...item, paymentStatus: fetchedData.paymentStatus }
              : item
          );
        }
        return [{ ...fetchedData }, ...prev.slice(0, 29)];
      });

      toast.success(`✅ Scanned: ${bookingData.bookingId}`);
    } catch (err) {
      toast.error("Invalid QR code format!");
    } finally {
      setTimeout(() => (scanLock.current = false), 300);
      setTimeout(() => (lastScanRef.current = null), 500);
    }
  };

  // Initialize scanner
  const initializeScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch((err) => console.error("Clear error:", err));
      scannerRef.current = null;
    }

    setTimeout(() => {
      const readerElement = document.getElementById("reader");
      if (!readerElement) {
        setIsInitializing(false);
        return;
      }

      try {
        const scanner = new Html5QrcodeScanner(
          "reader",
          { fps: 20, qrbox: 250, rememberLastUsedCamera: true, aspectRatio: 1.0 },
          false
        );
        scannerRef.current = scanner;
        scanner.render(
          (decodedText) => handleScan(decodedText),
          (error) => {
            if (!error.includes("NotFoundException")) console.warn(error);
          }
        );
      } catch (err) {
        console.error("Scanner initialization error:", err);
        toast.error("Failed to start camera.");
      } finally {
        setIsInitializing(false);
      }
    }, 100);
  };

  // Request camera permission
  const startCameraScanning = async () => {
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

  // Handle image file selection
  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    setSelectedImageName(file.name);
    setIsScanningImage(true);
    
    const html5QrCode = new Html5Qrcode("image-scanner");
    
    try {
      const decodedText = await html5QrCode.scanFile(file, true);
      await handleScan(decodedText);
      setSelectedImageName("");
      event.target.value = "";
    } catch (err) {
      toast.error("No QR code found in the image!");
      setSelectedImageName("");
      event.target.value = "";
    } finally {
      setIsScanningImage(false);
      html5QrCode.clear();
    }
  };

  // Handle manual booking ID lookup
  const handleManualLookup = async () => {
    if (!manualBookingId.trim()) {
      toast.error("Please enter a Booking ID");
      return;
    }

    setIsProcessingManual(true);
    try {
      const res = await axios.get(`${backendurl}/api/bookingid/${manualBookingId.trim()}`);
      const fetchedData = res.data.data;
      
      if (fetchedData && fetchedData.seatNumbers) {
        const seatsWithTypes = fetchedData.seatNumbers.map((seat: any, index: number) => ({
          ...seat,
          selected: true,
          type: index < fetchedData.adult ? 'adult' : 'kids'
        }));
        fetchedData.seatNumbers = seatsWithTypes;
      }
      
      setUpdated(fetchedData);
      setShowModal(true);
      setShowManualEntry(false);
      setManualBookingId("");
      
      setScannedList((prev) => {
        const exists = prev.find((item) => item.bookingId === fetchedData.bookingId);
        if (exists) {
          return prev.map((item) =>
            item.bookingId === fetchedData.bookingId
              ? { ...item, paymentStatus: fetchedData.paymentStatus }
              : item
          );
        }
        return [{ ...fetchedData }, ...prev.slice(0, 29)];
      });
      
      toast.success(`✅ Found: ${fetchedData.bookingId}`);
    } catch (err) {
      toast.error("Booking ID not found!");
    } finally {
      setIsProcessingManual(false);
    }
  };

  const displayData = updated;

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100">
      <div className="text-center mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-blue-700 tracking-tight flex items-center justify-center gap-2">
          <QrCode className="w-8 h-8 text-blue-600" /> Smart QR Ticket Scanner
        </h1>
        <p className="text-gray-500 text-sm mt-2">Scan tickets and verify instantly</p>
      </div>

      {/* Scan using camera directly */}
      {!cameraPermission ? (
        <Button onClick={startCameraScanning} disabled={isInitializing} className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold py-6 rounded-xl text-lg mb-6 shadow-lg">
          {isInitializing ? <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>Starting Camera...</> : <><Scan className="w-6 h-6 mr-2" />Scan using camera directly</>}
        </Button>
      ) : (
        <div className="mb-4">
          <div className="p-3 bg-green-50 rounded-lg border border-green-300 text-center mb-3">
            <p className="text-green-700 text-sm">✅ Camera active - Scan QR code below</p>
          </div>
          <div id="reader" className="rounded-2xl overflow-hidden shadow-xl border border-blue-200 bg-white"></div>
        </div>
      )}

      {/* Image Upload Section */}
      <div className="mt-6 bg-white rounded-2xl shadow-lg border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-blue-500" /> Scan from Image
        </h3>
        <label className="w-full">
          <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" id="image-upload" />
          <Button onClick={() => document.getElementById('image-upload')?.click()} disabled={isScanningImage} variant="outline" className="w-full border-2 border-dashed border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold py-4 rounded-xl">
            {isScanningImage ? <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-700 mr-2"></div>Scanning QR Code...</> : <><Upload className="w-5 h-5" />Choose Image - {selectedImageName || "No image chosen"}</>}
          </Button>
        </label>
        <p className="text-center text-gray-400 text-sm mt-3">Or drop an image to scan</p>
      </div>

      {/* Manual Entry Toggle Button */}
      <div className="mt-4">
        <Button onClick={() => setShowManualEntry(!showManualEntry)} variant="outline" className="w-full border-gray-300 text-gray-600 hover:bg-gray-50">
          <Edit3 className="w-4 h-4 mr-2" /> Or enter Booking ID manually
        </Button>
      </div>

      {showManualEntry && (
        <div className="mt-3 p-4 bg-white rounded-xl shadow-md border border-gray-200">
          <p className="text-sm text-gray-600 mb-3">Can't scan the QR code? Enter the Booking ID below:</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <input type="text" value={manualBookingId} onChange={(e) => setManualBookingId(e.target.value.toUpperCase())} placeholder="Enter Booking ID" className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none" onKeyPress={(e) => e.key === 'Enter' && handleManualLookup()} />
            <Button onClick={handleManualLookup} disabled={isProcessingManual} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-lg">
              {isProcessingManual ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>Verifying...</> : "Verify Ticket"}
            </Button>
          </div>
        </div>
      )}

      {loading && <p className="text-center text-sm mt-3 text-blue-600 animate-pulse font-medium">Verifying ticket...</p>}
      <div id="image-scanner" style={{ display: 'none' }}></div>

      {/* Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-lg w-full p-5 sm:p-6 bg-white rounded-2xl shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-green-600 text-2xl font-bold">
              <CheckCircle2 className="h-7 w-7" /> Ticket Verified
            </DialogTitle>
          </DialogHeader>

          {displayData && (
            <div className="mt-4 space-y-4">
              <div className="bg-blue-100 border-l-4 border-blue-500 px-4 py-3 rounded-lg flex justify-between items-center">
                <span className="font-semibold text-blue-800">Booking ID:</span>
                <span className="font-bold text-blue-900">{displayData.bookingId}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Name", displayData.name], ["Email", displayData.email], ["Movie", displayData.movieName],
                  ["Date", formatDate(displayData.date)], ["Time", formatTime(displayData.timing)],
                  ["Ticket Type", displayData.ticketType], ["Adult", displayData.adult], ["Extras", displayData.kids],
                  ["Seats", displayData.seatNumbers?.map((s: { seat: number; row: number }) => `Row ${s.row} - Seat ${s.seat}`).join(", ")],
                  ["Total Seats", displayData.totalSeatsSelected], ["Total Amount", `SEK ${displayData.totalAmount}`],
                ].map(([label, value], i) => (
                  <div key={i} className="p-2 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition">
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="font-semibold text-gray-800 text-sm truncate">{value}</p>
                  </div>
                ))}

                {/* Payment Section */}
                <div className="col-span-2 p-3 bg-gray-100 rounded-xl border border-gray-300 grid grid-cols-1 gap-3 justify-center text-center">
                  
                  <div className="flex justify-center gap-3 items-center">
                    <p className="text-sm text-gray-600">Payment Status</p>
                    <p className={`font-bold text-lg ${displayData.paymentStatus === "paid" ? "text-green-600" : "text-red-600"}`}>
                      {displayData.paymentStatus?.toUpperCase()}
                    </p>
                  </div>

                  {/* Mark as Unpaid Button with loading animation */}
                  {displayData.paymentStatus === "paid" && sessionStorage.getItem("collectorType") === displayData.ticketType && (
                    <>
                      {!showUnpaidReason ? (
                        <Button
                          className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2"
                          onClick={() => setShowUnpaidReason(true)}
                        >
                          <XCircle className="w-5 h-5" /> Mark as Unpaid
                        </Button>
                      ) : (
                        <div className="p-3 bg-white rounded-xl border border-red-200">
                          <p className="text-sm font-semibold text-red-700 mb-2">Reason for marking as Unpaid:</p>
                          <textarea
                            value={unpaidReason}
                            onChange={(e) => setUnpaidReason(e.target.value)}
                            rows={3}
                            maxLength={200}
                            placeholder="Enter reason..."
                            className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-400 outline-none"
                          ></textarea>
                          <div className="flex gap-2 mt-3">
                            <Button
                              className="bg-red-600 hover:bg-red-700 text-white font-semibold flex-1 flex items-center justify-center gap-2"
                              disabled={isMarkingUnpaid}
                              onClick={async () => {
                                if (!unpaidReason.trim()) {
                                  toast.error("Please enter a reason");
                                  return;
                                }
                                setIsMarkingUnpaid(true);
                                try {
                                  await axios.put(`${backendurl}/dashboard/booking/${displayData.bookingId}/status`, {
                                    paymentStatus: "pending",
                                    collectorType: sessionStorage.getItem("collectorType"),
                                    collectorId: sessionStorage.getItem("id"),
                                    paymentComment: unpaidReason,
                                  });
                                  setUpdated({ ...displayData, paymentStatus: "pending" });
                                  setShowUnpaidReason(false);
                                  setUnpaidReason("");
                                  toast.success("✅ Marked as UNPAID!");
                                } catch { toast.error("Failed to update to UNPAID!"); }
                                finally { setIsMarkingUnpaid(false); }
                              }}
                            >
                              {isMarkingUnpaid ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>Processing...</> : "Confirm Unpaid"}
                            </Button>
                            <Button
                              variant="outline"
                              className="flex-1"
                              onClick={() => {
                                setShowUnpaidReason(false);
                                setUnpaidReason("");
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {displayData.paymentStatus === "pending" && (
                    <>
                      {/* Seat Update Section */}
                      <div className="mt-4 bg-gray-50 p-4 rounded-xl border border-gray-300">
                        <h3 className="text-sm font-semibold text-gray-700 mb-2">Update Selected Seats</h3>
                        
                        {/* Seat Grid */}
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                          {displayData.seatNumbers?.map((s: any, idx: number) => (
                            <div
                              key={idx}
                              onClick={() => toggleSeat(idx)}
                              className={`cursor-pointer text-center py-2 text-xs rounded-lg border transition-all ${
                                s.selected === false ? "bg-red-100 border-red-400 text-red-600 line-through" : "bg-green-100 border-green-400 text-green-800"
                              }`}
                            >
                              Row {s.row} <br /> Seat {s.seat}
                            </div>
                          ))}
                        </div>
                        
                        {/* Update Button with loading animation */}
                        <Button
                          className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg flex items-center justify-center gap-2"
                          disabled={isUpdatingSeats}
                          onClick={async () => {
                            try {
                              const selectedSeats = displayData.seatNumbers.filter((s: any) => s.selected !== false);
                              if (selectedSeats.length === 0) return toast.error("❌ You must keep at least one seat.");
                              
                              const selectedAdults = selectedSeats.filter((s: any) => s.type === 'adult').length;
                              const selectedExtras = selectedSeats.filter((s: any) => s.type === 'kids').length;
                              
                              setIsUpdatingSeats(true);
                              await axios.put(`${backendurl}/api/update-seats/${displayData.bookingId}`, {
                                updatedSeats: selectedSeats.map((s: any) => ({ seat: s.seat, row: s.row })),
                                adult: selectedAdults,
                                kids: selectedExtras,
                                totalSeatsSelected: selectedSeats.length,
                              });
                              
                              toast.success("🎟 Seats updated successfully!");
                              await fetchBooking(displayData.bookingId);
                            } catch (err) { toast.error("Seat update failed!"); }
                            finally { setIsUpdatingSeats(false); }
                          }}
                        >
                          {isUpdatingSeats ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>Updating Seats...</> : "Update Seats"}
                        </Button>
                      </div>

                      {/* Mark as Paid Button with loading animation */}
                      {sessionStorage.getItem("collectorType") === displayData.ticketType ? (
                        <Button
                          className="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2"
                          disabled={isMarkingPaid}
                          onClick={async () => {
                            setIsMarkingPaid(true);
                            try {
                              await axios.put(`${backendurl}/dashboard/booking/${displayData.bookingId}/status`, {
                                paymentStatus: "paid",
                                collectorType: sessionStorage.getItem("collectorType"),
                                collectorId: sessionStorage.getItem("id"),
                              });
                              setUpdated({ ...displayData, paymentStatus: "paid" });
                              toast.success("✅ Marked as PAID!");
                            } catch { toast.error("Failed to update payment!"); }
                            finally { setIsMarkingPaid(false); }
                          }}
                        >
                          {isMarkingPaid ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>Processing...</> : <><CheckCircle2 className="w-5 h-5" /> Mark as Paid</>}
                        </Button>
                      ) : (
                        <>
                          {!showPreview ? (
                            <Button
                              className="bg-yellow-500 hover:bg-yellow-600 text-white font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2"
                              disabled={isChangingAmount}
                              onClick={async () => {
                                setIsChangingAmount(true);
                                try {
                                  const res = await axios.get(`${backendurl}/collectors/previewchange`, {
                                    params: { bookingid: displayData.bookingId, collector: sessionStorage.getItem("collectorType") },
                                  });
                                  setPreviewData(res.data);
                                  setShowPreview(true);
                                  toast.info("Preview loaded");
                                } catch { toast.error("Preview failed"); }
                                finally { setIsChangingAmount(false); }
                              }}
                            >
                              {isChangingAmount ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>Loading...</> : "🔁 Change Amount"}
                            </Button>
                          ) : (
                            <div className="p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-400 rounded-2xl text-sm shadow-sm">
                              <h3 className="text-lg font-bold text-yellow-700 mb-3 flex items-center gap-2">⚙️ Approve Amount</h3>
                              <div className="grid grid-cols-2 gap-3 text-gray-800">
                                <div className="p-2 bg-white rounded-lg border border-gray-200"><p className="text-xs text-gray-500">Current Collector</p><p className="font-semibold">{displayData.ticketType}</p></div>
                                <div className="p-2 bg-white rounded-lg border border-gray-200"><p className="text-xs text-gray-500">New Collector</p><p className="font-semibold text-yellow-700">{previewData?.preview?.newCollectorType || sessionStorage.getItem("collectorType")}</p></div>
                                <div className="p-2 bg-white rounded-lg border border-gray-200"><p className="text-xs text-gray-500">Current Adult Price</p><p className="font-semibold">SEK {previewData?.preview?.currentAdultPrice}</p></div>
                                <div className="p-2 bg-white rounded-lg border border-gray-200"><p className="text-xs text-gray-500">New Adult Price</p><p className="font-semibold text-yellow-700">SEK {previewData?.preview?.newAdultPrice}</p></div>
                                <div className="p-2 bg-white rounded-lg border border-gray-200"><p className="text-xs text-gray-500">Current Extras Price</p><p className="font-semibold">SEK {previewData?.preview?.currentKidsPrice}</p></div>
                                <div className="p-2 bg-white rounded-lg border border-gray-200"><p className="text-xs text-gray-500">New Extras Price</p><p className="font-semibold text-yellow-700">SEK {previewData?.preview?.newKidsPrice}</p></div>
                                <div className="col-span-2 p-2 bg-white rounded-lg border border-gray-300 text-center"><p className="text-xs text-gray-500">Total Comparison</p><p className="font-semibold text-gray-800">{`SEK ${previewData?.preview?.currentTotalAmount} → `}<span className="text-yellow-700 font-bold">SEK ${previewData?.preview?.newTotalAmount}</span></p></div>
                              </div>
                              <div className="flex flex-col sm:flex-row gap-2 mt-4">
                                <Button
                                  className="bg-red-600 hover:bg-red-700 text-white font-semibold flex-1 py-2 flex items-center justify-center gap-2"
                                  disabled={isConfirmingChange}
                                  onClick={async () => {
                                    setIsConfirmingChange(true);
                                    try {
                                      const res = await axios.put(`${backendurl}/collectors/changecollector`, { bookingid: displayData.bookingId, collector: sessionStorage.getItem("collectorType") });
                                      setUpdated({ ...displayData, collectorType: res.data.updatedBooking.collectorType, ticketType: res.data.updatedBooking.ticketType, totalAmount: res.data.updatedBooking.totalAmount });
                                      toast.success("✅ Collector updated successfully!");
                                      setShowPreview(false);
                                    } catch { toast.error("Failed to change collector!"); }
                                    finally { setIsConfirmingChange(false); }
                                  }}
                                >
                                  {isConfirmingChange ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>Processing...</> : <><CheckCircle2 className="w-5 h-5" /> Confirm Change</>}
                                </Button>
                                <Button
                                  variant="outline"
                                  className="border-gray-300 hover:bg-gray-100 text-gray-700 flex-1"
                                  onClick={() => setShowPreview(false)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Snack Orders Section */}
              <div className="mt-6 bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-400 rounded-xl p-4">
                <h3 className="text-lg font-bold text-yellow-700 mb-3 flex items-center gap-2">🍿 Snack Orders</h3>
                {displayData?.bookingId && <SnackDetails bookingId={displayData.bookingId} backend_url={backendurl} />}
              </div>

              <Button onClick={() => { setShowModal(false); setShowPreview(false); setShowUnpaidReason(false); setUnpaidReason(""); }} className="w-full mt-5 bg-gray-300 text-gray-800 hover:bg-gray-400 rounded-lg font-semibold py-2">Close</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* History */}
      <div className="mt-6 bg-white border border-gray-200 rounded-2xl shadow-sm p-3 max-h-72 overflow-y-auto">
        <h3 className="font-semibold text-lg text-gray-800 mb-2">Scanned Tickets ({scannedList.length})</h3>
        {scannedList.length === 0 ? <p className="text-center text-gray-500 text-sm">No tickets scanned yet.</p> : scannedList.map((data, idx) => (
          <div key={idx} className="p-2 border-b last:border-b-0 flex justify-between items-center hover:bg-gray-50 cursor-pointer" onClick={() => { setUpdated(data); setShowModal(true); }}>
            <div><span className="font-bold text-gray-800">{data.bookingId}</span> <span className="text-gray-500 text-sm">- {data.name}</span></div>
            <span className={`font-semibold text-sm ${data.paymentStatus === "paid" ? "text-green-600" : "text-red-600"}`}>{data.paymentStatus?.toUpperCase()}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Scanner;

// SnackDetails Subcomponent
const SnackDetails = ({ bookingId, backend_url }: { bookingId: string; backend_url: string }) => {
  const [snacks, setSnacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState("pending");
  const [isMarkingSnackPaid, setIsMarkingSnackPaid] = useState(false);

  useEffect(() => {
    const fetchSnacks = async () => {
      try {
        const res = await axios.get(`${backend_url}/snacksorder/get/${bookingId}`);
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
  }, [bookingId, backend_url]);

  const handleMarkSnackPaid = async () => {
    setIsMarkingSnackPaid(true);
    try {
      await axios.put(`${backend_url}/snacksorder/updatepayment/${bookingId}`, {
        collectorType: sessionStorage.getItem("collectorType"),
        collectorId: sessionStorage.getItem("id"),
      });
      setPaymentStatus("paid");
      toast.success("✅ Snack payment marked as PAID!");
    } catch {
      toast.error("Failed to update snack payment!");
    } finally {
      setIsMarkingSnackPaid(false);
    }
  };

  if (loading) return <p className="text-sm text-gray-500 italic">Loading snack details...</p>;
  if (error) return <p className="text-sm text-gray-500 italic">{error}</p>;

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {snacks.map((item, i) => (
          <div key={i} className="p-3 bg-white rounded-lg border border-yellow-300 shadow-sm flex justify-between items-center">
            <div><p className="font-semibold text-gray-800">{item.name}</p><p className="text-xs text-gray-500">Qty: {item.qty} × SEK {item.price}</p></div>
            <p className="font-semibold text-gray-800">SEK {item.lineTotal}</p>
          </div>
        ))}
      </div>
      <div className="flex justify-between items-center mt-2 p-3 bg-gray-100 rounded-lg font-semibold"><p>Total Amount:</p><p>SEK {snacks.reduce((acc, item) => acc + item.lineTotal, 0)}</p></div>
      <div className="flex justify-between items-center mt-2">
        <p className="font-semibold text-gray-700">Status: <span className={paymentStatus === "paid" ? "text-green-600" : "text-red-600"}>{paymentStatus.toUpperCase()}</span></p>
        {paymentStatus === "pending" && (
          <Button 
            onClick={handleMarkSnackPaid} 
            disabled={isMarkingSnackPaid}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2"
          >
            {isMarkingSnackPaid ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>Processing...</> : "Mark Snack as Paid"}
          </Button>
        )}
      </div>
    </div>
  );
};