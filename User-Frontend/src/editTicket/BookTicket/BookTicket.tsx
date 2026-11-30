"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import {
  Ticket,
  CreditCard,
  Film,
  FileText,
  MapPin,
  Building,
} from "lucide-react";
import { useParams } from "react-router-dom";
import BookingQR from "./BookingQR";
import TicketForm from "./TicketForm";
import OTPVerification from "./OTPVerification";
import SeatLayout from "./SeatLayout";
import { Movie, Show, BookingData } from "./types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { backend_url } from "../../config";
import PriceSummary from "../../../src/editTicket/BookTicket/PriceSummary";

const backendurl = backend_url;

const THEATERS = [
  {
    id: 1,
    name: "ThumbaScreen",
    address: "Utbildningsvagen 2A, 147 40 Tumba, Sweden",
    description: "Main cinema hall with Dolby Atmos sound system",
  },
];

const formatTime = (timeString: string) => {
  const [hour, minute] = timeString.split(":");
  const date = new Date();
  date.setHours(Number(hour) || 0, Number(minute) || 0);
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatDate = (dateString: string) => {
  const options = {
    weekday: "short",
    day: "numeric",
    month: "short",
  } as const;
  return new Date(dateString).toLocaleDateString(undefined, options);
};

const BookTicket: React.FC = () => {
  const { id } = useParams();
  const [ids, setids] = useState(id);
  console.log("movie id:", ids);

  // -------------------- State --------------------
  const [movie, setMovie] = useState<Movie>({
    title: "",
    cast: { hero: "", heroine: "", villain: "", supportArtists: [] },
    crew: {
      director: "",
      producer: "",
      musicDirector: "",
      cinematographer: "",
    },
    photos: [],
    shows: [],
    bookingOpenDays: 3,
  });

  const [selectedShowId, setSelectedShowId] = useState<number | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<
    { seat: number; row: number }[]
  >([]);
  const [bookedSeats, setBookedSeats] = useState<number[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(0);
  const [kids, setKids] = useState(0);
  const [ticketType, setTicketType] = useState<string>("");
  const [bookingData, setBookingData] = useState<any | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [phone, setPhone] = useState("");

  const [selectedTheater, setSelectedTheater] = useState(THEATERS[0]);

  const bookingId = new URLSearchParams(window.location.search).get("booking");
  const [existingBooking, setExistingBooking] = useState<any>(null);
  const [matchingShow, setMatchingShow] = useState(false);

  // OTP
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  // Terms and Conditions
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsDialog, setShowTermsDialog] = useState(false);

  // QR
  const [qr, setQr] = useState("");

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentDialog, setPaymentDialog] = useState<{
    title: string;
    message: string;
  }>({
    title: "",
    message: "",
  });

  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem("user") || "null");

  const closeModal = () => {
    setBookingData(null);
    navigate("/mybookings");
  };

  const [hasChanges, setHasChanges] = useState(false);

  // Track changes for edit mode
  useEffect(() => {
    if (!existingBooking || !bookingId) return;

    const currentSeats = selectedSeats
      .map((s) => `${s.row}-${s.seat}`)
      .sort()
      .join(",");
    const originalSeats =
      existingBooking.seatNumbers
        ?.map((s) => `${s.row}-${s.seat}`)
        .sort()
        .join(",") || "";

    const changes =
      currentSeats !== originalSeats ||
      adult !== existingBooking.adult ||
      kids !== existingBooking.kids ||
      ticketType !== existingBooking.ticketType;

    console.log("Change check:", {
      currentSeats,
      originalSeats,
      adult,
      existingAdult: existingBooking.adult,
      changes,
    });

    setHasChanges(changes);
  }, [selectedSeats, adult, kids, ticketType, existingBooking, bookingId]);

  // ✅ Handle seat update
  const handleSeatUpdate = async () => {
    if (!termsAccepted) {
      toast({
        title: "Terms Not Accepted",
        description: "Please accept the terms and conditions to proceed.",
        variant: "destructive",
      });
      return;
    }

    const bookingId = new URLSearchParams(window.location.search).get(
      "booking"
    );
    if (!bookingId) {
      toast({
        title: "Missing Booking ID",
        description: "Cannot update seats without a valid booking.",
        variant: "destructive",
      });
      return;
    }

    // Ensure seats are in correct format for backend
    const seatsToSend = selectedSeats.map((seat) => ({
      seat: seat.seat,
      row: seat.row,
    }));

    try {
      const res = await axios.put(
        `${backendurl}/api/update/update-seats/${bookingId}`,
        {
          updatedSeats: seatsToSend,
          adult: adult,
          kids: kids,
          totalSeatsSelected: adult + kids,
          ticketType: ticketType,
        }
      );

      if (res.data.success) {
        toast({
          title: "Seats Updated Successfully!",
          description: "Your booking has been updated.",
          variant: "default",
        });
        setTimeout(() => {
          navigate("/mybookings");
        }, 2000);
      } else {
        toast({
          title: "Update Failed",
          description: res.data.message || "Could not update seats.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      console.error("Seat update error:", err);
      toast({
        title: "Error Updating Seats",
        description: err.response?.data?.message || "Something went wrong.",
        variant: "destructive",
      });
    }
  };

  const getShowDateString = (show: any) => {
    if (!show || !show.date) return "";
    
    if (typeof show.date === "string") {
      if (show.date.includes('T')) {
        return show.date.split('T')[0];
      }
      return show.date;
    }
    
    if (show.date?.$date) {
      const date = new Date(show.date.$date);
      return date.toISOString().split('T')[0];
    }
    
    if (show.date instanceof Date) {
      return show.date.toISOString().split('T')[0];
    }
    
    return "";
  };
  
  // -------------------- Fetch Movie --------------------
  const fetchMovie = async () => {
    try {
      if (!id) return;
      const response = await axios.get(
        `${backendurl}/movie/getsinglemovie/${id}`
      );
      setMovie(response.data.data);
      console.log("Movie data:", response.data.data);
    } catch (error) {
      console.error("Movie fetch error:", error);
    }
  };

  useEffect(() => {
    fetchMovie();
  }, [id]);

  // -------------------- Fetch Existing Booking --------------------
  useEffect(() => {
    if (!bookingId || !movie.shows || movie.shows.length === 0) return;

    const fetchExistingBooking = async () => {
      try {
        const res = await axios.get(
          `${backendurl}/api/update/updatebooking/bookingid/${bookingId}`
        );

        const data = res.data.data;
        console.log("Fetched booking data:", data);

        if (data) {
          setExistingBooking(data);

          // Format seats correctly
          const formattedSeats = (data.seatNumbers || []).map((seatObj) => ({
            seat: seatObj.seat,
            row: seatObj.row,
          }));

          setSelectedSeats(formattedSeats);
          setName(data.name || "");
          setEmail(data.email || "");
          setPhone(data.phone || "");
          setAdult(data.adult || 0);
          setKids(data.kids || 0);
          setTicketType(data.ticketType || "");
          
          let bookingDate = data.date;
          if (typeof bookingDate === 'string' && bookingDate.includes('T')) {
            bookingDate = bookingDate.split('T')[0];
          }
          setSelectedDate(bookingDate);
          setSelectedTime(data.timing);

          console.log("Booking has date/time:", bookingDate, data.timing);
        }
      } catch (err) {
        console.error("Fetch booking error:", err);
        toast({
          title: "Failed to load booking",
          description: "Could not fetch your existing booking details.",
          variant: "destructive",
        });
      }
    };

    fetchExistingBooking();
  }, [bookingId, movie.shows]);

  // -------------------- Auto-select matching show --------------------
  useEffect(() => {
    if (bookingId && existingBooking && movie.shows && movie.shows.length > 0) {
      setMatchingShow(true);
      
      const findMatchingShow = () => {
        let bookingDate = existingBooking.date;
        if (typeof bookingDate === 'string' && bookingDate.includes('T')) {
          bookingDate = bookingDate.split('T')[0];
        }
        const bookingTime = existingBooking.timing;
        
        console.log("Looking for show matching:", bookingDate, bookingTime);
        
        const matchingShow = movie.shows.find((show: any) => {
          const showDateStr = getShowDateString(show);
          const isDateMatch = showDateStr === bookingDate;
          const isTimeMatch = show.time === bookingTime;
          
          return isDateMatch && isTimeMatch;
        });
        
        if (matchingShow) {
          console.log("Found matching show:", matchingShow);
          const showIndex = movie.shows.indexOf(matchingShow);
          setSelectedShowId(showIndex);
          
          const showDateStr = getShowDateString(matchingShow);
          setSelectedDate(showDateStr);
          setSelectedTime(matchingShow.time);
        } else {
          console.warn("No matching show found in movie.shows");
        }
        
        setMatchingShow(false);
      };
      
      findMatchingShow();
    }
  }, [bookingId, existingBooking, movie.shows]);

  // Reset for new bookings
  useEffect(() => {
    if (!bookingId) {
      setAdult(0);
      setKids(0);
      setSelectedSeats([]);
    }
  }, [ticketType, bookingId]);

  // -------------------- Fetch Booked Seats --------------------
  useEffect(() => {
    if (!selectedDate || !selectedTime || !selectedTheater) {
      console.log("Skipping bookedSeats fetch", { selectedDate, selectedTime, selectedTheater });
      return;
    }

    const formattedDate = new Date(selectedDate).toISOString();

    console.log("Fetching booked seats...", {
      original: selectedDate,
      formatted: formattedDate,
      timing: selectedTime,
      theaterId: selectedTheater.id,
    });

    axios
      .get(`${backendurl}/api/bookedSeats`, {
        params: {
          date: formattedDate,
          timing: selectedTime,
          theaterId: selectedTheater.id,
        },
      })
      .then((res) => {
        const allBookedSeats = res.data.data || [];
        const bookedSeatsAsNumbers = allBookedSeats.map((seat: any) =>
          Number(seat)
        );

        console.log("✅ ALL Booked seats for this show:", bookedSeatsAsNumbers);
        setBookedSeats(bookedSeatsAsNumbers);
      })
      .catch((err) => {
        console.error("Error fetching booked seats:", err);
        setBookedSeats([]);
      });
  }, [selectedDate, selectedTime, selectedTheater]);

  const selectedShow = movie.shows?.find((s: any) => {
    const dateStr = getShowDateString(s);
    return dateStr === selectedDate && s.time === selectedTime;
  });

  // Debug seat status
  useEffect(() => {
    console.log("=== SEAT DEBUG ===");
    console.log("Selected Show:", selectedDate, selectedTime);
    console.log("Booked Seats Count:", bookedSeats.length);
    console.log("Selected Seats:", selectedSeats);
    console.log("Existing Booking Seats:", existingBooking?.seatNumbers);
  }, [selectedDate, selectedTime, bookedSeats, selectedSeats, existingBooking]);

  // -------------------- Ticket Price --------------------
  const getTicketPrice = (type: string) => {
    console.log("=== getTicketPrice Debug ===");
    console.log("Type:", type);
    console.log("Selected show:", selectedShow);
    
    if (!selectedShow) {
      console.log("No selected show found!");
      return { adult: 0, kids: 0 };
    }
    
    const priceKey = type === "video" ? "videoSpeed" : type;
    console.log("Price key:", priceKey);
    
    if (priceKey === "online" || priceKey === "videoSpeed") {
      const price = selectedShow.prices?.[priceKey];
      console.log("Found price in prices object:", price);
      return price || { adult: 0, kids: 0 };
    }

    const collector = selectedShow.collectors?.find(
      (c) => c.collectorName === type
    );
    if (collector) {
      console.log("Found collector price:", collector);
      return { adult: collector.adult, kids: collector.kids };
    }

    console.log("No price found for type:", type);
    return { adult: 0, kids: 0 };
  };

  const ticketPrice = getTicketPrice(ticketType);
  const totalSeatsSelected = adult + kids;
  const calculateTotal = () =>
    adult * ticketPrice.adult + kids * ticketPrice.kids;

  // -------------------- Seat Selection --------------------
  const handleSeatClick = (seatNumber: number, rowNumber: number) => {
    console.log("Seat clicked:", seatNumber, "Row:", rowNumber);
    console.log("Booked seats:", bookedSeats);

    // FIRST: Check if seat is already booked by ANYONE
    // if (bookedSeats.includes(seatNumber)) {
    //   console.log("Seat is booked:", seatNumber);
      
    //   // Check if this seat belongs to current booking (only in edit mode)
    //   if (bookingId) {
    //     const isCurrentBookingSeat = selectedSeats.some(
    //       (s) => s.seat === seatNumber && s.row === rowNumber
    //     );
        
    //     if (isCurrentBookingSeat) {
    //       console.log("Seat belongs to current booking, allowing removal");
    //       // Allow removing own seat
    //       setSelectedSeats(
    //         selectedSeats.filter(
    //           (s) => !(s.seat === seatNumber && s.row === rowNumber)
    //         )
    //       );
    //       return;
    //     }
    //   }
      
    //   // Seat is booked by someone else
    //   toast({
    //     title: "Seat Already Booked",
    //     description: "This seat has already been booked.",
    //     variant: "destructive",
    //   });
    //   return;
    // }

    // Seat is available
    const seatObj = { seat: seatNumber, row: rowNumber };
    const isSelected = selectedSeats.some(
      (s) => s.seat === seatNumber && s.row === rowNumber
    );

    if (isSelected) {
      // Remove seat
      setSelectedSeats(
        selectedSeats.filter(
          (s) => !(s.seat === seatNumber && s.row === rowNumber)
        )
      );
    } else {
      // Check if user has selected more seats than tickets
      if (selectedSeats.length >= totalSeatsSelected) {
        toast({
          title: "Maximum Seats Reached",
          description: `You have selected ${totalSeatsSelected} seat(s). Please update ticket count or deselect a seat.`,
          variant: "destructive",
        });
        return;
      }
      
      // Add seat
      setSelectedSeats([...selectedSeats, seatObj]);
    }
  };

  // -------------------- Booking --------------------
  const handleBooking = async () => {
    if (!termsAccepted) {
      toast({
        title: "Terms Not Accepted",
        description: "Please accept the terms and conditions to proceed.",
        variant: "destructive",
      });
      return;
    }

    if ((selectedShow as any)?.isCancelled) {
      toast({
        title: "Show Cancelled",
        description: "This show is cancelled and cannot be booked.",
        variant: "destructive",
      });
      return;
    }

    if (
      !name ||
      !email ||
      selectedSeats.length !== totalSeatsSelected ||
      !ticketType ||
      !selectedShow ||
      !phone ||
      !selectedTheater
    ) {
      toast({
        title: "Missing Info",
        description: "Please fill all fields and select seats.",
        variant: "destructive",
      });
      return;
    }

    const finalTicketType =
      ticketType.toLowerCase() === "video" ? "video speed" : ticketType;

    const booking: BookingData & any = {
      name,
      email,
      phone,
      date: selectedShow.date,
      timing: selectedShow.time,
      movieName: movie.title,
      seatNumbers: selectedSeats,
      paymentStatus: "pending",
      adult,
      kids,
      totalSeatsSelected,
      ticketType: finalTicketType,
      seatLayoutSets: [
        [19],
        [19],
        [21],
        [21],
        [21],
        [21],
        [21],
        [21],
        [19],
        [19],
        [19],
        [19],
        [19],
        [19],
        [19],
        [19],
        [19],
        [7],
      ],
      totalAmount: calculateTotal(),
      movieId: ids,
      theater: selectedTheater.name,
      theaterAddress: selectedTheater.address,
      theaterId: selectedTheater.id,
    };

    try {
      const res = await axios.post(`${backendurl}/api/addBooking`, booking);
      if (res.data.success) {
        setBookedSeats([...bookedSeats]);
        const qrValue = res.data.qrCode;
        setQr(String(qrValue));
        setBookingData({
          qrCode: res.data.qrCode,
          bookingId: res.data.bookingId,
          email: booking.email,
          data: res.data.data,
          theater: selectedTheater.name,
          theaterAddress: selectedTheater.address,
        });

        setShowQRModal(true);
        toast({
          title: "Booking Successful!",
          description: `Your ticket has been booked at ${selectedTheater.name}.`,
        });

        // Reset form
        setAdult(0);
        setKids(0);
        setTicketType("");
        setPhone("");
      }
    } catch (err: any) {
      toast({
        title: "Booking Failed",
        description: err.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  // -------------------- Seat Layout --------------------
  const seatLayoutSets = [
    [19],
    [19],
    [21],
    [21],
    [21],
    [21],
    [21],
    [21],
    [19],
    [19],
    [19],
    [19],
    [19],
    [19],
    [19],
    [19],
    [19],
    [7],
  ];

  const futureShows = (movie.shows || []).filter((show: Show) => {
    try {
      const dateStr = getShowDateString(show);
      const [hours, minutes] = show.time.includes(":")
        ? show.time.split(":").map(Number)
        : [0, 0];

      const showDateTime = new Date(dateStr);
      showDateTime.setHours(hours, minutes, 0, 0);

      return showDateTime >= new Date();
    } catch {
      return false;
    }
  });

  // Show loading while matching
  if (bookingId && matchingShow) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00c6a7] mx-auto"></div>
          <p className="mt-4 text-lg">Loading your booking details...</p>
        </div>
      </div>
    );
  }

  // -------------------- Theater Selection Card --------------------
  const TheaterSelectionCard = () => (
    <Card className="border-2 border-border shadow-xl">
      <CardHeader className="bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white">
        <CardTitle className="text-2xl flex items-center gap-3">
          <Building className="w-6 h-6" /> Select Theater & Location
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div className="space-y-3">
          {THEATERS.map((theater) => (
            <div
              key={theater.id}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                selectedTheater.id === theater.id
                  ? "border-[#00c6a7] bg-blue-50"
                  : "border-border hover:border-[#00c6a7]"
              }`}
              onClick={() => setSelectedTheater(theater)}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-full ${
                    selectedTheater.id === theater.id
                      ? "bg-[#00c6a7] text-white"
                      : "bg-gray-100"
                  }`}
                >
                  <Building className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-lg">{theater.name}</h3>
                    {selectedTheater.id === theater.id && (
                      <span className="bg-[#00c6a7] text-white text-xs px-2 py-1 rounded-full">
                        Selected
                      </span>
                    )}
                  </div>
                  <div className="flex items-start gap-2 mt-2">
                    <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                    <p className="text-sm text-gray-600">{theater.address}</p>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {theater.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {selectedTheater && (
          <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-blue-200">
            <h4 className="font-bold text-lg mb-2 flex items-center gap-2">
              <Building className="w-5 h-5 text-[#0072ff]" />
              Selected: {selectedTheater.name}
            </h4>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
              <p className="text-sm">{selectedTheater.address}</p>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              {selectedTheater.description}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );

  const sendOtp = async () => {
    if (!email) {
      toast({
        title: "Email Required",
        description: "Please enter your email first.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const res = await axios.post(`${backendurl}/api/send-otp`, { email });
      if (res.data.success) {
        setOtpSent(true);
        toast({
          title: "OTP Sent",
          description: "A verification code has been sent to your email.",
        });
      }
    } catch (err: any) {
      toast({
        title: "Failed to send OTP",
        description: err.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  const verifyOtp = async () => {
    if (!otp) {
      toast({
        title: "OTP Required",
        description: "Please enter the OTP.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const res = await axios.post(`${backendurl}/api/verify-otp`, { email, otp });
      if (res.data.success) {
        setOtpVerified(true);
        toast({
          title: "OTP Verified",
          description: "Your email has been verified successfully.",
        });
      }
    } catch (err: any) {
      toast({
        title: "OTP Verification Failed",
        description: err.response?.data?.message || "Invalid OTP",
        variant: "destructive",
      });
    }
  };

  const openPaymentDialog = (paymentType: string) => {
    setPaymentDialog({
      title: `Confirm ${paymentType} Payment`,
      message: `You've selected ${paymentType} payment. Please proceed to complete your booking.`,
    });
    setPaymentDialogOpen(true);
  };

  // -------------------- UI --------------------
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background py-12">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold text-foreground mb-4">
            {bookingId ? "Update Your Booking for " : "Book Your Tickets for "}
            <span className="text-[#0078f8] decoration-wavy">
              {movie.title}
            </span>
          </h1>
          <div className="w-32 h-1 bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white mx-auto rounded-full"></div>
          <p className="text-muted-foreground mt-4">
            {bookingId ? "Update your seats" : "Select your theater, seats and complete your booking"}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            <TheaterSelectionCard />

            <Card className="border-2 border-border shadow-xl">
              <CardHeader className="bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white">
                <CardTitle className="text-3xl flex items-center gap-3">
                  <Ticket className="w-8 h-8" /> Booking Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <TicketForm
                  name={name}
                  email={email}
                  phone={phone}
                  setName={setName}
                  setEmail={setEmail}
                  setPhone={setPhone}
                  readOnly={!!bookingId}
                />

                <div>
                  <Label className="flex items-center gap-2 text-lg">
                    <Film className="w-5 h-5 text-[#00c7a9]" />
                    {bookingId ? "Current Show" : "Shows at"} {selectedTheater.name}
                    {bookingId && <span className="text-sm text-gray-400 ml-2">(cannot be changed)</span>}
                  </Label>

                  <div>
                    {futureShows.map((show, index) => {
                      const isCancelled = (show as any).isCancelled;
                      const dateStr = getShowDateString(show);
                      
                      const isOriginalShow = bookingId && 
                        dateStr === selectedDate && 
                        show.time === selectedTime;
                      
                      const isSelectedShow = !bookingId && 
                        dateStr === selectedDate && 
                        show.time === selectedTime;

                      return (
                        <button
                          key={index}
                          disabled={isCancelled || (bookingId && !isOriginalShow)}
                          onClick={() => {
                            if (isCancelled || bookingId) return;
                            setSelectedShowId(index);
                            setSelectedDate(dateStr);
                            setSelectedTime(show.time);
                          }}
                          className={`
                            m-2 px-6 py-3 rounded-lg border transition-all relative
                            ${
                              isCancelled
                                ? "bg-red-100 text-red-700 border-red-400 cursor-not-allowed opacity-70"
                                : isOriginalShow || isSelectedShow
                                ? "bg-[#00c7a9] text-white"
                                : bookingId
                                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                : "border-border hover:border-[#00c7a9]"
                            }
                          `}
                          title={
                            isCancelled ? "This show has been cancelled" : 
                            bookingId && !isOriginalShow ? "Cannot change show when editing" : ""
                          }
                        >
                          <p className="font-semibold">{show.time}</p>
                          <p className="text-sm">{formatDate(dateStr)}</p>

                          {isCancelled && (
                            <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                              Cancelled
                            </span>
                          )}
                          {isOriginalShow && (
                            <span className="absolute -top-2 -right-2 bg-[#00c7a9] text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                              Your Show
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            {!bookingId && (
              <Card className="border-2 border-border shadow-xl">
                <CardHeader className="bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white">
                  <CardTitle className="text-3xl flex items-center gap-3">
                    <CreditCard className="w-8 h-8 tracking-widest" /> Payment Method
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  {selectedShow && (
                    <div className="flex flex-wrap gap-4">
                      <button
                        onClick={() => {
                          setTicketType("online");
                          openPaymentDialog("online");
                        }}
                        className={`px-6 py-3 rounded-lg font-semibold border-2 ${
                          ticketType === "online"
                            ? "bg-[#00c7a9] text-white"
                            : "hover:border-[#00c7a9]"
                        }`}
                      >
                        Online Payment
                      </button>
                      <button
                        onClick={() => {
                          setTicketType("video");
                          openPaymentDialog("video");
                        }}
                        className={`px-6 py-3 rounded-lg font-semibold border-2 ${
                          ticketType === "video"
                            ? "bg-[#00c7a9] text-white"
                            : "hover:border-[#00c7a9]"
                        }`}
                      >
                        Video Speed
                      </button>
                      {selectedShow.collectors?.map((c) => (
                        <button
                          key={c._id}
                          onClick={() => {
                            setTicketType(c.collectorName);
                            openPaymentDialog(c.collectorName);
                          }}
                          className={`px-6 py-3 rounded-lg font-semibold border-2 ${
                            ticketType === c.collectorName
                              ? "bg-[#00c7a9] text-white"
                              : "hover:border-[#00c7a9]"
                          }`}
                        >
                          {c.collectorName}
                        </button>
                      ))}
                    </div>
                  )}

                  {ticketType && (
                    <div className="mt-4">
                      <PriceSummary
                        adult={adult}
                        kids={kids}
                        ticketPrice={ticketPrice}
                        totalSeatsSelected={totalSeatsSelected}
                        calculateTotal={calculateTotal}
                        ticketType={ticketType}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {bookingId && ticketType && (
              <Card className="border-2 border-border shadow-xl">
                <CardHeader className="bg-gradient-to-r from-[#00c6a7] to-[#0072ff] text-white">
                  <CardTitle className="text-2xl flex items-center gap-3">
                    <CreditCard className="w-6 h-6" /> Current Payment Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-4 border-2 border-border p-4 rounded-lg bg-blue-50">
                    <div className="flex justify-between items-center">
                      <Label className="font-semibold">Payment Mode:</Label>
                      <span className="font-bold text-[#0072ff]">{ticketType}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <Label className="font-semibold">Adult, 12 years + (SEK{ticketPrice.adult}):</Label>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setAdult(Math.max(adult - 1, 0))}
                          className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
                        >
                          -
                        </button>
                        <span className="font-bold">{adult}</span>
                        <button
                          onClick={() => setAdult(adult + 1)}
                          className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <Label className="font-semibold">Extras (SEK{ticketPrice.kids}):</Label>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setKids(Math.max(kids - 1, 0))}
                          className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
                        >
                          -
                        </button>
                        <span className="font-bold">{kids}</span>
                        <button
                          onClick={() => setKids(kids + 1)}
                          className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center pt-4 border-t border-gray-300">
                      <span className="font-bold">Total Seats:</span>
                      <span className="font-bold text-[#0072ff]">{totalSeatsSelected}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-bold">Total Amount:</span>
                      <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#0072ff] to-[#00c6a7]">
                        SEK {calculateTotal()}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="hidden lg:block border-2 border-border shadow-xl">
              <CardHeader className="bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white">
                <CardTitle className="text-2xl flex items-center gap-3">
                  <FileText className="w-6 h-6" /> Terms & Conditions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      id="terms"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="mt-1 h-5 w-5 rounded border-gray-300 text-[#00c6a7] focus:ring-[#00c6a7]"
                    />
                    <div className="space-y-1">
                      <label
                        htmlFor="terms"
                        className="text-sm font-semibold cursor-pointer"
                      >
                        I accept the Terms and Conditions
                      </label>
                      <p className="text-xs text-muted-foreground">
                        By checking this box, you agree to our terms of service
                        and privacy policy.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowTermsDialog(true)}
                        className="text-sm text-[#00c6a7] hover:underline font-medium"
                      >
                        View full terms and conditions
                      </button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="hidden lg:block border-2 border-border rounded-lg p-6">
              {!bookingId && (
                <OTPVerification
                  email={email}
                  otp={otp}
                  setOtp={setOtp}
                  otpSent={otpSent}
                  otpVerified={otpVerified}
                  termsAccepted={termsAccepted}
                  sendOtp={sendOtp}
                  verifyOtp={verifyOtp}
                />
              )}
              {user ? (
                bookingId ? (
                  <Button
                    onClick={handleSeatUpdate}
                    className="w-full bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white font-bold text-2xl py-6 rounded-xl mt-4 hover:opacity-90 transition-opacity"
                    disabled={!termsAccepted || !hasChanges}
                  >
                    {hasChanges ? "Update Seats" : "No Changes Made"}
                  </Button>
                ) : (
                  <Button
                    onClick={handleBooking}
                    className="w-full bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white font-bold text-2xl py-6 rounded-xl mt-4 hover:opacity-90 transition-opacity"
                    disabled={!otpVerified || !termsAccepted}
                  >
                    Book Now at {selectedTheater.name}
                  </Button>
                )
              ) : (
                <Button
                  onClick={() =>
                    toast({
                      title: "Login Required",
                      description: "Please log in to book tickets.",
                      variant: "destructive",
                    })
                  }
                  className="w-full bg-gray-400 text-white font-bold text-2xl py-6 rounded-xl mt-4 cursor-not-allowed"
                >
                  Login to Book
                </Button>
              )}
            </div>
          </div>

          {/* Right Column: Seat Layout */}
          <div className="lg:col-span-3">
            <Card className="border-2 border-border shadow-2xl">
              <CardHeader className="bg-gradient-to-r from-cinema-black to-secondary text-white">
                <CardTitle className="text-2xl text-center sm:text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span>{bookingId ? "Update Your Seats" : "Select Your Seats"}</span>
                    <div className="text-sm font-normal bg-white/10 px-3 py-1 rounded-full">
                      Theater: {selectedTheater.name}
                    </div>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="mb-8">
                  <div className="bg-gradient-to-r from-transparent via-[#0078f7] to-transparent h-1 rounded-full mb-3"></div>
                  <p className="text-center font-bold">THIS IS THE SCREEN</p>
                  <p className="text-center text-sm text-gray-500 mt-1">
                    {selectedTheater.name} • {selectedTheater.address}
                  </p>
                </div>
           
                <SeatLayout
                  seatLayoutSets={seatLayoutSets}
                  bookedSeats={bookedSeats}
                  selectedSeats={selectedSeats}
                  onSeatClick={handleSeatClick}
                  isEditMode={!!bookingId}
                  currentBookingSeats={
                    bookingId 
                      ? existingBooking?.seatNumbers?.map(s => s.seat) || [] 
                      : []
                  }
                />
              </CardContent>
            </Card>

            <div className="block lg:hidden border-2 border-border rounded-lg p-6 mt-6">
              <div className="mb-6 p-4 border border-border rounded-lg bg-card">
                <div className="flex items-start space-x-3">
                  <input
                    type="checkbox"
                    id="terms-mobile"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1 h-5 w-5 rounded border-gray-300 text-[#00c6a7] focus:ring-[#00c6a7]"
                  />
                  <div className="space-y-1">
                    <label
                      htmlFor="terms-mobile"
                      className="text-sm font-semibold cursor-pointer"
                    >
                      I accept the Terms and Conditions
                    </label>
                    <p className="text-xs text-muted-foreground">
                      By checking this box, you agree to our terms of service
                      and privacy policy.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowTermsDialog(true)}
                      className="text-sm text-[#00c6a7] hover:underline font-medium"
                    >
                      View full terms
                    </button>
                  </div>
                </div>
              </div>

              {!bookingId && (
                <OTPVerification
                  email={email}
                  otp={otp}
                  setOtp={setOtp}
                  otpSent={otpSent}
                  otpVerified={otpVerified}
                  termsAccepted={termsAccepted}
                  sendOtp={sendOtp}
                  verifyOtp={verifyOtp}
                />
              )}
              <Button
                onClick={bookingId ? handleSeatUpdate : handleBooking}
                className="w-full bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white font-bold text-2xl py-6 rounded-xl mt-4 hover:opacity-90 transition-opacity"
                disabled={!termsAccepted || (bookingId ? !hasChanges : !otpVerified)}
              >
                {bookingId 
                  ? (hasChanges ? "Update Seats" : "No Changes Made") 
                  : `Book Now at ${selectedTheater.name}`}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={showTermsDialog} onOpenChange={setShowTermsDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <FileText className="w-6 h-6" />
              Terms and Conditions
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Please read these terms carefully before proceeding with your
              booking
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <p className="text-sm text-foreground font-semibold">
              By proceeding with the booking, you agree to the following terms
              and conditions:
            </p>

            <ol className="space-y-3 text-sm text-foreground">
              <li>1. A booking is confirmed once payment has been received and a confirmation has been issued. Unpaid bookings stay as Pending Payment.</li>
              <li>2. If you choose to pay later, payment must be made within 48 hours of booking (or before the screening if it is less than 48 hours away).</li>
              <li>3. Cancellations and refunds can be requested by email to tamilfilmsweden@gmail.com at least 48 hours before the screening. Cancellations within 48 hours are generally not refunded.</li>
              <li>4. Unpaid bookings may be cancelled after the payment deadline and the seats released.</li>
              <li>5. Wrong ticket category? Contact us to request a correction; any price difference is paid or refunded.</li>
              <li>6. Please arrive at least 30 minutes before the movie starts and bring your QR code from the booking confirmation email.</li>
              <li>7. Outside food and drinks are not permitted inside the cinema.</li>
              <li>8. Your personal data is handled under GDPR as described in our Privacy Policy.</li>
              <li>9. These terms do not affect your mandatory rights under Swedish consumer protection law.</li>
            </ol>
            <p className="text-sm">
              Read the full{" "}
              <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-[#0072ff] underline">
                Terms &amp; Conditions
              </a>{" "}
              and{" "}
              <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-[#0072ff] underline">
                Privacy Policy
              </a>.
            </p>
          </div>

          <DialogFooter>
            <Button
              onClick={() => {
                setTermsAccepted(true);
                setShowTermsDialog(false);
              }}
              className="bg-[#00c6a7] text-white hover:bg-[#00b397]"
            >
              Accept & Close
            </Button>
            <Button variant="outline" onClick={() => setShowTermsDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BookTicket;