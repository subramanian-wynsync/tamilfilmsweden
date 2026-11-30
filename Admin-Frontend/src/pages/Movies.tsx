"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { AddMovieForm } from "@/components/addMovie/AddMovieForm";
import SeatBlocker from "@/components/SeatBlocker";
import { backend_url } from "@/config";
import { useNavigate } from "react-router-dom";

interface Show {
  date: string;
  time: string;
  isCancelled?: boolean;
}

interface Movie {
  _id: string;
  title: string;
  cast: { actor: string; actress: string };
  posters: string[];
  shows: Show[];
}

const Movies = () => {
  const navigate = useNavigate();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editMovie, setEditMovie] = useState<Movie | null>(null);

  const [showConfirm, setShowConfirm] = useState(false);
  const [deleteMovieId, setDeleteMovieId] = useState<string | null>(null);

  const [showSeatBlocker, setShowSeatBlocker] = useState(false);

  const [groupId, setGroupId] = useState<string | null>(null);

  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [cancelMovieId, setCancelMovieId] = useState<string | null>(null);
  const [cancelShowIndex, setCancelShowIndex] = useState<number | null>(null);

  const [deletedMovies, setDeletedMovies] = useState<Movie[]>([]);
  const [role, setRole] = useState<string | null>(null);
  
  // State for active poster index for each movie
  const [activePosters, setActivePosters] = useState<{[key: string]: number}>({});
  // State for pause status
  const [pausedMovies, setPausedMovies] = useState<{[key: string]: boolean}>({});
  
  // Refs for cleanup
  const timersRef = useRef<{[key: string]: NodeJS.Timeout}>({});

  const fetchCurrentMovies = async () => {
    try {
      const userId = sessionStorage.getItem("id");
      if (!userId) return;

      const res = await axios.post(`${backend_url}/movie/currentMovie`, { userId });
      if (res.data?.data) {
        setMovies(res.data.data);
        setDeletedMovies(res.data.deletedMovies || []);
        setRole(res.data.role || null);
        setGroupId(res.data.groupId || null);
        
        // Initialize active posters state
        const initialPosters: {[key: string]: number} = {};
        const initialPaused: {[key: string]: boolean} = {};
        res.data.data.forEach((movie: Movie) => {
          initialPosters[movie._id] = 0;
          initialPaused[movie._id] = false;
        });
        setActivePosters(initialPosters);
        setPausedMovies(initialPaused);
      }
    } catch (err) {
      console.error("❌ Failed to fetch movies:", err);
    }
  };

  // Start auto-scroll for a movie
  const startAutoScroll = useCallback((movieId: string, totalPosters: number) => {
    // Clear existing timer if any
    if (timersRef.current[movieId]) {
      clearInterval(timersRef.current[movieId]);
    }
    
    // Don't auto-scroll if only 1 poster or paused
    if (totalPosters <= 1 || pausedMovies[movieId]) return;
    
    const timer = setInterval(() => {
      setActivePosters(prev => ({
        ...prev,
        [movieId]: (prev[movieId] + 1) % totalPosters
      }));
    }, 3000); // Change poster every 3 seconds
    
    timersRef.current[movieId] = timer;
  }, [pausedMovies]);

  // Stop auto-scroll for a movie
  const stopAutoScroll = useCallback((movieId: string) => {
    if (timersRef.current[movieId]) {
      clearInterval(timersRef.current[movieId]);
      delete timersRef.current[movieId];
    }
  }, []);

  // Toggle pause/play for a movie
  const togglePause = useCallback((movieId: string, totalPosters: number) => {
    setPausedMovies(prev => {
      const newPaused = !prev[movieId];
      
      if (newPaused) {
        // Pause - stop timer
        stopAutoScroll(movieId);
      } else {
        // Play - start timer
        startAutoScroll(movieId, totalPosters);
      }
      
      return { ...prev, [movieId]: newPaused };
    });
  }, [startAutoScroll, stopAutoScroll]);

  // Handle next poster
  const nextPoster = useCallback((movieId: string, totalPosters: number) => {
    setActivePosters(prev => ({
      ...prev,
      [movieId]: (prev[movieId] + 1) % totalPosters
    }));
    // Reset auto-scroll timer
    if (!pausedMovies[movieId]) {
      startAutoScroll(movieId, totalPosters);
    }
  }, [pausedMovies, startAutoScroll]);

  // Handle previous poster
  const prevPoster = useCallback((movieId: string, totalPosters: number) => {
    setActivePosters(prev => ({
      ...prev,
      [movieId]: (prev[movieId] - 1 + totalPosters) % totalPosters
    }));
    // Reset auto-scroll timer
    if (!pausedMovies[movieId]) {
      startAutoScroll(movieId, totalPosters);
    }
  }, [pausedMovies, startAutoScroll]);

  // Handle dot click
  const goToPoster = useCallback((movieId: string, index: number, totalPosters: number) => {
    setActivePosters(prev => ({
      ...prev,
      [movieId]: index
    }));
    // Reset auto-scroll timer
    if (!pausedMovies[movieId]) {
      startAutoScroll(movieId, totalPosters);
    }
  }, [pausedMovies, startAutoScroll]);

  useEffect(() => {
    fetchCurrentMovies();
    
    // Cleanup all timers on unmount
    return () => {
      Object.values(timersRef.current).forEach(timer => {
        if (timer) clearInterval(timer);
      });
    };
  }, []);

  // Manage auto-scroll timers when movies or paused status changes
  useEffect(() => {
    movies.forEach(movie => {
      const totalPosters = movie.posters?.length || 0;
      const movieId = movie._id;
      const isPaused = pausedMovies[movieId];
      
      if (totalPosters > 1 && !isPaused) {
        startAutoScroll(movieId, totalPosters);
      } else {
        stopAutoScroll(movieId);
      }
    });
    
    // Cleanup function for this effect
    return () => {
      movies.forEach(movie => {
        stopAutoScroll(movie._id);
      });
    };
  }, [movies, pausedMovies, startAutoScroll, stopAutoScroll]);

  const handleDelete = async () => {
    if (!deleteMovieId || !groupId) return;

    try {
      await axios.delete(`${backend_url}/movie/${groupId}/${deleteMovieId}`);
      alert("Movie removed successfully!");
      fetchCurrentMovies();
      setShowConfirm(false);
    } catch (err: any) {
      console.error("❌ Failed to delete movie:", err);
      alert(err.response?.data?.message || "Failed to delete movie.");
    }
  };

  const handleCancelShow = async () => {
    if (!cancelMovieId || cancelShowIndex === null || !groupId) return;

    try {
      await axios.post(`${backend_url}/movie/cancel-show`, {
        movieId: cancelMovieId,
        groupId,
        showIndex: cancelShowIndex,
      });

      alert("Show cancelled successfully! Users cannot book this show anymore.");
      fetchCurrentMovies();
      setCancelConfirm(false);
      setCancelMovieId(null);
      setCancelShowIndex(null);
    } catch (err: any) {
      console.error("❌ Failed to cancel show:", err);
      alert(err.response?.data?.message || "Failed to cancel show.");
    }
  };

  const colorClasses = [
    "from-blue-600 to-cyan-500",
    "from-green-600 to-lime-500",
    "from-purple-600 to-pink-500",
    "from-orange-600 to-yellow-500",
    "from-pink-600 to-rose-500",
    "from-teal-600 to-emerald-500",
    "from-sky-600 to-indigo-500",
    "from-red-600 to-orange-500",
    "from-yellow-600 to-amber-500",
    "from-violet-600 to-fuchsia-500",
  ];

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black text-white p-6 flex flex-col items-center space-y-10">
      {/* Header Buttons */}
      <div className="text-center text-xs sm:text-sm text-white/70 mt-6">
        Note: Movie images should be in <b>2:3 ratio</b> (square), e.g., 200x300, 400x600
      </div>
      
      <div className="w-full max-w-6xl flex flex-col sm:flex-row justify-between items-center gap-4">
        <button
          onClick={() => setShowSeatBlocker(true)}
          className="px-6 py-3 bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-xl shadow-lg text-lg"
        >
          Manage Blocked Seats
        </button>

        <button
          onClick={() => {
            setEditMovie(null);
            setShowForm(true);
          }}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg text-lg"
        >
          Add Movie
        </button>
      </div>

      {/* ✅ Current Movies Grid */}
      <div className="w-full max-w-6xl">
        <h2 className="text-2xl font-bold text-white mb-4 text-center">
          Current Movies
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {movies.length > 0 ? (
            movies.map((movie, index) => {
              const currentPosterIndex = activePosters[movie._id] || 0;
              const totalPosters = movie.posters?.length || 0;
              const isPaused = pausedMovies[movie._id];
              
              return (
                <div
                  key={movie._id}
                  className={`bg-gradient-to-r ${
                    colorClasses[index % colorClasses.length]
                  } w-full rounded-2xl shadow-lg overflow-hidden transition-transform transform hover:scale-105 group`}
                  onMouseEnter={() => {
                    if (totalPosters > 1 && !isPaused) {
                      stopAutoScroll(movie._id);
                    }
                  }}
                  onMouseLeave={() => {
                    if (totalPosters > 1 && !isPaused) {
                      startAutoScroll(movie._id, totalPosters);
                    }
                  }}
                >
                  {/* Carousel Container */}
                  <div className="relative w-full aspect-[2/3] overflow-hidden">
                    {/* Current Poster */}
                    {movie.posters?.[currentPosterIndex] && (
                      <img
                        src={movie.posters[currentPosterIndex]}
                        alt={`${movie.title} - Poster ${currentPosterIndex + 1}`}
                        className="w-full h-full object-cover transition-opacity duration-500"
                      />
                    )}
                    
                    {/* Navigation Arrows - Only show if multiple posters */}
                    {totalPosters > 1 && (
                      <>
                        {/* Left Arrow */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            prevPoster(movie._id, totalPosters);
                          }}
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full opacity-80 hover:opacity-100 transition-all duration-200 shadow-lg"
                          aria-label="Previous poster"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>
                        
                        {/* Right Arrow */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            nextPoster(movie._id, totalPosters);
                          }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full opacity-80 hover:opacity-100 transition-all duration-200 shadow-lg"
                          aria-label="Next poster"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                        
                        {/* Auto-play Control Button */}
                        {totalPosters > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePause(movie._id, totalPosters);
                            }}
                            className="absolute top-2 left-2 bg-black/70 hover:bg-black/90 text-white p-1.5 rounded-full shadow-lg"
                            aria-label={isPaused ? "Play auto-scroll" : "Pause auto-scroll"}
                          >
                            {isPaused ? (
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M11.596 8.697l-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393z"/>
                              </svg>
                            ) : (
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5zm5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5z"/>
                              </svg>
                            )}
                          </button>
                        )}
                        
                        {/* Poster Count Indicator */}
                        <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full shadow-lg">
                          {currentPosterIndex + 1} / {totalPosters}
                        </div>
                        
                        {/* Progress Bar for Auto-scroll */}
                        {totalPosters > 1 && !isPaused && (
                          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-700">
                            <div 
                              className="h-full bg-blue-500 transition-all duration-3000 ease-linear"
                              key={currentPosterIndex} // Force re-animation on change
                              style={{ 
                                width: '100%',
                                transform: `scaleX(${(currentPosterIndex + 1) / totalPosters})`,
                                transformOrigin: 'left',
                                transition: 'transform 3s linear'
                              }}
                            />
                          </div>
                        )}
                        
                        {/* Dots Indicator */}
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                          {Array.from({ length: totalPosters }).map((_, idx) => (
                            <button
                              key={idx}
                              onClick={(e) => {
                                e.stopPropagation();
                                goToPoster(movie._id, idx, totalPosters);
                              }}
                              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                                idx === currentPosterIndex 
                                  ? 'bg-white scale-125' 
                                  : 'bg-white/40 hover:bg-white/60'
                              }`}
                              aria-label={`Go to poster ${idx + 1}`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                    
                    {/* Auto-play indicator for multiple posters */}
                    {totalPosters > 1 && (
                      <div className="absolute top-2 left-10 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded-full">
                        {isPaused ? '⏸️ Paused' : '▶️ Auto-play'}
                      </div>
                    )}
                  </div>

                  <div className="p-4 text-center bg-black/70">
                    <h3 className="text-xl font-bold mb-1">{movie.title}</h3>
                    <p className="text-sm text-gray-300 mb-3">
                      <b>Actor:</b> {movie.cast?.actor || "N/A"} <br />
                      <b>Actress:</b> {movie.cast?.actress || "N/A"}
                    </p>

                    {/* Shows List with Cancel Buttons */}
                    <div className="mb-3">
                      <p className="text-xs font-semibold text-gray-400 mb-1">
                        Shows:
                      </p>
                      <div className="space-y-1 max-h-24 overflow-y-auto">
                        {movie.shows?.map((show, idx) => {
                          const cancelled = !!show.isCancelled;
                          return (
                            <div
                              key={idx}
                              className={`text-xs flex justify-between items-center px-2 py-1 rounded ${
                                cancelled
                                  ? "bg-red-900/50 text-red-300"
                                  : "bg-gray-800/50"
                              }`}
                            >
                              <span>
                                {formatDate(show.date)} - {formatTime(show.time)}
                              </span>
                              {!cancelled && (
                                <button
                                  onClick={() => {
                                    setCancelMovieId(movie._id);
                                    setCancelShowIndex(idx);
                                    setCancelConfirm(true);
                                  }}
                                  className="text-xs px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded"
                                >
                                  Cancel
                                </button>
                              )}
                              {cancelled && (
                                <span className="text-[10px] font-semibold">
                                  CANCELLED
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-center gap-2 mt-3">
                      <button
                        onClick={() => {
                          setEditMovie(movie);
                          setShowForm(true);
                        }}
                        className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => {
                          setDeleteMovieId(movie._id);
                          setShowConfirm(true);
                        }}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold"
                      >
                        Delete
                      </button>

                      <button
                        onClick={() => navigate(`/snacks/${movie._id}`)}
                        className="px-3 py-1 bg-yellow-500 hover:bg-yellow-600 text-black rounded-lg text-sm font-semibold"
                      >
                        Snack Details
                      </button>
                    </div>
                    
                    {/* Poster navigation buttons below card (alternative) */}
                    {totalPosters > 1 && (
                      <div className="mt-3 flex justify-center items-center gap-2">
                        <button
                          onClick={() => prevPoster(movie._id, totalPosters)}
                          className="p-1 bg-gray-700 hover:bg-gray-600 rounded-full"
                          aria-label="Previous poster"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>
                        
                        <button
                          onClick={() => togglePause(movie._id, totalPosters)}
                          className="p-1 bg-gray-700 hover:bg-gray-600 rounded-full text-xs"
                          aria-label={isPaused ? "Play" : "Pause"}
                        >
                          {isPaused ? '▶' : '⏸'}
                        </button>
                        
                        <div className="text-xs text-gray-300">
                          Poster: {currentPosterIndex + 1} of {totalPosters}
                        </div>
                        
                        <button
                          onClick={() => nextPoster(movie._id, totalPosters)}
                          className="p-1 bg-gray-700 hover:bg-gray-600 rounded-full"
                          aria-label="Next poster"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-gray-400 text-center w-full text-lg">
              🎬 No movies currently available.
            </p>
          )}
        </div>
      </div>

      {/* ✅ Deleted Movies Section (Agency Only) */}
      {role === "agency" && deletedMovies.length > 0 && (
        <div className="w-full max-w-6xl mt-12">
          <h2 className="text-2xl font-bold text-red-400 mb-4 text-center">
            Deleted Movies
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {deletedMovies.map((movie) => (
              <div
                key={movie._id}
                className="relative bg-gradient-to-r from-gray-700 to-gray-800 rounded-2xl shadow-lg overflow-hidden opacity-60 pointer-events-none"
              >
                <div className="relative w-full aspect-[2/3] overflow-hidden">
                  {movie.posters?.[0] && (
                    <img
                      src={movie.posters[0] || "/placeholder.png"}
                      alt={movie.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                  
                  {/* Poster count badge */}
                  {movie.posters?.length > 1 && (
                    <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full">
                      {movie.posters.length} posters
                    </div>
                  )}
                </div>

                {/* 🔴 Deleted Stamp */}
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="relative w-32 h-32">
                    <div className="absolute inset-0 bg-red-600/80 rounded-full"></div>
                    <div className="absolute inset-4 bg-white rounded-full flex items-center justify-center">
                      <span className="text-red-600 font-bold text-lg">DELETED</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 text-center bg-black/70">
                  <h3 className="text-xl font-bold mb-1 text-gray-300">
                    {movie.title}
                  </h3>
                  <p className="text-sm text-gray-400">
                    <b>Actor:</b> {movie.cast?.actor || "N/A"} <br />
                    <b>Actress:</b> {movie.cast?.actress || "N/A"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl shadow-lg w-[90%] max-w-sm text-center">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">
              Confirm Delete
            </h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this movie?
            </p>
            <div className="flex justify-center gap-4">
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
              >
                Yes, Delete
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Show Confirmation */}
      {cancelConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl shadow-lg w-[90%] max-w-sm text-center">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">
              Cancel Show
            </h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to cancel this show?
              Users will not be able to book tickets for it.
            </p>
            <div className="flex justify-center gap-4">
              <button
                onClick={handleCancelShow}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
              >
                Yes, Cancel Show
              </button>
              <button
                onClick={() => setCancelConfirm(false)}
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg"
              >
                No, Keep Show
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Movie Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-[#111] rounded-2xl max-w-xl w-full max-h-[80vh] overflow-y-auto relative p-6 shadow-lg">
            <button
              onClick={() => setShowForm(false)}
              className="absolute top-3 right-3 text-white text-2xl font-bold hover:text-red-500"
            >
              &times;
            </button>

            <AddMovieForm
              backendUrl={backend_url}
              moviePosition={1}
              movieData={editMovie as any}
              onSaved={() => {
                setShowForm(false);
                fetchCurrentMovies();
              }}
            />
          </div>
        </div>
      )}

      {/* Seat Blocker */}
      {showSeatBlocker && (
        <SeatBlocker
          onClose={() => setShowSeatBlocker(false)}
          backendUrl={backend_url}
        />
      )}
    </div>
  );
};

export default Movies;