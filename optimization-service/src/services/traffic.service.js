
import {
    OPTIMIZATION_CONFIG
} from "../config/optimization.config.js";

import {
    isValidCoordinate
} from "../utils/validation.utils.js";


// Round numerical values

function roundToTwo(value) {

    return Number(value.toFixed(2));
}


// Classify traffic conditions

export function classifyTraffic(delayPercentage) {

    if (!Number.isFinite(delayPercentage)) {
        return "UNKNOWN";
    }

    const thresholds =
        OPTIMIZATION_CONFIG.traffic.thresholds;

    if (delayPercentage <= thresholds.low) {
        return "LOW";
    }

    if (delayPercentage <= thresholds.moderate) {
        return "MODERATE";
    }

    if (delayPercentage <= thresholds.high) {
        return "HIGH";
    }

    return "SEVERE";
}


// Fetch route information from TomTom

export async function getRoute(
    source,
    destination,
    travelMode = "car"
) {

    // 1. Validate coordinates

    if (
        !isValidCoordinate(source) ||
        !isValidCoordinate(destination)
    ) {
        throw new Error("Invalid coordinates");
    }

    if (
        source.latitude === destination.latitude &&
        source.longitude === destination.longitude
    ) {
        throw new Error(
            "Source and destination cannot be identical"
        );
    }


    // 2. Validate travel mode

    const supportedModes = Object.values(
        OPTIMIZATION_CONFIG.routing.travelModes
    );

    if (!supportedModes.includes(travelMode)) {

        throw new Error("Unsupported travel mode");
    }


    // 3. Validate environment variables

    const apiKey = process.env.TOMTOM_API_KEY;

    const baseUrl = process.env.TOMTOM_ROUTING_URL;

    if (!apiKey || !baseUrl) {

        throw new Error(
            "TomTom API configuration missing"
        );
    }


    // 4. Construct route coordinates

    const routeCoordinates =
        `${source.latitude},${source.longitude}:` +
        `${destination.latitude},${destination.longitude}`;


    // 5. Construct API URL

    const url = new URL(
        `${baseUrl.replace(/\/+$/, "")}/` +
        `${routeCoordinates}/json`
    );

    url.searchParams.set(
        "apiVersion",
        process.env.TOMTOM_API_VERSION || "2"
    );

    url.searchParams.set("key", apiKey);

    url.searchParams.set(
        "traffic",
        OPTIMIZATION_CONFIG.routing.traffic
    );

    url.searchParams.set(
        "routeType",
        OPTIMIZATION_CONFIG.routing.routeType
    );

    url.searchParams.set(
        "travelMode",
        travelMode
    );


    // 6. Call TomTom API

    const response = await fetch(url, {

        method: "GET",

        headers: {
            Accept: "application/json"
        },

        signal: AbortSignal.timeout(
            Number(process.env.API_TIMEOUT_MS || 10000)
        )
    });


    // 7. Parse API response

    const data = await response.json();

    if (!response.ok) {

        const errorCode =
            data.detailedError?.code || "UNKNOWN";

        throw new Error(
            `TomTom API failed: HTTP ${response.status}, ` +
            `code: ${errorCode}`
        );
    }


    // 8. Extract optimal route

    const route = data.routes?.[0];

    if (!route?.summary) {

        throw new Error("No route found");
    }

    const summary = route.summary;


    // 9. Validate essential response fields

    if (
        !Number.isFinite(summary.lengthInMeters) ||
        summary.lengthInMeters <= 0 ||
        !Number.isFinite(summary.travelTimeInSeconds) ||
        summary.travelTimeInSeconds <= 0
    ) {
        throw new Error("Invalid route summary");
    }


    // 10. Extract traffic information

    const distanceMeters = summary.lengthInMeters;

    const travelTimeSeconds =
        summary.travelTimeInSeconds;

    const trafficDelaySeconds =
        Number.isFinite(summary.trafficDelayInSeconds) &&
        summary.trafficDelayInSeconds >= 0
            ? summary.trafficDelayInSeconds
            : null;

    const trafficLengthMeters =
        Number.isFinite(summary.trafficLengthInMeters)
            ? summary.trafficLengthInMeters
            : null;


    // 11. Calculate traffic delay percentage

    const delayPercentage =
        trafficDelaySeconds !== null
            ? roundToTwo(
                trafficDelaySeconds /
                travelTimeSeconds * 100
            )
            : null;


    // 12. Calculate estimated average speed

    const averageSpeedKmph = roundToTwo(
        (distanceMeters / 1000) /
        (travelTimeSeconds / 3600)
    );


    // 13. Return normalized response

    return {

        dataSource: "TOMTOM_ORBIS_V2",

        travelMode,

        distanceMeters,

        distanceKm: roundToTwo(
            distanceMeters / 1000
        ),

        travelTimeSeconds,

        travelTimeMinutes: roundToTwo(
            travelTimeSeconds / 60
        ),

        trafficDelaySeconds,

        trafficDelayMinutes:
            trafficDelaySeconds !== null
                ? roundToTwo(trafficDelaySeconds / 60)
                : null,

        trafficLengthMeters,

        trafficLengthKm:
            trafficLengthMeters !== null
                ? roundToTwo(trafficLengthMeters / 1000)
                : null,

        delayPercentage,

        trafficCondition:
            classifyTraffic(delayPercentage),

        averageSpeedKmph,

        departureTime: summary.departureTime,

        arrivalTime: summary.arrivalTime
    };
}


// Fetch car and motorcycle routes concurrently

export async function getRouteTraffic(
    source,
    destination
) {

    try {

        const carRoute = await getRoute(
            source,
            destination,
            "car"
        );

        return {
            success: true,
            dataStatus: "COMPLETE",
            carRoute,
            warnings: []
        };

    } catch (error) {

        return {
            success: false,
            dataStatus: "UNAVAILABLE",
            carRoute: null,
            warnings: [
                `Car route unavailable: ${error.message}`
            ]
        };
    }
}