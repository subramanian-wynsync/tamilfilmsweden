
"use client";

import { useState, useEffect, useMemo } from "react";
import { X, ArrowLeft, Users, TrendingUp, Clock, BookOpen } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import axios from "axios";
import { backend_url } from "@/config";

/** ------------ types ------------ */
type RevBlock = { paid: number; pending: number; total: number };
type RevenueMovieBlock = {
  collectors: Record<string, RevBlock>;
  totals: { paid: number; pending: number; total: number };
};

type BookingMap = Record<string, { paid: any[]; pending: any[] }>;

/** ------------ component ------------ */
const Revenue = () => {
  const backendurl = backend_url;

  const [movies, setMovies] = useState<any[]>([]);
  const [revenueData, setRevenueData] =
    useState<Record<string, RevenueMovieBlock>>({});
  const [overallCollectors, setOverallCollectors] =
    useState<Record<string, RevBlock>>({});
  const [totalShowsData, setTotalShowsData] =
    useState<Record<string, number>>({});

  // ✅ store bookings for dynamic filter stats
  const [bookingsByMovie, setBookingsByMovie] = useState<BookingMap>({});

  const [modalMovie, setModalMovie] = useState<any>(null);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [selectedCollector, setSelectedCollector] = useState("all");
  const [collectorList, setCollectorList] = useState<string[]>([]);
  
  // ✅ Add toggle state for Current vs All Movies
  const [showOnlyAvailableMovies, setShowOnlyAvailableMovies] = useState(true);

  /** ------------ utils ------------ */
  const formatTime = (timeString: string) => {
    const [hour, minute] = (timeString || "").split(":");
    const date = new Date();
    date.setHours(Number(hour), Number(minute));
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = {
      weekday: "short",
      day: "numeric",
      month: "short",
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const getPosterSrc = (poster: any) =>
    poster instanceof File ? URL.createObjectURL(poster) : poster;

  const toggleFlip = (id: string) =>
    setFlipped((f) => ({ ...f, [id]: !f[id] }));

  const currency = (n: number) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "SEK",
      maximumFractionDigits: 0,
    }).format(n || 0);

  /** ------------ normalize key ------------ */
  const normalizeCollectorKey = (name: string) => {
    const n = (name || "").trim();
    const lower = n.toLowerCase();

    if (!n) return "unknown";
    if (lower === "admin" || lower === "online") return "online";
    if (lower === "videospeed" || lower === "video speed") return "videoSpeed";
    return n;
  };

  /** ------------ collector resolver based on status ------------ */
  const getCollectorFromBooking = (b: any, status: "paid" | "pending") => {
    if (status === "pending") {
      const t = (b.ticketType || "").toLowerCase();
      if (t === "online") return "online";
      if (t === "videospeed" || t === "video speed") return "videoSpeed";
      return normalizeCollectorKey(b.collectorChangedFrom || t || "unknown");
    }

    const p = (b.collectorType || "").trim();
    if (!p) return "unknown";
    return normalizeCollectorKey(p);
  };

  /** ------------ seats extractor (✅ fixed for your schema) ------------ */
  const getSeatsFromBooking = (b: any) => {
    if (typeof b.totalSeatsSelected === "number") return b.totalSeatsSelected;
    if (Array.isArray(b.seatNumbers)) return b.seatNumbers.length;
    if (Array.isArray(b.seatDetails)) return b.seatDetails.length;
    return 0;
  };

  /** ------------ build revenue from bookings ------------ */
  const buildRevenueFromBookings = (pending: any[], paid: any[]) => {
    const collectors: Record<string, RevBlock> = {};

    // PAID -> collectorType
    for (const b of paid) {
      const key = getCollectorFromBooking(b, "paid");
      if (!collectors[key]) collectors[key] = { paid: 0, pending: 0, total: 0 };

      const amt = b.totalAmount || 0;
      collectors[key].paid += amt;
      collectors[key].total += amt;
    }

    // PENDING -> ticketType
    for (const b of pending) {
      const key = getCollectorFromBooking(b, "pending");
      if (!collectors[key]) collectors[key] = { paid: 0, pending: 0, total: 0 };

      const amt = b.totalAmount || 0;
      collectors[key].pending += amt;
      collectors[key].total += amt;
    }

    let totalPaid = 0;
    let totalPending = 0;
    Object.values(collectors).forEach((c) => {
      totalPaid += c.paid;
      totalPending += c.pending;
    });

    return {
      collectors,
      totals: {
        paid: totalPaid,
        pending: totalPending,
        total: totalPaid + totalPending,
      },
    };
  };

  /** ------------ dashboard APIs ------------ */
  const fetchTotalShowsForMovie = async (movieId: string) => {
    try {
      const res = await axios.get(`${backendurl}/dashboard/totalshow`, {
        params: { movieId },
      });
      return res.data?.totalShows || 0;
    } catch {
      return 0;
    }
  };

  /** ------------ fetch available movies from MovieGroup ------------ */
  const fetchAvailableMovies = async () => {
    try {
      const userId = sessionStorage.getItem("id");
      const response = await axios.get(`${backendurl}/movie/get-available-movies`, {
        params: { userId }
      });
      return response.data?.data || [];
    } catch (error) {
      console.error("Error fetching available movies:", error);
      return [];
    }
  };

  /** ------------ fetch all movies ------------ */
  const fetchAllMovies = async () => {
    try {
      const userId = sessionStorage.getItem("id");
      const response = await axios.post(`${backendurl}/movie/getmovie`, { userId });
      const data = response.data?.data || [];
      return data;
    } catch (error) {
      console.error("Error fetching all movies:", error);
      return [];
    }
  };

  /** ------------ fetch collector names ------------ */
  const fetchCollectorNamesForButtons = async () => {
    try {
      const res = await axios.get(`${backendurl}/collectors/getcollectors`);
      const collectorsData = res.data?.collectors || [];

      const names = collectorsData
        .map((c: any) => normalizeCollectorKey(c.name))
        .filter(Boolean) as string[];

      const uniqueNames = Array.from(new Set(names)) as string[];

      const dynamicOthers = uniqueNames.filter((n) => {
        const lower = n.toLowerCase();
        return (
          lower !== "online" &&
          lower !== "admin" &&
          lower !== "videospeed" &&
          lower !== "video speed" &&
          lower !== "unknown"
        );
      }) as string[];

      setCollectorList(dynamicOthers);
      return dynamicOthers;
    } catch {
      setCollectorList([]);
      return [];
    }
  };

  /** ------------ main fetch ------------ */
/** ------------ main fetch ------------ */
const fetchMoviesRevenueAndStats = async () => {
  try {
    let moviesData = [];
    
    if (showOnlyAvailableMovies) {
      moviesData = await fetchAvailableMovies();
    } else {
      moviesData = await fetchAllMovies();
    }
    
    setMovies(moviesData);

    const dynamicCollectorNames = await fetchCollectorNamesForButtons();

    const normalizedRevenue: Record<string, RevenueMovieBlock> = {};
    const overall: Record<string, RevBlock> = {};
    const bookingsMap: BookingMap = {};

    // Helper function to fetch bookings - FIXED
    const fetchBookingsForMovie = async (movieId: string, title: string, status: "paid" | "pending") => {
      try {
        const params: any = { paymentStatus: status };
        
        // 🔥 FIX: Always use the specific movieId, even for current movies
        // The movieId is already the specific movie's ID from the movie object
        if (movieId) {
          params.movieId = movieId;
        } else {
          // Fallback: if no movieId, use the title
          params.movieName = title;
        }

        console.log(`Fetching ${status} bookings for: ${title} (ID: ${movieId})`);
        const res = await axios.get(`${backendurl}/dashboard/pending`, { params });
        const bookings = res.data?.data || [];
        console.log(`Found ${bookings.length} ${status} bookings for ${title}`);
        return bookings;
      } catch (error) {
        console.error(`Error fetching ${status} bookings for ${title} (ID: ${movieId}):`, error);
        return [];
      }
    };

    await Promise.all(
      moviesData.map(async (movie: any) => {
        const title = movie.title;
        const movieId = movie._id;

        // Fetch bookings specifically for this movie
        const [pendingBookings, paidBookings] = await Promise.all([
          fetchBookingsForMovie(movieId, title, "pending"),
          fetchBookingsForMovie(movieId, title, "paid"),
        ]);

        // Store in bookings map
        bookingsMap[title] = {
          paid: paidBookings,
          pending: pendingBookings,
        };

        // Build revenue for this movie
        const block = buildRevenueFromBookings(pendingBookings, paidBookings);
        normalizedRevenue[title] = block;

        // Update overall totals
        Object.entries(block.collectors).forEach(([k, v]) => {
          if (!overall[k]) overall[k] = { paid: 0, pending: 0, total: 0 };
          overall[k].paid += v.paid;
          overall[k].pending += v.pending;
          overall[k].total += v.total;
        });
      })
    );

    // Ensure default collectors exist
    if (!overall.online) overall.online = { paid: 0, pending: 0, total: 0 };
    if (!overall.videoSpeed)
      overall.videoSpeed = { paid: 0, pending: 0, total: 0 };

    dynamicCollectorNames.forEach((n) => {
      if (!overall[n]) overall[n] = { paid: 0, pending: 0, total: 0 };
    });

    setRevenueData(normalizedRevenue);
    setOverallCollectors(overall);
    setBookingsByMovie(bookingsMap);

    // Fetch total shows for each movie
    const showsMap: Record<string, number> = {};
    await Promise.all(
      moviesData.map(async (movie: any) => {
        showsMap[movie.title] = await fetchTotalShowsForMovie(movie._id);
      })
    );
    setTotalShowsData(showsMap);
    
    console.log('Revenue Data:', normalizedRevenue);
  } catch (err) {
    console.error("Error fetching movies/revenue/stats:", err);
  }
};

  useEffect(() => {
    fetchMoviesRevenueAndStats();
  }, [showOnlyAvailableMovies]);

  /** ------------ revenue helpers + filter ------------ */
  const getRevenueByCollector = (movieTitle: string) => {
    const movieBlock = revenueData[movieTitle];
    const collectors = movieBlock?.collectors || {};

    if (selectedCollector === "all") return collectors;

    return {
      [selectedCollector]: collectors[selectedCollector] || {
        paid: 0,
        pending: 0,
        total: 0,
      },
    };
  };

  // ✅ always dynamic totals based on selectedCollector
  const calculateTotals = (movieTitle: string) => {
    const collectors = getRevenueByCollector(movieTitle);

    let totalPaid = 0;
    let totalPending = 0;

    Object.values(collectors).forEach((r: any) => {
      totalPaid += r.paid || 0;
      totalPending += r.pending || 0;
    });

    return { totalPaid, totalPending, total: totalPaid + totalPending };
  };

  /** ------------ dynamic stats by filter ------------ */
  const getFilteredStats = (movieTitle: string) => {
    const buckets = bookingsByMovie[movieTitle] || { paid: [], pending: [] };

    const matchCollector = (b: any, status: "paid" | "pending") => {
      const key = getCollectorFromBooking(b, status);
      if (selectedCollector === "all") return true;
      return key === selectedCollector;
    };

    const paidFiltered = buckets.paid.filter((b) =>
      matchCollector(b, "paid")
    );
    const pendingFiltered = buckets.pending.filter((b) =>
      matchCollector(b, "pending")
    );

    const totalBookings = paidFiltered.length + pendingFiltered.length;
    const totalSeats =
      paidFiltered.reduce((s, b) => s + getSeatsFromBooking(b), 0) +
      pendingFiltered.reduce((s, b) => s + getSeatsFromBooking(b), 0);

    const totalPaidAmount = paidFiltered.reduce(
      (s, b) => s + (b.totalAmount || 0),
      0
    );
    const totalPendingAmount = pendingFiltered.reduce(
      (s, b) => s + (b.totalAmount || 0),
      0
    );

    return {
      totalBookings,
      totalSeats,
      totalPaidAmount,
      totalPendingAmount,
    };
  };

  const RatioBar = ({ paid = 0, pending = 0 }: any) => {
    const total = Math.max(paid + pending, 1);
    const paidPct = Math.round((paid / total) * 100);

    return (
      <div className="w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100">
        <div className="h-2 bg-emerald-500" style={{ width: `${paidPct}%` }} />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background p-8">
      {/* Header with Toggle */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl font-bold">Revenue Dashboard</h2>
        
        {/* Toggle for Current vs All Movies */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium ${showOnlyAvailableMovies ? 'text-blue-700' : 'text-gray-700'}`}>
              {showOnlyAvailableMovies ? 'Current Movies' : 'All Movies'}
            </span>
            <button
              onClick={() => setShowOnlyAvailableMovies(!showOnlyAvailableMovies)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                showOnlyAvailableMovies ? 'bg-blue-600' : 'bg-gray-300'
              }`}
              aria-label={showOnlyAvailableMovies ? 'Switch to All Movies' : 'Switch to Current Movies'}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showOnlyAvailableMovies ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-xs px-2 py-1 rounded ${
              showOnlyAvailableMovies 
                ? 'bg-blue-100 text-blue-800 border border-blue-200' 
                : 'bg-gray-100 text-gray-800 border border-gray-200'
            }`}>
              {showOnlyAvailableMovies ? 'Current Only' : 'All Movies'}
            </span>
          </div>
        </div>
      </div>

      {/* Collector Filter (Top Global Buttons) */}
      <div className="mb-8">
        <div className="flex flex-wrap gap-2">
          <button
            className={`rounded-full px-4 py-2 font-medium transition-colors ${
              selectedCollector === "all"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
            onClick={() => setSelectedCollector("all")}
          >
            All 
          </button>

          <button
            className={`rounded-full px-4 py-2 font-medium transition-colors ${
              selectedCollector === "online"
                ? "bg-green-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
            onClick={() => setSelectedCollector("online")}
          >
            Online
          </button>

          <button
            className={`rounded-full px-4 py-2 font-medium transition-colors ${
              selectedCollector === "videoSpeed"
                ? "bg-purple-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
            onClick={() => setSelectedCollector("videoSpeed")}
          >
            Video Speed
          </button>

          {collectorList.map((c) => (
            <button
              key={c}
              className={`rounded-full px-4 py-2 font-medium transition-colors ${
                selectedCollector === c
                  ? "bg-amber-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
              onClick={() => setSelectedCollector(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Movie Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {movies.length > 0 ? (
          [...movies].reverse().map((movie: any) => {
            const collectors = getRevenueByCollector(movie.title);
            const { totalPaid, totalPending, total } =
              calculateTotals(movie.title);

            const stats = getFilteredStats(movie.title);
            const showsCount = totalShowsData[movie.title] || 0;
            const isFlipped = !!flipped[movie._id];

            return (
              <div key={movie._id} className="[perspective:1000px]">
                <div
                  className={`relative h-full min-h-[380px] w-full transition-transform duration-500 [transform-style:preserve-3d] ${
                    isFlipped ? "[transform:rotateY(180deg)]" : ""
                  }`}
                >
                  {/* FRONT */}
                  <Card
                    className="absolute inset-0 [backface-visibility:hidden] overflow-hidden cursor-pointer"
                    onClick={() => toggleFlip(movie._id)}
                  >
                    <img
                      src={getPosterSrc(movie.posters?.[0] || "/placeholder.png")}
                      alt={movie.title}
                      className="h-64 w-full object-cover"
                    />
                    <CardContent className="flex flex-col gap-2 p-4">
                      <span className="text-lg font-extrabold leading-tight">
                        {movie.title}
                      </span>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">Tap to view revenue</span>
                        <span className="text-xs font-semibold text-blue-600">
                          {selectedCollector === "all"
                            ? "All Collectors"
                            : selectedCollector}
                        </span>
                      </div>

                      <div className="mt-2 text-sm flex justify-between">
                        <span>Total Revenue</span>
                        <span className="font-bold">{currency(total)}</span>
                      </div>

                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-700">
                        <div className="rounded-md bg-slate-50 p-2">
                          Bookings: <b>{stats.totalBookings || 0}</b>
                        </div>
                        <div className="rounded-md bg-slate-50 p-2">
                          Seats: <b>{stats.totalSeats || 0}</b>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* BACK */}
                  <Card className="absolute inset-0 rotate-y-180 [transform:rotateY(180deg)] [backface-visibility:hidden] overflow-hidden">
                    <CardContent className="flex h-full flex-col p-5">
                      <button
                        type="button"
                        onClick={() => toggleFlip(movie._id)}
                        className="mb-4 flex w-fit items-center gap-2 rounded-full border border-slate-300 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <ArrowLeft size={16} />
                        Back to Movie
                      </button>

                      {/* STATS (filtered!) */}
                      <div className="mb-4 grid grid-cols-2 gap-2 text-sm">
                        <div className="rounded-lg border bg-slate-50 p-3 flex gap-2 items-center">
                          <BookOpen className="h-4 w-4 text-blue-600" />
                          <div>
                            <div className="text-xs text-slate-500">Bookings</div>
                            <div className="font-bold">{stats.totalBookings || 0}</div>
                          </div>
                        </div>
                        <div className="rounded-lg border bg-slate-50 p-3 flex gap-2 items-center">
                          <Users className="h-4 w-4 text-indigo-600" />
                          <div>
                            <div className="text-xs text-slate-500">Seats</div>
                            <div className="font-bold">{stats.totalSeats || 0}</div>
                          </div>
                        </div>
                        <div className="rounded-lg border bg-slate-50 p-3 flex gap-2 items-center">
                          <TrendingUp className="h-4 w-4 text-green-600" />
                          <div>
                            <div className="text-xs text-slate-500">Paid</div>
                            <div className="font-bold">{currency(stats.totalPaidAmount || 0)}</div>
                          </div>
                        </div>
                        <div className="rounded-lg border bg-slate-50 p-3 flex gap-2 items-center">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <div>
                            <div className="text-xs text-slate-500">Pending</div>
                            <div className="font-bold">{currency(stats.totalPendingAmount || 0)}</div>
                          </div>
                        </div>
                        <div className="rounded-lg border bg-slate-50 p-3 col-span-2 flex gap-2 items-center">
                          <Clock className="h-4 w-4 text-purple-600" />
                          <div>
                            <div className="text-xs text-slate-500">Total Shows</div>
                            <div className="font-bold">{showsCount}</div>
                          </div>
                        </div>
                      </div>

                      {/* Backside Collector Filter (global) */}
                      <div className="mb-4">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Filter Collector
                        </label>

                        <select
                          value={selectedCollector}
                          onChange={(e) => setSelectedCollector(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="all">All Collectors</option>
                          <option value="online">Online</option>
                          <option value="videoSpeed">Video Speed</option>
                          {collectorList.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* REVENUE DETAILS */}
                      <div className="flex-1">
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Revenue Details
                        </div>
                        <div className="mb-4 text-xl font-extrabold leading-tight">
                          {movie.title}
                        </div>

                        <div className="mb-6 space-y-4">
                          {Object.entries(collectors).map(
                            ([collector, revenue]: any) => {
                              if (
                                (revenue.paid || 0) === 0 &&
                                (revenue.pending || 0) === 0
                              )
                                return null;

                              return (
                                <div key={collector} className="rounded-lg border p-3">
                                  <div className="mb-2 flex items-center justify-between">
                                    <span className="font-semibold capitalize">
                                      {collector === "videoSpeed"
                                        ? "Video Speed"
                                        : collector}
                                    </span>
                                    <span className="text-sm font-bold">
                                      {currency(revenue.total)}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div className="rounded-lg bg-emerald-50 p-2 text-emerald-800">
                                      <div className="text-xs">Paid</div>
                                      <div className="font-bold">
                                        {currency(revenue.paid)}
                                      </div>
                                    </div>
                                    <div className="rounded-lg bg-amber-50 p-2 text-amber-800">
                                      <div className="text-xs">Pending</div>
                                      <div className="font-bold">
                                        {currency(revenue.pending)}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="mt-2">
                                    <RatioBar
                                      paid={revenue.paid || 0}
                                      pending={revenue.pending || 0}
                                    />
                                  </div>
                                </div>
                              );
                            }
                          )}
                        </div>

                        {/* Totals */}
                        <div className="rounded-xl border bg-slate-50 p-4">
                          <div className="text-sm font-semibold mb-2">
                            Total Summary
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-lg bg-emerald-100 p-3 text-emerald-900">
                              <div className="text-xs font-semibold uppercase">
                                Total Paid
                              </div>
                              <div className="text-lg font-bold">
                                {currency(totalPaid)}
                              </div>
                            </div>
                            <div className="rounded-lg bg-amber-100 p-3 text-amber-900">
                              <div className="text-xs font-semibold uppercase">
                                Total Pending
                              </div>
                              <div className="text-lg font-bold">
                                {currency(totalPending)}
                              </div>
                            </div>
                          </div>
                          <div className="mt-3 text-sm flex justify-between">
                            <span>Total Revenue</span>
                            <span className="font-bold">{currency(total)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Details Button */}
                      <div className="mt-6 border-t pt-4">
                        <button
                          type="button"
                          onClick={() => setModalMovie(movie)}
                          className="w-full rounded-full bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
                        >
                          View Full Movie Details
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full mt-10 text-center">
            <p className="text-gray-500 mb-2">
              {showOnlyAvailableMovies 
                ? "No current movies available" 
                : "No movies available"}
            </p>
            <p className="text-sm text-gray-400">
              {showOnlyAvailableMovies 
                ? "Toggle to 'All Movies' to see archived movies" 
                : ""}
            </p>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalMovie && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="relative max-h-[90vh] w-3/4 max-w-xl overflow-auto rounded-lg bg-white p-6 shadow-lg">
            <button
              className="absolute right-3 top-3 hover:text-red-500"
              onClick={() => setModalMovie(null)}
            >
              <X />
            </button>

            <h2 className="mb-4 text-2xl font-bold">{modalMovie.title}</h2>
            <p className="mb-2">
              <strong>Cast:</strong>{" "}
              {Object.values(modalMovie.cast || {})
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="mb-2">
              <strong>Crew:</strong>{" "}
              {Object.values(modalMovie.crew || {})
                .filter(Boolean)
                .join(", ")}
            </p>

            <p className="mb-2 font-semibold">Shows:</p>
            <ul className="list-disc space-y-1 pl-5">
              {(modalMovie.shows || []).map((show: any, idx: number) => (
                <li key={idx}>
                  {formatDate(show.date)} - {formatTime(show.time)} —{" "}
                  <span className="text-sm text-gray-700">
                    Online: {show.prices?.online?.adult}/
                    {show.prices?.online?.kids}, VideoSpeed:{" "}
                    {show.prices?.videoSpeed?.adult}/
                    {show.prices?.videoSpeed?.kids}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default Revenue;