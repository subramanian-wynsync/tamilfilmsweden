"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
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
import { v4 as uuidv4 } from 'uuid';
import BookingQR from "./BookingQR";
import TicketForm from "./TicketForm";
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

const backendurl = backend_url;

// Helper function to format time display
const formatTimeDisplay = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Theater data - you can fetch this from backend or keep static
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
  const [ids] = useState(id);
  
  useEffect(() => {
    if (ids) {
      console.log("movie id:", ids);
    }
  }, [ids]);

  const [hoveredShowIndex, setHoveredShowIndex] = useState<number | null>(null);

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
  const [myLockedSeats, setMyLockedSeats] = useState<number[]>([]);
  const [lockedByOthers, setLockedByOthers] = useState<number[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(0);
  const [kids, setKids] = useState(0);
  const [ticketType, setTicketType] = useState<string>("");
  const [bookingData, setBookingData] = useState<any | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [Phone, setPhone] = useState("");
  const [selectedTheater, setSelectedTheater] = useState(THEATERS[0]);

  // Terms and Conditions
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsDialog, setShowTermsDialog] = useState(false);

  // QR
  const [qr, setQr] = useState("");

  // Payment dialog
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentDialog, setPaymentDialog] = useState<{
    title: string;
    message: string;
  }>({
    title: "",
    message: "",
  });

  // Countdown Timer
  const [timeLeft, setTimeLeft] = useState(300);
  const [lockExpiry, setLockExpiry] = useState<Date | null>(null);
  const [isLockConfirmed, setIsLockConfirmed] = useState(false);

  // 🟢 Booking loading state
  const [isBooking, setIsBooking] = useState(false);

  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const seatSectionRef = useRef<HTMLDivElement | null>(null);
  const sessionId = useRef(uuidv4());
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const renewIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Refs to prevent infinite loops
  const isLockingRef = useRef(false);
  const heartbeatActiveRef = useRef(false);
  const lastLockAttemptRef = useRef(0);
  const isMountedRef = useRef(true);
  const hasUnlockedRef = useRef(false);

  // ---------- CLEANUP FUNCTION ----------
  const cleanupAllIntervals = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (renewIntervalRef.current) {
      clearInterval(renewIntervalRef.current);
      renewIntervalRef.current = null;
    }
    heartbeatActiveRef.current = false;
  }, []);

  // ---------- REFRESH SEATS FUNCTION ----------
  const refreshSeats = useCallback(async () => {
    if (!selectedDate || !selectedTime || !selectedTheater || !isMountedRef.current) return;
    try {
      const res = await axios.get(`${backendurl}/api/bookedSeats`, {
        params: {
          date: selectedDate,
          timing: selectedTime,
          theaterId: selectedTheater.id,
        }
      });
      const unavailableSeats = res.data.data || [];
      const filteredUnavailable = unavailableSeats.filter(
        (seat: number) => !myLockedSeats.includes(seat)
      );
      if (isMountedRef.current) {
        setBookedSeats(filteredUnavailable);
      }
    } catch (err) {
      console.error("❌ Error refreshing seats:", err);
    }
  }, [selectedDate, selectedTime, selectedTheater]);

  // ---------- UNLOCK SEATS FUNCTION ----------
  const unlockAllSeats = useCallback(async (showToast: boolean = true) => {
    if (hasUnlockedRef.current) return;
    hasUnlockedRef.current = true;

    console.log("🔓 Unlocking all seats...");
    
    cleanupAllIntervals();
    heartbeatActiveRef.current = false;
    isLockingRef.current = false;

    try {
      await axios.post(`${backendurl}/api/unlockSeats`, {
        sessionId: sessionId.current
      }).catch(console.error);
    } catch (err) {
      console.error("❌ Unlock error:", err);
    }

    if (isMountedRef.current) {
      setSelectedSeats([]);
      setMyLockedSeats([]);
      setLockedByOthers([]);
      setLockExpiry(null);
      setIsLockConfirmed(false);
      setTimeLeft(300);

      if (showToast) {
        toast({
          title: "⏰ Seat Reservation Expired",
          description: "Your 5-minute reservation has ended. Please select your seats again.",
          variant: "destructive",
          duration: 5000,
        });
      }

      sessionId.current = uuidv4();
      
      setTimeout(() => {
        refreshSeats();
      }, 1000);
    }
  }, [cleanupAllIntervals, refreshSeats]);

  // ---------- HANDLE LOCK EXPIRED ----------
  const handleLockExpired = useCallback(() => {
    console.log("⏰ Lock expired - Auto-unlocking seats");
    unlockAllSeats(true);
  }, [unlockAllSeats]);

  // -------------------- Cleanup on Page Load --------------------
  useEffect(() => {
    isMountedRef.current = true;
    hasUnlockedRef.current = false;
    
    const cleanupLocks = async () => {
      try {
        await axios.post(`${backendurl}/api/unlockSeats`, {
          sessionId: sessionId.current
        }).catch(() => {});
      } catch (err) {
        console.error("Cleanup error:", err);
      }
    };
    cleanupLocks();
    
    return () => {
      isMountedRef.current = false;
      cleanupAllIntervals();
      axios.post(`${backendurl}/api/unlockSeats`, {
        sessionId: sessionId.current
      }).catch(() => {});
    };
  }, [cleanupAllIntervals]);

  // -------------------- Fetch Movie --------------------
  const fetchMovie = async () => {
    try {
      if (!id) return;
      const response = await axios.get(
        `${backendurl}/movie/getsinglemovie/${id}`,
      );
      if (isMountedRef.current) {
        setMovie(response.data.data);
      }
    } catch (error) {
      console.error("Movie fetch error:", error);
    }
  };

  useEffect(() => {
    fetchMovie();
  }, [id]);

  // -------------------- Fetch Booked Seats --------------------
  useEffect(() => {
    if (!selectedDate || !selectedTime || !selectedTheater) {
      return;
    }

    axios
      .get(`${backendurl}/api/bookedSeats`, {
        params: {
          date: selectedDate,
          timing: selectedTime,
          theaterId: selectedTheater.id,
        },
      })
      .then((res) => {
        if (isMountedRef.current) {
          setBookedSeats(res.data.data || []);
        }
      })
      .catch((err) => {
        console.error("❌ Error fetching booked seats:", err);
      });
  }, [selectedDate, selectedTime, selectedTheater]);

  // -------------------- Auto-refresh Booked Seats --------------------
  useEffect(() => {
    if (!selectedDate || !selectedTime || !selectedTheater) return;

    const fetchSeats = async () => {
      try {
        const res = await axios.get(`${backendurl}/api/bookedSeats`, {
          params: {
            date: selectedDate,
            timing: selectedTime,
            theaterId: selectedTheater.id,
            sessionId: sessionId.current,
          }
        });
        
        const allUnavailable = res.data.data || [];
        const othersLocked = res.data.lockedByOthers || [];
        
        if (isMountedRef.current) {
          setLockedByOthers(othersLocked);
          
          const filteredUnavailable = allUnavailable.filter(
            (seat: number) => !myLockedSeats.includes(seat)
          );
          setBookedSeats(filteredUnavailable);
        }
      } catch (err) {
        console.error("❌ Error fetching booked seats:", err);
      }
    };

    fetchSeats();
    const interval = setInterval(fetchSeats, 5000);

    return () => clearInterval(interval);
  }, [selectedDate, selectedTime, selectedTheater]);

  // -------------------- Seat Locking --------------------
  useEffect(() => {
    if (isLockingRef.current || hasUnlockedRef.current) {
      return;
    }

    const now = Date.now();
    if (now - lastLockAttemptRef.current < 500) {
      return;
    }

    if (selectedSeats.length === 0) {
      return;
    }

    // ✅ FIX: check "already locked same seats" BEFORE resetting lock confirmation
    const seatNumbers = selectedSeats.map(s => s.seat);
    const seatString = [...seatNumbers].sort().join(',');

    if (
      myLockedSeats.length === seatNumbers.length &&
      [...myLockedSeats].sort().join(',') === seatString
    ) {
      return;
    }

    setIsLockConfirmed(false);

    if (selectedDate && selectedTime && selectedTheater) {
      isLockingRef.current = true;
      lastLockAttemptRef.current = now;

      const lockSeats = async () => {
        try {
          await axios.post(`${backendurl}/api/unlockSeats`, {
            sessionId: sessionId.current
          }).catch(() => {});
          
          const response = await axios.post(`${backendurl}/api/lockSeats`, {
            date: selectedDate,
            timing: selectedTime,
            seatNumbers: seatNumbers,
            sessionId: sessionId.current,
            theaterId: selectedTheater.id
          });
          
          if (response.data.success) {
            if (isMountedRef.current) {
              setMyLockedSeats(seatNumbers);
              if (response.data.expiresAt) {
                setLockExpiry(new Date(response.data.expiresAt));
              }
              setIsLockConfirmed(true);
              hasUnlockedRef.current = false;
              console.log("✅ Seats locked successfully");
            }
          } else {
            console.error("❌ Lock failed:", response.data);
            setIsLockConfirmed(false);
          }
        } catch (error: any) {
          console.error("❌ Lock seats error:", error);
          setIsLockConfirmed(false);
          if (error.response?.status === 409) {
            toast({
              title: "Seats Just Got Booked!",
              description: "Someone else booked these seats. Please select different seats.",
              variant: "destructive",
            });
            if (isMountedRef.current) {
              setSelectedSeats([]);
              setMyLockedSeats([]);
            }
            refreshSeats();
          } else {
            toast({
              title: "Error",
              description: error.response?.data?.message || "Failed to lock seats",
              variant: "destructive",
            });
          }
        } finally {
          isLockingRef.current = false;
        }
      };

      const timeoutId = setTimeout(lockSeats, 300);
      return () => {
        clearTimeout(timeoutId);
        isLockingRef.current = false;
      };
    }

    return () => {
      if (selectedSeats.length === 0 && sessionId.current && isMountedRef.current) {
        axios.post(`${backendurl}/api/unlockSeats`, {
          sessionId: sessionId.current
        }).catch(console.error);
        setMyLockedSeats([]);
      }
    };
  }, [
    selectedSeats.length,
    selectedDate, 
    selectedTime, 
    selectedTheater,
    refreshSeats
  ]);

  // -------------------- TIMER - Auto-unlock after 5 minutes --------------------
  useEffect(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    
    if (!lockExpiry || selectedSeats.length === 0 || !isLockConfirmed) {
      return;
    }

    console.log("⏱️ Timer started - will auto-unlock in 5 minutes");

    const tick = () => {
      const now = new Date();
      const expiryTime = new Date(lockExpiry);
      const msLeft = expiryTime.getTime() - now.getTime();
      const secsLeft = Math.max(0, Math.floor(msLeft / 1000));

      setTimeLeft(secsLeft);

      if (secsLeft <= 0) {
        console.log("⏰ Timer reached zero - Auto-unlocking!");
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        handleLockExpired();
      }
    };

    tick();
    timerIntervalRef.current = setInterval(tick, 1000);

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [lockExpiry, selectedSeats.length, isLockConfirmed, handleLockExpired]);

  // -------------------- Lock Renewal (Heartbeat) --------------------
  useEffect(() => {
    if (heartbeatActiveRef.current || hasUnlockedRef.current) {
      return;
    }

    if (renewIntervalRef.current) {
      clearInterval(renewIntervalRef.current);
      renewIntervalRef.current = null;
    }

    if (selectedSeats.length === 0 || !selectedDate || !selectedTime || !isLockConfirmed) {
      heartbeatActiveRef.current = false;
      return;
    }

    heartbeatActiveRef.current = true;

    let renewCount = 0;

    const renewLock = async () => {
      renewCount++;
      console.log(`🔄 Renew attempt #${renewCount}`);

      if (renewCount <= 3) {
        return;
      }

      try {
        const response = await axios.post(`${backendurl}/api/renewLock`, {
          sessionId: sessionId.current
        });

        if (!response.data.success) {
          console.log("❌ Renew failed");
          handleLockExpired();
          return;
        }

        if (response.data.expiresAt) {
          if (isMountedRef.current) {
            setLockExpiry(new Date(response.data.expiresAt));
          }
        }
        
        console.log("🔄 Lock renewed successfully");
        renewCount = 0;
      } catch (error: any) {
        console.error("❌ Renew lock error:", error.response?.status);

        if (error.response?.status === 404 || error.response?.status === 409) {
          handleLockExpired();
        }
      }
    };

    renewIntervalRef.current = setInterval(renewLock, 15000);

    return () => {
      heartbeatActiveRef.current = false;
      if (renewIntervalRef.current) {
        clearInterval(renewIntervalRef.current);
        renewIntervalRef.current = null;
      }
    };
  }, [
    selectedSeats.length,
    selectedDate, 
    selectedTime,
    isLockConfirmed,
    handleLockExpired
  ]);

  // -------------------- Reset on Ticket Type Change --------------------
  useEffect(() => {
    setAdult(0);
    setKids(0);
    setSelectedSeats([]);
    setMyLockedSeats([]);
    setLockedByOthers([]);
    setLockExpiry(null);
    setIsLockConfirmed(false);
    setTimeLeft(300);
    hasUnlockedRef.current = false;
    
    cleanupAllIntervals();
    heartbeatActiveRef.current = false;
    isLockingRef.current = false;
    
    axios.post(`${backendurl}/api/unlockSeats`, {
      sessionId: sessionId.current
    }).catch(console.error);
    
    sessionId.current = uuidv4();
  }, [ticketType, cleanupAllIntervals]);

  // -------------------- Adult / Kids Count Change (FIXED) --------------------
  // When count goes below selected seats, extra seats are released
  // so seats selected can never exceed adult + kids.
  const updateCount = async (type: "adult" | "kids", delta: number) => {
    const newAdult = type === "adult" ? Math.max(adult + delta, 0) : adult;
    const newKids = type === "kids" ? Math.max(kids + delta, 0) : kids;
    const newTotal = newAdult + newKids;

    if (newAdult === adult && newKids === kids) return;

    setAdult(newAdult);
    setKids(newKids);

    if (selectedSeats.length <= newTotal) return;

    // Too many seats selected -> keep first `newTotal`, release the rest
    const remaining = selectedSeats.slice(0, newTotal);
    const remainingNumbers = remaining.map((s) => s.seat);

    setSelectedSeats(remaining);
    setMyLockedSeats(remainingNumbers);

    toast({
      title: "Seats Released",
      description: `${selectedSeats.length - newTotal} seat(s) released because ticket count was reduced.`,
    });

    try {
      // Release all old locks on server
      await axios.post(`${backendurl}/api/unlockSeats`, {
        sessionId: sessionId.current,
      }).catch(() => {});

      if (remainingNumbers.length > 0) {
        // Re-lock only remaining seats
        const response = await axios.post(`${backendurl}/api/lockSeats`, {
          date: selectedDate,
          timing: selectedTime,
          seatNumbers: remainingNumbers,
          sessionId: sessionId.current,
          theaterId: selectedTheater.id,
        });

        if (response.data.success) {
          if (response.data.expiresAt && isMountedRef.current) {
            setLockExpiry(new Date(response.data.expiresAt));
          }
          setIsLockConfirmed(true);
          hasUnlockedRef.current = false;
        } else {
          setSelectedSeats([]);
          setMyLockedSeats([]);
          setIsLockConfirmed(false);
          setLockExpiry(null);
        }
      } else {
        // No seats left
        cleanupAllIntervals();
        heartbeatActiveRef.current = false;
        isLockingRef.current = false;
        setLockExpiry(null);
        setIsLockConfirmed(false);
        setTimeLeft(300);
        hasUnlockedRef.current = false;
        sessionId.current = uuidv4();
      }
    } catch (err) {
      console.error("❌ Error re-locking seats after count change:", err);
      setSelectedSeats([]);
      setMyLockedSeats([]);
      setLockExpiry(null);
      setIsLockConfirmed(false);
    } finally {
      refreshSeats();
    }
  };

  // -------------------- Seat Selection --------------------
  const handleSeatClick = async (seatNumber: number, rowNumber: number) => {
    if (hasUnlockedRef.current) {
      toast({
        title: "Reservation Expired",
        description: "Please select seats again.",
        variant: "destructive",
      });
      return;
    }

    console.log("🪑 Seat clicked:", seatNumber, rowNumber);
    
    const isMyLock = myLockedSeats.includes(seatNumber);
    const isLockedByOthers = lockedByOthers.includes(seatNumber);
    
    if (bookedSeats.includes(seatNumber) && !isMyLock) {
      toast({
        title: "Seat Unavailable",
        description: "This seat is already booked.",
        variant: "destructive",
      });
      return;
    }

    if (isLockedByOthers && !isMyLock) {
      toast({
        title: "Seat Being Selected",
        description: "Someone else is currently selecting this seat.",
        variant: "destructive",
      });
      return;
    }

    const alreadySelected = selectedSeats.some((s) => s.seat === seatNumber);

    if (alreadySelected) {
      console.log("🔓 Deselecting seat:", seatNumber);
      
      const newSelectedSeats = selectedSeats.filter((s) => s.seat !== seatNumber);
      setSelectedSeats(newSelectedSeats);
      setMyLockedSeats(newSelectedSeats.map(s => s.seat));
      
      if (newSelectedSeats.length === 0) {
        setIsLockConfirmed(false);
        setLockExpiry(null);
        setTimeLeft(300);
        hasUnlockedRef.current = false;
        
        cleanupAllIntervals();
        heartbeatActiveRef.current = false;
        isLockingRef.current = false;
        
        await axios.post(`${backendurl}/api/unlockSeats`, {
          sessionId: sessionId.current
        }).catch(console.error);
        
        sessionId.current = uuidv4();
      }
    } else {
      if (selectedSeats.length >= totalSeatsSelected) {
        toast({
          title: "Maximum Seats Selected",
          description: `You can only select ${totalSeatsSelected} seat(s).`,
          variant: "destructive",
        });
        return;
      }
      
      console.log("🔒 Attempting to lock seat:", seatNumber);
      
      const newSelectedSeats = [
        ...selectedSeats,
        { seat: seatNumber, row: rowNumber },
      ];
      
      const seatNumbers = newSelectedSeats.map(s => s.seat);
      console.log("📤 Sending lock request for seats:", seatNumbers);
      
      try {
        const response = await axios.post(`${backendurl}/api/lockSeats`, {
          date: selectedDate,
          timing: selectedTime,
          seatNumbers: seatNumbers,
          sessionId: sessionId.current,
          theaterId: selectedTheater.id
        });
        
        console.log("📥 Lock response:", response.data);
        
        if (response.data.success) {
          setSelectedSeats(newSelectedSeats);
          setMyLockedSeats(seatNumbers);
          
          if (response.data.expiresAt) {
            const expiryDate = new Date(response.data.expiresAt);
            console.log("✅ Setting lock expiry to:", expiryDate.toISOString());
            setLockExpiry(expiryDate);
          }
          
          setIsLockConfirmed(true);
          setTimeLeft(300);
          hasUnlockedRef.current = false;
          
          console.log("✅ Seats locked successfully for 5 minutes");
        } else {
          console.error("❌ Lock failed:", response.data.message);
          toast({
            title: "Error",
            description: response.data.message || "Failed to lock seats",
            variant: "destructive",
          });
        }
      } catch (error: any) {
        console.error("❌ Lock seats error:", error);
        
        if (error.response?.status === 409) {
          toast({
            title: "Seats Just Got Booked!",
            description: "Someone else booked these seats. Please select different seats.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Error",
            description: error.response?.data?.message || "Failed to lock seats",
            variant: "destructive",
          });
        }
        refreshSeats();
      }
    }
  };

  // -------------------- Booking (FIXED - with loading state) --------------------
  const handleBooking = async () => {
    // 🛑 Prevent multiple clicks
    if (isBooking) {
      console.log("⏳ Booking already in progress...");
      return;
    }

    if (hasUnlockedRef.current) {
      toast({
        title: "Reservation Expired",
        description: "Your seat reservation has expired. Please select seats again.",
        variant: "destructive",
      });
      return;
    }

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

    if (!Phone) {
      toast({
        title: "Phone Number Missing",
        description: "Please enter your phone number to proceed.",
        variant: "destructive",
      });
      scrollToRef(phoneRef);
      return;
    }

    if (!name) {
      toast({
        title: "Name Missing",
        description: "Please enter your name to continue.",
        variant: "destructive",
      });
      scrollToRef(nameRef);
      return;
    }

    if (!email) {
      toast({
        title: "Email Missing",
        description: "Please enter your email address.",
        variant: "destructive",
      });
      scrollToRef(emailRef);
      return;
    }

    if (!ticketType) {
      toast({
        title: "Ticket Type Not Selected",
        description: "Please select your ticket type.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedShow) {
      toast({
        title: "Show Not Selected",
        description: "Please select a show to continue.",
        variant: "destructive",
      });
      return;
    }

    if (totalSeatsSelected === 0 || selectedSeats.length !== totalSeatsSelected) {
      toast({
        title: "Seats Not Selected",
        description: `Selected seats (${selectedSeats.length}) must match adult + extras (${totalSeatsSelected}).`,
        variant: "destructive",
      });
      scrollToRef(seatSectionRef);
      return;
    }

    const finalTicketType =
      ticketType.toLowerCase() === "video" ? "video speed" : ticketType;

    // 🟢 Set loading state
    setIsBooking(true);

    try {
      // First, ensure any old locks are cleared
      await axios.post(`${backendurl}/api/unlockSeats`, {
        sessionId: sessionId.current
      }).catch(() => {});

      // Then, create a fresh lock specifically for this booking attempt
      const seatNumbers = selectedSeats.map(s => s.seat);
      const lockResponse = await axios.post(`${backendurl}/api/lockSeats`, {
        date: selectedShow.date,
        timing: selectedShow.time,
        seatNumbers: seatNumbers,
        sessionId: sessionId.current,
        theaterId: selectedTheater.id
      });

      if (!lockResponse.data.success) {
        toast({
          title: "Seats Just Got Booked!",
          description: "Someone else booked these seats. Please select different seats.",
          variant: "destructive",
        });
        setSelectedSeats([]);
        setMyLockedSeats([]);
        refreshSeats();
        setIsBooking(false);
        return;
      }

      // 🟢 Add unique request ID to prevent duplicates
      const requestId = uuidv4();

      const booking: BookingData & any = {
        name,
        email,
        phone: Phone,
        date: selectedShow.date,
        timing: selectedShow.time,
        movieName: movie.title,
        seatNumbers: selectedSeats,
        paymentStatus: "pending",
        adult,
        kids,
        totalSeatsSelected,
        ticketType: finalTicketType,
        seatLayoutSets,
        totalAmount: calculateTotal(),
        movieId: ids,
        theater: selectedTheater.name,
        theaterAddress: selectedTheater.address,
        theaterId: selectedTheater.id,
        sessionId: sessionId.current,
        requestId: requestId, // ✅ Unique request ID
      };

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

        await axios.post(`${backendurl}/api/unlockSeats`, {
          sessionId: sessionId.current
        }).catch(console.error);
        
        cleanupAllIntervals();
        heartbeatActiveRef.current = false;
        isLockingRef.current = false;
        
        setMyLockedSeats([]);
        setLockedByOthers([]);
        setLockExpiry(null);
        setIsLockConfirmed(false);
        hasUnlockedRef.current = false;

        setAdult(0);
        setKids(0);
        setTicketType("");
        setPhone("");
      }
    } catch (err: any) {
      console.error("❌ Booking error:", err);
      
      await axios.post(`${backendurl}/api/unlockSeats`, {
        sessionId: sessionId.current
      }).catch(console.error);
      
      cleanupAllIntervals();
      heartbeatActiveRef.current = false;
      isLockingRef.current = false;
      
      setMyLockedSeats([]);
      setLockedByOthers([]);
      setLockExpiry(null);
      setIsLockConfirmed(false);

      const errorMessage = err.response?.data?.message || "Something went wrong";
      
      if (errorMessage.includes("just booked") || 
          errorMessage.includes("already") || 
          errorMessage.includes("overlap") ||
          err.response?.status === 409) {
        
        setSelectedSeats([]);
        hasUnlockedRef.current = true;
        
        toast({
          title: "Seats No Longer Available",
          description: "Some seats were just booked. Please select different seats.",
          variant: "destructive",
        });
        
        setTimeout(() => {
          refreshSeats();
          hasUnlockedRef.current = false;
        }, 1000);
      } else if (err.response?.status === 400 && errorMessage.includes("already processed")) {
        toast({
          title: "Booking Already Processed",
          description: "Your booking is already being processed. Please wait.",
          variant: "info",
        });
      } else {
        toast({
          title: "Booking Failed",
          description: errorMessage,
          variant: "destructive",
        });
      }
    } finally {
      // 🟢 Always reset loading state
      setIsBooking(false);
    }
  };

  // -------------------- Seat Layout --------------------
  const seatLayoutSets = [
    [19, 19, 21, 21, 21, 21, 21, 21],
    [19, 19, 19, 19, 19, 19, 19, 19, 19],
    [7],
  ];

  const getShowDateString = (show: any) => {
    if (typeof show.date === "string") return show.date;
    if (show.date?.$date) return show.date.$date;
    return "";
  };

  const futureShows = (movie.shows || [])
    .filter((show: Show) => {
      try {
        const dateStr = getShowDateString(show);
        const [hours, minutes] = show.time.includes(":")
          ? show.time.split(":").map(Number)
          : [0, 0];
        const showDateTime = new Date(dateStr);
        showDateTime.setHours(hours, minutes, 0, 0);
        const cutoffTime = new Date(showDateTime.getTime() + 30 * 60 * 1000);
        return cutoffTime >= new Date();
      } catch {
        return false;
      }
    })
    .sort((a: Show, b: Show) => {
      const dateA = new Date(getShowDateString(a));
      const dateB = new Date(getShowDateString(b));
      const [hA, mA] = a.time.split(":").map(Number);
      const [hB, mB] = b.time.split(":").map(Number);
      dateA.setHours(hA, mA, 0, 0);
      dateB.setHours(hB, mB, 0, 0);
      return dateA.getTime() - dateB.getTime();
    });

  const openPaymentDialog = (mode: string) => {
    if (mode === "online") {
      setPaymentDialog({
        title: "Online Payment Selected",
        message:
          "Thank you for selecting online mode. Let's follow up with bank details...",
      });
    } else {
      setPaymentDialog({
        title: "Payment Mode Selected",
        message: `Thank you for selecting ${mode}. Please make this payment within 24 hours.`,
      });
    }
    setPaymentDialogOpen(true);
  };

  const selectedShow = movie.shows?.find((s: any) => {
    const dateStr = getShowDateString(s);
    return dateStr === selectedDate && s.time === selectedTime;
  });

  // -------------------- Ticket Price --------------------
  const getTicketPrice = (type: string) => {
    if (!selectedShow) return { adult: 0, kids: 0 };
    if (type === "online")
      return selectedShow.prices?.online ?? { adult: 0, kids: 0 };
    if (type === "video")
      return selectedShow.prices?.videoSpeed ?? { adult: 0, kids: 0 };

    const collector = selectedShow.collectors?.find(
      (c: any) => c.collectorName === type,
    );
    if (collector) return { adult: collector.adult, kids: collector.kids };

    return { adult: 0, kids: 0 };
  };

  const ticketPrice = getTicketPrice(ticketType);
  const totalSeatsSelected = adult + kids;
  const calculateTotal = () =>
    adult * ticketPrice.adult + kids * ticketPrice.kids;

  // ✅ Seats selected must exactly match adult + kids
  const seatsMatchCount =
    totalSeatsSelected > 0 && selectedSeats.length === totalSeatsSelected;

  const scrollToRef = (ref: React.RefObject<HTMLInputElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    ref.current?.classList.add("ring-2", "ring-[#00c6a7]");
    setTimeout(
      () => ref.current?.classList.remove("ring-2", "ring-[#00c6a7]"),
      2000,
    );
  };

  // -------------------- Close Modal --------------------
  const closeModal = () => {
    setBookingData(null);
    navigate("/");
  };

  const handleOrderSnack = () => {
    if (bookingData) {
      navigate(
        `/booking/${bookingData.bookingId}/${bookingData.email}/ordersnack`,
      );
    }
  };

  // -------------------- Simple Timer Display --------------------
  const SimpleTimerDisplay = () => {
    const remainingSeconds = timeLeft;
    const hasSeats = selectedSeats.length > 0;

    if (!hasSeats || !isLockConfirmed) {
      return null;
    }

    return (
      <div className="absolute top-4 right-4 z-10 bg-white/95 backdrop-blur-sm rounded-xl shadow-2xl border-2 border-blue-300 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-600">⏱️</span>
          <span className="font-mono text-xl font-bold text-blue-600">
            {formatTimeDisplay(remainingSeconds)}
          </span>
          <span className="text-xs text-gray-400">remaining</span>
        </div>
      </div>
    );
  };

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
                  className={`p-2 rounded-full ${selectedTheater.id === theater.id ? "bg-[#00c6a7] text-white" : "bg-gray-100"}`}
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

  // -------------------- UI --------------------
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background py-12">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold text-foreground mb-4">
            Book Your Tickets for{" "}
            <span className="text-[#0078f8] decoration-wavy">
              {movie.title}
            </span>
          </h1>
          <div className="w-32 h-1 bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white mx-auto rounded-full"></div>
          <p className="text-muted-foreground mt-4">
            Select your theater, seats and complete your booking
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left Column: Theater, Booking Form, Payment */}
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
                  phone={Phone}
                  setName={setName}
                  setEmail={setEmail}
                  setPhone={setPhone}
                  nameRef={nameRef}
                  emailRef={emailRef}
                  phoneRef={phoneRef}
                />
                <div>
                  <Label className="flex items-center gap-2 text-lg">
                    <Film className="w-5 h-5 text-[#00c7a9]" />
                    Shows at {selectedTheater.name}
                    <span className="text-sm text-gray-400">
                      (select the show)
                    </span>
                  </Label>

                  <div>
                    {futureShows.map((show, index) => {
                      const isCancelled = (show as any).isCancelled;
                      const dateStr = getShowDateString(show);

                      const [sh, sm] = show.time.includes(":")
                        ? show.time.split(":").map(Number)
                        : [0, 0];
                      const showDateTime = new Date(dateStr);
                      showDateTime.setHours(sh, sm, 0, 0);
                      const now = new Date();
                      const msUntilShow =
                        showDateTime.getTime() - now.getTime();
                      const isLast30 =
                        msUntilShow <= 0 && msUntilShow >= -30 * 60 * 1000;
                      const isStartingSoon =
                        msUntilShow > 0 && msUntilShow <= 30 * 60 * 1000;
                      const showWarning = isLast30 || isStartingSoon;

                      return (
                        <button
                          key={index}
                          disabled={isCancelled}
                          onClick={() => {
                            if (isCancelled) return;
                            if (selectedSeats.length > 0) {
                              unlockAllSeats(false);
                            }
                            setSelectedShowId(index);
                            setSelectedDate(dateStr);
                            setSelectedTime(show.time);
                            sessionId.current = uuidv4();
                            hasUnlockedRef.current = false;
                          }}
                          onMouseEnter={() => setHoveredShowIndex(index)}
                          onMouseLeave={() => setHoveredShowIndex(null)}
                          className={`
                            m-2 px-6 py-3 rounded-lg border transition-all relative
                            ${
                              isCancelled
                                ? "bg-red-100 text-red-700 border-red-400 cursor-not-allowed opacity-70"
                                : selectedShowId === index
                                  ? "bg-[#00c7a9] text-white"
                                  : showWarning
                                    ? "border-orange-400 bg-orange-50 hover:border-orange-500"
                                    : "border-border hover:border-[#00c7a9]"
                            }
                          `}
                          title={
                            isCancelled
                              ? "This show has been cancelled"
                              : showWarning
                                ? "Reservation closing soon!"
                                : ""
                          }
                        >
                          <p className="font-semibold">{show.time}</p>
                          <p className="text-sm">{formatDate(dateStr)}</p>

                          {!isCancelled && hoveredShowIndex === index && showWarning && (
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[11px] px-3 py-1.5 rounded-lg whitespace-nowrap z-10 shadow-lg">
                              {msUntilShow > 0
                                ? `⏳ Closes in ${Math.ceil(msUntilShow / 60000)} min`
                                : `⏳ ${Math.ceil((30 * 60 * 1000 + msUntilShow) / 60000)} min left to book`}
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
                            </div>
                          )}

                          {isCancelled && (
                            <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                              Cancelled
                            </span>
                          )}

                          {!isCancelled && showWarning && (
                            <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold animate-pulse">
                              ⏳ Closing Soon
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 border-border shadow-xl">
              <CardHeader className="bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white">
                <CardTitle className="text-3xl flex items-center gap-3">
                  <CreditCard className="w-8 h-8 tracking-widest" /> Payment
                  Method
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
                    {selectedShow.collectors?.map((c: any) => (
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
                  <div className="space-y-4 border-2 border-border p-4 rounded-lg">
                    <div className="flex justify-between items-center">
                      <Label>Adult, 12 years + (SEK{ticketPrice.adult})</Label>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateCount("adult", -1)}
                          className="px-3 py-1 bg-gray-200 rounded"
                        >
                          -
                        </button>
                        <span>{adult}</span>
                        <button
                          onClick={() => updateCount("adult", 1)}
                          className="px-3 py-1 bg-gray-200 rounded"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <Label>Extras (SEK{ticketPrice.kids})</Label>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateCount("kids", -1)}
                          className="px-3 py-1 bg-gray-200 rounded"
                        >
                          -
                        </button>
                        <span>{kids}</span>
                        <button
                          onClick={() => updateCount("kids", 1)}
                          className="px-3 py-1 bg-gray-200 rounded"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-4">
                      <span className="font-bold">Total Amount:</span>
                      <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#0072ff] to-[#00c6a7]">
                        SEK {calculateTotal()}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      Seats selected: {selectedSeats.length} / {totalSeatsSelected}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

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
              {user ? (
                <Button
                  onClick={handleBooking}
                  className="w-full bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white font-bold text-2xl py-6 rounded-xl mt-4"
                  disabled={!termsAccepted || !seatsMatchCount || hasUnlockedRef.current || isBooking}
                >
                  {isBooking ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </span>
                  ) : hasUnlockedRef.current ? 'Reservation Expired' : `Book Now at ${selectedTheater.name}`}
                </Button>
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
            <Card className="border-2 border-border shadow-2xl relative">
              <SimpleTimerDisplay />

              <CardHeader className="bg-gradient-to-r from-cinema-black to-secondary text-white">
                <CardTitle className="text-2xl text-center sm:text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span>Select Your Seats</span>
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
                  seatLayoutSets={[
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
                  ]}
                  bookedSeats={bookedSeats}
                  selectedSeats={selectedSeats}
                  onSeatClick={handleSeatClick}
                  lockedByOthers={lockedByOthers}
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

              <Button
                onClick={handleBooking}
                className="w-full bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white font-bold text-2xl py-6 rounded-xl mt-4"
                disabled={!termsAccepted || !seatsMatchCount || hasUnlockedRef.current || isBooking}
              >
                {isBooking ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </span>
                ) : hasUnlockedRef.current ? 'Reservation Expired' : `Book Now at ${selectedTheater.name}`}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <BookingQR
        open={showQRModal}
        onClose={() => setShowQRModal(false)}
        bookingData={bookingData}
      />

      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent
          className="
            sm:max-w-md
            p-0
            rounded-2xl
            overflow-hidden
            bg-white
            border border-[#060606]/20
            shadow-2xl
          "
        >
          <div className="flex items-center justify-between bg-[#060606] px-5 py-3">
            <div className="inline-flex items-center gap-2">
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#E54343] px-2 text-[10px] font-extrabold uppercase tracking-wide text-white">
                {paymentDialog.title?.toLowerCase().includes("online")
                  ? "Online"
                  : "Payment"}
              </span>
              <DialogTitle className="text-white text-sm md:text-base font-extrabold tracking-wide">
                {paymentDialog.title}
              </DialogTitle>
            </div>
            <DialogClose asChild>
              <button
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/80 hover:text-white hover:bg-white/10 transition"
                aria-label="Close"
              >
                ×
              </button>
            </DialogClose>
          </div>

          <div className="px-6 py-5">
            <DialogDescription
              className="
                text-[#060606]
                text-[15px]
                md:text-base
                font-semibold
                leading-relaxed
              "
            >
              {paymentDialog.message}
            </DialogDescription>
            {ticketType === "online" && (
              <p className="mt-3 text-[15px] md:text-base font-semibold text-[#060606]">
                we will send bank or Swish payment information soon.
              </p>
            )}
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-700">
                <strong>Theater:</strong> {selectedTheater.name}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                {selectedTheater.address}
              </p>
            </div>
          </div>

          <div className="h-px bg-[#060606]/10" />

          <DialogFooter className="px-6 py-4 flex items-center justify-end gap-2">
            <Button
              onClick={() => setPaymentDialogOpen(false)}
              className="bg-[#060606] text-white hover:bg-black"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

      {bookingData?.bookingId && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="absolute inset-0 bg-black/40"></div>

          <div
            className="relative flex flex-col items-center bg-white p-8 md:p-12 rounded-3xl shadow-2xl border border-gray-200 animate-bounce max-w-sm w-full md:max-w-lg z-50"
            style={{ animationDuration: "60s" }}
          >
            <div className="mb-4 p-3 bg-blue-50 rounded-lg w-full">
              <p className="text-sm font-semibold text-gray-700">
                🎬 {selectedTheater.name}
              </p>
              <p className="text-xs text-gray-600">{selectedTheater.address}</p>
            </div>

            <p className="text-gray-800 font-extrabold mb-6 text-center text-lg md:text-2xl">
              🎉 Booking Successful!
              <br />
              Ready to order some snacks?
            </p>

            <button
              onClick={handleOrderSnack}
              className="bg-gradient-to-r from-[#007bff] via-[#00c6ff] to-[#00e0a8] hover:opacity-90 text-white font-bold px-10 py-4 md:px-14 md:py-5 rounded-full shadow-lg transition-all text-base md:text-lg mb-4"
            >
              🍿 Order Snacks
            </button>

            <button
              onClick={closeModal}
              className="text-gray-600 hover:text-gray-900 font-semibold transition-all text-sm md:text-base"
            >
              Order Later
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookTicket;