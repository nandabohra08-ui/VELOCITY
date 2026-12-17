
// ============================================================
// VELOCITY - VEHICLE RENTAL MANAGEMENT SYSTEM
// Complete Frontend JavaScript
// Two-Wheeler + Four-Wheeler Support
// Category-wise Rental & Payment Analytics
// ============================================================

let allVehicles = [];
let allCustomers = [];
let allBookings = [];
let allRentals = [];
let rentalBookingOptions = [];

const VEHICLE_TYPES = {
    "Two-Wheeler": [
        "Motorcycle",
        "Scooter",
        "Electric Scooter",
        "Sports Bike"
    ],
    "Four-Wheeler": [
        "SUV",
        "Sedan",
        "Hatchback",
        "Luxury",
        "Sports Car"
    ]
};

// ============================================================
// INITIALIZATION
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
    displayCurrentDate();

    setupNavigation();

    setupVehicleModal();
    setupVehicleForm();
    setupVehicleSearch();

    setupCustomerModal();
    setupCustomerForm();
    setupCustomerSearch();

    setupBookingModal();
    setupBookingForm();
    setupBookingSearch();

    setupRentalModal();
    setupRentalFilters();

    loadDashboardStats();
    loadFleetPreview();
    loadRecentBookings();

    loadVehicles();
    loadCustomers();
    loadBookings();
    loadRentals();
});

// ============================================================
// COMMON FUNCTIONS
// ============================================================

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Number(amount) || 0);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function showMessage(message) {
    alert(message);
}

async function apiRequest(url, options = {}) {
    try {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            }
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.error || data.message || "Something went wrong."
            );
        }

        return data;
    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
}
// ============================================================
// DASHBOARD STATISTICS
// ============================================================

async function loadDashboardStats() {
    try {
        const stats = await apiRequest("/api/dashboard/stats");

        setText("totalVehicles", stats.total_vehicles ?? 0);
        setText("totalCustomers", stats.total_customers ?? 0);
        setText("totalBookings", stats.total_bookings ?? 0);
        setText("totalRevenue", formatCurrency(stats.total_revenue ?? 0));

    } catch (error) {
        console.error("Dashboard statistics error:", error);
    }
}

function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);

    if (modal) {
        modal.classList.remove("active");
    }
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);

    if (modal) {
        modal.classList.add("active");
    }
}

function displayCurrentDate() {
    const dateElement = document.getElementById("currentDate");

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }
}

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function getVehicleCategory(record) {
    return record?.vehicle_category || "Four-Wheeler";
}

// ============================================================
// NAVIGATION
// ============================================================

function setupNavigation() {
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();
            showPage(link.dataset.page);
        });
    });
}

function showPage(page) {
    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    const selectedPage = document.getElementById(`${page}Page`);
    const selectedLink = document.querySelector(
        `[data-page="${page}"]`
    );

    if (!selectedPage || !selectedLink) return;

    selectedPage.classList.add("active");
    selectedLink.classList.add("active");

    const pageNames = {
        dashboard: "Dashboard",
        vehicles: "Fleet Management",
        customers: "Customer Management",
        bookings: "Booking Management",
        rentals: "Rentals & Payments",
        analytics: "Analytics"
    };

    const title = pageNames[page] || "Dashboard";

    setText("pageTitle", title);
    setText("breadcrumbText", title);

    if (page === "dashboard") {
        loadDashboardStats();
        loadFleetPreview();
        loadRecentBookings();
    }

    if (page === "vehicles") loadVehicles();
    if (page === "customers") loadCustomers();
    if (page === "bookings") loadBookings();
    if (page === "rentals") loadRentals();
}

// ============================================================
// DASHBOARD
// ============================================================

