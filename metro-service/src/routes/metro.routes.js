
import express from "express";

import {
    getStationsController,
    getRoutesController,
    getSchedulesController,
    predictJourneyController
} from "../controllers/metro.controller.js";

const router = express.Router();

router.get(
    "/stations",
    getStationsController
);

router.get(
    "/routes",
    getRoutesController
);

router.get(
    "/schedules",
    getSchedulesController
);

router.post(
    "/predict",
    predictJourneyController
);

export default router;
