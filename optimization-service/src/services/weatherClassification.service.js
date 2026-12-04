
import {
    OPTIMIZATION_CONFIG
} from "../config/optimization.config.js";


export function classifyWeather(weather) {

    if (!weather) {
        return ["UNKNOWN"];
    }

    const thresholds =
        OPTIMIZATION_CONFIG.weatherThresholds;

    const conditions = [];

    const code = weather.weatherCode;


    // Convert interval rainfall to hourly equivalent

    const rainPerHour =
        Number.isFinite(weather.intervalSeconds) &&
        weather.intervalSeconds > 0
            ? weather.rainMm *
              (3600 / weather.intervalSeconds)
            : null;


    // Thunderstorm

    if ([95, 96, 99].includes(code)) {

        conditions.push("THUNDERSTORM");
    }


    // Heavy rain

    if (
        [65, 67, 82].includes(code) ||
        (
            rainPerHour !== null &&
            rainPerHour >= thresholds.heavyRainPerHour
        )
    ) {

        conditions.push("HEAVY_RAIN");

    } else if (
        weather.rainMm > 0 ||
        weather.precipitationMm > 0 ||
        [51, 53, 55, 56, 57, 61, 63, 66, 80, 81]
            .includes(code)
    ) {

        conditions.push("LIGHT_RAIN");
    }


    // Temperature conditions

    const temperature = Math.max(
        weather.temperature,
        weather.feelsLike
    );

    if (temperature >= thresholds.extremeHeat) {

        conditions.push("EXTREME_HEAT");

    } else if (
        temperature >= thresholds.highTemperature
    ) {

        conditions.push("HIGH_TEMPERATURE");
    }


    // Wind conditions

    if (
        weather.windSpeedKmph >= thresholds.strongWind ||
        weather.windGustsKmph >= thresholds.strongWindGust
    ) {

        conditions.push("STRONG_WIND");
    }


    // Fog

    if ([45, 48].includes(code)) {

        conditions.push("POOR_VISIBILITY");
    }


    // Normal weather

    if (conditions.length === 0) {

        if ([0, 1].includes(code)) {

            conditions.push("CLEAR");

        } else if ([2, 3].includes(code)) {

            conditions.push("CLOUDY");

        } else {

            conditions.push("UNKNOWN");
        }
    }

    return conditions;
}


// Combine source and destination conditions

export function classifyRouteWeather(routeWeather) {

    const sourceConditions = classifyWeather(
        routeWeather?.sourceWeather
    );

    const destinationConditions = classifyWeather(
        routeWeather?.destinationWeather
    );

    const combinedConditions = [

        ...new Set([
            ...sourceConditions,
            ...destinationConditions
        ])
    ];

    return {

        dataStatus:
            routeWeather?.dataStatus || "UNAVAILABLE",

        sourceConditions,

        destinationConditions,

        combinedConditions,

        travelAdvisory:
            combinedConditions.includes("THUNDERSTORM")
                ? "CONSIDER_POSTPONING"
                : "NORMAL"
    };
}
