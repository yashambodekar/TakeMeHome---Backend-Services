import express from "express";

import {
    recommendRide
} from "../controllers/optimization.controller.js";


const router = express.Router();


router.post("/recommend", recommendRide);


export default router;