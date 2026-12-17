
from flask import Flask, request, jsonify, render_template
from database import get_db_connection, initialize_database
from datetime import date
import sqlite3

app = Flask(__name__)

# Initialize database
initialize_database()

VEHICLE_CATEGORIES = ["Two-Wheeler", "Four-Wheeler"]


# ============================================================
# PAYMENT DATE DATABASE MIGRATION
# ============================================================

def initialize_payment_date():
    connection = get_db_connection()

    try:
        columns = connection.execute(
            "PRAGMA table_info(rentals)"
        ).fetchall()

        column_names = [column["name"] for column in columns]

        if "payment_date" not in column_names:
            connection.execute("""
                ALTER TABLE rentals
                ADD COLUMN payment_date TEXT
            """)
            connection.commit()

    finally:
        connection.close()


initialize_payment_date()


# ============================================================
# HOME PAGE
# ============================================================

@app.route("/")
def home():
    return render_template("index.html")


# ============================================================
# VEHICLE MANAGEMENT
# ============================================================

@app.route("/api/vehicles", methods=["GET"])
def get_vehicles():
    connection = get_db_connection()
    search = request.args.get("search", "").strip()
    category = request.args.get("category", "").strip()

    query = "SELECT * FROM vehicles WHERE 1=1"
    params = []

    if search:
        query += """
            AND (
                vehicle_name LIKE ?
                OR brand LIKE ?
                OR registration_number LIKE ?
                OR vehicle_type LIKE ?
                OR vehicle_category LIKE ?
            )
        """
        search_value = f"%{search}%"
        params.extend([search_value] * 5)

    if category:
        if category not in VEHICLE_CATEGORIES:
            connection.close()
            return jsonify({"error": "Invalid vehicle category"}), 400

        query += " AND vehicle_category = ?"
        params.append(category)

    query += " ORDER BY vehicle_id DESC"

    vehicles = connection.execute(query, params).fetchall()
    connection.close()

    return jsonify([dict(vehicle) for vehicle in vehicles]), 200


@app.route("/api/vehicles/<int:vehicle_id>", methods=["GET"])
def get_vehicle(vehicle_id):
    connection = get_db_connection()

    vehicle = connection.execute("""
        SELECT * FROM vehicles WHERE vehicle_id = ?
    """, (vehicle_id,)).fetchone()

    connection.close()

    if vehicle is None:
        return jsonify({"error": "Vehicle not found"}), 404

    return jsonify(dict(vehicle)), 200


