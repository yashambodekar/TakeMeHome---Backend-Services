
import {
    OPTIMIZATION_CONFIG
} from "../config/optimization.config.js";


export function evaluateFeasibility(
    vehicle,
    weatherConditions
) {

    const type = vehicle.vehicleType;

    const reasons = [];

    const warnings = [];

    let safetyScore = 100;

    let comfortScore = vehicle.comfortScore;

    let status = "SUITABLE";


    // Use the least favourable weather score

    const weatherScores = weatherConditions.map(
        condition =>

            OPTIMIZATION_CONFIG
                .weatherSuitability[condition]?.[type]
            ??
            OPTIMIZATION_CONFIG
                .weatherSuitability.UNKNOWN[type]
    );

    const weatherScore = weatherScores.length
        ? Math.min(...weatherScores)
        : OPTIMIZATION_CONFIG
            .weatherSuitability.UNKNOWN[type];


    // Heavy rain

    if (weatherConditions.includes("HEAVY_RAIN")) {

        if (type === "BIKE") {

            status = "NOT_RECOMMENDED";

            safetyScore -= 50;

            warnings.push(
                "Increased riding risk during heavy rain"
            );

        } else if (type === "AUTO") {

            safetyScore -= 20;

            warnings.push(
                "Limited protection from heavy rain"
            );

        } else {

            safetyScore -= 10;

            reasons.push(
                "Better protection from heavy rain"
            );
        }
    }


    // Light rain

    if (weatherConditions.includes("LIGHT_RAIN")) {

        if (type === "BIKE") {

            safetyScore -= 20;

            warnings.push(
                "Exposure to rain and wet roads"
            );

        } else {

            reasons.push(
                "Better weather protection than bike"
            );
        }
    }


    // Strong winds

    if (weatherConditions.includes("STRONG_WIND")) {

        if (type === "BIKE") {

            status = "NOT_RECOMMENDED";

            safetyScore -= 40;

            warnings.push(
                "Strong winds may affect riding stability"
            );

        } else if (type === "AUTO") {

            safetyScore -= 25;

        } else {

            safetyScore -= 15;
        }
    }


    // Thunderstorm

    if (weatherConditions.includes("THUNDERSTORM")) {

        status = "NOT_RECOMMENDED";

        safetyScore -= 60;

        warnings.push(
            "Consider postponing travel during thunderstorms"
        );
    }


    // Extreme heat

    if (weatherConditions.includes("EXTREME_HEAT")) {

        if (type === "BIKE") {

            comfortScore -= 30;

            warnings.push(
                "Direct exposure to extreme heat"
            );

        } else if (type === "AUTO") {

            comfortScore -= 15;

        } else {

            reasons.push(
                "Better heat protection if air-conditioned"
            );
        }
    }


    // Poor visibility

    if (weatherConditions.includes("POOR_VISIBILITY")) {

        safetyScore -= type === "BIKE" ? 40 : 25;

        warnings.push(
            "Reduced visibility may affect road safety"
        );
    }


    // Unknown weather

    if (weatherConditions.includes("UNKNOWN")) {

        safetyScore -= 20;

        warnings.push(
            "Weather conditions could not be fully verified"
        );
    }


    // Distance-based comfort

    if (vehicle.distanceKm > 15) {

        if (type === "BIKE") {

            comfortScore -= 30;

            warnings.push(
                "Reduced comfort for long-distance travel"
            );

        } else if (type === "AUTO") {

            comfortScore -= 15;

        } else {

            reasons.push(
                "Better comfort for long-distance travel"
            );
        }
    }


    // Traffic-related explanation

    if (
        ["HIGH", "SEVERE"].includes(
            vehicle.trafficCondition
        ) &&
        type === "BIKE" &&
        vehicle.trafficAdjustmentApplied
    ) {

        reasons.push(
            "Potential travel-time advantage in congestion"
        );
    }


    return {

        vehicleType: type,

        status,

        weatherScore,

        safetyScore: Math.max(
            0,
            Math.min(100, safetyScore)
        ),

        comfortScore: Math.max(
            0,
            Math.min(100, comfortScore)
        ),

        reasons,

        warnings
    };
}
