
import {
    OPTIMIZATION_CONFIG
} from "../config/optimization.config.js";


export function normalizeLowerIsBetter(
    value,
    minimumValue
) {

    if (
        !Number.isFinite(value) ||
        !Number.isFinite(minimumValue) ||
        value <= 0 ||
        minimumValue <= 0
    ) {
        throw new Error("Invalid normalization values");
    }

    return Math.min(
        100,
        (minimumValue / value) * 100
    );
}


export function calculateWeightedScore(scores) {

    const weights =
        OPTIMIZATION_CONFIG.scoringWeights;

    const finalScore =

        scores.travelTime * weights.travelTime +

        scores.cost * weights.cost +

        scores.weather * weights.weather +

        scores.safety * weights.safety +

        scores.comfort * weights.comfort;

    return Number(finalScore.toFixed(2));
}
