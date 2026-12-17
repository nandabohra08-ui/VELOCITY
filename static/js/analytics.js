
/* ============================================================
   VELOCITY - ANALYTICS DASHBOARD
   Original monthly revenue line graphs restored
   Four-month revenue timeline
   Two-Wheeler + Four-Wheeler analytics
============================================================ */

let velocityCharts = {};
let analyticsLoading = false;
let chartLibraryPromise = null;


// ============================================================
// INITIALIZATION
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
    const analyticsLink = document.querySelector(
        '[data-page="analytics"]'
    );

    const refreshButton = document.getElementById(
        "refreshAnalyticsBtn"
    );

    if (analyticsLink) {
        analyticsLink.addEventListener("click", () => {
            setTimeout(loadAnalytics, 200);
        });
    }

    if (refreshButton) {
        refreshButton.addEventListener("click", loadAnalytics);
    }

    const analyticsSection = document.getElementById("analytics");

    if (
        analyticsSection &&
        !analyticsSection.classList.contains("hidden")
    ) {
        loadAnalytics();
    }
});


// ============================================================
// LOAD CHART.JS
// ============================================================

function loadChartLibrary() {
    if (window.Chart) {
        return Promise.resolve();
    }

    if (chartLibraryPromise) {
        return chartLibraryPromise;
    }

    chartLibraryPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src =
            "https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js";

        script.onload = () => {
            if (window.Chart) {
                resolve();
            } else {
                reject(new Error("Chart.js loaded but is unavailable."));
            }
        };

        script.onerror = () => {
            chartLibraryPromise = null;
            reject(new Error("Unable to load Chart.js."));
        };

        document.head.appendChild(script);
    });

    return chartLibraryPromise;
}


// ============================================================
// API HELPERS
// ============================================================

async function fetchAnalyticsData(endpoint) {
    const response = await fetch(endpoint);

    if (!response.ok) {
        throw new Error(`Failed to load ${endpoint}`);
    }

    const result = await response.json();

    if (Array.isArray(result)) return result;
    if (Array.isArray(result.data)) return result.data;
    if (Array.isArray(result.vehicles)) return result.vehicles;
    if (Array.isArray(result.customers)) return result.customers;
    if (Array.isArray(result.bookings)) return result.bookings;
    if (Array.isArray(result.rentals)) return result.rentals;

    return [];
}


function getValue(object, keys, fallback = null) {
    if (!object) return fallback;

    for (const key of keys) {
        if (
            object[key] !== undefined &&
            object[key] !== null &&
            object[key] !== ""
        ) {
            return object[key];
        }
    }

    return fallback;
}


function numberValue(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}


function formatCurrency(value) {
    return "₹" + numberValue(value).toLocaleString("en-IN", {
        maximumFractionDigits: 0
    });
}


function formatNumber(value) {
    return numberValue(value).toLocaleString("en-IN");
}


function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}


// ============================================================
// VEHICLE AND RENTAL HELPERS
// ============================================================

function getCategory(record) {
    const category = String(
        getValue(
            record,
            ["vehicle_category", "category", "vehicleCategory"],
            "Four-Wheeler"
        )
    ).toLowerCase();

    return category.includes("two")
        ? "Two-Wheeler"
        : "Four-Wheeler";
}


function getRentalAmount(rental) {
    return numberValue(
        getValue(
            rental,
            ["total_charge", "total_amount", "amount"],
            0
        )
    );
}


function getRentalPaymentStatus(rental) {
    return String(
        getValue(
            rental,
            ["payment_status", "paymentStatus"],
            ""
        )
    ).toLowerCase();
}


function getBookingId(record) {
    return String(
        getValue(
            record,
            ["booking_id", "bookingId"],
            ""
        )
    );
}


function getVehicleName(record) {
    return getValue(
        record,
        ["vehicle_name", "vehicle", "vehicleName", "name"],
        "Unknown vehicle"
    );
}


// ============================================================
// DATE HELPERS
// ============================================================

function parseDate(value) {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}


function getMonthKey(value) {
    const date = parseDate(value);

    if (!date) return null;

    return (
        date.getFullYear() +
        "-" +
        String(date.getMonth() + 1).padStart(2, "0")
    );
}


function getMonthLabel(monthKey) {
    const [year, month] = monthKey.split("-").map(Number);

    return new Date(year, month - 1, 1).toLocaleDateString(
        "en-IN",
        {
            month: "short",
            year: "numeric"
        }
    );
}


// ============================================================
// MONTHLY REVENUE CALCULATION
//
// Revenue is grouped by booking pickup_date because the
// current database does not store a payment date.
//
// Four months are displayed:
// September, October, November, December (when December
// is the latest month containing paid rental revenue).
// ============================================================