async function loadFleetPreview() {
    const container = document.getElementById("fleetPreview");

    if (!container) return;

    try {
        const vehicles = await apiRequest("/api/vehicles");

        const available = vehicles.filter(
            vehicle => vehicle.availability === "Available"
        ).length;

        const rented = vehicles.filter(
            vehicle => vehicle.availability === "Rented"
        ).length;

        const maintenance = vehicles.filter(
            vehicle => vehicle.availability === "Maintenance"
        ).length;

       // Update Dashboard availability counters.
setText("dashboardAvailable", available);
setText("dashboardRented", rented);
setText("dashboardMaintenance", maintenance);

// Update Fleet Management availability counters.
setText("fleetAvailable", available);
setText("fleetRented", rented);
setText("fleetMaintenance", maintenance);

        // Display only the vehicle table inside Fleet Snapshot.
        const recentVehicles = vehicles.slice(0, 5);

        container.innerHTML = `
            <div class="dashboard-table-wrap">
                <table class="dashboard-table fleet-preview-table">
                    <thead>
                        <tr>
                            <th>Vehicle</th>
                            <th>Category</th>
                            <th>Price / Day</th>
                            <th>Status</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${
                            recentVehicles.length
                                ? recentVehicles.map(vehicle => `
                                    <tr>
                                        <td>
                                            <strong>${escapeHTML(vehicle.vehicle_name)}</strong>
                                            <small>${escapeHTML(vehicle.brand)}</small>
                                        </td>

                                        <td>${escapeHTML(getVehicleCategory(vehicle))}</td>

                                        <td>${formatCurrency(vehicle.price_per_day)}</td>

                                        <td>
                                            <span class="dashboard-status ${String(
                                                vehicle.availability || ""
                                            ).toLowerCase()}">
                                                ${escapeHTML(vehicle.availability)}
                                            </span>
                                        </td>
                                    </tr>
                                `).join("")
                                : `
                                    <tr>
                                        <td colspan="4" class="dashboard-empty">
                                            No vehicles registered yet.
                                        </td>
                                    </tr>
                                `
                        }
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Fleet preview error:", error);

        container.innerHTML = `
            <p class="dashboard-empty">
                Unable to load fleet information.
            </p>
        `;
    }
}
async function loadRecentBookings() {
    const container = document.getElementById("recentBookings");

    if (!container) return;

    try {
        const bookings = await apiRequest("/api/bookings");

        const recentBookings = [...bookings]
            .sort((a, b) =>
                Number(b.booking_id) - Number(a.booking_id)
            )
            .slice(0, 5);

        container.innerHTML = `
            <div class="dashboard-table-wrap">

                <table class="dashboard-table recent-bookings-table">

                    <thead>
                        <tr>
                            <th>Customer</th>
                            <th>Vehicle</th>
                            <th>Status</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${
                            recentBookings.length
                                ? recentBookings.map(booking => `
                                    <tr>
                                        <td>
                                            <strong>
                                                ${escapeHTML(booking.customer_name)}
                                            </strong>
                                            <small>
                                                Booking #${Number(booking.booking_id)}
                                            </small>
                                        </td>

                                        <td>
                                            <strong>
                                                ${escapeHTML(booking.vehicle_name)}
                                            </strong>
                                            <small>
                                                ${escapeHTML(getVehicleCategory(booking))}
                                            </small>
                                        </td>

                                        <td>
                                            <span class="dashboard-status ${String(
                                                booking.booking_status || ""
                                            ).toLowerCase()}">
                                                ${escapeHTML(booking.booking_status)}
                                            </span>
                                        </td>
                                    </tr>
                                `).join("")
                                : `
                                    <tr>
                                        <td colspan="3" class="dashboard-empty">
                                            No bookings available.
                                        </td>
                                    </tr>
                                `
                        }
                    </tbody>

                </table>

            </div>
        `;

    } catch (error) {
        console.error("Recent bookings error:", error);

        container.innerHTML = `
            <p class="dashboard-empty">
                Unable to load recent bookings.
            </p>
        `;
    }
}

// ============================================================
// VEHICLE MANAGEMENT
// ============================================================

async function loadVehicles() {
    try {
        allVehicles = await apiRequest("/api/vehicles");

        updateFleetSummary();
        filterVehicles();
    } catch (error) {
        showMessage("Unable to load vehicles: " + error.message);
    }
}

function updateFleetSummary() {
    const total = allVehicles.length;

    const available = allVehicles.filter(
        vehicle => vehicle.availability === "Available"
    ).length;

    const rented = allVehicles.filter(
        vehicle => vehicle.availability === "Rented"
    ).length;

    const maintenance = allVehicles.filter(
        vehicle => vehicle.availability === "Maintenance"
    ).length;

    const twoWheelers = allVehicles.filter(
        vehicle => getVehicleCategory(vehicle) === "Two-Wheeler"
    ).length;

    const fourWheelers = allVehicles.filter(
        vehicle => getVehicleCategory(vehicle) === "Four-Wheeler"
    ).length;

    setText("fleetTotal", total);
    setText("fleetTwoWheelers", twoWheelers);
    setText("fleetFourWheelers", fourWheelers);
    setText("fleetAvailable", available);
    setText("fleetRented", rented);
    setText("fleetMaintenance", maintenance);

    window.velocityFleetCounts = {
        total,
        twoWheelers,
        fourWheelers
    };
}

function displayVehicles(vehicles) {
    const tbody = document.getElementById("vehicleTableBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    if (!vehicles.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-table">
                    No vehicles found. Try changing your search or filters.
                </td>
            </tr>
        `;

        setText("vehicleCount", "0 vehicles");
        return;
    }

    vehicles.forEach(vehicle => {
        const row = document.createElement("tr");
        const category = getVehicleCategory(vehicle);

        let imageURL = "";

        try {
            const candidate = new URL(
                vehicle.image_url || "",
                window.location.href
            );

            if (
                candidate.protocol === "http:" ||
                candidate.protocol === "https:"
            ) {
                imageURL = candidate.href;
            }
        } catch (error) {
            imageURL = "";
        }

        const fallbackIcon =
            category === "Two-Wheeler" ? "🏍️" : "🚘";

        const imageMarkup = imageURL
            ? `
                <img
                    src="${escapeHTML(imageURL)}"
                    alt="${escapeHTML(vehicle.vehicle_name)}"
                    class="vehicle-image-thumb"
                    style="width:52px;height:42px;object-fit:cover;border-radius:7px;"
                    onerror="this.style.display='none';this.nextElementSibling.style.display='grid';"
                >
                <span
                    class="vehicle-image-fallback"
                    style="display:none;width:52px;height:42px;place-items:center;background:#f0eee9;border-radius:7px;font-size:21px;"
                >${fallbackIcon}</span>
            `
            : `
                <span
                    class="vehicle-image-fallback"
                    style="display:grid;width:52px;height:42px;place-items:center;background:#f0eee9;border-radius:7px;font-size:21px;"
                >${fallbackIcon}</span>
            `;

        row.innerHTML = `
            <td>
                <div style="display:flex;align-items:center;gap:12px;">
                    ${imageMarkup}
                    <strong>${escapeHTML(vehicle.vehicle_name)}</strong>
                </div>
            </td>
            <td>${escapeHTML(vehicle.brand)}</td>
            <td>${escapeHTML(vehicle.registration_number)}</td>
            <td>
                <span class="status-badge">
                    ${escapeHTML(category)}
                </span>
            </td>
            <td>${escapeHTML(vehicle.vehicle_type)}</td>
            <td>${formatCurrency(vehicle.price_per_day)}</td>
            <td>
                <span class="status-badge">
                    ${escapeHTML(vehicle.availability)}
                </span>
            </td>
            <td>
                <button class="action-btn edit-btn"
                    onclick="editVehicle(${Number(vehicle.vehicle_id)})">
                    Edit
                </button>
                <button class="action-btn delete-btn"
                    onclick="deleteVehicle(${Number(vehicle.vehicle_id)})">
                    Delete
                </button>
            </td>
        `;

        tbody.appendChild(row);
    });

    setText("vehicleCount", `${vehicles.length} vehicles`);
}

