console.log("BOY PIT WALL v5 GELADEN");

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

    if (!sessionName) return "-";

    const session =
        sessionName.toLowerCase();

    if (session.includes("practice 1")) return "FP1";
    if (session.includes("practice 2")) return "FP2";
    if (session.includes("practice 3")) return "FP3";

    if (session.includes("sprint qualifying")) return "SQ";
    if (session.includes("sprint")) return "SPRINT";
    if (session.includes("qualifying")) return "QUALI";
    if (session.includes("race")) return "RACE";

    return sessionName;
}

async function loadSession() {

    const response = await fetch(
        "https://api.openf1.org/v1/sessions?session_key=latest"
    );

    const data = await response.json();

    if (!Array.isArray(data) || !data.length) {
        return;
    }

    const session = data[0];

    currentSessionType =
        session.session_name;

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

    const currentMeeting =
        document.getElementById(
            "currentMeeting"
        );

    if (currentMeeting) {

        currentMeeting.textContent =
            session.meeting_name || "-";

    }

    document.getElementById(
        "sessionTitle"
    ).textContent =
        sessionCode;

    const now =
        new Date();

    const sessionStart =
        session.date_start
            ? new Date(session.date_start)
            : null;

    const sessionEnd =
        session.date_end
            ? new Date(session.date_end)
            : null;

    let state = "COUNTDOWN";

    if (
        sessionStart &&
        sessionEnd
    ) {

        if (
            now >= sessionStart &&
            now <= sessionEnd
        ) {

            state = "LIVE";

        }
        else if (
            now > sessionEnd
        ) {

            state = "FINISHED";

        }

    }

    const sessionState =
        document.getElementById(
            "sessionState"
        );

    if (sessionState) {

        sessionState.textContent =
            state;

        if (state === "LIVE") {

            sessionState.style.color =
                "#27F4D2";

        }
        else if (
            state === "FINISHED"
        ) {

            sessionState.style.color =
                "#FFD600";

        }
        else {

            sessionState.style.color =
                "#64C4FF";

        }

    }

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

        if (!Array.isArray(sessions)) {
            return;
        }

        const now =
            new Date();

        const futureSessions =
            sessions.filter(session =>
                new Date(
                    session.date_start
                ) > now
            );

        futureSessions.sort((a, b) =>
            new Date(a.date_start) -
            new Date(b.date_start)
        );

        if (!futureSessions.length) {
            return;
        }

        const nextSession =
            futureSessions[0];

        const nextMeeting =
            document.getElementById(
                "nextMeetingName"
            );

        if (nextMeeting) {

            nextMeeting.textContent =
                nextSession.meeting_name ||
                "-";

        }

        document.getElementById(
            "nextSessionName"
        ).textContent =
            getSessionCode(
                nextSession.session_name
            );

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

            const diff =
                new Date(targetDate) -
                new Date();

            if (diff <= 0) {

                countdownElement.textContent =
                    "LIVE";

                return;

            }

            const totalSeconds =
                Math.floor(
                    diff / 1000
                );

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
            !data.length
        ) {
            return;
        }

        const latest =
            data[data.length - 1];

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
        text.includes("RED FLAG")
    ) {

        title =
            "🔴 RED FLAG";

        cssClass =
            "trackStatus status-red";

    }
    else if (
        text.includes("SAFETY CAR")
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
        text.includes("YELLOW")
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

    lastRaceControlMessage =
        detail.textContent;

}

