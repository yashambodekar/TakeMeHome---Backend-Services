
export function timeToSeconds(time) {
    const [hours, minutes, seconds = 0] =
        time.split(":").map(Number);

    return hours * 3600 + minutes * 60 + seconds;
}

export function secondsToTime(totalSeconds) {
    totalSeconds = Math.round(totalSeconds);

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds = totalSeconds % 60;

    return [
        hours,
        minutes,
        seconds
    ]
        .map(value => String(value).padStart(2, "0"))
        .join(":");
}

export function getCurrentISTTime() {
    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).format(new Date());
}
