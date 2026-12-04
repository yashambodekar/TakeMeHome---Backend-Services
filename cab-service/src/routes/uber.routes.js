
import express from "express";

import {
    getDriversController,
    predictPickupTimeController
} from "../controllers/uber.controller.js";

const router = express.Router();


// Get all simulated drivers

router.get(
    "/drivers",
    getDriversController
);


// Predict average pickup ETA

router.post(
    "/predict",
    predictPickupTimeController
);


export default router;
