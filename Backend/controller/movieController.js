import Movie from "../Models/Movies.js";
import MovieGroup from "../Models/currentMovie.js";
import AdminUser from "../Models/adminUser.js";


export const getAvailableMovies = async (req, res) => {
  try {
    const { userId } = req.query;

    let availableMovies = [];

    // Fetch current MovieGroup
    const movieGroup = await MovieGroup.findOne().lean();
    
    if (movieGroup && movieGroup.movies && movieGroup.movies.length > 0) {
      const currentMovieIds = movieGroup.movies.map(m => m._id);
      
      if (userId) {
        const user = await AdminUser.findById(userId).lean();
        
        if (user) {
          if (user.role === "agency") {
            // Agency: Intersection of allowed movies and current movies
            const allowedIds = user.allowedMovie || [];
            const availableIds = currentMovieIds.filter(id => 
              allowedIds.includes(id.toString())
            );
            availableMovies = await Movie.find({ _id: { $in: availableIds } });
          } else {
            // Admin/others: All current movies
            availableMovies = await Movie.find({ _id: { $in: currentMovieIds } });
          }
        } else {
          // User not found, fallback to all current movies
          availableMovies = await Movie.find({ _id: { $in: currentMovieIds } });
        }
      } else {
        // No userId: Show all current movies
        availableMovies = await Movie.find({ _id: { $in: currentMovieIds } });
      }
    }

    res.status(200).json({
      success: true,
      message: `🎬 Available movies fetched successfully — total: ${availableMovies.length}`,
      data: availableMovies,
    });
  } catch (error) {
    console.error("❌ getAvailableMovies error:", error);
    res.status(500).json({
      success: false,
      message: `Error occurred: ${error.message}`,
    });
  }
};
export const getMovie = async (req, res) => {
  try {
    const { userId } = req.body || req.query; // ✅ frontend sends userId

    let movies = [];

    if (userId) {
      const user = await AdminUser.findById(userId).lean();

      if (user) {
        if (user.role === "agency") {
          // ✅ Agency → get only allowed movies
          const allowedIds = user.allowedMovie || [];
          movies = await Movie.find({ _id: { $in: allowedIds } });
        } else {
          // ✅ Admin or others → all movies
          movies = await Movie.find();
        }
      } else {
        // If user not found → fallback
        movies = await Movie.find();
      }
    } else {
      // No userId → default (for safety)
      movies = await Movie.find();
    }

    res.status(200).json({
      success: true,
      message: `🎬 Movie data fetched successfully — total: ${movies.length}`,
      data: movies,
    });
  } catch (error) {
    console.error("❌ getMovie error:", error);
    res.status(500).json({
      success: false,
      message: `Error occurred: ${error.message}`,
    });
  }
};

export const getSingleMovie = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id)
      return res.status(400).json({ success: false, message: "Movie ID required" });

    const movie = await Movie.findById(id);
    if (!movie)
      return res.status(404).json({ success: false, message: "Movie not found" });

    res.status(200).json({ success: true, message: "Fetched successfully", data: movie });
  } catch (error) {
    res.status(500).json({ success: false, message: `Error: ${error.message}` });
  }
};