@app.route("/api/vehicles", methods=["POST"])
def add_vehicle():
    data = request.get_json(silent=True) or {}

    required_fields = [
        "vehicle_name",
        "brand",
        "registration_number",
        "vehicle_type",
        "price_per_day"
    ]

    for field in required_fields:
        if data.get(field) is None or str(data[field]).strip() == "":
            return jsonify({"error": f"{field} is required"}), 400

    vehicle_category = data.get(
        "vehicle_category", "Four-Wheeler"
    )

    if vehicle_category not in VEHICLE_CATEGORIES:
        return jsonify({
            "error": "Vehicle category must be Two-Wheeler or Four-Wheeler"
        }), 400

    try:
        price = float(data["price_per_day"])

        if price <= 0:
            return jsonify({
                "error": "Price must be greater than zero"
            }), 400

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid price"}), 400

    connection = get_db_connection()

    try:
        cursor = connection.execute("""
            INSERT INTO vehicles
            (
                vehicle_name,
                brand,
                registration_number,
                vehicle_category,
                vehicle_type,
                price_per_day,
                availability,
                image_url
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            str(data["vehicle_name"]).strip(),
            str(data["brand"]).strip(),
            str(data["registration_number"]).strip(),
            vehicle_category,
            str(data["vehicle_type"]).strip(),
            price,
            "Available",
            data.get("image_url", "")
        ))

        connection.commit()

        return jsonify({
            "message": "Vehicle added successfully",
            "vehicle_id": cursor.lastrowid,
            "vehicle_category": vehicle_category
        }), 201

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "Registration number already exists"
        }), 409

    finally:
        connection.close()


@app.route("/api/vehicles/<int:vehicle_id>", methods=["PUT"])
def update_vehicle(vehicle_id):
    data = request.get_json(silent=True) or {}

    connection = get_db_connection()

    vehicle = connection.execute("""
        SELECT * FROM vehicles WHERE vehicle_id = ?
    """, (vehicle_id,)).fetchone()

    if vehicle is None:
        connection.close()
        return jsonify({"error": "Vehicle not found"}), 404

    vehicle_category = data.get(
        "vehicle_category",
        vehicle["vehicle_category"]
    )

    if vehicle_category not in VEHICLE_CATEGORIES:
        connection.close()
        return jsonify({
            "error": "Vehicle category must be Two-Wheeler or Four-Wheeler"
        }), 400

    try:
        price = float(
            data.get("price_per_day", vehicle["price_per_day"])
        )

        if price <= 0:
            connection.close()
            return jsonify({
                "error": "Price must be greater than zero"
            }), 400

    except (ValueError, TypeError):
        connection.close()
        return jsonify({"error": "Invalid price"}), 400

    availability = data.get(
        "availability",
        vehicle["availability"]
    )

    if availability not in ["Available", "Rented", "Maintenance"]:
        connection.close()
        return jsonify({
            "error": "Invalid availability status"
        }), 400

    try:
        connection.execute("""
            UPDATE vehicles
            SET vehicle_name = ?,
                brand = ?,
                registration_number = ?,
                vehicle_category = ?,
                vehicle_type = ?,
                price_per_day = ?,
                availability = ?,
                image_url = ?
            WHERE vehicle_id = ?
        """, (
            data.get("vehicle_name", vehicle["vehicle_name"]),
            data.get("brand", vehicle["brand"]),
            data.get(
                "registration_number",
                vehicle["registration_number"]
            ),
            vehicle_category,
            data.get("vehicle_type", vehicle["vehicle_type"]),
            price,
            availability,
            data.get("image_url", vehicle["image_url"]),
            vehicle_id
        ))

        connection.commit()

        return jsonify({
            "message": "Vehicle updated successfully",
            "vehicle_id": vehicle_id,
            "vehicle_category": vehicle_category
        }), 200

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "Registration number already exists"
        }), 409

    finally:
        connection.close()


@app.route("/api/vehicles/<int:vehicle_id>", methods=["DELETE"])
def delete_vehicle(vehicle_id):
    connection = get_db_connection()

    vehicle = connection.execute("""
        SELECT * FROM vehicles WHERE vehicle_id = ?
    """, (vehicle_id,)).fetchone()

    if vehicle is None:
        connection.close()
        return jsonify({"error": "Vehicle not found"}), 404

    try:
        connection.execute("""
            DELETE FROM vehicles WHERE vehicle_id = ?
        """, (vehicle_id,))

        connection.commit()

        return jsonify({
            "message": "Vehicle deleted successfully"
        }), 200

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "Cannot delete vehicle with existing bookings"
        }), 409

    finally:
        connection.close()


# ============================================================
# CUSTOMER MANAGEMENT
# ============================================================

@app.route("/api/customers", methods=["GET"])
def get_customers():
    connection = get_db_connection()
    search = request.args.get("search", "").strip()

    if search:
        customers = connection.execute("""
            SELECT * FROM customers
            WHERE customer_name LIKE ?
               OR email LIKE ?
               OR phone LIKE ?
               OR license_number LIKE ?
            ORDER BY customer_id DESC
        """, (
            f"%{search}%",
            f"%{search}%",
            f"%{search}%",
            f"%{search}%"
        )).fetchall()
    else:
        customers = connection.execute("""
            SELECT * FROM customers
            ORDER BY customer_id DESC
        """).fetchall()

    connection.close()

    return jsonify([dict(customer) for customer in customers]), 200


@app.route("/api/customers/<int:customer_id>", methods=["GET"])
def get_customer(customer_id):
    connection = get_db_connection()

    customer = connection.execute("""
        SELECT * FROM customers WHERE customer_id = ?
    """, (customer_id,)).fetchone()

    connection.close()

    if customer is None:
        return jsonify({"error": "Customer not found"}), 404

    return jsonify(dict(customer)), 200


@app.route("/api/customers", methods=["POST"])
def add_customer():
    data = request.get_json(silent=True) or {}

    required_fields = [
        "customer_name",
        "phone",
        "email",
        "license_number"
    ]

    for field in required_fields:
        if data.get(field) is None or str(data[field]).strip() == "":
            return jsonify({"error": f"{field} is required"}), 400

    connection = get_db_connection()

    try:
        cursor = connection.execute("""
            INSERT INTO customers
            (customer_name, phone, email, license_number)
            VALUES (?, ?, ?, ?)
        """, (
            str(data["customer_name"]).strip(),
            str(data["phone"]).strip(),
            str(data["email"]).strip(),
            str(data["license_number"]).strip()
        ))

        connection.commit()

        return jsonify({
            "message": "Customer added successfully",
            "customer_id": cursor.lastrowid
        }), 201

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "Email or license number already exists"
        }), 409

    finally:
        connection.close()


@app.route("/api/customers/<int:customer_id>", methods=["PUT"])
def update_customer(customer_id):
    data = request.get_json(silent=True) or {}

    connection = get_db_connection()

    customer = connection.execute("""
        SELECT * FROM customers WHERE customer_id = ?
    """, (customer_id,)).fetchone()

    if customer is None:
        connection.close()
        return jsonify({"error": "Customer not found"}), 404

    try:
        connection.execute("""
            UPDATE customers
            SET customer_name = ?,
                phone = ?,
                email = ?,
                license_number = ?
            WHERE customer_id = ?
        """, (
            data.get("customer_name", customer["customer_name"]),
            data.get("phone", customer["phone"]),
            data.get("email", customer["email"]),
            data.get("license_number", customer["license_number"]),
            customer_id
        ))

        connection.commit()

        return jsonify({
            "message": "Customer updated successfully"
        }), 200

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "Email or license number already exists"
        }), 409

    finally:
        connection.close()


@app.route("/api/customers/<int:customer_id>", methods=["DELETE"])
def delete_customer(customer_id):
    connection = get_db_connection()

    customer = connection.execute("""
        SELECT * FROM customers WHERE customer_id = ?
    """, (customer_id,)).fetchone()

    if customer is None:
        connection.close()
        return jsonify({"error": "Customer not found"}), 404

    try:
        connection.execute("""
            DELETE FROM customers WHERE customer_id = ?
        """, (customer_id,))

        connection.commit()

        return jsonify({
            "message": "Customer deleted successfully"
        }), 200

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "Cannot delete customer with existing bookings"
        }), 409

    finally:
        connection.close()


# ============================================================
# BOOKING MANAGEMENT
# ============================================================

@app.route("/api/bookings", methods=["GET"])
def get_bookings():
    connection = get_db_connection()

    bookings = connection.execute("""
        SELECT
            b.*,
            c.customer_name,
            c.phone,
            v.vehicle_name,
            v.brand,
            v.registration_number,
            v.vehicle_category,
            v.vehicle_type,
            v.price_per_day
        FROM bookings b
        JOIN customers c ON b.customer_id = c.customer_id
        JOIN vehicles v ON b.vehicle_id = v.vehicle_id
        ORDER BY b.booking_id DESC
    """).fetchall()

    connection.close()

    return jsonify([dict(booking) for booking in bookings]), 200


@app.route("/api/bookings/<int:booking_id>", methods=["GET"])
def get_booking(booking_id):
    connection = get_db_connection()

    booking = connection.execute("""
        SELECT
            b.*,
            c.customer_name,
            c.phone,
            v.vehicle_name,
            v.brand,
            v.registration_number,
            v.vehicle_category,
            v.vehicle_type,
            v.price_per_day
        FROM bookings b
        JOIN customers c ON b.customer_id = c.customer_id
        JOIN vehicles v ON b.vehicle_id = v.vehicle_id
        WHERE b.booking_id = ?
    """, (booking_id,)).fetchone()

    connection.close()

    if booking is None:
        return jsonify({"error": "Booking not found"}), 404

    return jsonify(dict(booking)), 200


@app.route("/api/bookings", methods=["POST"])
def create_booking():
    data = request.get_json(silent=True) or {}

    required_fields = [
        "customer_id",
        "vehicle_id",
        "pickup_date",
        "return_date"
    ]

    for field in required_fields:
        if data.get(field) is None or str(data[field]).strip() == "":
            return jsonify({"error": f"{field} is required"}), 400

    try:
        customer_id = int(data["customer_id"])
        vehicle_id = int(data["vehicle_id"])

        pickup = date.fromisoformat(data["pickup_date"])
        return_date = date.fromisoformat(data["return_date"])

    except (ValueError, TypeError):
        return jsonify({
            "error": "Invalid IDs or date format. Use YYYY-MM-DD"
        }), 400

    if return_date <= pickup:
        return jsonify({
            "error": "Return date must be after pickup date"
        }), 400

    rental_days = (return_date - pickup).days

    connection = get_db_connection()

    customer = connection.execute("""
        SELECT * FROM customers WHERE customer_id = ?
    """, (customer_id,)).fetchone()

    if customer is None:
        connection.close()
        return jsonify({"error": "Customer not found"}), 404

    vehicle = connection.execute("""
        SELECT * FROM vehicles WHERE vehicle_id = ?
    """, (vehicle_id,)).fetchone()

    if vehicle is None:
        connection.close()
        return jsonify({"error": "Vehicle not found"}), 404

    if vehicle["availability"] != "Available":
        connection.close()
        return jsonify({"error": "Vehicle is not available"}), 409

    overlapping_booking = connection.execute("""
        SELECT booking_id FROM bookings
        WHERE vehicle_id = ?
          AND booking_status IN ('Pending', 'Confirmed')
          AND pickup_date < ?
          AND return_date > ?
    """, (
        vehicle_id,
        return_date.isoformat(),
        pickup.isoformat()
    )).fetchone()

    if overlapping_booking:
        connection.close()
        return jsonify({
            "error": "Vehicle is already booked for these dates"
        }), 409

    total_amount = rental_days * vehicle["price_per_day"]

    try:
        cursor = connection.execute("""
            INSERT INTO bookings
            (
                customer_id,
                vehicle_id,
                pickup_date,
                return_date,
                booking_status,
                total_amount
            )
            VALUES (?, ?, ?, ?, 'Pending', ?)
        """, (
            customer_id,
            vehicle_id,
            pickup.isoformat(),
            return_date.isoformat(),
            total_amount
        ))

        connection.commit()

        return jsonify({
            "message": "Booking created successfully",
            "booking_id": cursor.lastrowid,
            "booking_status": "Pending",
            "vehicle_category": vehicle["vehicle_category"],
            "vehicle_type": vehicle["vehicle_type"],
            "rental_days": rental_days,
            "price_per_day": vehicle["price_per_day"],
            "total_amount": total_amount
        }), 201

    finally:
        connection.close()


@app.route("/api/bookings/<int:booking_id>/status", methods=["PUT"])
def update_booking_status(booking_id):
    data = request.get_json(silent=True) or {}
    new_status = data.get("booking_status")

    if new_status not in [
        "Pending", "Confirmed", "Cancelled", "Completed"
    ]:
        return jsonify({"error": "Invalid booking status"}), 400

    connection = get_db_connection()

    booking = connection.execute("""
        SELECT * FROM bookings WHERE booking_id = ?
    """, (booking_id,)).fetchone()

    if booking is None:
        connection.close()
        return jsonify({"error": "Booking not found"}), 404

    valid_transitions = {
        "Pending": ["Confirmed", "Cancelled"],
        "Confirmed": ["Completed", "Cancelled"],
        "Cancelled": [],
        "Completed": []
    }

    previous_status = booking["booking_status"]

    if new_status not in valid_transitions[previous_status]:
        connection.close()
        return jsonify({
            "error": f"Cannot change status from {previous_status} to {new_status}"
        }), 409

    connection.execute("""
        UPDATE bookings
        SET booking_status = ?
        WHERE booking_id = ?
    """, (new_status, booking_id))

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Booking status updated successfully",
        "booking_id": booking_id,
        "previous_status": previous_status,
        "new_status": new_status
    }), 200


# ============================================================
# RENTAL AND PAYMENT MANAGEMENT
# ============================================================

@app.route("/api/rentals", methods=["POST"])
def create_rental():
    data = request.get_json(silent=True) or {}

    if data.get("booking_id") is None:
        return jsonify({"error": "booking_id is required"}), 400

    try:
        booking_id = int(data["booking_id"])
        additional_charges = float(
            data.get("additional_charges", 0)
        )

        if additional_charges < 0:
            return jsonify({
                "error": "Additional charges cannot be negative"
            }), 400

    except (ValueError, TypeError):
        return jsonify({
            "error": "Invalid booking ID or charges"
        }), 400

    connection = get_db_connection()

    booking = connection.execute("""
        SELECT
            b.*,
            v.price_per_day,
            v.vehicle_name,
            v.vehicle_category,
            v.vehicle_type
        FROM bookings b
        JOIN vehicles v ON b.vehicle_id = v.vehicle_id
        WHERE b.booking_id = ?
    """, (booking_id,)).fetchone()

    if booking is None:
        connection.close()
        return jsonify({"error": "Booking not found"}), 404

    if booking["booking_status"] != "Confirmed":
        connection.close()
        return jsonify({
            "error": "Only confirmed bookings can be converted into rentals"
        }), 409

    existing_rental = connection.execute("""
        SELECT rental_id FROM rentals WHERE booking_id = ?
    """, (booking_id,)).fetchone()

    if existing_rental:
        connection.close()
        return jsonify({
            "error": "Rental already exists for this booking"
        }), 409

    pickup = date.fromisoformat(booking["pickup_date"])
    return_date = date.fromisoformat(booking["return_date"])

    rental_days = (return_date - pickup).days
    price_per_day = booking["price_per_day"]

    base_amount = rental_days * price_per_day
    total_charge = base_amount + additional_charges

    try:
        cursor = connection.execute("""
            INSERT INTO rentals
            (
                booking_id,
                rental_days,
                price_per_day,
                additional_charges,
                total_charge,
                payment_status,
                payment_date
            )
            VALUES (?, ?, ?, ?, ?, 'Pending', NULL)
        """, (
            booking_id,
            rental_days,
            price_per_day,
            additional_charges,
            total_charge
        ))

        rental_id = cursor.lastrowid

        connection.execute("""
            UPDATE bookings
            SET total_amount = ?
            WHERE booking_id = ?
        """, (total_charge, booking_id))

        connection.commit()

        return jsonify({
            "message": "Rental created successfully",
            "rental_id": rental_id,
            "booking_id": booking_id,
            "vehicle_category": booking["vehicle_category"],
            "vehicle_type": booking["vehicle_type"],
            "rental_days": rental_days,
            "base_amount": base_amount,
            "additional_charges": additional_charges,
            "total_charge": total_charge,
            "payment_status": "Pending",
            "payment_date": None
        }), 201

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "Unable to create rental"
        }), 409

    finally:
        connection.close()


@app.route("/api/rentals", methods=["GET"])
def get_rentals():
    connection = get_db_connection()

    rentals = connection.execute("""
        SELECT
            r.*,
            b.customer_id,
            b.vehicle_id,
            b.pickup_date,
            b.return_date,
            c.customer_name,
            v.vehicle_name,
            v.brand,
            v.registration_number,
            v.vehicle_category,
            v.vehicle_type
        FROM rentals r
        JOIN bookings b ON r.booking_id = b.booking_id
        JOIN customers c ON b.customer_id = c.customer_id
        JOIN vehicles v ON b.vehicle_id = v.vehicle_id
        ORDER BY r.rental_id DESC
    """).fetchall()

    connection.close()

    return jsonify([dict(rental) for rental in rentals]), 200


@app.route("/api/rentals/<int:rental_id>", methods=["GET"])
def get_rental(rental_id):
    connection = get_db_connection()

    rental = connection.execute("""
        SELECT
            r.*,
            b.customer_id,
            b.vehicle_id,
            b.pickup_date,
            b.return_date,
            c.customer_name,
            v.vehicle_name,
            v.brand,
            v.registration_number,
            v.vehicle_category,
            v.vehicle_type
        FROM rentals r
        JOIN bookings b ON r.booking_id = b.booking_id
        JOIN customers c ON b.customer_id = c.customer_id
        JOIN vehicles v ON b.vehicle_id = v.vehicle_id
        WHERE r.rental_id = ?
    """, (rental_id,)).fetchone()

    connection.close()

    if rental is None:
        return jsonify({"error": "Rental not found"}), 404

    return jsonify(dict(rental)), 200


@app.route("/api/rentals/<int:rental_id>/charges", methods=["PUT"])
def update_rental_charges(rental_id):
    data = request.get_json(silent=True) or {}

    try:
        additional_charges = float(
            data.get("additional_charges")
        )

        if additional_charges < 0:
            return jsonify({
                "error": "Additional charges cannot be negative"
            }), 400

    except (ValueError, TypeError):
        return jsonify({
            "error": "Valid additional_charges is required"
        }), 400

    connection = get_db_connection()

    rental = connection.execute("""
        SELECT * FROM rentals WHERE rental_id = ?
    """, (rental_id,)).fetchone()

    if rental is None:
        connection.close()
        return jsonify({"error": "Rental not found"}), 404

    base_amount = rental["rental_days"] * rental["price_per_day"]
    total_charge = base_amount + additional_charges

    connection.execute("""
        UPDATE rentals
        SET additional_charges = ?,
            total_charge = ?
        WHERE rental_id = ?
    """, (additional_charges, total_charge, rental_id))

    connection.execute("""
        UPDATE bookings
        SET total_amount = ?
        WHERE booking_id = ?
    """, (total_charge, rental["booking_id"]))

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Rental charges updated successfully",
        "rental_id": rental_id,
        "base_amount": base_amount,
        "additional_charges": additional_charges,
        "total_charge": total_charge
    }), 200


# ============================================================
# PAYMENT STATUS WITH ACTUAL PAYMENT DATE
# ============================================================

@app.route("/api/rentals/<int:rental_id>/payment", methods=["PUT"])
def update_payment_status(rental_id):
    data = request.get_json(silent=True) or {}
    new_status = data.get("payment_status")

    if new_status not in ["Pending", "Paid"]:
        return jsonify({"error": "Invalid payment status"}), 400

    connection = get_db_connection()

    try:
        rental = connection.execute("""
            SELECT * FROM rentals WHERE rental_id = ?
        """, (rental_id,)).fetchone()

        if rental is None:
            return jsonify({"error": "Rental not found"}), 404

        previous_status = rental["payment_status"]

        if new_status == "Paid":
            payment_date = date.today().isoformat()
        else:
            payment_date = None

        connection.execute("""
            UPDATE rentals
            SET payment_status = ?,
                payment_date = ?
            WHERE rental_id = ?
        """, (
            new_status,
            payment_date,
            rental_id
        ))

        connection.commit()

        return jsonify({
            "message": "Payment status updated successfully",
            "rental_id": rental_id,
            "previous_status": previous_status,
            "new_status": new_status,
            "payment_date": payment_date
        }), 200

    finally:
        connection.close()


# ============================================================
# DASHBOARD STATISTICS
# ============================================================

@app.route("/api/dashboard/stats", methods=["GET"])
def dashboard_stats():
    connection = get_db_connection()

    total_vehicles = connection.execute("""
        SELECT COUNT(*) AS total FROM vehicles
    """).fetchone()["total"]

    total_customers = connection.execute("""
        SELECT COUNT(*) AS total FROM customers
    """).fetchone()["total"]

    total_bookings = connection.execute("""
        SELECT COUNT(*) AS total FROM bookings
    """).fetchone()["total"]

    total_revenue = connection.execute("""
        SELECT COALESCE(SUM(total_charge), 0) AS total
        FROM rentals
        WHERE payment_status = 'Paid'
    """).fetchone()["total"]

    available_vehicles = connection.execute("""
        SELECT COUNT(*) AS total
        FROM vehicles
        WHERE availability = 'Available'
    """).fetchone()["total"]

    active_bookings = connection.execute("""
        SELECT COUNT(*) AS total
        FROM bookings
        WHERE booking_status IN ('Pending', 'Confirmed')
    """).fetchone()["total"]

    two_wheelers = connection.execute("""
        SELECT COUNT(*) AS total
        FROM vehicles
        WHERE vehicle_category = 'Two-Wheeler'
    """).fetchone()["total"]

    four_wheelers = connection.execute("""
        SELECT COUNT(*) AS total
        FROM vehicles
        WHERE vehicle_category = 'Four-Wheeler'
    """).fetchone()["total"]

    connection.close()

    return jsonify({
        "total_vehicles": total_vehicles,
        "total_customers": total_customers,
        "total_bookings": total_bookings,
        "total_revenue": total_revenue,
        "available_vehicles": available_vehicles,
        "active_bookings": active_bookings,
        "two_wheelers": two_wheelers,
        "four_wheelers": four_wheelers
    }), 200


# ============================================================
# RUN APPLICATION
# ============================================================

if __name__ == "__main__":
    app.run(debug=True)
