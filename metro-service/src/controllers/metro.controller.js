
import {
    getAllStations,
    getAllRoutes,
    getSchedules
} from "../services/metro.service.js";

import {
    predictJourney
} from "../services/journey.service.js";

import {
    getCurrentISTTime
} from "../utils/time.utils.js";


// GET /api/metro/stations

export function getStationsController(req, res) {

    const stations = getAllStations();

    return res.status(200).json({
        success: true,
        count: stations.length,
        data: stations
    });
}


// GET /api/metro/routes

export function getRoutesController(req, res) {

    const routes = getAllRoutes();

    return res.status(200).json({
        success: true,
        count: routes.length,
        data: routes
    });
}


// GET /api/metro/schedules

export function getSchedulesController(req, res) {

    const { routeId, direction } = req.query;

    if (
        routeId !== undefined &&
        !["PURPLE", "AQUA"].includes(routeId)
    ) {
        return res.status(400).json({
            success: false,
            code: "INVALID_ROUTE",
            message: "Route must be PURPLE or AQUA"
        });
    }

    if (
        direction !== undefined &&
        !["FORWARD", "REVERSE"].includes(direction)
    ) {
        return res.status(400).json({
            success: false,
            code: "INVALID_DIRECTION",
            message: "Direction must be FORWARD or REVERSE"
        });
    }

    const schedules = getSchedules(
        routeId,
        direction
    );

    return res.status(200).json({
        success: true,
        count: schedules.length,
        data: schedules
    });
}


// POST /api/metro/predict

export function predictJourneyController(req, res) {

    const {
        startStation,
        destinationStation,
        currentTime = getCurrentISTTime()
    } = req.body ?? {};


    // 1. Validate required fields

    if (
        typeof startStation !== "string" ||
        typeof destinationStation !== "string" ||
        !startStation.trim() ||
        !destinationStation.trim()
    ) {
        return res.status(400).json({
            success: false,
            code: "MISSING_REQUIRED_FIELDS",
            message:
                "Start and destination station names are required"
        });
    }


    // 2. Normalize station names

    const normalize = name =>
        name.trim()
            .toLowerCase()
            .replace(/\s+/g, " ");


    // 3. Find station IDs using station names

    const stations = getAllStations();

    const source = stations.find(
        station =>
            normalize(station.name) ===
            normalize(startStation)
    );

    const destination = stations.find(
        station =>
            normalize(station.name) ===
            normalize(destinationStation)
    );

    if (!source || !destination) {
        return res.status(400).json({
            success: false,
            code: "INVALID_STATION",
            message: "Invalid start or destination station name"
        });
    }


    // 4. Predict next available journey

    const result = predictJourney(
        source.stationId,
        destination.stationId,
        currentTime
    );


    // 5. Handle prediction errors

    if (!result.success) {

        const statusCodes = {
            INVALID_STATION: 400,
            SAME_STATION: 400,
            INVALID_TIME: 400,
            NO_TRAIN_AVAILABLE: 404,
            NO_CONNECTING_TRAIN: 404,
            NO_ROUTE_FOUND: 404
        };

        return res.status(
            statusCodes[result.code] || 500
        ).json(result);
    }


    // 6. Identify first train

    const firstLeg = result.interchangeRequired
        ? result.legs[0]
        : result;


    // 7. Return simplified journey response

    return res.status(200).json({

        success: true,

        scheduleType: result.scheduleType,

        journeyType: result.journeyType,

        startStation: source.name,

        destinationStation: destination.name,

        currentTime: result.currentTime,

        trainId: firstLeg.trainId,

        routeName: firstLeg.routeName,

        direction: firstLeg.direction,

        trainArrivalTime:
            firstLeg.journeyStations[0].arrival,

        journeyStartTime:
            result.departureTime,

        destinationReachTime:
            result.predictedArrival,

        waitingTimeSeconds:
            firstLeg.waitingTimeSeconds,

        waitingTimeMinutes:
            firstLeg.waitingTimeMinutes,

        travelTimeSeconds:
            result.travelTimeSeconds,

        travelTimeMinutes:
            result.travelTimeMinutes,

        interchangeRequired:
            result.interchangeRequired,

        interchangeStation:
            result.interchange?.name ?? null,

        interchangeTimeMinutes:
            result.interchangeTimeMinutes ?? 0,

        interchangeWaitingTimeMinutes:
            result.interchangeRequired
                ? result.legs[1].waitingTimeMinutes
                : 0,

        totalTimeSeconds:
            result.totalTimeSeconds,

        totalTimeMinutes:
            result.totalTimeMinutes,

        stopsCount:
            result.stopsCount
    });
}
