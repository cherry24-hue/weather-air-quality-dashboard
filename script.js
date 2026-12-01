
const placeSelect = document.getElementById("place");
const hoursSelect = document.getElementById("hours");
const updateBtn = document.getElementById("updateBtn");
const statusText = document.getElementById("status");

const charts = {};

function drawChart(id, type, labels, datasets, axisTitle) {
    if (charts[id]) {
        charts[id].destroy();
    }

    charts[id] = new Chart(document.getElementById(id), {
        type: type,
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: "index",
                intersect: false
            },
            plugins: {
                legend: {
                    display: datasets.length > 1,
                    position: "bottom"
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Date and Time"
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: axisTitle
                    }
                }
            }
        }
    });
}

async function loadDashboard() {
    const [latitude, longitude] = placeSelect.value.split(",");
    const hours = Number(hoursSelect.value);

    const weatherURL =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=temperature_2m,precipitation_probability&forecast_days=3&timezone=auto`;

    const airURL =
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&hourly=pm2_5,pm10,us_aqi&forecast_days=3&timezone=auto`;

    statusText.textContent = "Loading data...";

    try {
        const responses = await Promise.all([
            fetch(weatherURL),
            fetch(airURL)
        ]);

        if (!responses[0].ok || !responses[1].ok) {
            throw new Error("One or both API requests failed.");
        }

        const [weather, air] = await Promise.all(
            responses.map(response => response.json())
        );

        const times = weather.hourly.time.slice(0, hours);
        const labels = times.map(time =>
            new Date(time).toLocaleString()
        );

        const weatherIndex = new Map(
            weather.hourly.time.map((time, i) => [time, i])
        );

        const airIndex = new Map(
            air.hourly.time.map((time, i) => [time, i])
        );

        function weatherData(key) {
            return times.map(time => {
                const i = weatherIndex.get(time);
                return i === undefined ? null : weather.hourly[key][i];
            });
        }

        function airData(key) {
            return times.map(time => {
                const i = airIndex.get(time);
                return i === undefined ? null : air.hourly[key][i];
            });
        }

        drawChart(
            "temperatureChart",
            "line",
            labels,
            [{
                label: "Temperature",
                data: weatherData("temperature_2m")
            }],
            "Temperature (°C)"
        );

        drawChart(
            "rainChart",
            "bar",
            labels,
            [{
                label: "Rain Probability",
                data: weatherData("precipitation_probability")
            }],
            "Probability (%)"
        );

        drawChart(
            "particleChart",
            "line",
            labels,
            [
                {
                    label: "PM2.5",
                    data: airData("pm2_5")
                },
                {
                    label: "PM10",
                    data: airData("pm10")
                }
            ],
            "Concentration (µg/m³)"
        );

        drawChart(
            "aqiChart",
            "line",
            labels,
            [{
                label: "US AQI",
                data: airData("us_aqi")
            }],
            "AQI Value"
        );

        statusText.textContent =
            `Successfully loaded ${hours} hours of data!`;

    } catch (error) {
        statusText.textContent =
            "Unable to load data. Please check your connection and try again.";

        console.error(error);
    }
}

updateBtn.addEventListener("click", loadDashboard);
placeSelect.addEventListener("change", loadDashboard);
hoursSelect.addEventListener("change", loadDashboard);

loadDashboard();