async function loadLatestPositions() {

    try {

        const response = await fetch(
            "https://api.openf1.org/v1/position?session_key=latest"
        );

        if (!response.ok) {
            return {};
        }

        const positions =
            await response.json();

        if (!Array.isArray(positions)) {
            return {};
        }

        const latestPositions = {};

        positions.forEach(position => {

            const driverNumber =
                position.driver_number;

            if (
                !latestPositions[driverNumber] ||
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
    catch {

        return {};

    }

}

async function loadLatestLaps() {

    try {

        const response = await fetch(
            "https://api.openf1.org/v1/laps?session_key=latest"
        );

        if (!response.ok) {
            return {};
        }

        const laps =
            await response.json();

        if (!Array.isArray(laps)) {
            return {};
        }

        const latestLaps = {};

        laps.forEach(lap => {

            const driverNumber =
                lap.driver_number;

            if (
                !latestLaps[driverNumber]
            ) {

                latestLaps[
                    driverNumber
                ] = lap;

                return;
            }

            const current =
                new Date(
                    lap.date_start ||
                    "1900-01-01"
                );

            const latest =
                new Date(
                    latestLaps[
                        driverNumber
                    ].date_start ||
                    "1900-01-01"
                );

            if (current > latest) {

                latestLaps[
                    driverNumber
                ] = lap;

            }

        });

        return latestLaps;

    }
    catch {

        return {};

    }

}

async function loadDrivers() {

    const driverList =
        document.getElementById(
            "driverList"
        );

    if (!driverList) {
        return;
    }

    driverList.innerHTML = "";

    const sessionState =
        document.getElementById(
            "sessionState"
        )?.textContent;

    const driversResponse =
        await fetch(
            "https://api.openf1.org/v1/drivers?session_key=latest"
        );

    if (!driversResponse.ok) {
        return;
    }

    const drivers =
        await driversResponse.json();

    if (!Array.isArray(drivers)) {
        return;
    }

    const driverMap = {};

    drivers.forEach(driver => {

        driverMap[
            driver.driver_number
        ] = driver;

    });

    /*
    ==================================
    FINISHED RACE
    ==================================
    */

    if (sessionState === "FINISHED") {

        const resultsResponse =
            await fetch(
                "https://api.openf1.org/v1/session_result?session_key=latest"
            );

        if (!resultsResponse.ok) {
            return;
        }

        const results =
            await resultsResponse.json();

        if (!Array.isArray(results)) {
            return;
        }

        results.sort(
            (a, b) =>
                (a.position ?? 999) -
                (b.position ?? 999)
        );

        results.forEach(result => {

            const driver =
                driverMap[
                    result.driver_number
                ];

            if (!driver) {
                return;
            }

            const color =
                teamColors[
                    driver.team_name
                ] || "#FFFFFF";

            let resultText =
                "";

            if (
                result.position === 1
            ) {

                resultText =
                    "WINNER";

            }
            else if (
                result.dsq
            ) {

                resultText =
                    "DSQ";

            }
            else if (
                result.dns
            ) {

                resultText =
                    "DNS";

            }
            else if (
                result.dnf
            ) {

                resultText =
                    "DNF";

            }
            else {

                resultText =
                    `+${Number(
                        result.gap_to_leader || 0
                    ).toFixed(3)}`;

            }

            const row =
                document.createElement(
                    "div"
                );

            row.className =
                "driver";

            row.innerHTML = `
                <div
                    class="position"
                    style="color:${color}">
                    P${result.position ?? "-"}
                </div>

                <div
                    class="driverCode">
                    ${driver.name_acronym}
                </div>

                <div
                    class="lapTime">
                    ${resultText}
                </div>

                <div
                    class="team"
                    style="color:${color}">
                    ${driver.team_name}
                </div>
            `;

            driverList.appendChild(
                row
            );

        });

        return;
    }

    /*
    ==================================
    LIVE / PRACTICE / QUALI
    ==================================
    */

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

            let formattedLap =
                "---";

            if (
                typeof lapData?.lap_duration ===
                "number"
            ) {

                formattedLap =
                    lapData.lap_duration
                        .toFixed(3);

            }

            return {

                ...driver,

                position:
                    positionData?.position ??
                    99,

                lapTime:
                    formattedLap

            };

        });

    leaderboard.sort(
        (a, b) =>
            a.position - b.position
    );

    leaderboard.forEach(driver => {

        const color =
            teamColors[
                driver.team_name
            ] || "#FFFFFF";

        const row =
            document.createElement(
                "div"
            );

        row.className =
            "driver";

        row.innerHTML = `
            <div
                class="position"
                style="color:${color}">
                P${driver.position}
            </div>

            <div
                class="driverCode">
                ${driver.name_acronym}
            </div>

            <div
                class="lapTime">
                ${driver.lapTime}
            </div>

            <div
                class="team"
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
            "🟢 ONLINE";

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

        console.error(
            "Dashboard error:",
            error
        );

        document.getElementById(
            "raceStatus"
        ).textContent =
            "⚠ ERROR";

    }

}

loadDashboard();

setInterval(() => {

    loadDashboard();

}, 30000);
