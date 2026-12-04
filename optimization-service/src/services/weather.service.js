
import {
    OPTIMIZATION_CONFIG
} from "../config/optimization.config.js";

import {
    isValidCoordinate
} from "../utils/validation.utils.js";


// Fetch weather for a single location

export async function getWeather(latitude, longitude) {

    if (!isValidCoordinate({ latitude, longitude })) {
        throw new Error("Invalid coordinates");
    }

    const weatherConfig = OPTIMIZATION_CONFIG.weather;

    const url = new URL(process.env.WEATHER_API_URL);

    url.searchParams.set("latitude", latitude);

    url.searchParams.set("longitude", longitude);

    url.searchParams.set(
        "current",
        weatherConfig.currentParameters.join(",")
    );

    url.searchParams.set(
        "timezone",
        weatherConfig.timezone
    );

    url.searchParams.set(
        "temperature_unit",
        weatherConfig.temperatureUnit
    );

    url.searchParams.set(
        "wind_speed_unit",
        weatherConfig.windSpeedUnit
    );

    url.searchParams.set(
        "precipitation_unit",
        weatherConfig.precipitationUnit
    );


    // Call external API

    const response = await fetch(url, {

        method: "GET",

        signal: AbortSignal.timeout(
            Number(process.env.API_TIMEOUT_MS || 10000)
        )
    });


    // Handle unsuccessful response

    if (!response.ok) {

        throw new Error(
            `Weather API failed: ${response.status}`
        );
    }


    const data = await response.json();

    const current = data.current;

    if (!current) {
        throw new Error("Weather data unavailable");
    }


    // Validate required weather fields

    for (const parameter of weatherConfig.currentParameters) {

        if (!Number.isFinite(current[parameter])) {

            throw new Error(
                `Missing weather parameter: ${parameter}`
            );
        }
    }


    // Normalize API response

    return {

        dataSource: "OPEN_METEO",

        latitude,

        longitude,

        observationTime: current.time,

        intervalSeconds: current.interval,

        temperature: current.temperature_2m,

        feelsLike: current.apparent_temperature,

        humidity: current.relative_humidity_2m,

        precipitationMm: current.precipitation,

        rainMm: current.rain,

        weatherCode: current.weather_code,

        windSpeedKmph: current.wind_speed_10m,

        windGustsKmph: current.wind_gusts_10m,

        isDay: current.is_day === 1
    };
}


// Fetch source and destination weather concurrently

export async function getRouteWeather(source, destination) {

    if (
        !isValidCoordinate(source) ||
        !isValidCoordinate(destination)
    ) {
        throw new Error("Invalid source or destination coordinates");
    }

    const results = await Promise.allSettled([

        getWeather(
            source.latitude,
            source.longitude
        ),

        getWeather(
            destination.latitude,
            destination.longitude
        )
    ]);


    const [sourceResult, destinationResult] = results;

    const sourceWeather =
        sourceResult.status === "fulfilled"
            ? sourceResult.value
            : null;

    const destinationWeather =
        destinationResult.status === "fulfilled"
            ? destinationResult.value
            : null;


    const warnings = [];

    if (!sourceWeather) {
        warnings.push("Source weather unavailable");
    }

    if (!destinationWeather) {
        warnings.push("Destination weather unavailable");
    }


    return {

        success: Boolean(
            sourceWeather || destinationWeather
        ),

        dataStatus:
            sourceWeather && destinationWeather
                ? "COMPLETE"
                : sourceWeather || destinationWeather
                    ? "PARTIAL"
                    : "UNAVAILABLE",

        sourceWeather,

        destinationWeather,

        warnings
    };
}
