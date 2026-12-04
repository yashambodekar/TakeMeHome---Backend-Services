import {
    OPTIMIZATION_CONFIG
} from "../config/optimization.config.js";

import {
    estimateFare
} from "./fare.service.js";


function roundToTwo(value) {
    return Number(value.toFixed(2));
}


function validateRoute(carRoute) {

    if (!carRoute) {
        throw new Error("Car route data unavailable");
    }

    if (
        !Number.isFinite(carRoute.distanceMeters) ||
        carRoute.distanceMeters <= 0 ||
        !Number.isFinite(carRoute.travelTimeSeconds) ||
        carRoute.travelTimeSeconds <= 0
    ) {
        throw new Error("Invalid route information");
    }
}


// Estimate vehicle-specific travel time

export function estimateTravelTime(vehicleType, carRoute) {

    validateRoute(carRoute);

    const vehicle =
        OPTIMIZATION_CONFIG.vehicles[vehicleType];

    if (!vehicle) {
        throw new Error("Invalid vehicle type");
    }

    const carTravelTime = carRoute.travelTimeSeconds;

    // Car ETA comes directly from TomTom

    if (vehicleType === "CAR") {

        return {
            travelTimeSeconds: carTravelTime,
            dataType: "API_BASED",
            trafficAdjustmentApplied: false
        };
    }

    const hasTrafficDelay =
        Number.isFinite(carRoute.trafficDelaySeconds) &&
        carRoute.trafficDelaySeconds >= 0 &&
        carRoute.trafficDelaySeconds <= carTravelTime;

    // Fallback if traffic delay is unavailable

    if (!hasTrafficDelay) {

        return {
            travelTimeSeconds: Math.max(
                1,
                Math.round(
                    carTravelTime *
                    vehicle.baselineTimeMultiplier
                )
            ),
            dataType: "HEURISTIC",
            trafficAdjustmentApplied: false
        };
    }

    const trafficDelay = carRoute.trafficDelaySeconds;

    const baselineTravelTime =
        carTravelTime - trafficDelay;

    const estimatedTravelTime =
        baselineTravelTime *
        vehicle.baselineTimeMultiplier
        +
        trafficDelay *
        vehicle.trafficDelayMultiplier;

    return {
        travelTimeSeconds: Math.max(
            1,
            Math.round(estimatedTravelTime)
        ),
        dataType: "HEURISTIC",
        trafficAdjustmentApplied: true
    };
}


// Generate individual vehicle profile

export function generateVehicleProfile(vehicleType, carRoute) {

    validateRoute(carRoute);

    const vehicle =
        OPTIMIZATION_CONFIG.vehicles[vehicleType];

    if (!vehicle) {
        throw new Error("Invalid vehicle type");
    }

    const distanceKm = carRoute.distanceMeters / 1000;

    const travelEstimate = estimateTravelTime(
        vehicleType,
        carRoute
    );

    const travelTimeSeconds =
        travelEstimate.travelTimeSeconds;

    const travelTimeMinutes =
        travelTimeSeconds / 60;

    const averageSpeedKmph =
        distanceKm / (travelTimeSeconds / 3600);

    const fare = estimateFare(
        vehicleType,
        distanceKm,
        travelTimeMinutes
    );

    return {

        vehicleType,

        vehicleName: vehicle.name,

        distanceKm: roundToTwo(distanceKm),

        distanceDataType:
            vehicleType === "CAR"
                ? "API_BASED"
                : "CAR_ROUTE_ASSUMPTION",

        travelTimeSeconds,

        travelTimeMinutes:
            roundToTwo(travelTimeMinutes),

        averageSpeedKmph:
            roundToTwo(averageSpeedKmph),

        estimatedFare: fare.estimatedFare,

        currency: fare.currency,

        fareBreakdown: fare.breakdown,

        comfortScore: vehicle.comfortScore,

        weatherProtectionScore:
            vehicle.weatherProtectionScore,

        trafficCondition:
            carRoute.trafficCondition || "UNKNOWN",

        dataSources: {
            travelTime: travelEstimate.dataType,
            fare: fare.dataType,
            route: carRoute.dataSource
        },

        trafficAdjustmentApplied:
            travelEstimate.trafficAdjustmentApplied
    };
}


// Generate profiles for all three vehicles

export function estimateAllVehicles(carRoute) {

    validateRoute(carRoute);

    const vehicleTypes = Object.keys(
        OPTIMIZATION_CONFIG.vehicles
    );

    const vehicles = vehicleTypes.map(
        vehicleType => generateVehicleProfile(
            vehicleType,
            carRoute
        )
    );

    return {

        success: true,

        totalVehicles: vehicles.length,

        vehicles,

        warnings: [
            "Bike and auto travel times are estimated.",
            "All fares are heuristic estimates.",
            "Bike and auto use the car route distance.",
            "Pickup waiting time is not included."
        ]
    };
}