function calculateMonthlyRevenue(
    rentals,
    bookings,
    category = null
) {
    const bookingMap = new Map();

    bookings.forEach(booking => {
        bookingMap.set(getBookingId(booking), booking);
    });

    const monthlyTotals = {};

    rentals.forEach(rental => {
        if (getRentalPaymentStatus(rental) !== "paid") {
            return;
        }

        const booking = bookingMap.get(
            String(
                getValue(
                    rental,
                    ["booking_id", "bookingId"],
                    ""
                )
            )
        );

        if (!booking) return;

        if (
            category &&
            getCategory(booking) !== category
        ) {
            return;
        }

        const pickupDate = getValue(
            booking,
            ["pickup_date", "pickupDate", "start_date"],
            null
        );

        const monthKey = getMonthKey(pickupDate);

        if (!monthKey) return;

        monthlyTotals[monthKey] =
            (monthlyTotals[monthKey] || 0) +
            getRentalAmount(rental);
    });

    const recordedMonths = Object.keys(monthlyTotals).sort();

    if (recordedMonths.length === 0) {
        return {
            labels: [],
            values: [],
            hasData: false
        };
    }

    // Find the latest month containing actual paid revenue.
    const latestMonth = recordedMonths[recordedMonths.length - 1];

    const [year, month] = latestMonth.split("-").map(Number);

    const labels = [];
    const values = [];

    // Four months total: latest month and three months before it.
    for (let offset = 3; offset >= 0; offset--) {
        const date = new Date(
            year,
            month - 1 - offset,
            1
        );

        const monthKey =
            date.getFullYear() +
            "-" +
            String(date.getMonth() + 1).padStart(2, "0");

        labels.push(getMonthLabel(monthKey));

        // Zero means no paid rental revenue was recorded
        // for that month in the current database.
        values.push(monthlyTotals[monthKey] || 0);
    }

    return {
        labels,
        values,
        hasData: true
    };
}


// ============================================================
// CHART CONTAINER HELPERS
// ============================================================

function getCanvas(elementId) {
    const container = document.getElementById(elementId);

    if (!container) {
        console.warn("Chart container not found:", elementId);
        return null;
    }

    if (container.tagName.toLowerCase() === "canvas") {
        return container;
    }

    let canvas = container.querySelector("canvas");

    if (!canvas) {
        container.innerHTML = "";

        canvas = document.createElement("canvas");

        canvas.style.width = "100%";
        canvas.style.height = "100%";

        container.appendChild(canvas);
    }

    return canvas;
}


function destroyChart(chartId) {
    if (velocityCharts[chartId]) {
        velocityCharts[chartId].destroy();
        delete velocityCharts[chartId];
    }
}


function showChartMessage(elementId, message) {
    const container = document.getElementById(elementId);

    if (!container) return;

    if (container.tagName.toLowerCase() === "canvas") {
        return;
    }

    destroyChart(elementId);

    container.innerHTML = `
        <div style="
            min-height:250px;
            display:flex;
            align-items:center;
            justify-content:center;
            text-align:center;
            color:#858b92;
            padding:20px;
            font-size:14px;
        ">
            ${message}
        </div>
    `;
}


// ============================================================
// MONTHLY REVENUE LINE GRAPH
// ============================================================

function renderMonthlyRevenueChart(
    elementId,
    rentals,
    bookings,
    category = null
) {
    const monthlyData = calculateMonthlyRevenue(
        rentals,
        bookings,
        category
    );

    if (!monthlyData.hasData) {
        showChartMessage(
            elementId,
            "No paid rental revenue recorded yet."
        );
        return;
    }

    const canvas = getCanvas(elementId);

    if (!canvas) return;

    destroyChart(elementId);

    velocityCharts[elementId] = new Chart(canvas, {
        type: "line",

        data: {
            labels: monthlyData.labels,

            datasets: [{
                label: "Monthly Revenue",

                data: monthlyData.values,

                borderColor: "#e78335",
                backgroundColor: "rgba(231, 131, 53, 0.12)",

                borderWidth: 3,

                pointRadius: 5,
                pointHoverRadius: 7,

                pointBackgroundColor: "#e78335",
                pointBorderColor: "#ffffff",
                pointBorderWidth: 2,

                fill: true,
                tension: 0.35,

                spanGaps: true
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            "Revenue: " +
                            formatCurrency(context.parsed.y)
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },

                    ticks: {
                        color: "#858b92"
                    }
                },

                y: {
                    beginAtZero: true,

                    grid: {
                        color: "rgba(120,120,120,0.12)"
                    },

                    ticks: {
                        color: "#858b92",

                        callback: value => {
                            if (value >= 100000) {
                                return "₹" +
                                    (value / 100000).toFixed(1) +
                                    "L";
                            }

                            if (value >= 1000) {
                                return "₹" +
                                    (value / 1000).toFixed(1) +
                                    "K";
                            }

                            return "₹" + value;
                        }
                    }
                }
            }
        }
    });
}


