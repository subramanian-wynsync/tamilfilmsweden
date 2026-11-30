"use client";
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import Badge from "@/components/components/Badge";
import Rating from "@/components/components/Rating";
import ShowtimesList from "@/components/components/ShowtimesList";
import moviePosterFallback from "@/assets/movie-poster-1.jpg";
import {
  Sparkles,
  Ticket,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
} from "lucide-react";
import heroImage from "@/assets/hero-bg.jpg";
import { backend_url } from "@/config";
import AdvertisementCarousel from "./AdvertisementCarouse";

interface Movie {
  _id: string;
  title: string;
  genre?: string;
  cast: { actor: string; actress: string };
  posters: string[];
  rating?: number;
  status: "Now Showing" | "Coming Soon";
  releaseDate?: string;
  createdAt: string;
  movieType: string;
}

const backendurl = backend_url;

// 🎬 Movie Card Component with Auto-Sliding Carousel
const MovieCard = ({ movie, index }: { movie: Movie; index: number }) => {
  const navigate = useNavigate();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const slideInterval = useRef<NodeJS.Timeout | null>(null);

  // Start auto-slide when component mounts
  useEffect(() => {
    if (movie.posters && movie.posters.length > 1) {
      startAutoSlide();
    }

    return () => {
      if (slideInterval.current) {
        clearInterval(slideInterval.current);
      }
    };
  }, [movie.posters]);

  // Start auto-slide interval
  const startAutoSlide = () => {
    if (slideInterval.current) {
      clearInterval(slideInterval.current);
    }

    slideInterval.current = setInterval(() => {
      if (!isHovered && movie.posters.length > 1) {
        setCurrentImageIndex((prev) => (prev + 1) % movie.posters.length);
      }
    }, 2000); // Change image every 2 seconds
  };

  // Handle hover to pause auto-slide
  const handleMouseEnter = () => {
    setIsHovered(true);
    if (slideInterval.current) {
      clearInterval(slideInterval.current);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    startAutoSlide();
  };

  // Manual navigation
  const goToNext = () => {
    if (movie.posters.length > 1) {
      setCurrentImageIndex((prev) => (prev + 1) % movie.posters.length);
      startAutoSlide(); // Restart timer after manual navigation
    }
  };

  const goToPrev = () => {
    if (movie.posters.length > 1) {
      setCurrentImageIndex(
        (prev) => (prev - 1 + movie.posters.length) % movie.posters.length
      );
      startAutoSlide(); // Restart timer after manual navigation
    }
  };

  // Navigate to a specific image
  const goToImage = (index: number) => {
    setCurrentImageIndex(index);
    startAutoSlide(); // Restart timer after manual navigation
  };

  // Format release date for Coming Soon movies
  const formatReleaseDate = (dateString?: string) => {
    if (!dateString) return "Coming Soon";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // New badge for newest movie
  const isNew = index === 0; // First movie in the list is newest

  return (
    <div
      onClick={() => navigate(`/movie/${movie.title}/${movie._id}`)}
      className="group rounded-xl bg-white hover:shadow-[0_0_25px_rgba(0,0,0,0.3)] hover:-translate-y-1 transition-all duration-500 overflow-hidden cursor-pointer relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* New Movie Ribbon */}
   {/* New Movie Ribbon */}
{isNew && (
  <div className="absolute top-2 right-2 z-20">
    <div className="bg-gradient-to-r from-red-500 to-pink-500 text-white font-bold rounded-full shadow-lg animate-pulse text-[9px] px-2 py-0.5">
      NEW
    </div>
  </div>
)}

      {/* Image Carousel Container */}
      <div className="relative aspect-[3/4] sm:aspect-[2/3] overflow-hidden">
        {/* Current Image */}
        <img
          src={movie.posters[currentImageIndex] || moviePosterFallback}
          alt={`${movie.title} - Poster ${currentImageIndex + 1}`}
          className="w-full h-full object-cover transition-opacity duration-500"
        />

        {/* Navigation Arrows (visible on hover) */}
        {movie.posters.length > 1 && isHovered && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                goToPrev();
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-1.5 rounded-full z-10 transition-all"
              aria-label="Previous image"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                goToNext();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-1.5 rounded-full z-10 transition-all"
              aria-label="Next image"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Image Indicators/Dots */}
        {movie.posters.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {movie.posters.map((_, index) => (
              <button
                key={index}
                onClick={(e) => {
                  e.stopPropagation();
                  goToImage(index);
                }}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentImageIndex
                    ? "bg-white scale-125"
                    : "bg-white/50 hover:bg-white/80"
                }`}
                aria-label={`Go to image ${index + 1}`}
              />
            ))}
          </div>
        )}

        {/* Status Badge */}
    {/* Status Badge */}
<div className="absolute top-2 left-2 z-20">
  {movie.status === "Now Showing" ? (
    (() => {
      const hasFutureShows = (movie as any).shows?.some((show: any) => {
        if (show.isCancelled) return false; // ✅ skip cancelled
        try {
          const dateStr = typeof show.date === "string" ? show.date : show.date?.$date || "";
          const [h, m] = show.time?.split(":").map(Number) || [0, 0];
          const showDT = new Date(dateStr);
          showDT.setHours(h, m, 0, 0);
          // ✅ 30 min grace: show is bookable until 30 min after start
          return new Date(showDT.getTime() + 30 * 60 * 1000) >= new Date();
        } catch { return false; }
      });
     return hasFutureShows ? (
<div className="bg-green-500 text-white font-bold rounded-full shadow-md animate-pulse text-[9px] sm:text-xs px-2 sm:px-3 py-0.5 sm:py-1">
  🎬 Now Showing
</div>
) : (
      <div className="bg-gray-500 text-white font-bold rounded-full shadow-md text-[9px] sm:text-xs px-2 sm:px-3 py-0.5 sm:py-1">
  🎬 Screening Ended
</div>
      );
    })()
  ) : (
    <Badge status={movie.status} />
  )}
</div>

        {/* Image Counter */}
        {movie.posters.length > 1 && (
          <div className="absolute top-4 right-12 bg-black/70 text-white text-xs px-2 py-1 rounded-full">
            {currentImageIndex + 1}/{movie.posters.length}
          </div>
        )}

        {/* Coming Soon Overlay */}
        {movie.status === "Coming Soon" && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <div className="text-center text-white p-4">
              <Calendar className="w-12 h-12 mx-auto mb-2 opacity-80" />
              <p className="text-lg font-bold">Coming Soon</p>
              {movie.releaseDate && (
                <p className="text-sm mt-1">
                  {formatReleaseDate(movie.releaseDate)}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Movie Details */}
      <div className="p-5 space-y-4">
        <div>
          <h3 className="text-xl font-bold text-black mb-1 line-clamp-1">
            {movie.title}
          </h3>
          <p className="text-sm text-gray-400 mb-1">
            {movie.movieType || "Drama / Action"}
          </p>
          <p className="text-xs text-gray-500 line-clamp-1">
            Cast: {movie.cast.actor} & {movie.cast.actress}
          </p>

          {/* Public showtimes — no login required */}
          {movie.status === "Now Showing" && (
            <ShowtimesList shows={(movie as any).shows} compact max={6} />
          )}

          {/* Release Date for Coming Soon
          {movie.status === "Coming Soon" && movie.releaseDate && (
            <div className="flex items-center gap-1 mt-2 text-xs text-blue-600">
              <Calendar size={12} />
              <span>Releasing {formatReleaseDate(movie.releaseDate)}</span>
            </div>
          )} */}
        </div>

        <div className="h-px bg-gray-700"></div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex justify-center sm:justify-start">
            <Rating score={movie.rating || 4.5} />
          </div>

         {(() => {
  const hasFutureShows = movie.status === "Now Showing" &&
    (movie as any).shows?.some((show: any) => {
      if (show.isCancelled) return false; // ✅ skip cancelled
      try {
        const dateStr = typeof show.date === "string" ? show.date : show.date?.$date || "";
        const [h, m] = show.time?.split(":").map(Number) || [0, 0];
        const showDT = new Date(dateStr);
        showDT.setHours(h, m, 0, 0);
        // ✅ 30 min grace after show start
        return new Date(showDT.getTime() + 30 * 60 * 1000) >= new Date();
      } catch { return false; }
    });

  const isComingSoon = movie.status === "Coming Soon";
  const isEnded = movie.status === "Now Showing" && !hasFutureShows;

  return (
    <Button
      size="sm"
     className={`rounded-full w-full text-white font-semibold text-sm py-2 sm:py-3 ${
  isComingSoon
    ? "bg-gradient-to-r from-purple-500 to-pink-500 cursor-not-allowed opacity-80"
    : isEnded
      ? "bg-gray-400 cursor-not-allowed opacity-80"
      : "bg-gradient-to-r from-[#0072ff] to-[#00c6a7]"
}`}
      onClick={(e) => {
        e.stopPropagation();
        if (hasFutureShows) {
          navigate(`/movie/${movie.title}/${movie._id}`);
        } else if (isComingSoon) {
          alert(`"${movie.title}" is coming soon! Check back on ${formatReleaseDate(movie.releaseDate)}`);
        }
      }}
      disabled={isComingSoon || isEnded}
    >
{isComingSoon ? "Coming Soon" : isEnded ? "Ended" : "Book Now"}
    </Button>
  );
})()}
        </div>
      </div>
    </div>
  );
};

// 🌟 Hero Section
const Hero = () => {
  return (
    <section className="relative min-h-[600px] md:min-h-[700px] flex items-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        <img
          src={heroImage}
          alt="Cinema theater interior"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-black/90 opacity-95"></div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8 animate-fade-in">
          <Sparkles className="w-4 h-4 text-primary-foreground" />
          <span className="text-sm font-medium text-primary-foreground">
            Tamil Cinema Magic Awaits
          </span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold mb-6 animate-fade-in">
          <span className="text-primary-foreground">Experience </span>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0072ff] to-[#00c6a7]">
            Cinematic Moments
          </span>
        </h1>

        <p className="max-w-2xl mx-auto text-lg md:text-xl text-gray-400 mb-10 leading-relaxed animate-fade-in">
          Book your favorite Tamil films with instant QR code tickets, pre-order
          delicious snacks, and enjoy a seamless cinema experience in Sweden.
        </p>

        <Button
          className="gap-3 px-10 text-md py-8 rounded-full font-semibold shadow-2xl animate-fade-in bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white"
          onClick={() => {
            const section = document.getElementById("now-showing");
            if (section) section.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <Ticket className="w-5 h-5" />
          Browse Movies Now
        </Button>
      </div>
    </section>
  );
};

// 🎞️ Main Page Component
const MainMoviePage = () => {
  const [snacks, setSnacks] = useState([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [activeTab, setActiveTab] = useState<
    "all" | "now-showing" | "coming-soon"
  >("all");

  useEffect(() => {
    const fetchSnacks = async () => {
      try {
        const res = await axios.get(`${backendurl}/snacks/getsnack`);
        if (res.data.success) {
          setSnacks(res.data.snacks);
        }
      } catch (err) {
        console.error("Error fetching snacks:", err);
      }
    };
    fetchSnacks();
  }, []);

  const fetchCurrentMovies = async () => {
    try {
      const res = await axios.get(`${backendurl}/movie/currentMovie`);
      if (res.data.success && res.data.data.length > 0) {
        // Sort by creation date (newest first) and add status if not present
        const sortedMovies = res.data.data
          .map((movie: any, index: number) => ({
            ...movie,
            status: movie.status || "Now Showing", // Default to "Now Showing"
            createdAt: movie.createdAt || new Date().toISOString(), // Add createdAt if missing
          }))
          .sort((a: any, b: any) => {
            // Sort by createdAt descending (newest first)
            return (
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });

        setMovies(sortedMovies);
        console.log("Fetched movies:", sortedMovies);
      } else {
        setMovies([]);
      }
    } catch (err) {
      console.error("Failed to fetch movies:", err);
      setMovies([]);
    }
  };

  useEffect(() => {
    fetchCurrentMovies();
  }, []);

  // Filter movies based on active tab
  const filteredMovies = movies.filter((movie) => {
    if (activeTab === "now-showing") return movie.status === "Now Showing";
    if (activeTab === "coming-soon") return movie.status === "Coming Soon";
    return true; // "all" tab shows all movies
  });

  return (
    <div className="min-h-screen bg-black">
      {/* Hero Section */}
      <Hero />

      {/* Now Showing Section */}
      <section id="now-showing" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Featured{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0072ff] to-[#00c6a7]">
                Tamil Blockbusters
              </span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Discover the latest and greatest Tamil films showing in Swedish
              theaters
            </p>

            {/* Tabs for filtering */}
            <div className="flex justify-center mt-8">
              <div className="inline-flex rounded-lg border border-gray-300 p-1">
                <button
                  onClick={() => setActiveTab("all")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "all"
                      ? "bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  All Movies
                </button>
                <button
                  onClick={() => setActiveTab("now-showing")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "now-showing"
                      ? "bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Now Showing
                </button>
                <button
                  onClick={() => setActiveTab("coming-soon")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "coming-soon"
                      ? "bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Coming Soon
                </button>
              </div>
            </div>
          </div>

          {/* Movie Count Info */}
          <div className="mb-6 text-center">
            <p className="text-gray-600">
              Showing {filteredMovies.length}{" "}
              {filteredMovies.length === 1 ? "movie" : "movies"}
              {activeTab !== "all" &&
                ` (${
                  activeTab === "now-showing" ? "Now Showing" : "Coming Soon"
                })`}
            </p>
          </div>

          {/* <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-10"> */}
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-10">
            {filteredMovies.length > 0 ? (
              filteredMovies.map((movie, index) => (
                <MovieCard key={movie._id} movie={movie} index={index} />
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <p className="text-gray-400 text-lg mb-4">
                  {activeTab === "now-showing"
                    ? "No movies are currently showing."
                    : activeTab === "coming-soon"
                    ? "No upcoming movies announced yet."
                    : "No movies available."}
                </p>
                <Button
                  onClick={() => setActiveTab("all")}
                  className="bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white"
                >
                  View All Movies
                </Button>
              </div>
            )}
          </div>

          {/* Movie Status Legend */}
          <div className="mt-12 pt-8 border-t border-gray-200">
            <div className="flex flex-wrap justify-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span className="text-sm text-gray-600">
                  Now Showing - Available for booking
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                <span className="text-sm text-gray-600">
                  Coming Soon - Releasing shortly
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
                <span className="text-sm text-gray-600">
                  New - Recently added
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Snacks Section */}
      <section className="py-20 bg-[#bbbec3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Delicious Snacks
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Pre-order your favorite cinema treats and have them ready when you
              arrive
            </p>
          </div>

          {/* <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"> */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-8">
            {snacks.map((snack: any) => (
              <div
                key={snack._id || snack.id}
                className="group bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden cursor-pointer border border-transparent hover:border-blue-400"
              >
                <div className="aspect-square overflow-hidden">
                  <img
                    src={snack.img}
                    alt={`${snack.name} snack`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <div className="p-4 text-center bg-white">
                  <h4 className="font-bold text-lg text-black">{snack.name}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <AdvertisementCarousel />
      </section>
    </div>
  );
};

export default MainMoviePage;
