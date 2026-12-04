
import {
    optimizeRide
} from "../services/optimization.service.js";


const VEHICLE_TYPE_MAP = {

    CAR: "cab",

    BIKE: "bike",

    AUTO: "auto"
};


export async function recommendRide(req, res) {

    try {

        const {

            start_lat,

            start_lon,

            end_lat,

            end_lon

        } = req.body || {};


        // Transform frontend input

        const source = {

            latitude: start_lat,

            longitude: start_lon
        };

        const destination = {

            latitude: end_lat,

            longitude: end_lon
        };


        // Execute optimization engine

        const result = await optimizeRide(
            source,
            destination
        );


        // Handle unsuccessful optimization

        if (!result.success) {

            const statusCodes = {

                INVALID_COORDINATES: 400,

                IDENTICAL_LOCATIONS: 400,

                ROUTE_UNAVAILABLE: 503,

                WEATHER_UNAVAILABLE: 503,

                TRAVEL_NOT_RECOMMENDED: 422
            };

            return res.status(

                statusCodes[result.errorCode] || 500

            ).json({

                error: result.errorCode,

                message: result.message
            });
        }


        // Log detailed internal rankings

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


        // Transform into frontend output format

        const ranking = result.rankings.map(
            vehicle => ({

                type: VEHICLE_TYPE_MAP[
                    vehicle.vehicleType
                ]
            })
        );


        // Return exact frontend contract

        return res.status(200).json({

            ranking
        });

    } catch (error) {

        console.error(
            "Optimization failed:",
            error.message
        );

        return res.status(500).json({

            error: "INTERNAL_SERVER_ERROR",

            message: "Ride optimization failed"
        });
    }
}