// ============================================================
// FLEET AVAILABILITY DOUGHNUT
// ============================================================

function renderFleetChart(vehicles) {
    const canvas = getCanvas("fleetAnalyticsChart");

    if (!canvas) return;

    const available = vehicles.filter(v =>
        String(v.availability).toLowerCase() === "available"
    ).length;

    const rented = vehicles.filter(v =>
        String(v.availability).toLowerCase() === "rented"
    ).length;

    const maintenance = vehicles.filter(v =>
        String(v.availability).toLowerCase() === "maintenance"
    ).length;

    destroyChart("fleetAnalyticsChart");

    velocityCharts.fleetAnalyticsChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: [
                "Available",
                "Rented",
                "Maintenance"
            ],

            datasets: [{
                data: [
                    available,
                    rented,
                    maintenance
                ],

                backgroundColor: [
                    "#36a879",
                    "#e78335",
                    "#e45c5c"
                ],

                borderWidth: 0,
                hoverOffset: 7
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                }
            },

            cutout: "65%"
        }
    });
}


// ============================================================
// BOOKING STATUS DOUGHNUT
// ============================================================

function renderBookingChart(bookings) {
    const canvas = getCanvas("bookingAnalyticsChart");

    if (!canvas) return;

    const statuses = [
        "Pending",
        "Confirmed",
        "Cancelled",
        "Completed"
    ];

    const counts = statuses.map(status =>
        bookings.filter(booking =>
            String(booking.booking_status || "").toLowerCase() ===
            status.toLowerCase()
        ).length
    );

    destroyChart("bookingAnalyticsChart");

    velocityCharts.bookingAnalyticsChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: statuses,

            datasets: [{
                data: counts,

                backgroundColor: [
                    "#e9b949",
                    "#4389d6",
                    "#e45c5c",
                    "#36a879"
                ],

                borderWidth: 0,
                hoverOffset: 7
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                }
            },

            cutout: "65%"
        }
    });
}


// ============================================================
// TOP RENTED VEHICLES
// ============================================================

