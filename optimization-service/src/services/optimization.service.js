
import {
    getRouteWeather
} from "./weather.service.js";

import {
    getRouteTraffic
} from "./traffic.service.js";

import {
    estimateAllVehicles
} from "./vehicle.service.js";

import {
    classifyRouteWeather
} from "./weatherClassification.service.js";

import {
    evaluateFeasibility
} from "./feasibility.service.js";

import {
    normalizeLowerIsBetter,
    calculateWeightedScore
} from "../utils/scoring.utils.js";

import {
    isValidCoordinate
} from "../utils/validation.utils.js";


// Rank vehicles using route and weather data

export function rankVehicles(
    carRoute,
    routeWeather
) {

    // 1. Classify weather

    const weather = classifyRouteWeather(
        routeWeather
    );


    // 2. Generate vehicle profiles

    const vehicleResult = estimateAllVehicles(
        carRoute
    );

    const vehicles = vehicleResult.vehicles;


    // 3. Evaluate feasibility

    const evaluatedVehicles = vehicles.map(
        vehicle => ({

            ...vehicle,

            feasibility: evaluateFeasibility(
                vehicle,
                weather.combinedConditions
            )
        })
    );


    // 4. Identify suitable vehicles

    const suitableVehicles = evaluatedVehicles.filter(

        vehicle =>
            vehicle.feasibility.status !==
            "NOT_RECOMMENDED"
    );


    // 5. Determine normalization reference

    const referenceVehicles = suitableVehicles.length
        ? suitableVehicles
        : evaluatedVehicles;

    const minimumTime = Math.min(

        ...referenceVehicles.map(
            vehicle => vehicle.travelTimeSeconds
        )
    );

    const minimumFare = Math.min(

        ...referenceVehicles.map(
            vehicle => vehicle.estimatedFare
        )
    );


    // 6. Calculate weighted scores

    const scoredVehicles = evaluatedVehicles.map(
        vehicle => {

            const feasibility = vehicle.feasibility;

            const scores = {

                travelTime: normalizeLowerIsBetter(
                    vehicle.travelTimeSeconds,
                    minimumTime
                ),

                cost: normalizeLowerIsBetter(
                    vehicle.estimatedFare,
                    minimumFare
                ),

                weather: feasibility.weatherScore,

                safety: feasibility.safetyScore,

                comfort: feasibility.comfortScore
            };

            const score = calculateWeightedScore(
                scores
            );

            const reasons = [
                ...feasibility.reasons
            ];

            if (
                vehicle.travelTimeSeconds === minimumTime
            ) {

                reasons.push(
                    "Shortest estimated travel duration among suitable options"
                );
            }

            if (
                vehicle.estimatedFare === minimumFare
            ) {

                reasons.push(
                    "Lowest estimated fare among suitable options"
                );
            }

            return {

                vehicleType: vehicle.vehicleType,

                vehicleName: vehicle.vehicleName,

                score,

                status: feasibility.status,

                estimatedFare: vehicle.estimatedFare,

                travelTimeSeconds:
                    vehicle.travelTimeSeconds,

                travelTimeMinutes:
                    vehicle.travelTimeMinutes,

                distanceKm: vehicle.distanceKm,

                scores,

                reasons,

                warnings: feasibility.warnings,

                dataSources: vehicle.dataSources
            };
        }
    );


    // 7. Sort vehicles

    scoredVehicles.sort((a, b) => {

        const aRestricted =
            a.status === "NOT_RECOMMENDED" ? 1 : 0;

        const bRestricted =
            b.status === "NOT_RECOMMENDED" ? 1 : 0;


        // Safety restrictions take priority

        if (aRestricted !== bRestricted) {

            return aRestricted - bRestricted;
        }


        // Higher weighted score first

        if (a.score !== b.score) {

            return b.score - a.score;
        }


        // Tie-breaker: lower travel time

        if (
            a.travelTimeSeconds !== b.travelTimeSeconds
        ) {

            return (
                a.travelTimeSeconds -
                b.travelTimeSeconds
            );
        }


        // Tie-breaker: lower fare

        if (a.estimatedFare !== b.estimatedFare) {

            return a.estimatedFare - b.estimatedFare;
        }

        return a.vehicleType.localeCompare(
            b.vehicleType
        );
    });


    // 8. Assign final ranks

    const rankings = scoredVehicles.map(
        (vehicle, index) => ({

            rank: index + 1,

            ...vehicle
        })
    );


    return {

        success: suitableVehicles.length > 0,

        recommendedVehicle: suitableVehicles.length
            ? rankings[0].vehicleType
            : null,

        route: carRoute,

        weather,

        rankings,

        warnings: [
            ...vehicleResult.warnings,
            ...(routeWeather?.warnings || [])
        ]
    };
}


// Complete optimization pipeline

export async function optimizeRide(
    source,
    destination
) {

    if (
        !isValidCoordinate(source) ||
        !isValidCoordinate(destination)
    ) {

        return {

            success: false,

            errorCode: "INVALID_COORDINATES",

            message: "Invalid source or destination"
        };
    }


    if (
        source.latitude === destination.latitude &&
        source.longitude === destination.longitude
    ) {

        return {

            success: false,

            errorCode: "IDENTICAL_LOCATIONS",

            message: "Source and destination must differ"
        };
    }


    // Fetch weather and traffic concurrently

    const results = await Promise.allSettled([

        getRouteWeather(source, destination),

        getRouteTraffic(source, destination)
    ]);

    const [weatherResult, trafficResult] = results;

    const weather =

        weatherResult.status === "fulfilled"

            ? weatherResult.value

            : {

                dataStatus: "UNAVAILABLE",

                sourceWeather: null,

                destinationWeather: null,

                warnings: [
                    "Weather service unavailable"
                ]
            };

    const traffic =

        trafficResult.status === "fulfilled"

            ? trafficResult.value

            : null;


    // Routing data is mandatory

    if (!traffic?.carRoute) {

        return {

            success: false,

            errorCode: "ROUTE_UNAVAILABLE",

            message: "Unable to obtain route information"
        };
    }


    // Do not issue a normal ranking without weather

    if (weather.dataStatus !== "COMPLETE") {

        return {

            success: false,

            errorCode: "WEATHER_UNAVAILABLE",

            message: "Unable to verify weather at both locations"
        };
    }


    const result = rankVehicles(
        traffic.carRoute,
        weather
    );

    if (!result.success) {

        return {

            ...result,

            errorCode: "TRAVEL_NOT_RECOMMENDED",

            message: "Current weather conditions warrant postponing travel"
        };
    }

    return result;
}
