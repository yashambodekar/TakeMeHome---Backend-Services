
import {
    getAllStations,
    predictDirectJourney
} from "./metro.service.js";

import {
    timeToSeconds,
    secondsToTime,
    getCurrentISTTime
} from "../utils/time.utils.js";

import {
    METRO_CONFIG
} from "../config/metro.config.js";


const stations = getAllStations();

const stationMap = new Map(
    stations.map(station => [
        station.stationId,
        station
    ])
);


// Convert seconds to minutes

function toMinutes(seconds) {
    return Number((seconds / 60).toFixed(2));
}


// Find possible interchange stations

function findInterchangeStations(
    source,
    destination
) {

    return stations.filter(station => {

        if (!station.isInterchange) {
            return false;
        }

        const connectsSource = source.lines.some(
            line => station.lines.includes(line)
        );

        const connectsDestination =
            destination.lines.some(
                line => station.lines.includes(line)
            );

        return connectsSource && connectsDestination;
    });
}


// Main journey prediction function

export function predictJourney(
    sourceStationId,
    destinationStationId,
    currentTime = getCurrentISTTime()
) {

    // 1. Try direct journey first

    const directJourney = predictDirectJourney(
        sourceStationId,
        destinationStationId,
        currentTime
    );

    if (directJourney.success) {
        return directJourney;
    }


    // Return validation errors directly

    if (
        directJourney.code !== "INTERCHANGE_REQUIRED"
    ) {
        return directJourney;
    }


    // 2. Find source and destination

    const source = stationMap.get(sourceStationId);

    const destination = stationMap.get(
        destinationStationId
    );


    // 3. Find possible interchange stations

    const interchangeStations =
        findInterchangeStations(
            source,
            destination
        );

    if (interchangeStations.length === 0) {
        return {
            success: false,
            code: "NO_ROUTE_FOUND",
            message: "No connecting metro route found"
        };
    }


    // 4. Calculate possible interchange journeys

    let bestJourney = null;

    let earliestArrival = Infinity;

    const currentSeconds = timeToSeconds(
        currentTime
    );

    const interchangeSeconds =
        METRO_CONFIG.interchangeTimeMinutes * 60;


    for (const interchange of interchangeStations) {

        // First leg: source to interchange

        const firstLeg = predictDirectJourney(
            sourceStationId,
            interchange.stationId,
            currentTime
        );

        if (!firstLeg.success) {
            continue;
        }


        // Calculate time passenger reaches
        // the second platform

        const interchangeArrivalSeconds =
            timeToSeconds(
                firstLeg.predictedArrival
            );

        const secondLegReadySeconds =
            interchangeArrivalSeconds
            + interchangeSeconds;


        // Do not search beyond the current day

        if (secondLegReadySeconds >= 86400) {
            continue;
        }

        const secondLegReadyTime = secondsToTime(
            secondLegReadySeconds
        );


        // Second leg: interchange to destination

        const secondLeg = predictDirectJourney(
            interchange.stationId,
            destinationStationId,
            secondLegReadyTime
        );

        if (!secondLeg.success) {
            continue;
        }


        // Calculate final arrival

        const finalArrivalSeconds = timeToSeconds(
            secondLeg.predictedArrival
        );


        // Select journey with earliest final arrival

        if (finalArrivalSeconds < earliestArrival) {

            earliestArrival = finalArrivalSeconds;

            bestJourney = {
                interchange,
                firstLeg,
                secondLeg,
                secondLegReadyTime,
                finalArrivalSeconds
            };
        }
    }


    // 5. Handle unavailable connecting trains

    if (!bestJourney) {
        return {
            success: false,
            code: "NO_CONNECTING_TRAIN",
            message:
                "No complete connecting journey available today"
        };
    }


    // 6. Calculate total journey durations

    const {
        interchange,
        firstLeg,
        secondLeg,
        secondLegReadyTime,
        finalArrivalSeconds
    } = bestJourney;

    const totalWaitingSeconds =
        firstLeg.waitingTimeSeconds
        + secondLeg.waitingTimeSeconds;

    const totalTravelSeconds =
        firstLeg.travelTimeSeconds
        + secondLeg.travelTimeSeconds;

    const totalTimeSeconds =
        finalArrivalSeconds - currentSeconds;


    // 7. Return complete journey

    return {
        success: true,

        journeyType: "INTERCHANGE",

        scheduleType: "SIMULATED",

        source: {
            stationId: source.stationId,
            name: source.name
        },

        destination: {
            stationId: destination.stationId,
            name: destination.name
        },

        currentTime,

        departureTime: firstLeg.departureTime,

        predictedArrival:
            secondLeg.predictedArrival,

        interchangeRequired: true,

        interchangeCount: 1,

        interchange: {
            stationId: interchange.stationId,
            name: interchange.name,

            arrivalTime:
                firstLeg.predictedArrival,

            readyTime: secondLegReadyTime,

            nextTrainDeparture:
                secondLeg.departureTime,

            walkingTimeMinutes:
                METRO_CONFIG.interchangeTimeMinutes,

            fromLine: firstLeg.routeId,

            toLine: secondLeg.routeId
        },

        waitingTimeSeconds: totalWaitingSeconds,

        travelTimeSeconds: totalTravelSeconds,

        interchangeTimeSeconds: interchangeSeconds,

        totalTimeSeconds,

        waitingTimeMinutes:
            toMinutes(totalWaitingSeconds),

        travelTimeMinutes:
            toMinutes(totalTravelSeconds),

        interchangeTimeMinutes:
            toMinutes(interchangeSeconds),

        totalTimeMinutes:
            toMinutes(totalTimeSeconds),

        stopsCount:
            firstLeg.stopsCount
            + secondLeg.stopsCount,

        legs: [
            {
                legNumber: 1,
                ...firstLeg
            },
            {
                legNumber: 2,
                ...secondLeg
            }
        ]
    };
}
