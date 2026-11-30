import Booking from "../Models/Booking.js";

/**
 * GET /collectorrevenue/summary?movieName=&collectorType=
 *
 * If movieName is NOT given:
 *   -> returns overall + per-movie breakdown
 *
 * If movieName IS given:
 *   -> returns only that movie breakdown
 */
export const getCollectorRevenueSummary = async (req, res) => {
  try {
    const { movieName, collectorType } = req.query;

    const match = {};
    if (movieName) match.movieName = movieName;
    if (collectorType && collectorType !== "all") {
      match.collectorType = collectorType;
    }

    const agg = await Booking.aggregate([
      { $match: match },

      // normalize empty/null collectorType -> "unknown"
      {
        $addFields: {
          normalizedCollector: {
            $cond: [
              {
                $or: [
                  { $eq: ["$collectorType", ""] },
                  { $eq: ["$collectorType", null] },
                  { $not: ["$collectorType"] },
                ],
              },
              "unknown",
              "$collectorType",
            ],
          },
        },
      },

      // ✅ group by movie + collector + paymentStatus
      {
        $group: {
          _id: {
            movieName: "$movieName",
            collectorType: "$normalizedCollector",
            paymentStatus: "$paymentStatus",
          },
          amount: { $sum: "$totalAmount" },
        },
      },

      // ✅ pivot paid/pending per movie+collector
      {
        $group: {
          _id: {
            movieName: "$_id.movieName",
            collectorType: "$_id.collectorType",
          },
          paid: {
            $sum: {
              $cond: [
                { $eq: ["$_id.paymentStatus", "paid"] },
                "$amount",
                0,
              ],
            },
          },
          pending: {
            $sum: {
              $cond: [
                { $eq: ["$_id.paymentStatus", "pending"] },
                "$amount",
                0,
              ],
            },
          },
        },
      },

      {
        $project: {
          _id: 0,
          movieName: "$_id.movieName",
          collectorType: "$_id.collectorType",
          paid: 1,
          pending: 1,
          total: { $add: ["$paid", "$pending"] },
        },
      },
    ]);

    // ---------------- build response ----------------
    const movies = {};       // movieName -> { collectors, totals }
    const collectors = {};   // overall collectors
    let totalPaid = 0;
    let totalPending = 0;

    agg.forEach((row) => {
      const m = row.movieName;
      const c = row.collectorType;

      // per-movie
      if (!movies[m]) {
        movies[m] = {
          collectors: {},
          totals: { paid: 0, pending: 0, total: 0 },
        };
      }

      movies[m].collectors[c] = {
        paid: row.paid,
        pending: row.pending,
        total: row.total,
      };

      movies[m].totals.paid += row.paid;
      movies[m].totals.pending += row.pending;
      movies[m].totals.total += row.total;

      // overall collectors accumulate
      if (!collectors[c]) {
        collectors[c] = { paid: 0, pending: 0, total: 0 };
      }
      collectors[c].paid += row.paid;
      collectors[c].pending += row.pending;
      collectors[c].total += row.total;

      totalPaid += row.paid;
      totalPending += row.pending;
    });

    return res.json({
      success: true,
      movieName: movieName || "all",
      collectorType: collectorType || "all",
      collectors, // overall collectors summary
      totals: {
        paid: totalPaid,
        pending: totalPending,
        total: totalPaid + totalPending,
      },
      movies, // ✅ per-movie breakdown
    });
  } catch (err) {
    console.error("[getCollectorRevenueSummary] error", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