// ============================================================
// VEHICLE CATEGORY AND TYPE DROPDOWNS
// ============================================================

function populateVehicleTypes(category, selectedType = "") {
    const typeSelect = document.getElementById("vehicleType");

    if (!typeSelect) return;

    typeSelect.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = category
        ? "Select vehicle type"
        : "Select category first";

    typeSelect.appendChild(placeholder);

    const types = VEHICLE_TYPES[category] || [];

    types.forEach(type => {
        const option = document.createElement("option");
        option.value = type;
        option.textContent = type;
        typeSelect.appendChild(option);
    });

    typeSelect.value =
        selectedType && types.includes(selectedType)
            ? selectedType
            : "";

    typeSelect.disabled = !category;
}

function setupVehicleCategoryDropdown() {
    const categorySelect = document.getElementById("vehicleCategory");

    if (!categorySelect) return;

    categorySelect.addEventListener("change", () => {
        populateVehicleTypes(categorySelect.value);
    });
}

function setupVehicleSearch() {
    const search = document.getElementById("vehicleSearch");
    const availability = document.getElementById("availabilityFilter");
    const category = document.getElementById("vehicleCategoryFilter");

    if (search) search.addEventListener("input", filterVehicles);
    if (availability) availability.addEventListener("change", filterVehicles);
    if (category) category.addEventListener("change", filterVehicles);
}

function filterVehicles() {
    const search = (
        document.getElementById("vehicleSearch")?.value || ""
    ).trim().toLowerCase();

    const availability =
        document.getElementById("availabilityFilter")?.value || "All";

    const category =
        document.getElementById("vehicleCategoryFilter")?.value || "All";

    const filtered = allVehicles.filter(vehicle => {
        const vehicleCategory = getVehicleCategory(vehicle);

        const matchesSearch = [
            vehicle.vehicle_name,
            vehicle.brand,
            vehicle.registration_number,
            vehicle.vehicle_type,
            vehicleCategory
        ].some(value =>
            String(value || "").toLowerCase().includes(search)
        );

        const matchesAvailability =
            availability === "All" ||
            vehicle.availability === availability;

        const matchesCategory =
            category === "All" ||
            vehicleCategory === category;

        return matchesSearch && matchesAvailability && matchesCategory;
    });

    displayVehicles(filtered);
}

// ============================================================
// VEHICLE MODAL
// ============================================================

function setupVehicleModal() {
    const addButton = document.getElementById("addVehicleBtn");
    const form = document.getElementById("vehicleForm");

    if (!addButton || !form) return;

    addButton.addEventListener("click", () => {
        form.reset();

        setText("vehicleModalTitle", "Add Vehicle");
        setText("vehicleId", "");

        document.getElementById("vehicleId").value = "";

        const categorySelect = document.getElementById("vehicleCategory");

        if (categorySelect) categorySelect.value = "";

        populateVehicleTypes("");

        openModal("vehicleModal");
    });

    document.getElementById("closeVehicleModal")?.addEventListener(
        "click",
        () => closeModal("vehicleModal")
    );

    document.getElementById("cancelVehicleModal")?.addEventListener(
        "click",
        () => closeModal("vehicleModal")
    );

    setupVehicleCategoryDropdown();
}

function editVehicle(id) {
    const vehicle = allVehicles.find(
        item => Number(item.vehicle_id) === Number(id)
    );

    if (!vehicle) return;

    const category = getVehicleCategory(vehicle);

    document.getElementById("vehicleId").value = vehicle.vehicle_id;
    document.getElementById("vehicleName").value = vehicle.vehicle_name;
    document.getElementById("vehicleBrand").value = vehicle.brand;
    document.getElementById("registrationNumber").value =
        vehicle.registration_number;

    document.getElementById("vehicleCategory").value = category;

    populateVehicleTypes(category, vehicle.vehicle_type);

    document.getElementById("pricePerDay").value = vehicle.price_per_day;
    document.getElementById("vehicleAvailability").value =
        vehicle.availability;

    document.getElementById("vehicleImage").value =
        vehicle.image_url || "";

    setText("vehicleModalTitle", "Edit Vehicle");

    openModal("vehicleModal");
}

function setupVehicleForm() {
    const form = document.getElementById("vehicleForm");

    if (!form) return;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const id = document.getElementById("vehicleId").value;
        const category = document.getElementById("vehicleCategory").value;
        const vehicleType = document.getElementById("vehicleType").value;

        if (!category) {
            showMessage("Please select a vehicle category.");
            return;
        }

        if (!vehicleType) {
            showMessage("Please select a vehicle type.");
            return;
        }

        const vehicleData = {
            vehicle_name: document.getElementById("vehicleName").value.trim(),
            brand: document.getElementById("vehicleBrand").value.trim(),
            registration_number:
                document.getElementById("registrationNumber").value.trim(),
            vehicle_category: category,
            vehicle_type: vehicleType,
            price_per_day: Number(
                document.getElementById("pricePerDay").value
            ),
            availability:
                document.getElementById("vehicleAvailability").value,
            image_url: document.getElementById("vehicleImage").value.trim()
        };

        try {
            if (id) {
                await apiRequest(`/api/vehicles/${id}`, {
                    method: "PUT",
                    body: JSON.stringify(vehicleData)
                });

                showMessage("Vehicle updated successfully!");
            } else {
                await apiRequest("/api/vehicles", {
                    method: "POST",
                    body: JSON.stringify(vehicleData)
                });

                showMessage("Vehicle added successfully!");
            }

            closeModal("vehicleModal");

            await loadVehicles();

            loadFleetPreview();
            loadDashboardStats();
        } catch (error) {
            showMessage(error.message);
        }
    });
}

async function deleteVehicle(id) {
    if (!confirm("Are you sure you want to delete this vehicle?")) return;

    try {
        await apiRequest(`/api/vehicles/${id}`, {
            method: "DELETE"
        });

        showMessage("Vehicle deleted successfully!");

        await loadVehicles();

        loadFleetPreview();
        loadDashboardStats();
    } catch (error) {
        showMessage(error.message);
    }
}

