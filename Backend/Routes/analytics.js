import express from "express";
import { trackPageView, getAnalyticsSummary } from "../controller/analyticsController.js";

const analyticsRouter = express.Router();
analyticsRouter.post("/track", express.json({ limit: "4kb" }), trackPageView);
analyticsRouter.get("/summary", getAnalyticsSummary);

export default analyticsRouter;
