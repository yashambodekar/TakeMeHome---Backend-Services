
import "dotenv/config";

import {
    getRouteWeather
} from "../src/services/weather.service.js";


async function testWeatherService() {

    try {

        const source = {

            latitude: 18.5074,

            longitude: 73.8077
        };

        const destination = {

            latitude: 18.5018,

            longitude: 73.8636
        };


        console.log("Fetching route weather...");

        const start = Date.now();


        const result = await getRouteWeather(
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
                "Weather Service test passed!"
            );

        } else {

            console.error(
                "Weather Service test incomplete!"
            );

            process.exitCode = 1;
        }

    } catch (error) {

        console.error(
            "Weather Service test failed:",
            error.message
        );

        process.exitCode = 1;
    }
}


testWeatherService();