// ============================================================
// CUSTOMER MANAGEMENT
// ============================================================

async function loadCustomers() {
    try {
        allCustomers = await apiRequest("/api/customers");

        updateCustomerSummary();
        displayCustomers(allCustomers);
    } catch (error) {
        showMessage("Unable to load customers: " + error.message);
    }
}

function updateCustomerSummary() {
    setText("customerTotal", allCustomers.length);
    setText("customerRegistered", allCustomers.length);
}

function displayCustomers(customers) {
    const tbody = document.getElementById("customerTableBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    if (!customers.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6">No customers found.</td>
            </tr>
        `;

        setText("customerCount", "0 customers");
        return;
    }

    customers.forEach(customer => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>#${Number(customer.customer_id)}</td>
            <td><strong>${escapeHTML(customer.customer_name)}</strong></td>
            <td>${escapeHTML(customer.phone)}</td>
            <td>${escapeHTML(customer.email)}</td>
            <td>${escapeHTML(customer.license_number)}</td>
            <td>
                <button class="action-btn edit-btn"
                    onclick="editCustomer(${Number(customer.customer_id)})">
                    Edit
                </button>
                <button class="action-btn delete-btn"
                    onclick="deleteCustomer(${Number(customer.customer_id)})">
                    Delete
                </button>
            </td>
        `;

        tbody.appendChild(row);
    });

    setText("customerCount", `${customers.length} customers`);
}

function setupCustomerSearch() {
    const searchInput = document.getElementById("customerSearch");

    if (!searchInput) return;

    searchInput.addEventListener("input", () => {
        const search = searchInput.value.toLowerCase();

        const filtered = allCustomers.filter(customer => (
            String(customer.customer_name || "").toLowerCase().includes(search) ||
            String(customer.phone || "").toLowerCase().includes(search) ||
            String(customer.email || "").toLowerCase().includes(search) ||
            String(customer.license_number || "").toLowerCase().includes(search)
        ));

        displayCustomers(filtered);
    });
}

function setupCustomerModal() {
    const addButton = document.getElementById("addCustomerBtn");

    if (!addButton) return;

    addButton.addEventListener("click", () => {
        document.getElementById("customerForm").reset();
        document.getElementById("customerId").value = "";

        setText("customerModalTitle", "Add Customer");

        openModal("customerModal");
    });

    document.getElementById("closeCustomerModal")?.addEventListener(
        "click",
        () => closeModal("customerModal")
    );

    document.getElementById("cancelCustomerModal")?.addEventListener(
        "click",
        () => closeModal("customerModal")
    );
}

function editCustomer(id) {
    const customer = allCustomers.find(
        item => Number(item.customer_id) === Number(id)
    );

    if (!customer) return;

    document.getElementById("customerId").value = customer.customer_id;
    document.getElementById("customerName").value = customer.customer_name;
    document.getElementById("customerPhone").value = customer.phone;
    document.getElementById("customerEmail").value = customer.email;
    document.getElementById("customerLicense").value =
        customer.license_number;

    setText("customerModalTitle", "Edit Customer");

    openModal("customerModal");
}

function setupCustomerForm() {
    const form = document.getElementById("customerForm");

    if (!form) return;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const id = document.getElementById("customerId").value;

        const customerData = {
            customer_name: document.getElementById("customerName").value.trim(),
            phone: document.getElementById("customerPhone").value.trim(),
            email: document.getElementById("customerEmail").value.trim(),
            license_number:
                document.getElementById("customerLicense").value.trim()
        };

        try {
            if (id) {
                await apiRequest(`/api/customers/${id}`, {
                    method: "PUT",
                    body: JSON.stringify(customerData)
                });

                showMessage("Customer updated successfully!");
            } else {
                await apiRequest("/api/customers", {
                    method: "POST",
                    body: JSON.stringify(customerData)
                });

                showMessage("Customer added successfully!");
            }

            closeModal("customerModal");

            await loadCustomers();

            loadDashboardStats();
        } catch (error) {
            showMessage(error.message);
        }
    });
}

async function deleteCustomer(id) {
    if (!confirm("Are you sure you want to delete this customer?")) return;

    try {
        await apiRequest(`/api/customers/${id}`, {
            method: "DELETE"
        });

        showMessage("Customer deleted successfully!");

        await loadCustomers();

        loadDashboardStats();
    } catch (error) {
        showMessage(error.message);
    }
}

// ============================================================
// BOOKING MANAGEMENT
// ============================================================

