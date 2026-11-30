"use client";

import { useNavigate, useParams } from "react-router-dom";
import { MapPin, Phone, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import ShowtimesList from "@/components/components/ShowtimesList";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Card, CardContent } from "@/components/ui/card";
import moviePoster1 from "@/assets/movie-poster-1.jpg";
import moviePoster2 from "@/assets/movie-poster-2.jpg";
import moviePoster3 from "@/assets/movie-poster-3.jpg";
import axios from "axios";
import { useEffect, useState } from "react";
import { backend_url } from "@/config";
import { motion } from "framer-motion";

type CastImages = {
  actor: string[];
  actress: string[];
  villan: string[];
  supporting: string[];
};

type CrewImages = {
  director: string[];
  producer: string[];
  musicDirector: string[];
  cinematographer: string[];
};

type MovieType = {
  _id?: string;
  title: string;
  storyline?: string;
  premiumDate?: string | null;
  status?: "Now Showing" | "Coming Soon";
  releaseDate?: string | null;

  cast: {
    actor?: string;
    actress?: string;
    villan?: string;
    villain?: string;
    supporting?: string | string[];
  };

  crew: {
    director?: string;
    producer?: string;
    musicDirector?: string;
    cinematographer?: string;
  };

  posters: string[];
  trailer: string;
  shows: any[];

  castImages?: CastImages;
  crewImages?: CrewImages;
};

