
import assert from "node:assert/strict";

import {
    rankVehicles
} from "../src/services/optimization.service.js";


const route = {

    dataSource: "TEST_FIXTURE",

    distanceMeters: 7423,

    travelTimeSeconds: 1800,

    trafficDelaySeconds: 900,

    trafficCondition: "SEVERE"
};


const clearWeather = {

    temperature: 25,

    feelsLike: 26,

    rainMm: 0,

    precipitationMm: 0,

    weatherCode: 0,

    intervalSeconds: 900,

    windSpeedKmph: 5,

    windGustsKmph: 10
};


function createWeather(weather) {

    return {

        success: true,

        dataStatus: "COMPLETE",

        sourceWeather: weather,

        destinationWeather: weather,

        warnings: []
    };
}


function printResult(result) {

    console.table(

        result.rankings.map(vehicle => ({

            Rank: vehicle.rank,

            Vehicle: vehicle.vehicleType,

            Score: vehicle.score,

            ETA: vehicle.travelTimeMinutes,

            Fare: vehicle.estimatedFare,

            Status: vehicle.status
        }))
    );
}


// TEST 1: Clear weather and high traffic

console.log("\nTEST 1: Clear weather");

const clearResult = rankVehicles(

    route,

    createWeather(clearWeather)
);

assert.equal(clearResult.rankings.length, 3);

assert.equal(clearResult.recommendedVehicle, "BIKE");

printResult(clearResult);

console.log("TEST 1 PASSED");


// TEST 2: Heavy rain

console.log("\nTEST 2: Heavy rain");

const rainResult = rankVehicles(

    route,

    createWeather({

        ...clearWeather,

        rainMm: 3,

        precipitationMm: 3,

        weatherCode: 65
    })
);

assert.equal(rainResult.recommendedVehicle, "CAR");

assert.equal(
    rainResult.rankings[2].vehicleType,
    "BIKE"
);

assert.equal(
    rainResult.rankings[2].status,
    "NOT_RECOMMENDED"
);

printResult(rainResult);

console.log("TEST 2 PASSED");


// TEST 3: Extreme heat

console.log("\nTEST 3: Extreme heat");

const heatResult = rankVehicles(

    route,

    createWeather({

        ...clearWeather,

        temperature: 42,

        feelsLike: 45
    })
);

assert.equal(
    heatResult.recommendedVehicle,
    "CAR"
);

printResult(heatResult);

console.log("TEST 3 PASSED");


// TEST 4: Thunderstorm

console.log("\nTEST 4: Thunderstorm");

const stormResult = rankVehicles(

    route,

    createWeather({

        ...clearWeather,

        weatherCode: 95
    })
);

assert.equal(stormResult.success, false);

assert.equal(
    stormResult.recommendedVehicle,
    null
);

assert.ok(

    stormResult.rankings.every(

        vehicle =>
            vehicle.status === "NOT_RECOMMENDED"
    )
);

printResult(stormResult);

console.log("TEST 4 PASSED");


// TEST 5: Different endpoint weather

console.log("\nTEST 5: Destination heavy rain");

const mixedResult = rankVehicles(

    route,

    {

        dataStatus: "COMPLETE",

        sourceWeather: clearWeather,

        destinationWeather: {

            ...clearWeather,

            weatherCode: 65,

            rainMm: 3,

            precipitationMm: 3
        },

        warnings: []
    }
);

assert.equal(
    mixedResult.recommendedVehicle,
    "CAR"
);

printResult(mixedResult);

console.log("TEST 5 PASSED");


// TEST 6: Ranking integrity

console.log("\nTEST 6: Ranking integrity");

for (const result of [

    clearResult,

    rainResult,

    heatResult,

    stormResult,

    mixedResult

]) {

    assert.equal(result.rankings.length, 3);

    assert.equal(

        new Set(

            result.rankings.map(
                vehicle => vehicle.vehicleType
            )

        ).size,

        3
    );

    assert.ok(

        result.rankings.every(

            vehicle =>

                vehicle.score >= 0 &&

                vehicle.score <= 100
        )
    );
}

console.log("TEST 6 PASSED");

console.log("\nALL 6 TESTS PASSED!");