function renderTopVehiclesChart(
    vehicles,
    rentals,
    bookings
) {
    const canvas = getCanvas("topVehiclesAnalytics");

    if (!canvas) return;

    const bookingMap = new Map();

    bookings.forEach(booking => {
        bookingMap.set(getBookingId(booking), booking);
    });

    const rentalCounts = {};

    rentals.forEach(rental => {
        const booking = bookingMap.get(
            String(
                getValue(
                    rental,
                    ["booking_id", "bookingId"],
                    ""
                )
            )
        );

        if (!booking) return;

        const vehicleId = String(
            getValue(
                booking,
                ["vehicle_id", "vehicleId"],
                ""
            )
        );

        if (!vehicleId) return;

        rentalCounts[vehicleId] =
            (rentalCounts[vehicleId] || 0) + 1;
    });

    const topVehicles = vehicles
        .map(vehicle => ({
            name: getVehicleName(vehicle),

            count: rentalCounts[
                String(
                    getValue(
                        vehicle,
                        ["vehicle_id", "id"],
                        ""
                    )
                )
            ] || 0
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    destroyChart("topVehiclesAnalytics");

    velocityCharts.topVehiclesAnalytics = new Chart(canvas, {
        type: "bar",

        data: {
            labels: topVehicles.map(v => v.name),

            datasets: [{
                label: "Rentals",

                data: topVehicles.map(v => v.count),

                backgroundColor: "#e78335",
                borderRadius: 7,
                maxBarThickness: 35
            }]
        },

        options: {
            indexAxis: "y",

            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                x: {
                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    }
                },

                y: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}


// ============================================================
// CATEGORY ANALYTICS DATA
// ============================================================

function getCategoryData(
    category,
    vehicles,
    bookings,
    rentals
) {
    const categoryVehicles = vehicles.filter(v =>
        getCategory(v) === category
    );

    const categoryBookings = bookings.filter(b =>
        getCategory(b) === category
    );

    const bookingIds = new Set(
        categoryBookings.map(getBookingId)
    );

    const categoryRentals = rentals.filter(r =>
        bookingIds.has(
            String(
                getValue(
                    r,
                    ["booking_id", "bookingId"],
                    ""
                )
            )
        )
    );

    const paidRentals = categoryRentals.filter(r =>
        getRentalPaymentStatus(r) === "paid"
    );

    const revenue = paidRentals.reduce(
        (total, rental) =>
            total + getRentalAmount(rental),
        0
    );

    const available = categoryVehicles.filter(v =>
        String(v.availability).toLowerCase() === "available"
    ).length;

    return {
        vehicles: categoryVehicles,
        bookings: categoryBookings,
        rentals: categoryRentals,
        paidRentals,
        revenue,
        available
    };
}


// ============================================================
// UPDATE CATEGORY ANALYTICS
// ============================================================

function updateCategoryAnalytics(
    category,
    prefix,
    vehicles,
    bookings,
    rentals
) {
    const data = getCategoryData(
        category,
        vehicles,
        bookings,
        rentals
    );

    setText(
        prefix + "AnalyticsVehicles",
        formatNumber(data.vehicles.length)
    );

    setText(
        prefix + "AnalyticsBookings",
        formatNumber(data.bookings.length)
    );

    setText(
        prefix + "AnalyticsRentals",
        formatNumber(data.rentals.length)
    );

    setText(
        prefix + "AnalyticsAvailable",
        formatNumber(data.available)
    );

    setText(
        prefix + "AnalyticsRevenue",
        formatCurrency(data.revenue)
    );

    // Find the most rented vehicle.
    const bookingMap = new Map();

    data.bookings.forEach(booking => {
        bookingMap.set(getBookingId(booking), booking);
    });

    const counts = {};

    data.rentals.forEach(rental => {
        const booking = bookingMap.get(
            String(
                getValue(
                    rental,
                    ["booking_id", "bookingId"],
                    ""
                )
            )
        );

        if (!booking) return;

        const vehicleId = String(
            getValue(
                booking,
                ["vehicle_id", "vehicleId"],
                ""
            )
        );

        if (!vehicleId) return;

        counts[vehicleId] =
            (counts[vehicleId] || 0) + 1;
    });

    const popularVehicle = data.vehicles
        .map(vehicle => ({
            name: getVehicleName(vehicle),

            count: counts[
                String(
                    getValue(
                        vehicle,
                        ["vehicle_id", "id"],
                        ""
                    )
                )
            ] || 0
        }))
        .sort((a, b) => b.count - a.count)[0];

    const popularElement = document.getElementById(
        prefix + "TopVehicle"
    );

    if (popularElement) {
        popularElement.textContent =
            popularVehicle && popularVehicle.count > 0
                ? `${popularVehicle.name} (${popularVehicle.count} rentals)`
                : "No rentals yet";
    }

    // Restore the category monthly revenue line graph.
    const chartId =
        prefix === "twoWheeler"
            ? "twoWheelerMonthlyRevenue"
            : "fourWheelerMonthlyRevenue";

    renderMonthlyRevenueChart(
        chartId,
        rentals,
        bookings,
        category
    );
}


// ============================================================
// CATEGORY COMPARISON CHART
// ============================================================

function renderCategoryComparison(
    vehicles,
    bookings,
    rentals
) {
    const canvas = getCanvas("categoryComparisonChart");

    if (!canvas) return;

    const two = getCategoryData(
        "Two-Wheeler",
        vehicles,
        bookings,
        rentals
    );

    const four = getCategoryData(
        "Four-Wheeler",
        vehicles,
        bookings,
        rentals
    );

    destroyChart("categoryComparisonChart");

    velocityCharts.categoryComparisonChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: [
                "Vehicles",
                "Bookings",
                "Rentals",
                "Revenue"
            ],

            datasets: [
                {
                    label: "Two-Wheeler",

                    data: [
                        two.vehicles.length,
                        two.bookings.length,
                        two.rentals.length,
                        null
                    ],

                    yAxisID: "yCount",

                    backgroundColor: "#e78335",
                    borderRadius: 6,
                    maxBarThickness: 55
                },

                {
                    label: "Four-Wheeler",

                    data: [
                        four.vehicles.length,
                        four.bookings.length,
                        four.rentals.length,
                        null
                    ],

                    yAxisID: "yCount",

                    backgroundColor: "#4389d6",
                    borderRadius: 6,
                    maxBarThickness: 55
                },

                {
                    label: "Two-Wheeler Revenue",

                    data: [
                        null,
                        null,
                        null,
                        two.revenue
                    ],

                    yAxisID: "yRevenue",

                    backgroundColor: "#e78335",
                    borderRadius: 6,
                    maxBarThickness: 55
                },

                {
                    label: "Four-Wheeler Revenue",

                    data: [
                        null,
                        null,
                        null,
                        four.revenue
                    ],

                    yAxisID: "yRevenue",

                    backgroundColor: "#4389d6",
                    borderRadius: 6,
                    maxBarThickness: 55
                }
            ]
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
                    position: "bottom",

                    labels: {
                        filter: function(item) {
                            return (
                                item.text === "Two-Wheeler" ||
                                item.text === "Four-Wheeler"
                            );
                        }
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed.y;

                            if (value === null || value === undefined) {
                                return null;
                            }

                            const isRevenue =
                                context.dataset.yAxisID === "yRevenue";

                            const category =
                                context.dataset.label.includes("Two-Wheeler")
                                    ? "Two-Wheeler"
                                    : "Four-Wheeler";

                            return isRevenue
                                ? `${category} Revenue: ${formatCurrency(value)}`
                                : `${category}: ${formatNumber(value)}`;
                        }
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },

                    ticks: {
                        color: "#858b92"
                    }
                },

                yCount: {
                    type: "linear",
                    position: "left",

                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "Number of vehicles / bookings / rentals"
                    },

                    ticks: {
                        precision: 0,
                        color: "#858b92"
                    },

                    grid: {
                        color: "rgba(120,120,120,0.12)"
                    }
                },

                yRevenue: {
                    type: "linear",
                    position: "right",

                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "Revenue (₹)"
                    },

                    ticks: {
                        color: "#858b92",

                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    },

                    grid: {
                        drawOnChartArea: false
                    }
                }
            }
        }
    });
}