const Movies = () => {
  // ✅ ALL hooks at top level (no early returns before hooks)
  const { id } = useParams();
  const navigate = useNavigate();
  const backendurl = backend_url;

  const [playTrailer, setPlayTrailer] = useState(false);
  const [movie, setMovie] = useState<MovieType | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch movie
  useEffect(() => {
    const fetchMovie = async () => {
      try {
        if (!id) {
          setMovie(null);
          return;
        }
        setLoading(true);
        const res = await axios.get(
          `${backendurl}/movie/getsinglemovie/${id}`
        );
        setMovie(res.data.data);
      } catch (err) {
        console.error("Movie fetch error:", err);
        setMovie(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMovie();
  }, [id, backendurl]);

  // ---------- SAFE COMPUTATIONS (no hooks) ----------
  const cast = movie?.cast || {};
  const crew = movie?.crew || {};

  const supportingArray: string[] = Array.isArray(cast.supporting)
    ? cast.supporting
    : cast.supporting
    ? [cast.supporting]
    : [];

  const castImages: CastImages = movie?.castImages || {
    actor: [],
    actress: [],
    villan: [],
    supporting: [],
  };

  const crewImages: CrewImages = movie?.crewImages || {
    director: [],
    producer: [],
    musicDirector: [],
    cinematographer: [],
  };

  const firstCastImg = (role: keyof CastImages) =>
    castImages?.[role]?.[0] || "";

  const firstCrewImg = (role: keyof CrewImages) =>
    crewImages?.[role]?.[0] || "";

  const posterList =
    movie?.posters && movie.posters.length > 0
      ? movie.posters
      : [moviePoster1, moviePoster2, moviePoster3];

  const carouselItems: any[] = [];
  if (movie?.trailer) {
    carouselItems.push({
      id: "trailer",
      type: "trailer",
      poster: posterList[0],
      video: movie.trailer,
      title: movie.title,
    });
  }

  const posters =
    movie?.posters?.length > 0
      ? movie.posters.map((photo, index) => ({
          id: `poster-${index}`,
          type: "poster",
          image: photo,
          title: movie.title || `Poster ${index + 1}`,
        }))
      : [
          { id: "default-1", type: "poster", image: moviePoster1, title: "Default" },
          { id: "default-2", type: "poster", image: moviePoster2, title: "Default" },
          { id: "default-3", type: "poster", image: moviePoster3, title: "Default" },
        ];

  carouselItems.push(...posters);

  const castMembers = [
    cast.actor && {
      id: 1,
      name: cast.actor,
      role: "Hero",
      img: firstCastImg("actor"),
    },
    cast.actress && {
      id: 2,
      name: cast.actress,
      role: "Heroine",
      img: firstCastImg("actress"),
    },
    (cast.villan || cast.villain) && {
      id: 3,
      name: cast.villan || cast.villain || "",
      role: "Villain",
      img: firstCastImg("villan"),
    },
    ...supportingArray.map((s, i) => ({
      id: 4 + i,
      name: s,
      role: "Support",
      img: firstCastImg("supporting"),
    })),
  ].filter(Boolean) as { id: number; name: string; role: string; img?: string }[];

  const crewMembers = [
    crew.director && {
      id: 1,
      name: crew.director,
      role: "Director",
      img: firstCrewImg("director"),
    },
    crew.musicDirector && {
      id: 2,
      name: crew.musicDirector,
      role: "Music Director",
      img: firstCrewImg("musicDirector"),
    },
    crew.cinematographer && {
      id: 3,
      name: crew.cinematographer,
      role: "Cinematographer",
      img: firstCrewImg("cinematographer"),
    },
    crew.producer && {
      id: 4,
      name: crew.producer,
      role: "Producer",
      img: firstCrewImg("producer"),
    },
  ].filter(Boolean) as { id: number; name: string; role: string; img?: string }[];

  const canBook =
    movie?.status === "Now Showing" &&
    !!movie?._id &&
    (movie?.shows?.length ?? 0) > 0;

  const formatDate = (d?: string | null) => {
    if (!d) return "";
    const date = new Date(d);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // ---------- RENDER ----------
  if (loading) return <p className="p-6">Loading movie...</p>;
  if (!movie) return <p className="p-6">Movie not found</p>;

  return (
    <div className="min-h-screen bg-background">
      <style>{`
        @keyframes ping-slow { 0%, 100% { opacity: 0.6; transform: scale(1); } 50% { opacity: 1; transform: scale(1.15); } }
        .animate-ping-slow { animation: ping-slow 2.5s ease-in-out infinite; }
      `}</style>

      {/* Hero Carousel */}
      <section className="relative bg-black overflow-hidden">
        <div className="container mx-auto px-4 py-10 md:py-12 relative z-10">
          <div className="text-center mb-6 md:mb-8">
            <h1 className="text-6xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#0072ff] to-[#00c6a7] mb-4 drop-shadow-lg">
              {movie.status || "Now Showing"}
            </h1>
            <div className="w-32 h-1 bg-gradient-to-r from-[#0072ff] to-[#00c6a7] mx-auto rounded-full" />
          </div>

          <Carousel className="w-full">
            <CarouselContent>
              {carouselItems.map((item) => {
                const youtubeId = item.video?.includes("youtube.com")
                  ? item.video.split("v=")[1]?.split("&")[0]
                  : null;
                const youtubeThumbnail = youtubeId
                  ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`
                  : null;

                return (
                  <CarouselItem key={item.id}>
                    <div className="relative group w-full h-[300px] sm:h-[400px] md:h-[600px] lg:h-[700px] flex items-center justify-center overflow-hidden rounded-2xl">
                      {item.type === "trailer" && !playTrailer && (
                        <>
                          <div className="absolute inset-0">
                            <img
                              src={youtubeThumbnail || item.poster}
                              alt="Trailer Background"
                              className="w-full h-full object-cover blur-2xl opacity-40 scale-110"
                            />
                          </div>
                          <img
                            src={youtubeThumbnail || item.poster}
                            alt="Trailer Poster"
                            className="relative w-auto max-h-full object-contain rounded-2xl shadow-2xl z-10"
                          />
                          <div
                            className="absolute inset-0 flex items-center justify-center z-20 cursor-pointer"
                            onClick={() => setPlayTrailer(true)}
                          >
                            <div className="w-14 h-14 sm:w-20 sm:h-20 bg-black/60 rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                              <span className="text-white text-3xl sm:text-4xl">▶</span>
                            </div>
                          </div>
                        </>
                      )}

                      {item.type === "trailer" && playTrailer && (
                        <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl">
                          <iframe
                            className="w-full h-full"
                            src={`${item.video.replace("watch?v=", "embed/")}?autoplay=1&controls=1&modestbranding=1&rel=0`}
                            title={item.title}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      )}

                      {item.type === "poster" && (
                        <div className="relative w-full h-full">
                          <div className="absolute inset-0">
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-full h-full object-cover blur-3xl opacity-40 scale-110"
                            />
                          </div>
                          <img
                            src={item.image}
                            alt={item.title}
                            className="relative z-10 mx-auto h-full object-contain rounded-2xl shadow-2xl"
                          />
                        </div>
                      )}

                      <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 text-white bg-gradient-to-t from-black/70 via-black/40 to-transparent rounded-b-2xl z-20">
                        <h3 className="text-xl sm:text-3xl md:text-4xl font-bold mb-1 drop-shadow-lg">
                          {item.title}
                        </h3>
                        {item.type === "trailer" && (
                          <p className="text-xs sm:text-sm md:text-lg text-white/80">Trailer</p>
                        )}
                      </div>
                    </div>
                  </CarouselItem>
                );
              })}
            </CarouselContent>
            <CarouselPrevious className="left-2 sm:left-4 h-8 w-8 sm:h-10 sm:w-10 bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/20" />
            <CarouselNext className="right-2 sm:right-4 h-8 w-8 sm:h-10 sm:w-10 bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/20" />
          </Carousel>
        </div>
      </section>

      {/* Storyline + Dates */}
      {(movie.storyline || movie.premiumDate || movie.releaseDate) && (
        <section className="py-6 bg-white text-black">
          <div className="container mx-auto px-4 max-w-5xl space-y-3 text-center">
            {movie.storyline && (
              <p className="text-lg md:text-xl font-semibold text-gray-800">
                {movie.storyline}
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-4 text-sm md:text-base text-gray-600">
              {movie.premiumDate && (
                <span>
                  ⭐ Premium Date:{" "}
                  <b className="text-black">{formatDate(movie.premiumDate)}</b>
                </span>
              )}
              {movie.status === "Coming Soon" && movie.releaseDate && (
                <span>
                  🎬 Release Date:{" "}
                  <b className="text-black">{formatDate(movie.releaseDate)}</b>
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-8 md:py-10 bg-white text-black">
        <div className="container mx-auto px-4 max-w-6xl">
          {movie.status === "Now Showing" && (movie.shows?.length ?? 0) > 0 && (
            <div className="max-w-2xl mx-auto mb-6">
              <h3 className="text-2xl font-bold mb-3 text-center">Showtimes</h3>
              <ShowtimesList shows={movie.shows} />
            </div>
          )}
          <div className="text-center">
            <Button
              onClick={() => canBook && navigate(`/book-ticket/${movie._id}`)}
              className="bg-gradient-to-r from-[#0072ff] to-[#00c6a7] hover:opacity-90 text-white font-bold text-base sm:text-lg md:text-xl py-2.5 sm:py-3 px-6 sm:px-8 rounded-full shadow-2xl w-full sm:w-auto disabled:opacity-60"
              size="lg"
              disabled={!canBook}
            >
              Book Ticket Now
            </Button>

            {!canBook && movie.status === "Coming Soon" && (
              <p className="mt-3 text-sm text-gray-600">
                Booking will open when shows are added.
              </p>
            )}

            <div className="flex justify-center items-center gap-3 mt-5">
              <Sparkles className="w-6 h-6 animate-pulse text-yellow-500" />
              <h3 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-[#0072ff] to-[#00c6a7] bg-clip-text text-transparent">
                Discount at Video Speed
              </h3>
              <Sparkles className="w-6 h-6 animate-pulse text-yellow-500" />
            </div>
          </div>
        </div>
      </section>

      {/* Star Cast */}
      {castMembers.length > 0 && (
        <section className="py-8 md:py-10 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-6 md:mb-8">
              <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-2">
                Star Cast
              </h2>
              <p className="text-muted-foreground text-base md:text-lg">
                Meet the talented artists
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-6 max-w-5xl mx-auto">
              {castMembers.map((c) => (
                <Card
                  key={c.id}
                  className="border-2 border-gray-200 hover:border-[#0072ff] transition-all duration-300 hover:shadow-lg rounded-xl w-64"
                >
                  <CardContent className="p-5 sm:p-6 text-center">
                    <div className="w-24 h-24 mx-auto mb-4 rounded-full overflow-hidden border-2 border-gray-200 shadow">
                      {c.img ? (
                        <img
                          src={c.img}
                          alt={c.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gray-100">
                          <span className="text-3xl">👤</span>
                        </div>
                      )}
                    </div>

                    <h3 className="font-extrabold text-xl md:text-2xl mb-1">
                      {c.name}
                    </h3>
                    <p className="text-[#0072ff] text-sm md:text-base font-semibold">
                      {c.role}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Crew */}
      {crewMembers.length > 0 && (
        <section className="py-8 md:py-10 bg-white text-black">
          <div className="container mx-auto px-4">
            <div className="text-center mb-6 md:mb-8">
              <h2 className="text-4xl md:text-5xl font-bold mb-2">
                Creative Crew
              </h2>
              <p className="text-gray-600 text-base md:text-lg">
                The masterminds behind the magic
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-6 max-w-5xl mx-auto">
              {crewMembers.map((c) => (
                <Card
                  key={c.id}
                  className="border-2 border-gray-200 hover:border-blue-500 transition-all duration-300 hover:shadow-xl hover:scale-[1.02] rounded-xl w-64"
                >
                  <CardContent className="p-5 sm:p-6 text-center">
                    <div className="w-24 h-24 mx-auto mb-4 rounded-full overflow-hidden border-2 border-gray-200 shadow">
                      {c.img ? (
                        <img
                          src={c.img}
                          alt={c.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gray-100">
                          <span className="text-3xl">🎬</span>
                        </div>
                      )}
                    </div>

                    <h3 className="font-extrabold text-xl md:text-2xl mb-1 tracking-wide">
                      {c.name}
                    </h3>
                    <p className="text-blue-500 text-sm md:text-base font-semibold">
                      {c.role}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Contact */}
      <section className="py-10 md:py-12 bg-gradient-to-br from-[#00B1BC] via-[#00A0D9] to-[#0083EE] text-white relative overflow-hidden">
        <div className="container mx-auto px-4 max-w-6xl relative z-10">
          <div className="text-center mb-8">
            <h2 className="text-4xl md:text-5xl font-extrabold mb-2">Contact</h2>
            <div className="w-28 h-1 bg-white/40 mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <motion.div
              initial={{ x: -120, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
            >
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 hover:scale-105 transition-transform duration-300 rounded-2xl shadow-lg">
                <CardContent className="p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin className="w-6 h-6 text-white" />
                    <h3 className="text-2xl font-bold text-white">Location</h3>
                  </div>
                  <p className="text-base mb-2 font-semibold text-white">
                    Video Speed - Shop
Vårby gård -T-Bana, Vårby allé 14, 143 40 Vårby, Sweden
                  </p>
                  <a
                    href="https://share.google/reJxV2DULn5kWR8p9"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-bold text-white hover:text-black/80 text-base transition-colors"
                  >
                    Theater " Tumba scenen"
Utbildningsvagen 2A, 147 40 Tumba, Sweden
                  </a>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ x: 120, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
            >
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 hover:scale-105 transition-transform duration-300 rounded-2xl shadow-lg">
                <CardContent className="p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Phone className="w-6 h-6 text-white" />
                    <h3 className="text-2xl font-bold text-white">Contact</h3>
                  </div>
                  <div className="space-y-2 text-base font-semibold text-white">
                    <p>070 74 07 686</p>
                    <p>073 98 44 564</p>
                    <p>070 48 59 228</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Floating Ticket Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => canBook && navigate(`/book-ticket/${movie._id}`)}
          className="relative bg-gradient-to-r from-[#0072ff] to-[#00c6a7] text-white w-16 h-16 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform duration-300 overflow-hidden disabled:opacity-60"
          disabled={!canBook}
        >
          <span className="absolute inset-0 bg-white/10 blur-2xl rounded-full animate-ping-slow" />
          <span className="relative text-3xl">🎟</span>
        </button>
      </div>
    </div>
  );
};

export default Movies;
