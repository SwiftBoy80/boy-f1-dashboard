console.log("BOY PIT WALL v4 GELADEN");

let currentSessionType = "";
let countdownInterval = null;
let lastRaceControlMessage = "";

const teamColors = {
    "Red Bull Racing": "#3671C6",
    "McLaren": "#FF8000",
    "Ferrari": "#E80020",
    "Mercedes": "#27F4D2",
    "Aston Martin": "#229971",
    "Williams": "#64C4FF",
    "Alpine": "#0093CC",
    "Haas F1 Team": "#B6BABD",
    "Kick Sauber": "#52E252",
    "Sauber": "#52E252",
    "Audi": "#BB0000",
    "Cadillac": "#0047AB",
    "Racing Bulls": "#6692FF"
};

function getSessionCode(sessionName) {

    if (!sessionName) {
        return "-";
    }

    const session = sessionName.toLowerCase();

    if (session.includes("practice 1")) return "FP1";
    if (session.includes("practice 2")) return "FP2";
    if (session.includes("practice 3")) return "FP3";

    if (session.includes("sprint qualifying")) {
        return "SQ";
    }

    if (session.includes("sprint")) {
        return "SPRINT";
    }

    if (session.includes("qualifying")) {
        return "QUALI";
    }

    if (session.includes("race")) {
        return "RACE";
    }

    return sessionName;
}

async function loadSession() {

    const response = await fetch(
        "https://api.openf1.org/v1/sessions?session_key=latest"
    );

    const data = await response.json();

    console.log("Session:", data);

    if (!data || data.length === 0) {
        return;
    }

    const session = data[0];

    currentSessionType = session.session_name;

    const sessionCode =
        getSessionCode(
            session.session_name
        );

    document.getElementById(
        "sessionName"
    ).textContent =
        session.session_name || "-";

    document.getElementById(
        "circuitName"
    ).textContent =
        session.circuit_short_name || "-";

    document.getElementById(
        "countryName"
    ).textContent =
        session.country_name || "-";

    document.getElementById(
        "eventName"
    ).textContent =
        session.meeting_name || "-";

    document.getElementById(
        "sessionTitle"
    ).textContent =
        sessionCode;
}

