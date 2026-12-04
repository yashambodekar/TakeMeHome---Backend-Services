
import {
    getAllDrivers,
    predictPickupTime
} from "../services/uber.service.js";


// GET /api/uber/drivers

export function getDriversController(req, res) {

    const drivers = getAllDrivers();

    return res.status(200).json({
        success: true,
        count: drivers.length,
        data: drivers
    });
}


// POST /api/uber/predict

export function predictPickupTimeController(req, res) {

    const { stationName } = req.body ?? {};


    // Call business logic

    const result = predictPickupTime(stationName);


    // Handle errors

    if (!result.success) {

        const statusCodes = {

            INVALID_STATION: 400,

            STATION_NOT_FOUND: 404,

            NO_DRIVERS_AVAILABLE: 404
        };

        return res.status(
            statusCodes[result.code] || 500
        ).json(result);
    }


    // Return successful prediction

    return res.status(200).json(result);
}
