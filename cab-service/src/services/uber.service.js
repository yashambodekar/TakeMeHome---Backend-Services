
import fs from "node:fs";

import {
    UBER_CONFIG
} from "../config/driver.config.js";


// Load driver dataset once during startup

const drivers = JSON.parse(
    fs.readFileSync(
        new URL("../data/drivers.json", import.meta.url),
        "utf-8"
    )
);


// Normalize station name

function normalizeName(name) {
    return name.trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}


// Create station-wise driver map

const stationDriverMap = new Map();

for (const driver of drivers) {

    const stationName = normalizeName(
        driver.stationName
    );

    if (!stationDriverMap.has(stationName)) {

        stationDriverMap.set(stationName, []);
    }

    stationDriverMap.get(stationName).push(driver);
}


// Get all drivers

export function getAllDrivers() {
    return drivers;
}


// Get average pickup ETA

export function predictPickupTime(stationName) {

    // 1. Validate input

    if (
        typeof stationName !== "string" ||
        !stationName.trim()
    ) {
        return {
            success: false,
            code: "INVALID_STATION",
            message: "Station name is required"
        };
    }


    // 2. Find drivers associated with station

    const stationDrivers = stationDriverMap.get(
        normalizeName(stationName)
    );

    if (!stationDrivers) {
        return {
            success: false,
            code: "STATION_NOT_FOUND",
            message: "Invalid metro station name"
        };
    }


    // 3. Filter available drivers

    const availableDrivers = stationDrivers.filter(
        driver => driver.isAvailable
    );

    if (availableDrivers.length === 0) {
        return {
            success: false,
            code: "NO_DRIVERS_AVAILABLE",
            message: "No available drivers near this station"
        };
    }


    // 4. Sort drivers by distance

    availableDrivers.sort(
        (a, b) =>
            a.distanceKm - b.distanceKm ||
            a.driverId.localeCompare(b.driverId)
    );


    // 5. Select top 5 nearest drivers

    const selectedDrivers = availableDrivers.slice(
        0,
        UBER_CONFIG.topDriversCount
    );


    // 6. Calculate total pickup time

    const totalPickupTimeSeconds =
        selectedDrivers.reduce(
            (total, driver) =>
                total + driver.estimatedPickupTimeSeconds,
            0
        );


    // 7. Calculate average pickup time

    const averagePickupTimeSeconds = Math.round(
        totalPickupTimeSeconds /
        selectedDrivers.length
    );

    const averagePickupTimeMinutes = Number(
        (averagePickupTimeSeconds / 60).toFixed(2)
    );


    // 8. Return response

    return {
        success: true,

        dataType: UBER_CONFIG.dataType,

        stationId: stationDrivers[0].stationId,

        stationName: stationDrivers[0].stationName,

        totalDriversCount: stationDrivers.length,

        availableDriversCount: availableDrivers.length,

        selectedDriversCount: selectedDrivers.length,

        averagePickupTimeSeconds,

        averagePickupTimeMinutes,

        selectedDrivers: selectedDrivers.map(driver => ({

            driverId: driver.driverId,

            distanceKm: driver.distanceKm,

            averageSpeedKmph: driver.averageSpeedKmph,

            estimatedPickupTimeSeconds:
                driver.estimatedPickupTimeSeconds,

            estimatedPickupTimeMinutes: Number(
                (
                    driver.estimatedPickupTimeSeconds / 60
                ).toFixed(2)
            )
        }))
    };
}
