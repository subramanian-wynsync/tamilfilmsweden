
import mongoose from "mongoose";

const currentMovieSchema = new mongoose.Schema({
  movies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
});

export default mongoose.model("MovieGroup", currentMovieSchema);