async function loadNextSession() {

    try {

        const response = await fetch(
            "https://api.openf1.org/v1/sessions"
        );

        if (!response.ok) {
            return;
        }

        const sessions =
            await response.json();

        const now =
            new Date();

        const futureSessions =
            sessions.filter(session => {

                return (
                    new Date(session.date_start) >
                    now
                );

            });

        futureSessions.sort((a, b) => {

            return (
                new Date(a.date_start) -
                new Date(b.date_start)
            );

        });

        if (!futureSessions.length) {
            return;
        }

        const nextSession =
            futureSessions[0];

        const sessionCode =
            getSessionCode(
                nextSession.session_name
            );

        document.getElementById(
            "nextSessionName"
        ).textContent =
            sessionCode;

        const localDate =
            new Date(
                nextSession.date_start
            );

        document.getElementById(
            "nextSessionTime"
        ).textContent =
            localDate.toLocaleString(
                "nl-NL",
                {
                    weekday: "short",
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );

        startCountdown(
            nextSession.date_start
        );

    }
    catch (error) {

        console.error(
            "Countdown fout",
            error
        );

    }

}

function startCountdown(targetDate) {

    if (countdownInterval) {

        clearInterval(
            countdownInterval
        );

    }

    const countdownElement =
        document.getElementById(
            "countdown"
        );

    countdownInterval =
        setInterval(() => {

            const now =
                new Date();

            const target =
                new Date(targetDate);

            const diff =
                target - now;

            if (diff <= 0) {

                countdownElement.textContent =
                    "LIVE";

                return;

            }

            const totalSeconds =
                Math.floor(diff / 1000);

            const days =
                Math.floor(
                    totalSeconds / 86400
                );

            const hours =
                Math.floor(
                    (totalSeconds % 86400) / 3600
                );

            const minutes =
                Math.floor(
                    (totalSeconds % 3600) / 60
                );

            const seconds =
                totalSeconds % 60;

            if (days > 0) {

                countdownElement.textContent =
                    `${days}d ${hours}h`;

            }
            else {

                countdownElement.textContent =
                    `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

            }

        }, 1000);

}

async function loadRaceControl() {

    try {

        const response = await fetch(
            "https://api.openf1.org/v1/race_control?session_key=latest"
        );

        if (!response.ok) {
            return;
        }

        const data =
            await response.json();

        if (
            !Array.isArray(data) ||
            data.length === 0
        ) {
            return;
        }

        const latest =
            data[data.length - 1];

        console.log(
            "Race Control:",
            latest
        );

        updateTrackStatus(
            latest
        );

    }
    catch (error) {

        console.error(
            "Race Control fout",
            error
        );

    }

}

function updateTrackStatus(message) {

    const status =
        document.getElementById(
            "trackStatus"
        );

    const detail =
        document.getElementById(
            "trackMessage"
        );

    if (!status || !detail) {
        return;
    }

    const text =
        JSON.stringify(message)
            .toUpperCase();

    let title =
        "🟢 TRACK CLEAR";

    let cssClass =
        "trackStatus status-green";

    if (
        text.includes(
            "RED FLAG"
        )
    ) {

        title =
            "🔴 RED FLAG";

        cssClass =
            "trackStatus status-red";

    }
    else if (
        text.includes(
            "SAFETY CAR"
        )
    ) {

        title =
            "🚨 SAFETY CAR";

        cssClass =
            "trackStatus status-sc";

    }
    else if (
        text.includes(
            "VIRTUAL SAFETY CAR"
        )
    ) {

        title =
            "⚫ VSC";

        cssClass =
            "trackStatus status-vsc";

    }
    else if (
        text.includes(
            "YELLOW"
        )
    ) {

        title =
            "🟡 YELLOW FLAG";

        cssClass =
            "trackStatus status-yellow";

    }

    status.className =
        cssClass;

    status.textContent =
        title;

    detail.textContent =
        message.message ||
        message.category ||
        "Track clear";

    if (
        detail.textContent !==
        lastRaceControlMessage
    ) {

        console.log(
            "Nieuwe Race Control:",
            detail.textContent
        );

        lastRaceControlMessage =
            detail.textContent;

    }

}

async function loadLatestPositions() {

    const response = await fetch(
        "https://api.openf1.org/v1/position?session_key=latest"
    );

    if (!response.ok) {

        console.warn(
            "Positions endpoint fout:",
            response.status
        );

        return {};
    }

    const positions =
        await response.json();

    console.log(
        "Position records:",
        positions.length
    );

    const latestPositions = {};

    positions.forEach(position => {

        const driverNumber =
            position.driver_number;

        if (
            !latestPositions[
                driverNumber
            ] ||
            new Date(position.date) >
            new Date(
                latestPositions[
                    driverNumber
                ].date
            )
        ) {

            latestPositions[
                driverNumber
            ] = position;

        }

    });

    return latestPositions;
}

async function loadLatestLaps() {

    try {

        const response = await fetch(
            "https://api.openf1.org/v1/laps?session_key=latest"
        );

        if (!response.ok) {

            console.warn(
                "Laps endpoint fout:",
                response.status
            );

            return {};
        }

        const laps =
            await response.json();

        if (!Array.isArray(laps)) {

            console.warn(
                "Laps response geen array"
            );

            return {};
        }

        console.log(
            "Lap records:",
            laps.length
        );

        const latestLaps = {};

        laps.forEach(lap => {

            const driverNumber =
                lap.driver_number;

            if (
                !latestLaps[
                    driverNumber
                ]
            ) {

                latestLaps[
                    driverNumber
                ] = lap;

                return;
            }

            const currentDate =
                new Date(
                    lap.date_start ||
                    "1900-01-01"
                );

            const latestDate =
                new Date(
                    latestLaps[
                        driverNumber
                    ].date_start ||
                    "1900-01-01"
                );

            if (
                currentDate >
                latestDate
            ) {

                latestLaps[
                    driverNumber
                ] = lap;

            }

        });

        return latestLaps;

    }
    catch (error) {

        console.warn(
            "Laps laden mislukt",
            error
        );

        return {};
    }

}

async function loadDrivers() {

    const response = await fetch(
        "https://api.openf1.org/v1/drivers?session_key=latest"
    );

    const drivers =
        await response.json();

    console.log(
        "Drivers:",
        drivers.length
    );

    const positions =
        await loadLatestPositions();

    const laps =
        await loadLatestLaps();

    const leaderboard =
        drivers.map(driver => {

            const positionData =
                positions[
                    driver.driver_number
                ];

            const lapData =
                laps[
                    driver.driver_number
                ];

            return {

                ...driver,

                position:
                    positionData
                        ? positionData.position
                        : driver.driver_number,

                lapTime:
                    lapData?.lap_duration
                        ? lapData.lap_duration.toFixed(3)
                        : "---"

            };

        });

    leaderboard.sort(
        (a, b) =>
            a.position - b.position
    );

    const driverList =
        document.getElementById(
            "driverList"
        );

    driverList.innerHTML = "";

    leaderboard.forEach(driver => {

        const row =
            document.createElement("div");

        row.className =
            "driver";

        const color =
            teamColors[
                driver.team_name
            ] || "#FFFFFF";

        row.innerHTML = `
            <div class="position"
                 style="color:${color}">
                P${driver.position}
            </div>

            <div class="driverCode">
                ${driver.name_acronym}
            </div>

            <div class="lapTime">
                ${driver.lapTime}
            </div>

            <div class="team"
                 style="color:${color}">
                ${driver.team_name}
            </div>
        `;

        driverList.appendChild(
            row
        );

    });

}

async function loadDashboard() {

    try {

        document.getElementById(
            "raceStatus"
        ).textContent =
            "🟢 LIVE";

        await loadSession();

        await loadNextSession();

        await loadRaceControl();

        await loadDrivers();

        document.getElementById(
            "lastUpdate"
        ).textContent =
            new Date()
                .toLocaleTimeString(
                    "nl-NL"
                );

    }
    catch (error) {

        console.error(error);

        document.getElementById(
            "raceStatus"
        ).textContent =
            "🔴 OFFLINE";

    }

}

loadDashboard();

setInterval(() => {

    loadDashboard();

}, 30000);
