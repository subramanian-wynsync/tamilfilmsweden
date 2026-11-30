import mongoose from "mongoose";

// One document per page view on www.tamilfilm.se (only recorded after cookie consent).
const pageViewSchema = new mongoose.Schema(
  {
    visitorId: { type: String, required: true, index: true }, // random id from the visitor's browser
    sessionId: { type: String, default: "" },
    path: { type: String, required: true, index: true },
    title: { type: String, default: "" },
    referrer: { type: String, default: "" },
    country: { type: String, default: "Unknown", index: true },
    region: { type: String, default: "" },
    city: { type: String, default: "" },
    ipMasked: { type: String, default: "" }, // last octet / last 80 bits removed (GDPR)
    device: { type: String, default: "desktop" },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

// Keep 13 months of statistics, then delete automatically.
pageViewSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 396 });

export default mongoose.models.PageView || mongoose.model("PageView", pageViewSchema);
