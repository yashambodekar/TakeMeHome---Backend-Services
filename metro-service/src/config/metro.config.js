
export const METRO_CONFIG = {
    timezone: "Asia/Kolkata",

    operatingHours: {
        start: "06:00",
        end: "23:00"
    },

    frequencySlots: [
        {
            start: "06:00",
            end: "08:00",
            intervalMinutes: 10
        },
        {
            start: "08:00",
            end: "11:00",
            intervalMinutes: 6
        },
        {
            start: "11:00",
            end: "16:00",
            intervalMinutes: 10
        },
        {
            start: "16:00",
            end: "20:00",
            intervalMinutes: 6
        },
        {
            start: "20:00",
            end: "23:00",
            intervalMinutes: 10
        }
    ],

    stationHaltSeconds: 30,

    interchangeTimeMinutes: 5,

    directions: ["FORWARD", "REVERSE"],

    completeJourneyBeforeClosing: true,

    scheduleType: "SIMULATED",

    timetableEffectiveFrom: "2025-08-15"
};