async function loadBookings() {
    try {
        allBookings = await apiRequest("/api/bookings");

        updateBookingSummary();
        filterBookings();
    } catch (error) {
        console.error("Booking loading error:", error);

        const tbody = document.getElementById("bookingTableBody");

        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8">Unable to load bookings.</td>
                </tr>
            `;
        }
    }
}

// ============================================================
// BOOKING SUMMARY - ALL STATUS COUNTERS
// ============================================================

function updateBookingSummary() {
    const total = allBookings.length;

    const pending = allBookings.filter(
        booking => booking.booking_status === "Pending"
    ).length;

    const confirmed = allBookings.filter(
        booking => booking.booking_status === "Confirmed"
    ).length;

    const completed = allBookings.filter(
        booking => booking.booking_status === "Completed"
    ).length;

    const cancelled = allBookings.filter(
        booking => booking.booking_status === "Cancelled"
    ).length;

    // Update booking summary cards
    setText("bookingTotal", total);
    setText("bookingPending", pending);
    setText("bookingConfirmed", confirmed);
    setText("bookingCompleted", completed);
    setText("bookingCancelled", cancelled);
}

function displayBookings(bookings) {
    const tbody = document.getElementById("bookingTableBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    if (!bookings.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8">No bookings found.</td>
            </tr>
        `;

        setText("bookingCount", "0 bookings");
        return;
    }

    bookings.forEach(booking => {
        const id = Number(booking.booking_id);
        const status = booking.booking_status;

        let actions = "";

        if (status === "Pending") {
            actions = `
                <button class="action-btn edit-btn"
                    onclick="updateBookingStatus(${id}, 'Confirmed')">
                    Confirm
                </button>
                <button class="action-btn delete-btn"
                    onclick="updateBookingStatus(${id}, 'Cancelled')">
                    Cancel
                </button>
            `;
        } else if (status === "Confirmed") {
            actions = `
                <button class="action-btn edit-btn"
                    onclick="updateBookingStatus(${id}, 'Completed')">
                    Complete
                </button>
                <button class="action-btn delete-btn"
                    onclick="updateBookingStatus(${id}, 'Cancelled')">
                    Cancel
                </button>
            `;
        } else {
            actions = "<span>—</span>";
        }

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>#${id}</td>
            <td><strong>${escapeHTML(booking.customer_name)}</strong></td>
            <td>
                ${escapeHTML(booking.vehicle_name)}
                <small> · ${escapeHTML(getVehicleCategory(booking))}</small>
            </td>
            <td>${escapeHTML(booking.pickup_date)}</td>
            <td>${escapeHTML(booking.return_date)}</td>
            <td>${formatCurrency(booking.total_amount)}</td>
            <td>
                <span class="status-badge">
                    ${escapeHTML(status)}
                </span>
            </td>
            <td>${actions}</td>
        `;

        tbody.appendChild(row);
    });

    setText("bookingCount", `${bookings.length} bookings`);
}

// ============================================================
// BOOKING SEARCH AND FILTER
// ============================================================

function setupBookingSearch() {
    const search = document.getElementById("bookingSearch");
    const filter = document.getElementById("bookingStatusFilter");

    if (search) search.addEventListener("input", filterBookings);
    if (filter) filter.addEventListener("change", filterBookings);
}

function filterBookings() {
    const search = (
        document.getElementById("bookingSearch")?.value || ""
    ).toLowerCase();

    const status =
        document.getElementById("bookingStatusFilter")?.value || "All";

    const filtered = allBookings.filter(booking => {
        const matchesSearch =
            String(booking.customer_name || "").toLowerCase().includes(search) ||
            String(booking.vehicle_name || "").toLowerCase().includes(search) ||
            String(getVehicleCategory(booking)).toLowerCase().includes(search) ||
            String(booking.booking_id).includes(search);

        const matchesStatus =
            status === "All" || booking.booking_status === status;

        return matchesSearch && matchesStatus;
    });

    displayBookings(filtered);
}

// ============================================================
// BOOKING MODAL
// ============================================================

function setupBookingModal() {
    const addButton = document.getElementById("addBookingBtn");

    if (!addButton) return;

    addButton.addEventListener("click", async () => {
        document.getElementById("bookingForm").reset();

        setText("bookingDays", "0 days");
        setText("bookingEstimate", "₹0");

        document.getElementById("bookingPickupDate").min = getTodayDate();
        document.getElementById("bookingReturnDate").min = getTodayDate();

        await populateBookingDropdowns();

        openModal("bookingModal");
    });

    document.getElementById("closeBookingModal")?.addEventListener(
        "click",
        () => closeModal("bookingModal")
    );

    document.getElementById("cancelBookingModal")?.addEventListener(
        "click",
        () => closeModal("bookingModal")
    );

    document.getElementById("bookingVehicle")?.addEventListener(
        "change",
        updateBookingEstimate
    );

    document.getElementById("bookingPickupDate")?.addEventListener(
        "change",
        () => {
            const pickupDate =
                document.getElementById("bookingPickupDate").value;

            document.getElementById("bookingReturnDate").min =
                pickupDate || getTodayDate();

            updateBookingEstimate();
        }
    );

    document.getElementById("bookingReturnDate")?.addEventListener(
        "change",
        updateBookingEstimate
    );
}

async function populateBookingDropdowns() {
    try {
        allCustomers = await apiRequest("/api/customers");
        allVehicles = await apiRequest("/api/vehicles");

        const customerSelect = document.getElementById("bookingCustomer");
        const vehicleSelect = document.getElementById("bookingVehicle");

        customerSelect.innerHTML =
            '<option value="">Choose a customer</option>';

        vehicleSelect.innerHTML =
            '<option value="">Choose an available vehicle</option>';

        allCustomers.forEach(customer => {
            const option = document.createElement("option");

            option.value = customer.customer_id;
            option.textContent = customer.customer_name;

            customerSelect.appendChild(option);
        });

        const availableVehicles = allVehicles.filter(
            vehicle => vehicle.availability === "Available"
        );

        availableVehicles.forEach(vehicle => {
            const option = document.createElement("option");

            option.value = vehicle.vehicle_id;

            option.textContent =
                `${vehicle.brand} ${vehicle.vehicle_name} · ${getVehicleCategory(vehicle)} · ${vehicle.vehicle_type} · ${formatCurrency(vehicle.price_per_day)}/day`;

            vehicleSelect.appendChild(option);
        });

        if (!allCustomers.length) {
            showMessage(
                "Please register a customer before creating a booking."
            );
        }

        if (!availableVehicles.length) {
            showMessage("No available vehicles found.");
        }
    } catch (error) {
        showMessage("Unable to load booking details: " + error.message);
    }
}

function updateBookingEstimate() {
    const vehicleId = document.getElementById("bookingVehicle").value;
    const pickupDate = document.getElementById("bookingPickupDate").value;
    const returnDate = document.getElementById("bookingReturnDate").value;

    const vehicle = allVehicles.find(
        item => Number(item.vehicle_id) === Number(vehicleId)
    );

    let days = 0;
    let amount = 0;

    if (pickupDate && returnDate) {
        const start = new Date(`${pickupDate}T00:00:00`);
        const end = new Date(`${returnDate}T00:00:00`);
        const difference = end - start;

        if (difference > 0) {
            days = Math.round(difference / 86400000);
        }
    }

    if (vehicle && days > 0) {
        amount = days * Number(vehicle.price_per_day);
    }

    setText("bookingDays", `${days} days`);
    setText("bookingEstimate", formatCurrency(amount));
}

// ============================================================
// CREATE BOOKING
// ============================================================

function setupBookingForm() {
    const form = document.getElementById("bookingForm");

    if (!form) return;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const customerId =
            document.getElementById("bookingCustomer").value;

        const vehicleId =
            document.getElementById("bookingVehicle").value;

        const pickupDate =
            document.getElementById("bookingPickupDate").value;

        const returnDate =
            document.getElementById("bookingReturnDate").value;

        if (!customerId || !vehicleId) {
            showMessage("Please select both a customer and a vehicle.");
            return;
        }

        if (!pickupDate || !returnDate) {
            showMessage("Please select pickup and return dates.");
            return;
        }

        if (returnDate <= pickupDate) {
            showMessage("Return date must be after pickup date.");
            return;
        }

        if (pickupDate < getTodayDate()) {
            showMessage("Pickup date cannot be in the past.");
            return;
        }

        const bookingData = {
            customer_id: Number(customerId),
            vehicle_id: Number(vehicleId),
            pickup_date: pickupDate,
            return_date: returnDate
        };

        try {
            await apiRequest("/api/bookings", {
                method: "POST",
                body: JSON.stringify(bookingData)
            });

            showMessage("Booking created successfully!");

            closeModal("bookingModal");
            form.reset();

            await loadBookings();

            loadDashboardStats();
            loadRecentBookings();
        } catch (error) {
            showMessage("Booking failed: " + error.message);
        }
    });
}

// ============================================================
// UPDATE BOOKING STATUS
// ============================================================

async function updateBookingStatus(id, newStatus) {
    const confirmed = confirm(
        `Are you sure you want to change this booking status to ${newStatus}?`
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/api/bookings/${id}/status`, {
            method: "PUT",
            body: JSON.stringify({
                booking_status: newStatus
            })
        });

        showMessage(`Booking status updated to ${newStatus}.`);

        await loadBookings();

        loadDashboardStats();
        loadRecentBookings();
    } catch (error) {
        showMessage("Unable to update booking: " + error.message);
    }
}

