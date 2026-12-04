export const OPTIMIZATION_CONFIG = {

    weather: {

        currentParameters: [
            "temperature_2m",
            "apparent_temperature",
            "relative_humidity_2m",
            "precipitation",
            "rain",
            "weather_code",
            "wind_speed_10m",
            "wind_gusts_10m",
            "is_day"
        ],

        timezone: "Asia/Kolkata",
        temperatureUnit: "celsius",
        windSpeedUnit: "kmh",
        precipitationUnit: "mm"
    },

    routing: {

        routeType: "fast",

        traffic: "live",

        travelModes: {
            CAR: "car",
        }
    },

    traffic: {

        thresholds: {
            low: 10,
            moderate: 25,
            high: 40
        }
    }
    ,

    weatherThresholds: {

    extremeHeat: 40,

    highTemperature: 35,

    strongWind: 40,

    strongWindGust: 60,

    heavyRainPerHour: 7.5
},

scoringWeights: {

    travelTime: 0.30,

    cost: 0.20,

    weather: 0.25,

    safety: 0.15,

    comfort: 0.10
},

weatherSuitability: {

    CLEAR: {
        BIKE: 100,
        AUTO: 95,
        CAR: 100
    },

    CLOUDY: {
        BIKE: 100,
        AUTO: 95,
        CAR: 100
    },

    LIGHT_RAIN: {
        BIKE: 40,
        AUTO: 80,
        CAR: 100
    },

    HEAVY_RAIN: {
        BIKE: 10,
        AUTO: 45,
        CAR: 95
    },

    EXTREME_HEAT: {
        BIKE: 25,
        AUTO: 55,
        CAR: 100
    },

    HIGH_TEMPERATURE: {
        BIKE: 65,
        AUTO: 80,
        CAR: 100
    },

    STRONG_WIND: {
        BIKE: 25,
        AUTO: 50,
        CAR: 90
    },

    THUNDERSTORM: {
        BIKE: 0,
        AUTO: 20,
        CAR: 50
    },

    POOR_VISIBILITY: {
        BIKE: 30,
        AUTO: 50,
        CAR: 70
    },

    UNKNOWN: {
        BIKE: 40,
        AUTO: 60,
        CAR: 75
    }
}
,

vehicles: {

    BIKE: {
        name: "Bike",

        baselineTimeMultiplier: 1.0,
        trafficDelayMultiplier: 0.65,

        fare: {
            baseFare: 20,
            perKm: 8,
            perMinute: 0.5,
            minimumFare: 25
        },

        comfortScore: 45,
        weatherProtectionScore: 10
    },

    AUTO: {
        name: "Auto Rickshaw",

        baselineTimeMultiplier: 1.15,
        trafficDelayMultiplier: 0.85,

        fare: {
            baseFare: 25,
            perKm: 13,
            perMinute: 0.5,
            minimumFare: 30
        },

        comfortScore: 70,
        weatherProtectionScore: 65
    },

    CAR: {
        name: "Car",

        baselineTimeMultiplier: 1.0,
        trafficDelayMultiplier: 1.0,

        fare: {
            baseFare: 50,
            perKm: 18,
            perMinute: 1,
            minimumFare: 60
        },

        comfortScore: 95,
        weatherProtectionScore: 100
    }
}

};