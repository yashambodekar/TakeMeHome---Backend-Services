
import fs from "node:fs";

import { METRO_CONFIG } from
    "../src/config/metro.config.js";

import {
    timeToSeconds,
    secondsToTime
} from "../src/utils/time.utils.js";


// Load datasets

const routes = JSON.parse(
    fs.readFileSync(
        new URL(
            "../src/data/routes.json",
            import.meta.url
        ),
        "utf-8"
    )
);

const stations = JSON.parse(
    fs.readFileSync(
        new URL(
            "../src/data/stations.json",
            import.meta.url
        ),
        "utf-8"
    )
);

const stationMap = new Map(
    stations.map(station => [
        station.stationId,
        station
    ])
);


// 1. Generate terminal departure times

function generateDepartureTimes() {
    const departureTimes = [];

    for (const slot of METRO_CONFIG.frequencySlots) {

        const start = timeToSeconds(slot.start);
        const end = timeToSeconds(slot.end);

        const interval =
            slot.intervalMinutes * 60;

        for (
            let time = start;
            time < end;
            time += interval
        ) {
            departureTimes.push(time);
        }
    }

    return [...new Set(departureTimes)]
        .sort((a, b) => a - b);
}


// 2. Generate a single train journey

function generateTrainJourney(
    route,
    direction,
    departureTime,
    trainNumber
) {

    const stationIds =
        direction === "FORWARD"
            ? [...route.stations]
            : [...route.stations].reverse();

    const totalStations = stationIds.length;

    const totalJourneySeconds =
        route.totalTravelTimeMinutes * 60;

    const haltSeconds =
        METRO_CONFIG.stationHaltSeconds;

    const totalHaltSeconds =
        (totalStations - 2) * haltSeconds;

    const movementSeconds =
        totalJourneySeconds - totalHaltSeconds;

    const totalSegments = totalStations - 1;

    const segmentSeconds =
        movementSeconds / totalSegments;

    const journey = [];

    for (let i = 0; i < totalStations; i++) {

        const station = stationMap.get(
            stationIds[i]
        );

        if (!station) {
            throw new Error(
                `Unknown station: ${stationIds[i]}`
            );
        }

        const arrivalSeconds =
            departureTime
            + Math.round(i * segmentSeconds)
            + Math.max(0, i - 1) * haltSeconds;

        const isFirstStation = i === 0;

        const isLastStation =
            i === totalStations - 1;

        const departureSeconds =
            isLastStation
                ? null
                : isFirstStation
                    ? departureTime
                    : arrivalSeconds + haltSeconds;

        journey.push({
            stationId: station.stationId,
            stationName: station.name,
            sequence: i + 1,

            arrival: secondsToTime(
                arrivalSeconds
            ),

            departure:
                departureSeconds === null
                    ? null
                    : secondsToTime(
                        departureSeconds
                    )
        });
    }

    const routePrefix =
        route.routeId === "PURPLE" ? "PL" : "AL";

    const directionPrefix =
        direction === "FORWARD" ? "F" : "R";

    const trainId =
        `${routePrefix}-${directionPrefix}-` +
        String(trainNumber).padStart(3, "0");

    return {
        trainId,
        routeId: route.routeId,
        routeName: route.name,
        direction,

        sourceStationId: stationIds[0],

        destinationStationId:
            stationIds[totalStations - 1],

        departureTime:
            secondsToTime(departureTime),

        arrivalTime:
            secondsToTime(
                departureTime + totalJourneySeconds
            ),

        totalTravelTimeMinutes:
            route.totalTravelTimeMinutes,

        scheduleType: METRO_CONFIG.scheduleType,

        stations: journey
    };
}


// 3. Generate all train journeys

function generateSchedules() {

    const schedules = [];

    const departureTimes =
        generateDepartureTimes();

    const closingTime = timeToSeconds(
        METRO_CONFIG.operatingHours.end
    );

    for (const route of routes) {

        for (
            const direction of METRO_CONFIG.directions
        ) {

            let trainNumber = 1;

            for (const departureTime of departureTimes) {

                const finalArrival =
                    departureTime
                    + route.totalTravelTimeMinutes * 60;

                if (
                    METRO_CONFIG.completeJourneyBeforeClosing
                    && finalArrival > closingTime
                ) {
                    continue;
                }

                const train = generateTrainJourney(
                    route,
                    direction,
                    departureTime,
                    trainNumber
                );

                schedules.push(train);

                trainNumber++;
            }
        }
    }

    return schedules;
}


// 4. Save schedules to JSON

function saveSchedules(schedules) {

    const outputPath = new URL(
        "../src/data/schedules.json",
        import.meta.url
    );

    fs.writeFileSync(
        outputPath,
        JSON.stringify(schedules, null, 2),
        "utf-8"
    );

    console.log(
        "Schedules generated successfully!"
    );

    console.log(
        "Total train journeys:",
        schedules.length
    );

    for (const route of routes) {

        for (
            const direction of METRO_CONFIG.directions
        ) {

            const count = schedules.filter(
                train =>
                    train.routeId === route.routeId
                    && train.direction === direction
            ).length;

            console.log(
                `${route.name} | ${direction}: ${count}`
            );
        }
    }
}


// Execute generator

const schedules = generateSchedules();

saveSchedules(schedules);
