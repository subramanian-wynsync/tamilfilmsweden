"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import { backend_url } from "@/config";
import { Await, useNavigate } from "react-router-dom";

interface SnackItem {
  _id: string;
  name: string;
  price: number;
  img: string;
}

interface Movie {
  _id: string;
  title: string;
  cast: { actor: string; actress: string };
  posters: string[];
  snacksPerMovie: string[];
}

interface SnackDetailsProps {
  movieId: string;
}

const SnackDetails = ({ movieId }: SnackDetailsProps) => {
  const navigate = useNavigate();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [allSnacks, setAllSnacks] = useState<SnackItem[]>([]);
  const [selectedSnacks, setSelectedSnacks] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [movieRes, snacksRes] = await Promise.all([
          axios.get(`${backend_url}/movie/getsinglemovie/${movieId}`),
          axios.get(`${backend_url}/snacks/getsnack`),
        ]);

        const movieData: Movie = movieRes.data.data;
        setMovie(movieData);

        const snacksData: SnackItem[] = snacksRes.data.snacks || [];
        setAllSnacks(snacksData);

        setSelectedSnacks(movieData.snacksPerMovie || []);
      } catch (err) {
        console.error(err);
        setError("Failed to load movie or snacks.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [movieId]);

  const toggleSnackSelection = (snackId: string) => {
    setSelectedSnacks((prev) =>
      prev.includes(snackId)
        ? prev.filter((id) => id !== snackId)
        : [...prev, snackId]
    );
  };

  const handleSave = async () => {
    try {
      await axios.put(`${backend_url}/snacks/updatesnackspermovie/${movieId}`, {
        snacksPerMovie: selectedSnacks,
      });
      alert("Snacks updated successfully!");
      window.location.reload();

    } catch (err) {
      console.error(err);
      alert("Failed to save snacks.");
    }
  };

  if (loading)
    return <p className="text-center mt-20 text-xl font-semibold">Loading...</p>;
  if (error)
    return <p className="text-center mt-20 text-red-500 text-lg">{error}</p>;
  if (!movie) return <p className="text-center mt-20">No movie found!</p>;

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      {/* Back Button */}
      <button
        onClick={() => navigate("/movies")}
        className="px-5 py-2 rounded-lg bg-gradient-to-r from-[#e83e3e] to-[#ff5c5c] text-white font-semibold hover:from-[#ff4a4a] hover:to-[#ff7070] transition"
      >
        ← Back to Movies
      </button>

      {/* Movie Details */}
      <div className="flex flex-col md:flex-row bg-white rounded-2xl shadow-lg overflow-hidden">
        <img
          src={movie.posters?.[0] || "/placeholder.png"}
          alt={movie.title}
          className="w-full md:w-48 h-64 object-cover"
        />
        <div className="p-6 flex-1 space-y-2">
          <h2 className="text-3xl font-bold">{movie.title}</h2>
          <p className="text-gray-700">
            <span className="font-semibold">Actor:</span> {movie.cast.actor}
          </p>
          <p className="text-gray-700">
            <span className="font-semibold">Actress:</span> {movie.cast.actress}
          </p>

          {/* Current Snacks */}
          <div className="mt-4">
            <h3 className="text-lg font-semibold mb-2">Snacks in this Movie</h3>
            {movie.snacksPerMovie?.length ? (
              <div className="flex flex-wrap gap-2">
                {allSnacks
                  .filter((s) => movie.snacksPerMovie.includes(s._id))
                  .map((s) => (
                    <span
                      key={s._id}
                      className="px-3 py-1 bg-[#e83e3e]/20 text-[#e83e3e] rounded-full text-sm font-medium"
                    >
                      {s.name}
                    </span>
                  ))}
              </div>
            ) : (
              <p className="text-gray-500">No snacks assigned yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Snack Selection */}
      <div>
        <h3 className="text-xl font-semibold mb-4">Available Snacks</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {allSnacks.map((snack) => {
            const selected = selectedSnacks.includes(snack._id);
            return (
              <div
                key={snack._id}
                onClick={() => toggleSnackSelection(snack._id)}
                className={`cursor-pointer flex flex-col items-center p-4 rounded-xl border transition transform hover:scale-105 ${
                  selected
                    ? "border-[#e83e3e] bg-[#e83e3e]/10 shadow-md"
                    : "border-gray-200 bg-white hover:shadow-lg"
                }`}
              >
                <img
                  src={snack.img}
                  alt={snack.name}
                  className="w-20 h-20 object-cover rounded-full mb-2"
                />
                <span className="font-semibold">{snack.name}</span>
                <span className="text-gray-500 text-sm">SEK {snack.price}</span>
                {selected && (
                  <span className="mt-1 px-2 py-0.5 bg-[#e83e3e] text-white text-xs rounded-full">
                    Selected
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-center mt-6">
        <button
          onClick={handleSave}
          className="px-6 py-3 bg-gradient-to-r from-[#e83e3e] to-[#ff5c5c] text-white font-semibold rounded-xl shadow-lg hover:from-[#ff4a4a] hover:to-[#ff7070] transition transform hover:scale-105"
        >
          Save Snacks
        </button>
      </div>
    </div>
  );
};

export default SnackDetails;
