
import "dotenv/config";

import {
    getRouteTraffic
} from "../src/services/traffic.service.js";


async function testTrafficService() {

    try {

        const source = {

            latitude: 18.5074,

            longitude: 73.8077
        };

        const destination = {

            latitude: 18.5018,

            longitude: 73.8636
        };

        console.log("Fetching route traffic...");

        const start = Date.now();

        const result = await getRouteTraffic(
            source,
            destination
        );

        console.log(
            JSON.stringify(result, null, 2)
        );

        console.log(
            `Execution time: ${Date.now() - start} ms`
        );

        if (result.dataStatus === "COMPLETE") {

            console.log(
                "Traffic Service test passed!"
            );

        } else if (result.carRoute) {

            console.log(
                "Car routing passed. Motorcycle routing unavailable."
            );

        } else {

            console.error(
                "Car routing test failed!"
            );

            process.exitCode = 1;
        }

    } catch (error) {

        console.error(
            "Traffic Service test failed:",
            error.message
        );

        process.exitCode = 1;
    }
}

testTrafficService();