export const currentMovies = async (req, res) => {
  try {
    const { userId } = req.body || req.query;

    // Step 1: Get user
    let user = null;
    if (userId) {
      user = await AdminUser.findById(userId).lean();
    }

    // Step 2: Get current movie group
    const group = await MovieGroup.findOne().lean();

    const currentMovieIds = [];
    if (group) {
      if (Array.isArray(group.movies)) currentMovieIds.push(...group.movies);
      for (let i = 1; i <= 15; i++) {
        const key = `movie${i}`;
        if (group[key]) currentMovieIds.push(group[key]);
      }
    }

    let currentMovies = [];
    let deletedMovies = [];

    if (user && user.role === "agency") {
      const allowed = user.allowedMovie || [];

      // Fetch all allowed movies
      const movies = await Movie.find({ _id: { $in: allowed } }).lean();

      for (const id of allowed) {
        const movie = movies.find((m) => String(m._id) === String(id));

        if (!movie) {
          // ❌ Not in DB → mark deleted
          deletedMovies.push({ _id: id, title: "Deleted Movie", deleted: true });
          continue;
        }

        // ✅ In DB — check if it's part of current group
        const isCurrent = currentMovieIds.map(String).includes(String(movie._id));

        if (isCurrent) {
          currentMovies.push(movie);
        } else {
          deletedMovies.push({ ...movie, deleted: true });
        }
      }
    } else {
      // Admin → show current movies only
      currentMovies = await Movie.find({ _id: { $in: currentMovieIds } }).lean();
    }

    res.status(200).json({
      success: true,
      message: "Fetched movies successfully",
      role: user?.role || "unknown",
      groupId: group?._id || null,
      data: currentMovies, // ✅ active movies
      deletedMovies,       // ✅ extra list for agency
    });
  } catch (error) {
    console.error("❌ currentMovies error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};






export const removeMovieFromGroup = async (req, res) => {
  try {
    const { groupId, movieId } = req.params;
    const group = await MovieGroup.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    // Check movies array first
    let index = group.movies.findIndex(m => m.toString() === movieId);
    if (index !== -1) {
      group.movies.splice(index, 1);
    } else {
      // Check old movie1...movie15 fields
      let found = false;
      for (let i = 1; i <= 15; i++) {
        const key = `movie${i}`;
        if (group[key]?.toString() === movieId) {
          group[key] = undefined;
          found = true;
          break;
        }
      }
      if (!found) return res.status(404).json({ success: false, message: "Movie not in group" });
    }

    await group.save();
    res.status(200).json({ success: true, message: "Movie removed from group successfully", data: group });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};




export const deleteMovie = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id)
      return res.status(400).json({ success: false, message: "Movie ID required" });

    const movie = await Movie.findByIdAndDelete(id);
    if (!movie)
      return res.status(404).json({ success: false, message: "Movie not found" });

    res.status(200).json({
      success: true,
      message: "Movie deleted successfully",
      data: movie,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: `Error: ${error.message}` });
  }
};






export const cancelShowController = async (req, res) => {
  try {
    const {
      movieId,
      showIndex,
      showIndexes,
      showId,
      showIds,
      cancelReason = "",
    } = req.body;

    if (!movieId) {
      return res.status(400).json({
        success: false,
        message: "movieId is required",
      });
    }

    const movie = await Movie.findById(movieId);
    if (!movie) {
      return res.status(404).json({
        success: false,
        message: "Movie not found",
      });
    }

    // normalize inputs to arrays
    let indexesToCancel = [];
    let idsToCancel = [];

    if (typeof showIndex === "number") {
      indexesToCancel = [showIndex];
    }
    if (Array.isArray(showIndexes)) {
      indexesToCancel = showIndexes;
    }
    if (showId) {
      idsToCancel = [showId];
    }
    if (Array.isArray(showIds)) {
      idsToCancel = showIds;
    }

    if (indexesToCancel.length === 0 && idsToCancel.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide showIndex/showIndexes or showId/showIds",
      });
    }

    let cancelledCount = 0;

    // ✅ Cancel by index
    indexesToCancel.forEach((i) => {
      if (movie.shows[i]) {
        if (!movie.shows[i].isCancelled) {
          movie.shows[i].isCancelled = true;
          movie.shows[i].cancelledAt = new Date();
          movie.shows[i].cancelReason = cancelReason;
          cancelledCount++;
        }
      }
    });

    // ✅ Cancel by _id
    idsToCancel.forEach((id) => {
      const show = movie.shows.id(id);
      if (show && !show.isCancelled) {
        show.isCancelled = true;
        show.cancelledAt = new Date();
        show.cancelReason = cancelReason;
        cancelledCount++;
      }
    });

    if (cancelledCount === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid shows found to cancel (or already cancelled).",
      });
    }

    await movie.save();

    return res.status(200).json({
      success: true,
      message: `${cancelledCount} show(s) cancelled successfully.`,
      data: movie,
    });
  } catch (err) {
    console.error("❌ cancelShowController error:", err);
    res.status(500).json({
      success: false,
      message: "Server error cancelling show(s)",
      error: err.message,
    });
  }
};


