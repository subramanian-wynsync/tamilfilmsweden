import express from "express";
import {
  getCollectorRevenueSummary,
  
} from "../controller/collectorRevenue.controller.js";

const collectorRevenue = express.Router();

/**
 * GET /collector-revenue/summary
 * Query (optional):
 *  - movieName=Some Movie
 *  - collectorType=online|videoSpeed|keerthi|all
 */
collectorRevenue.get("/summary", getCollectorRevenueSummary);

/**
 * GET /collector-revenue/movie/:movieName
 * Query (optional):
 *  - collectorType=online|videoSpeed|keerthi|all
 */
// collectorRevenue.get("/movie/:movieName", getCollectorRevenueForMovie);

export default collectorRevenue;
