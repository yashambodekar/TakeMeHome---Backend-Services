import {
    OPTIMIZATION_CONFIG
} from "../config/optimization.config.js";


export function estimateFare(
    vehicleType,
    distanceKm,
    travelTimeMinutes
) {

    const vehicle =
        OPTIMIZATION_CONFIG.vehicles[vehicleType];

    if (!vehicle) {
        throw new Error("Invalid vehicle type");
    }

    if (
        !Number.isFinite(distanceKm) ||
        !Number.isFinite(travelTimeMinutes) ||
        distanceKm < 0 ||
        travelTimeMinutes < 0
    ) {
        throw new Error("Invalid fare parameters");
    }

    const fareConfig = vehicle.fare;

    const distanceCharge =
        distanceKm * fareConfig.perKm;

    const timeCharge =
        travelTimeMinutes * fareConfig.perMinute;

    const calculatedFare =
        fareConfig.baseFare +
        distanceCharge +
        timeCharge;

    const finalFare = Math.max(
        calculatedFare,
        fareConfig.minimumFare
    );

    return {

        currency: "INR",

        estimatedFare: Math.round(finalFare),

        dataType: "HEURISTIC",

        breakdown: {
            baseFare: fareConfig.baseFare,
            distanceCharge: Number(
                distanceCharge.toFixed(2)
            ),
            timeCharge: Number(
                timeCharge.toFixed(2)
            ),
            minimumFare: fareConfig.minimumFare
        }
    };
}