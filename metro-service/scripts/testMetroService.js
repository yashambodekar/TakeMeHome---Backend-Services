
import assert from "node:assert/strict";

import {
    predictDirectJourney
} from "../src/services/metro.service.js";


// Test 1: Forward journey

const test1 = predictDirectJourney(
    "P01",
    "P14",
    "06:00:00"
);

assert.equal(test1.success, true);
assert.equal(test1.trainId, "PL-F-001");
assert.equal(test1.predictedArrival, "06:34:00");

console.log("PASS: Forward journey");
console.log(JSON.stringify(test1, null, 2));


// Test 2: Reverse journey

const test2 = predictDirectJourney(
    "A11",
    "INT01",
    "10:04:00"
);

assert.equal(test2.success, true);
assert.equal(test2.direction, "REVERSE");
assert.equal(test2.routeId, "AQUA");

console.log("PASS: Reverse journey");
console.log(JSON.stringify(test2, null, 2));


// Test 3: Missed train

const test3 = predictDirectJourney(
    "P01",
    "P14",
    "06:00:01"
);

assert.equal(test3.success, true);
assert.equal(test3.trainId, "PL-F-002");
assert.equal(test3.departureTime, "06:10:00");

console.log("PASS: Missed train");


// Test 4: Before opening hours

const test4 = predictDirectJourney(
    "P01",
    "P14",
    "05:50:00"
);

assert.equal(test4.success, true);
assert.equal(test4.departureTime, "06:00:00");
assert.equal(test4.waitingTimeSeconds, 600);

console.log("PASS: Before opening hours");


// Test 5: After closing hours

const test5 = predictDirectJourney(
    "P01",
    "P14",
    "23:10:00"
);

assert.equal(test5.success, false);
assert.equal(test5.code, "NO_TRAIN_AVAILABLE");

console.log("PASS: After closing hours");


// Test 6: Invalid station

const test6 = predictDirectJourney(
    "XYZ",
    "P14",
    "10:00:00"
);

assert.equal(test6.code, "INVALID_STATION");

console.log("PASS: Invalid station");


// Test 7: Same station

const test7 = predictDirectJourney(
    "P01",
    "P01",
    "10:00:00"
);

assert.equal(test7.code, "SAME_STATION");

console.log("PASS: Same station");


// Test 8: Interchange required

const test8 = predictDirectJourney(
    "A01",
    "P14",
    "10:00:00"
);

assert.equal(test8.code, "INTERCHANGE_REQUIRED");

console.log("PASS: Interchange detection");


// Test 9: Invalid time

const test9 = predictDirectJourney(
    "P01",
    "P14",
    "25:90:00"
);

assert.equal(test9.code, "INVALID_TIME");

console.log("PASS: Invalid time");


console.log("\nAll 9 tests passed!");