// ============================================================
// RENTAL MANAGEMENT & PAYMENTS
// ============================================================

async function loadRentals() {
    const tbody = document.getElementById("rentalTableBody");

    if (!tbody) return;

    try {
        allRentals = await apiRequest("/api/rentals");

        updateRentalSummary();
        filterRentals();
    } catch (error) {
        console.error("Rental loading error:", error);

        tbody.innerHTML = `
            <tr>
                <td colspan="11">
                    Unable to load rentals: ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

// ============================================================
// OVERALL + CATEGORY-WISE RENTAL SUMMARY
// ============================================================

function updateRentalSummary() {
    const total = allRentals.length;

    const paidRentals = allRentals.filter(
        rental => rental.payment_status === "Paid"
    );

    const pendingRentals = allRentals.filter(
        rental => rental.payment_status === "Pending"
    );

    const collected = paidRentals.reduce(
        (sum, rental) => sum + Number(rental.total_charge || 0),
        0
    );

    const pendingAmount = pendingRentals.reduce(
        (sum, rental) => sum + Number(rental.total_charge || 0),
        0
    );

    setText("rentalTotal", total);
    setText("rentalPaid", paidRentals.length);
    setText("rentalPending", pendingRentals.length);
    setText("rentalRevenue", formatCurrency(collected));

    // Category-specific summaries using the actual HTML element IDs.
    updateRentalCategorySummary(
        "Two-Wheeler",
        "twoWheelerRental"
    );

    updateRentalCategorySummary(
        "Four-Wheeler",
        "fourWheelerRental"
    );

    // Optional overall pending amount field.
    setText("rentalPendingAmount", formatCurrency(pendingAmount));
}

function updateRentalCategorySummary(category, prefix) {
    const categoryRentals = allRentals.filter(
        rental => getVehicleCategory(rental) === category
    );

    const paidRentals = categoryRentals.filter(
        rental => rental.payment_status === "Paid"
    );

    const pendingRentals = categoryRentals.filter(
        rental => rental.payment_status === "Pending"
    );

    const collectedRevenue = paidRentals.reduce(
        (sum, rental) => sum + Number(rental.total_charge || 0),
        0
    );

    const pendingAmount = pendingRentals.reduce(
        (sum, rental) => sum + Number(rental.total_charge || 0),
        0
    );

    setText(`${prefix}Total`, categoryRentals.length);
    setText(`${prefix}Paid`, paidRentals.length);
    setText(`${prefix}Pending`, pendingRentals.length);
    setText(`${prefix}Revenue`, formatCurrency(collectedRevenue));
    setText(`${prefix}PendingAmount`, formatCurrency(pendingAmount));
}

// ============================================================
// DISPLAY RENTALS
// ============================================================

function displayRentals(rentals) {
    const tbody = document.getElementById("rentalTableBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    if (!rentals.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="11" class="empty-table">
                    No rental records match your search or filters.
                </td>
            </tr>
        `;

        setText("rentalCount", "0 rentals");
        return;
    }

    rentals.forEach(rental => {
        const id = Number(rental.rental_id);
        const status = String(rental.payment_status || "Pending");
        const statusClass = status.toLowerCase();

        const nextPaymentStatus =
            status === "Paid" ? "Pending" : "Paid";

        const category = getVehicleCategory(rental);

        const row = document.createElement("tr");

        row.innerHTML = `
            <td><strong>#${id}</strong></td>
            <td>#${Number(rental.booking_id)}</td>
            <td>${escapeHTML(rental.customer_name || "—")}</td>
            <td>
                ${escapeHTML(rental.vehicle_name || "—")}
                <small> · ${escapeHTML(category)}</small>
            </td>
            <td>
                <span class="date-range">
                    ${escapeHTML(rental.pickup_date || "—")}
                </span>
                <span class="date-separator">to</span>
                <span class="date-range">
                    ${escapeHTML(rental.return_date || "—")}
                </span>
            </td>
            <td>${Number(rental.rental_days || 0)}</td>
            <td>${formatCurrency(rental.price_per_day)}</td>
            <td>${formatCurrency(rental.additional_charges)}</td>
            <td>
                <strong>${formatCurrency(rental.total_charge)}</strong>
            </td>
            <td>
                <span class="status-badge ${statusClass}">
                    ${escapeHTML(status)}
                </span>
            </td>
            <td class="rental-actions">
                <button class="action-btn edit-btn"
                    onclick="editRentalCharges(${id})">
                    Edit Charges
                </button>
                <button class="action-btn ${status === "Paid" ? "delete-btn" : "payment-btn"}"
                    onclick="updateRentalPayment(${id}, '${nextPaymentStatus}')">
                    Mark ${nextPaymentStatus}
                </button>
            </td>
        `;

        tbody.appendChild(row);
    });

    setText(
        "rentalCount",
        `${rentals.length} of ${allRentals.length} rentals`
    );
}

