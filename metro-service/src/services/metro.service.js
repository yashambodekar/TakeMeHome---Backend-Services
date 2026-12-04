
import fs from "node:fs";

import {
    timeToSeconds,
    getCurrentISTTime
} from "../utils/time.utils.js";


// Load datasets once during startup

const stations = JSON.parse(
    fs.readFileSync(
        new URL("../data/stations.json", import.meta.url),
        "utf-8"
    )
);

const routes = JSON.parse(
    fs.readFileSync(
        new URL("../data/routes.json", import.meta.url),
        "utf-8"
    )
);

const schedules = JSON.parse(
    fs.readFileSync(
        new URL("../data/schedules.json", import.meta.url),
        "utf-8"
    )
);


// Station lookup map

const stationMap = new Map(
    stations.map(station => [
        station.stationId,
        station
    ])
);


// Get all stations

export function getAllStations() {
    return stations;
}


// Get all routes

export function getAllRoutes() {
    return routes;
}


// Predict direct metro journey

export function predictDirectJourney(
    sourceStationId,
    destinationStationId,
    currentTime = getCurrentISTTime()
) {

    // 1. Validate stations

    const source = stationMap.get(sourceStationId);

    const destination = stationMap.get(
        destinationStationId
    );

    if (!source || !destination) {
        return {
            success: false,
            code: "INVALID_STATION",
            message: "Invalid source or destination station"
        };
    }

    if (sourceStationId === destinationStationId) {
        return {
            success: false,
            code: "SAME_STATION",
            message: "Source and destination cannot be same"
        };
    }


    // 2. Validate current time

    const timePattern =
        /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

    if (
        typeof currentTime !== "string" ||
        !timePattern.test(currentTime)
    ) {
        return {
            success: false,
            code: "INVALID_TIME",
            message: "Time must be HH:mm or HH:mm:ss"
        };
    }

    const currentSeconds = timeToSeconds(currentTime);


    // 3. Check whether direct route exists

    const commonLines = source.lines.filter(
        line => destination.lines.includes(line)
    );

    if (commonLines.length === 0) {
        return {
            success: false,
            code: "INTERCHANGE_REQUIRED",
            message: "Passenger needs to change metro lines",
            interchangeRequired: true
        };
    }


    // 4. Find best upcoming train

    let bestTrain = null;

    let earliestDeparture = Infinity;

    for (const train of schedules) {

        if (!commonLines.includes(train.routeId)) {
            continue;
        }

        const sourceIndex = train.stations.findIndex(
            station =>
                station.stationId === sourceStationId
        );

        const destinationIndex = train.stations.findIndex(
            station =>
                station.stationId === destinationStationId
        );


        // Validate station order

        if (
            sourceIndex === -1 ||
            destinationIndex === -1 ||
            sourceIndex >= destinationIndex
        ) {
            continue;
        }

        const sourceStop = train.stations[sourceIndex];

        const destinationStop =
            train.stations[destinationIndex];

        if (sourceStop.departure === null) {
            continue;
        }

        const departureSeconds = timeToSeconds(
            sourceStop.departure
        );

        const arrivalSeconds = timeToSeconds(
            destinationStop.arrival
        );


        // Ignore trains that have departed

        if (departureSeconds < currentSeconds) {
            continue;
        }


        // Select earliest upcoming departure

        if (departureSeconds < earliestDeparture) {

            earliestDeparture = departureSeconds;

            bestTrain = {
                train,
                sourceStop,
                destinationStop,
                departureSeconds,
                arrivalSeconds,
                sourceIndex,
                destinationIndex
            };
        }
    }


    // 5. Handle unavailable trains

    if (!bestTrain) {
        return {
            success: false,
            code: "NO_TRAIN_AVAILABLE",
            message: "No upcoming train available today"
        };
    }


    // 6. Calculate journey details

    const waitingSeconds =
        bestTrain.departureSeconds - currentSeconds;

    const travelSeconds =
        bestTrain.arrivalSeconds -
        bestTrain.departureSeconds;

    const totalSeconds =
        bestTrain.arrivalSeconds - currentSeconds;


    // 7. Return prediction

    return {
        success: true,

        journeyType: "DIRECT",

        scheduleType: "SIMULATED",

        trainId: bestTrain.train.trainId,

        routeId: bestTrain.train.routeId,

        routeName: bestTrain.train.routeName,

        direction: bestTrain.train.direction,

        source: {
            stationId: source.stationId,
            name: source.name
        },

        destination: {
            stationId: destination.stationId,
            name: destination.name
        },

        currentTime,

        departureTime:
            bestTrain.sourceStop.departure,

        predictedArrival:
            bestTrain.destinationStop.arrival,

        waitingTimeSeconds: waitingSeconds,

        travelTimeSeconds: travelSeconds,

        totalTimeSeconds: totalSeconds,

        waitingTimeMinutes:
            Number((waitingSeconds / 60).toFixed(2)),

        travelTimeMinutes:
            Number((travelSeconds / 60).toFixed(2)),

        totalTimeMinutes:
            Number((totalSeconds / 60).toFixed(2)),

        stopsCount:
            bestTrain.destinationIndex -
            bestTrain.sourceIndex,

        journeyStations:
            bestTrain.train.stations.slice(
                bestTrain.sourceIndex,
                bestTrain.destinationIndex + 1
            ),

        interchangeRequired: false
    };
}


export function getSchedules(routeId, direction) {

    return schedules.filter(train => {

        if (routeId && train.routeId !== routeId) {
            return false;
        }

        if (direction && train.direction !== direction) {
            return false;
        }

        return true;
    });
}

