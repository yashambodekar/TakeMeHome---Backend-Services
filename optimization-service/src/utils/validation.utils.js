export function isValidCoordinate(location) {

    if (!location || typeof location !== "object") {
        return false;
    }

    const { latitude, longitude } = location;

    return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
    );
}