
import fs from "node:fs";

import {
    UBER_CONFIG
} from "../src/config/driver.config.js";


// Load metro stations from existing metro service

const stations = JSON.parse(
    fs.readFileSync(
        new URL(
            "../../metro-service/src/data/stations.json",
            import.meta.url
        ),
        "utf-8"
    )
);


// Generate random number within range

function randomBetween(min, max) {

    return Math.random() * (max - min) + min;
}


// Round to two decimal places

function roundToTwo(value) {

    return Number(value.toFixed(2));
}


// Calculate estimated pickup time

function calculatePickupTime(distance, speed) {

    return Math.round(
        (distance / speed) * 3600
    );
}


// Generate dummy drivers

function generateDrivers() {

    const drivers = [];

    let driverNumber = 1;

    for (const station of stations) {

        for (
            let i = 0;
            i < UBER_CONFIG.driversPerStation;
            i++
        ) {

            const distanceKm = roundToTwo(
                randomBetween(
                    UBER_CONFIG.minimumDistanceKm,
                    UBER_CONFIG.maximumDistanceKm
                )
            );

            const averageSpeedKmph = Math.round(
                randomBetween(
                    UBER_CONFIG.minimumSpeedKmph,
                    UBER_CONFIG.maximumSpeedKmph
                )
            );

            const estimatedPickupTimeSeconds =
                calculatePickupTime(
                    distanceKm,
                    averageSpeedKmph
                );

            const driverId =
                `DRV-${String(driverNumber).padStart(3, "0")}`;

            const driver = {

                driverId,

                stationId: station.stationId,

                stationName: station.name,

                distanceKm,

                averageSpeedKmph,

                estimatedPickupTimeSeconds,

                isAvailable: true,

                vehicleType: "CAB",

                dataType: UBER_CONFIG.dataType
            };

            drivers.push(driver);

            driverNumber++;
        }
    }

    return drivers;
}


// Save generated dataset

function saveDrivers(drivers) {

    const outputPath = new URL(
        "../src/data/drivers.json",
        import.meta.url
    );

    fs.writeFileSync(
        outputPath,
        JSON.stringify(drivers, null, 2),
        "utf-8"
    );
}


// Execute generator

const drivers = generateDrivers();

saveDrivers(drivers);

console.log("Drivers generated successfully!");

console.log(
    `Total metro stations: ${stations.length}`
);

console.log(
    `Drivers per station: ${UBER_CONFIG.driversPerStation}`
);

console.log(
    `Total drivers: ${drivers.length}`
);


// Verify station-wise distribution

for (const station of stations) {

    const stationDrivers = drivers.filter(
        driver =>
            driver.stationId === station.stationId
    );

    console.log(
        `${station.name}: ${stationDrivers.length} drivers`
    );
}
