
import assert from "node:assert/strict";

import {
    predictJourney
} from "../src/services/journey.service.js";

import {
    timeToSeconds
} from "../src/utils/time.utils.js";


// Test 1: Direct journey

const test1 = predictJourney(
    "P01",
    "P14",
    "06:00:00"
);

assert.equal(test1.success, true);
assert.equal(test1.journeyType, "DIRECT");
assert.equal(test1.predictedArrival, "06:34:00");

console.log("PASS: Direct journey");


// Test 2: Aqua to Purple interchange

const test2 = predictJourney(
    "A01",
    "P14",
    "10:00:00"
);

assert.equal(test2.success, true);
assert.equal(test2.journeyType, "INTERCHANGE");
assert.equal(test2.interchange.stationId, "INT01");
assert.equal(test2.legs.length, 2);
assert.equal(test2.legs[0].routeId, "AQUA");
assert.equal(test2.legs[1].routeId, "PURPLE");

console.log("PASS: Aqua to Purple interchange");


// Test 3: Purple to Aqua interchange

const test3 = predictJourney(
    "P14",
    "A16",
    "10:00:00"
);

assert.equal(test3.success, true);
assert.equal(test3.journeyType, "INTERCHANGE");
assert.equal(test3.legs[0].routeId, "PURPLE");
assert.equal(test3.legs[1].routeId, "AQUA");

console.log("PASS: Purple to Aqua interchange");


// Test 4: Interchange walking time respected

const firstArrival = timeToSeconds(
    test2.legs[0].predictedArrival
);

const secondDeparture = timeToSeconds(
    test2.legs[1].departureTime
);

assert.ok(
    secondDeparture >=
    firstArrival + test2.interchangeTimeSeconds
);

console.log("PASS: Interchange buffer respected");


// Test 5: Total duration consistency

assert.equal(
    test2.totalTimeSeconds,
    test2.waitingTimeSeconds
    + test2.travelTimeSeconds
    + test2.interchangeTimeSeconds
);

console.log("PASS: Journey duration consistency");


// Test 6: Interchange station as source

const test6 = predictJourney(
    "INT01",
    "P14",
    "10:00:00"
);

assert.equal(test6.success, true);
assert.equal(test6.journeyType, "DIRECT");

console.log("PASS: Interchange station as source");


// Test 7: Interchange station as destination

const test7 = predictJourney(
    "A01",
    "INT01",
    "10:00:00"
);

assert.equal(test7.success, true);
assert.equal(test7.journeyType, "DIRECT");

console.log("PASS: Interchange station as destination");


// Test 8: No connecting trains

const test8 = predictJourney(
    "A01",
    "P14",
    "23:10:00"
);

assert.equal(test8.success, false);
assert.equal(test8.code, "NO_CONNECTING_TRAIN");

console.log("PASS: No connecting trains");


// Test 9: Invalid station

const test9 = predictJourney(
    "XYZ",
    "P14",
    "10:00:00"
);

assert.equal(test9.code, "INVALID_STATION");

console.log("PASS: Invalid station");


// Test 10: Invalid time

const test10 = predictJourney(
    "A01",
    "P14",
    "26:00:00"
);

assert.equal(test10.code, "INVALID_TIME");

console.log("PASS: Invalid time");


console.log("\nAll 10 tests passed!");

console.log("\nSample interchange journey:");

console.log(JSON.stringify(test2, null, 2));