// ============================================================
// RENTAL SEARCH, PAYMENT FILTER AND CATEGORY FILTER
// ============================================================

function setupRentalFilters() {
    const search = document.getElementById("rentalSearch");
    const paymentFilter =
        document.getElementById("rentalPaymentFilter");

    const categoryFilter =
        document.getElementById("rentalCategoryFilter");

    if (search) {
        search.addEventListener("input", filterRentals);
    }

    if (paymentFilter) {
        paymentFilter.addEventListener("change", filterRentals);
    }

    if (categoryFilter) {
        categoryFilter.addEventListener("change", filterRentals);
    }
}

function filterRentals() {
    const search = (
        document.getElementById("rentalSearch")?.value || ""
    ).trim().toLowerCase();

    const paymentStatus =
        document.getElementById("rentalPaymentFilter")?.value || "All";

    const category =
        document.getElementById("rentalCategoryFilter")?.value || "All";

    const filtered = allRentals.filter(rental => {
        const rentalCategory = getVehicleCategory(rental);

        const matchesSearch =
            String(rental.rental_id || "").includes(search) ||
            String(rental.booking_id || "").includes(search) ||
            String(rental.customer_name || "").toLowerCase().includes(search) ||
            String(rental.vehicle_name || "").toLowerCase().includes(search) ||
            String(rentalCategory).toLowerCase().includes(search);

        const matchesStatus =
            paymentStatus === "All" ||
            rental.payment_status === paymentStatus;

        const matchesCategory =
            category === "All" ||
            rentalCategory === category;

        return matchesSearch && matchesStatus && matchesCategory;
    });

    displayRentals(filtered);
}

// ============================================================
// RENTAL MODAL
// ============================================================

function setupRentalModal() {
    const addButton = document.getElementById("addRentalBtn");
    const form = document.getElementById("rentalForm");

    if (!addButton || !form) return;

    addButton.addEventListener("click", async () => {
        form.reset();

        document.getElementById("rentalId").value = "";
        document.getElementById("rentalMode").value = "create";

        setText("rentalModalTitle", "Create Rental");
        setText("rentalSubmitBtn", "Create Rental");

        document.getElementById("rentalAdditionalCharges").value = "0";

        setRentalDetails(null);

        await populateRentalBookings();

        document.getElementById("rentalBooking").disabled =
            rentalBookingOptions.length === 0;

        openModal("rentalModal");
    });

    document.getElementById("closeRentalModal")?.addEventListener(
        "click",
        () => closeModal("rentalModal")
    );

    document.getElementById("cancelRentalModal")?.addEventListener(
        "click",
        () => closeModal("rentalModal")
    );

    document.getElementById("rentalBooking")?.addEventListener(
        "change",
        () => {
            const booking = rentalBookingOptions.find(
                item =>
                    Number(item.booking_id) ===
                    Number(document.getElementById("rentalBooking").value)
            );

            setRentalDetails(booking || null);
        }
    );

    document.getElementById("rentalAdditionalCharges")?.addEventListener(
        "input",
        updateRentalEstimate
    );

    form.addEventListener("submit", submitRentalForm);
}

// ============================================================
// POPULATE ELIGIBLE RENTAL BOOKINGS
// ============================================================

async function populateRentalBookings() {
    const select = document.getElementById("rentalBooking");
    const info = document.getElementById("rentalBookingInfo");

    select.innerHTML = `
        <option value="">Loading confirmed bookings...</option>
    `;

    select.disabled = true;
    rentalBookingOptions = [];

    try {
        const [bookings, rentals, vehicles] = await Promise.all([
            apiRequest("/api/bookings"),
            apiRequest("/api/rentals"),
            apiRequest("/api/vehicles")
        ]);

        allRentals = rentals;
        updateRentalSummary();

        const existingBookingIds = new Set(
            rentals.map(rental => Number(rental.booking_id))
        );

        const vehicleById = new Map(
            vehicles.map(vehicle => [
                Number(vehicle.vehicle_id),
                vehicle
            ])
        );

        rentalBookingOptions = bookings
            .filter(booking =>
                booking.booking_status === "Confirmed" &&
                !existingBookingIds.has(Number(booking.booking_id))
            )
            .map(booking => ({
                ...booking,
                price_per_day:
                    booking.price_per_day ??
                    vehicleById.get(Number(booking.vehicle_id))?.price_per_day ??
                    0
            }));

        select.innerHTML = `
            <option value="">Choose an eligible confirmed booking</option>
        `;

        rentalBookingOptions.forEach(booking => {
            const option = document.createElement("option");

            option.value = booking.booking_id;

            option.textContent =
                `Booking #${booking.booking_id} · ${booking.customer_name} · ${booking.vehicle_name} · ${getVehicleCategory(booking)}`;

            select.appendChild(option);
        });

        select.disabled = rentalBookingOptions.length === 0;

        document.getElementById("rentalSubmitBtn").disabled =
            rentalBookingOptions.length === 0;

        if (!rentalBookingOptions.length) {
            info.textContent =
                "There are currently no confirmed bookings available for a new rental. A confirmed booking can be used only once.";
        } else {
            info.textContent =
                `${rentalBookingOptions.length} confirmed booking(s) available. Each booking can have only one rental record.`;
        }
    } catch (error) {
        select.innerHTML = `
            <option value="">Unable to load bookings</option>
        `;

        info.textContent = error.message;

        showMessage(
            "Unable to load confirmed bookings: " + error.message
        );
    }
}

