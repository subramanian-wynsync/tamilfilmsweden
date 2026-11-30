  import mongoose from "mongoose";

  // ----------------- Sub-schemas -----------------
  const showPricesSchema = new mongoose.Schema(
    {
      adult: { type: Number, default: 0 },
      kids: { type: Number, default: 0 },
    },
    { _id: false }
  );

  const collectorSchema = new mongoose.Schema(
    {
      collectorName: { type: String, required: true },
      adult: { type: Number, required: true },
      kids: { type: Number, required: true },
    },
    { _id: false }
  );

  // ✅ Show Schema (with cancel support)
  const showSchema = new mongoose.Schema(
    {
      date: { type: Date, required: true },
      time: { type: String, required: true },

      prices: {
        online: {
          type: showPricesSchema,
          required: true,
          default: () => ({ adult: 0, kids: 0 }),
        },
        videoSpeed: {
          type: showPricesSchema,
          required: true,
          default: () => ({ adult: 0, kids: 0 }),
        },
      },

      collectors: { type: [collectorSchema], default: [] },

      // ✅ Add these fields for canceling a show (soft cancel)
      isCancelled: { type: Boolean, default: false },
      cancelledAt: { type: Date, default: null },
      cancelReason: { type: String, default: "" },
    },
    { _id: true }
  );

  // ----------------- Main Movie Schema -----------------
  const movieSchema = new mongoose.Schema(
    {
      title: { type: String, required: true, trim: true },

      // ✅ NEW FIELDS
      storyline: { type: String, default: "" },
      premiumDate: { type: Date, default: null },

      status: {
        type: String,
        enum: ["Now Showing", "Coming Soon"],
        default: "Now Showing",
      },

      releaseDate: { type: Date, default: null },

      cast: {
        actor: { type: String, default: "" },
        actress: { type: String, default: "" },
        villan: { type: String, default: "" },
        supporting: { type: String, default: "" },
      },

      crew: {
        director: { type: String, default: "" },
        producer: { type: String, default: "" },
        musicDirector: { type: String, default: "" },
        cinematographer: { type: String, default: "" },
      },

      // ✅ Cloudinary URLs
      castImages: {
        actor: { type: [String], default: [] },
        actress: { type: [String], default: [] },
        villan: { type: [String], default: [] },
        supporting: { type: [String], default: [] },
      },

      crewImages: {
        director: { type: [String], default: [] },
        producer: { type: [String], default: [] },
        musicDirector: { type: [String], default: [] },
        cinematographer: { type: [String], default: [] },
      },

      movieType: {
        type: String,
        default: "",
        // enum: ["Drama", "Action", "Comedy", "Romance", "Thriller", "Horror"]
      },

      posters: { type: [String], required: true },
      trailer: { type: String, required: true },

      // ✅ Shows array
      shows: { type: [showSchema], default: [] },
      addedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "AdminUser",
        default: null,
      },
      editedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "AdminUser",
        default: null,
      },
      deletedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "AdminUser",
        default: null,
      },
      snacksPerMovie: { type: [String],default: [] },
    },
    { timestamps: true }
  );

  export default mongoose.model("Movie", movieSchema);
