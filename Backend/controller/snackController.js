import Movies from "../Models/Movies.js";
import Snack from "../Models/snackModel.js";
import { v2 as cloudinary } from "cloudinary";

// ☁ Cloudinary Config
cloudinary.config({
  cloud_name: "dpery9ryf",
  api_key: process.env.api_key,
  api_secret: process.env.api_pass,
});

// 📦 Get all snacks
export const getSnacks = async (req, res) => {
  try {
    const snacks = await Snack.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, snacks });
  } catch (error) {
    res.status(500).json({ message: "Error fetching snacks", error: error.message });
  }
};

// 🍿 Add a new snack (uploads to Cloudinary and saves only the link)
export const addSnack = async (req, res) => {
  try {
    const { name, price, category, img } = req.body;

    if (!name || !price || !category || !img) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Upload image (base64 or URL) directly to Cloudinary
    const uploadResponse = await cloudinary.uploader.upload(img, {
      folder: "snacks",
    });

    const newSnack = new Snack({
      name,
      price,
      category,
      img: uploadResponse.secure_url, // ✅ only save cloudinary URL
    });

    await newSnack.save();

    res.status(201).json({
      success: true,
      message: "Snack added successfully!",
      snack: newSnack,
    });
  } catch (error) {
    console.error("❌ Error adding snack:", error);
    res.status(500).json({ message: "Error adding snack", error: error.message });
  }
};

// ✏ Update snack
export const updateSnack = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, price, category, img } = req.body;

    const snack = await Snack.findById(id);
    if (!snack) return res.status(404).json({ message: "Snack not found" });

    // if new image is given, upload to Cloudinary again
    let newImgUrl = snack.img;
    if (img && img.startsWith("data:image")) {
      const uploadResponse = await cloudinary.uploader.upload(img, { folder: "snacks" });
      newImgUrl = uploadResponse.secure_url;
    }

    snack.name = name || snack.name;
    snack.price = price ?? snack.price;
    snack.category = category || snack.category;
    snack.img = newImgUrl;

    const updatedSnack = await snack.save();
    res.json({
      success: true,
      message: "Snack updated successfully!",
      snack: updatedSnack,
    });
  } catch (error) {
    res.status(500).json({ message: "Error updating snack", error: error.message });
  }
};

// 🗑 Delete snack
export const deleteSnack = async (req, res) => {
  try {
    const snack = await Snack.findByIdAndDelete(req.params.id);
    if (!snack) return res.status(404).json({ message: "Snack not found" });
    res.json({ success: true, message: "Snack deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting snack", error: error.message });
  }
};




//per movie
export const addSnacksToMovie = async (req, res) => {
  try {
    const snackIds = req.body.snacksPerMovie; // <-- match frontend

    if (!Array.isArray(snackIds)) {
      return res.status(400).json({ success: false, message: "Invalid snacks array" });
    }

    const movie = await Movies.findByIdAndUpdate(
      req.params.movieId, // movieId comes from URL
      { snacksPerMovie: snackIds },
      { new: true }
    );

    res.json({ success: true, message: "Snacks added to movie", data: movie });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to add snacks to movie" });
  }
};





export const getSnacksByMovie = async (req, res) => {
  try {
    const { movieId } = req.params;
    const movie = await Movies.findById(movieId);

    if (!movie) {
      return res.status(404).json({ success: false, message: "Movie not found" });
    }

    // movie.snacksPerMovie contains snack IDs
    const snacks = await Snack.find({ _id: { $in: movie.snacksPerMovie } });

    res.json({ success: true, snacks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch snacks" });
  }
};