// ============================================================
// MAIN ANALYTICS LOADER
// ============================================================

async function loadAnalytics() {
    if (analyticsLoading) return;

    analyticsLoading = true;

    const refreshButton = document.getElementById(
        "refreshAnalyticsBtn"
    );

    if (refreshButton) {
        refreshButton.disabled = true;
        refreshButton.textContent = "Refreshing...";
    }

    try {
        // Fetch all API data.
        const [
            vehicles,
            customers,
            bookings,
            rentals
        ] = await Promise.all([
            fetchAnalyticsData("/api/vehicles"),
            fetchAnalyticsData("/api/customers"),
            fetchAnalyticsData("/api/bookings"),
            fetchAnalyticsData("/api/rentals")
        ]);

        // Update KPI cards.
        const paidRentals = rentals.filter(r =>
            getRentalPaymentStatus(r) === "paid"
        );

        const totalRevenue = paidRentals.reduce(
            (total, rental) =>
                total + getRentalAmount(rental),
            0
        );

        setText(
            "analyticsVehicles",
            formatNumber(vehicles.length)
        );

        setText(
            "analyticsCustomers",
            formatNumber(customers.length)
        );

        setText(
            "analyticsBookings",
            formatNumber(bookings.length)
        );

        setText(
            "analyticsRevenue",
            formatCurrency(totalRevenue)
        );

        // IMPORTANT: Load Chart.js before rendering charts.
        await loadChartLibrary();

        // Overall monthly revenue line graph.
        renderMonthlyRevenueChart(
            "monthlyRevenueChart",
            rentals,
            bookings
        );

        // Overall fleet and booking charts.
        renderFleetChart(vehicles);
        renderBookingChart(bookings);

        // Top rented vehicles.
        renderTopVehiclesChart(
            vehicles,
            rentals,
            bookings
        );

        // Two-wheeler analytics and line graph.
        updateCategoryAnalytics(
            "Two-Wheeler",
            "twoWheeler",
            vehicles,
            bookings,
            rentals
        );

        // Four-wheeler analytics and line graph.
        updateCategoryAnalytics(
            "Four-Wheeler",
            "fourWheeler",
            vehicles,
            bookings,
            rentals
        );

        // Category comparison.
        renderCategoryComparison(
            vehicles,
            bookings,
            rentals
        );

        // Last refreshed timestamp.
        setText(
            "analyticsLastUpdated",
            "Last updated: " +
            new Date().toLocaleString("en-IN")
        );

    } catch (error) {
        console.error(
            "VELOCITY Analytics Error:",
            error
        );

        setText(
            "analyticsLastUpdated",
            "Unable to refresh analytics. Please try again."
        );

    } finally {
        analyticsLoading = false;

        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.textContent = "Refresh Analytics";
        }
    }
}


// ============================================================
// GLOBAL REFRESH FUNCTION
// ============================================================

window.loadAnalytics = loadAnalytics;