// ============================================================
// RENTAL DETAILS AND ESTIMATION
// ============================================================

function setRentalDetails(booking) {
    const fields = {
        rentalCustomer: booking?.customer_name || "—",
        rentalVehicle: booking
            ? `${booking.vehicle_name || "—"} · ${getVehicleCategory(booking)}`
            : "—",
        rentalPickup: booking?.pickup_date || "—",
        rentalReturn: booking?.return_date || "—"
    };

    Object.entries(fields).forEach(([id, value]) => {
        setText(id, value);
    });

    let days = 0;

    if (booking?.pickup_date && booking?.return_date) {
        const start = new Date(`${booking.pickup_date}T00:00:00`);
        const end = new Date(`${booking.return_date}T00:00:00`);

        days = Math.max(
            0,
            Math.round((end - start) / 86400000)
        );
    }

    const rate = Number(booking?.price_per_day || 0);
    const base = days * rate;

    setText("rentalDays", `${days} days`);
    setText("rentalRate", formatCurrency(rate));
    setText("rentalBaseAmount", formatCurrency(base));

    updateRentalEstimate();
}

function updateRentalEstimate() {
    const baseText =
        document.getElementById("rentalBaseAmount")?.textContent || "₹0";

    const base =
        Number(baseText.replace(/[^\d.-]/g, "")) || 0;

    const extra = Math.max(
        0,
        Number(
            document.getElementById("rentalAdditionalCharges")?.value
        ) || 0
    );

    setText(
        "rentalTotalEstimate",
        formatCurrency(base + extra)
    );
}

// ============================================================
// CREATE OR UPDATE RENTAL
// ============================================================

async function submitRentalForm(event) {
    event.preventDefault();

    const mode = document.getElementById("rentalMode").value;

    const extra = Number(
        document.getElementById("rentalAdditionalCharges").value
    );

    if (!Number.isFinite(extra) || extra < 0) {
        showMessage("Additional charges must be zero or greater.");
        return;
    }

    try {
        if (mode === "edit") {
            const id = document.getElementById("rentalId").value;

            await apiRequest(`/api/rentals/${id}/charges`, {
                method: "PUT",
                body: JSON.stringify({
                    additional_charges: extra
                })
            });

            showMessage("Rental charges updated successfully.");
        } else {
            const bookingId =
                document.getElementById("rentalBooking").value;

            if (!bookingId) {
                showMessage(
                    "Select an eligible confirmed booking first."
                );
                return;
            }

            await apiRequest("/api/rentals", {
                method: "POST",
                body: JSON.stringify({
                    booking_id: Number(bookingId),
                    additional_charges: extra
                })
            });

            showMessage("Rental created successfully.");
        }

        closeModal("rentalModal");

        await loadRentals();

        loadDashboardStats();
    } catch (error) {
        showMessage("Unable to save rental: " + error.message);
    }
}

// ============================================================
// EDIT RENTAL CHARGES
// ============================================================

function editRentalCharges(id) {
    const rental = allRentals.find(
        item => Number(item.rental_id) === Number(id)
    );

    if (!rental) return;

    document.getElementById("rentalForm").reset();

    document.getElementById("rentalId").value = rental.rental_id;
    document.getElementById("rentalMode").value = "edit";

    setText(
        "rentalModalTitle",
        `Edit Charges · Rental #${id}`
    );

    setText("rentalSubmitBtn", "Save Charges");

    document.getElementById("rentalSubmitBtn").disabled = false;

    const select = document.getElementById("rentalBooking");

    select.innerHTML = "";

    const option = document.createElement("option");

    option.value = rental.booking_id;
    option.textContent = `Booking #${rental.booking_id}`;

    select.appendChild(option);

    select.value = rental.booking_id;
    select.disabled = true;

    setText(
        "rentalBookingInfo",
        "Booking details are locked. You can update only the additional charges."
    );

    setText("rentalCustomer", rental.customer_name || "—");

    setText(
        "rentalVehicle",
        `${rental.vehicle_name || "—"} · ${getVehicleCategory(rental)}`
    );

    setText("rentalPickup", rental.pickup_date || "—");
    setText("rentalReturn", rental.return_date || "—");

    setText(
        "rentalDays",
        `${Number(rental.rental_days || 0)} days`
    );

    setText(
        "rentalRate",
        formatCurrency(rental.price_per_day)
    );

    const base =
        Number(rental.rental_days || 0) *
        Number(rental.price_per_day || 0);

    setText("rentalBaseAmount", formatCurrency(base));

    document.getElementById("rentalAdditionalCharges").value =
        Number(rental.additional_charges || 0);

    updateRentalEstimate();

    openModal("rentalModal");
}

// ============================================================
// UPDATE RENTAL PAYMENT
// ============================================================

async function updateRentalPayment(id, newStatus) {
    const confirmed = confirm(
        `Change payment status for Rental #${id} to ${newStatus}?`
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/api/rentals/${id}/payment`, {
            method: "PUT",
            body: JSON.stringify({
                payment_status: newStatus
            })
        });

        showMessage(
            `Rental payment status updated to ${newStatus}.`
        );

        await loadRentals();

        loadDashboardStats();
    } catch (error) {
        showMessage(
            "Unable to update payment: " + error.message
        );
    }
}

// ============================================================
// END OF VELOCITY FRONTEND JAVASCRIPT
// ============================================================
