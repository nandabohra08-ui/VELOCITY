
import sqlite3
from pathlib import Path

# ============================================================
# DATABASE CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "database" / "vehicle_rental.db"


def get_db_connection():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")

    return connection


# ============================================================
# DATABASE INITIALIZATION
# ============================================================

def initialize_database():

    connection = get_db_connection()
    cursor = connection.cursor()

    try:

        # ----------------------------------------------------
        # 1. VEHICLES TABLE
        # ----------------------------------------------------

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS vehicles (
                vehicle_id INTEGER PRIMARY KEY AUTOINCREMENT,
                vehicle_name TEXT NOT NULL,
                brand TEXT NOT NULL,
                registration_number TEXT NOT NULL UNIQUE,

                vehicle_category TEXT NOT NULL
                    DEFAULT 'Four-Wheeler'
                    CHECK(vehicle_category IN
                    ('Two-Wheeler', 'Four-Wheeler')),

                vehicle_type TEXT NOT NULL,

                price_per_day REAL NOT NULL
                    CHECK(price_per_day > 0),

                availability TEXT NOT NULL DEFAULT 'Available'
                    CHECK(availability IN
                    ('Available', 'Rented', 'Maintenance')),

                image_url TEXT
            )
        """)

        # ----------------------------------------------------
        # 2. MIGRATE EXISTING DATABASE
        # ----------------------------------------------------

        cursor.execute("PRAGMA table_info(vehicles)")
        columns = [
            column["name"]
            for column in cursor.fetchall()
        ]

        if "vehicle_category" not in columns:

            cursor.execute("""
                ALTER TABLE vehicles
                ADD COLUMN vehicle_category TEXT NOT NULL
                DEFAULT 'Four-Wheeler'
            """)

            print("Vehicle category column added successfully.")

        # Existing records remain Four-Wheelers.
        cursor.execute("""
            UPDATE vehicles
            SET vehicle_category = 'Four-Wheeler'
            WHERE vehicle_category IS NULL
               OR vehicle_category = ''
        """)

        # ----------------------------------------------------
        # 3. CUSTOMERS TABLE
        # ----------------------------------------------------

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS customers (
                customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                phone TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                license_number TEXT NOT NULL UNIQUE
            )
        """)

        # ----------------------------------------------------
        # 4. BOOKINGS TABLE
        # ----------------------------------------------------

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS bookings (
                booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id INTEGER NOT NULL,
                vehicle_id INTEGER NOT NULL,

                pickup_date TEXT NOT NULL,
                return_date TEXT NOT NULL,

                booking_status TEXT NOT NULL DEFAULT 'Pending'
                    CHECK(booking_status IN (
                        'Pending',
                        'Confirmed',
                        'Cancelled',
                        'Completed'
                    )),

                total_amount REAL NOT NULL DEFAULT 0
                    CHECK(total_amount >= 0),

                FOREIGN KEY (customer_id)
                    REFERENCES customers(customer_id),

                FOREIGN KEY (vehicle_id)
                    REFERENCES vehicles(vehicle_id),

                CHECK(return_date > pickup_date)
            )
        """)

        # ----------------------------------------------------
        # 5. RENTALS TABLE
        # ----------------------------------------------------

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS rentals (
                rental_id INTEGER PRIMARY KEY AUTOINCREMENT,
                booking_id INTEGER NOT NULL UNIQUE,

                rental_days INTEGER NOT NULL
                    CHECK(rental_days > 0),

                price_per_day REAL NOT NULL
                    CHECK(price_per_day > 0),

                additional_charges REAL NOT NULL DEFAULT 0
                    CHECK(additional_charges >= 0),

                total_charge REAL NOT NULL
                    CHECK(total_charge >= 0),

                payment_status TEXT NOT NULL DEFAULT 'Pending'
                    CHECK(payment_status IN ('Pending', 'Paid')),

                FOREIGN KEY (booking_id)
                    REFERENCES bookings(booking_id)
            )
        """)

        # ----------------------------------------------------
        # 6. INDEXES
        # ----------------------------------------------------

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_vehicle_name
            ON vehicles(vehicle_name)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_vehicle_category
            ON vehicles(vehicle_category)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_customer_name
            ON customers(customer_name)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_booking_vehicle
            ON bookings(vehicle_id)
        """)

        connection.commit()

        print("VELOCITY database initialized successfully!")
        print("Two-Wheeler and Four-Wheeler support is ready.")

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    initialize_database()
