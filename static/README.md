
# VELOCITY
## Vehicle Rental and Fleet Management System

VELOCITY is a web-based vehicle rental and fleet management application developed using Python, Flask, SQLite, HTML, CSS, and JavaScript.

The system helps manage vehicles, customers, bookings, rental records, payments, and business analytics through a centralized dashboard.

---

## 1. Problem Statement

Managing vehicle rentals manually can lead to booking conflicts, inaccurate rental calculations, difficulty tracking customer records, and inefficient fleet management.

VELOCITY aims to simplify these operations through a centralized web application that provides structured data management, booking validation, rental calculations, and analytics.

## 2. Objectives

- Manage vehicle information efficiently.
- Maintain customer records.
- Create and manage vehicle bookings.
- Validate booking dates and prevent overlapping bookings.
- Calculate rental charges automatically.
- Track additional charges and payment status.
- Display important business statistics and analytics.
- Provide an easy-to-use web interface.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | Web framework and REST API |
| SQLite | Database management |
| HTML5 | Frontend structure |
| CSS3 | Frontend styling |
| JavaScript | Frontend functionality |
| Fetch API | Frontend-backend communication |

## 4. Main Features

### Vehicle Management
- Add new vehicles.
- View vehicle records.
- Update vehicle details.
- Delete vehicle records.
- Search vehicles.

### Customer Management
- Register customers.
- View customer details.
- Update customer information.
- Delete customer records.
- Search customers.

### Booking Management
- Create vehicle bookings.
- Select customers and vehicles.
- Validate pickup and return dates.
- Check overlapping bookings.
- Confirm or cancel bookings.
- Track booking status.

### Rental Management
- Create rental records from confirmed bookings.
- Calculate rental duration and base charges.
- Add additional charges.
- Calculate final rental amounts.
- Update payment status.

### Analytics Dashboard
- Display total fleet size.
- Display customer and booking statistics.
- Show collected rental revenue.
- Visualize monthly revenue.
- Show fleet availability information.
- Display booking status distribution.
- Identify frequently rented vehicles.

## 5. Project Structure

```text
VELOCITY/
│
├── app.py
├── database.py
├── test_api.py
├── requirements.txt
├── README.md
│
├── database/
│   └── vehicle_rental.db
│
├── templates/
│   └── index.html
│
└── static/
    ├── css/
    │   └── style.css
    │
    ├── js/
    │   ├── app.js
    │   └── analytics.js
    │
    └── images/
```

## 6. Database Design

The application uses SQLite for persistent data storage.

The main database tables are:

1. **Vehicles** – Stores vehicle details, registration numbers, rental prices, and availability.
2. **Customers** – Stores customer information and contact details.
3. **Bookings** – Stores booking dates, customer references, vehicle references, and booking status.
4. **Rentals** – Stores rental duration, additional charges, total charges, and payment status.

Primary keys and foreign keys are used to maintain relationships between records. Validation constraints help maintain data consistency.

## 7. Installation and Execution

### Prerequisites

- Python 3.x
- Visual Studio Code
- Web browser

### Step 1: Open the project directory

```powershell
cd "C:\Users\nanda\OneDrive\Desktop\VELOCITY"
```

### Step 2: Create a virtual environment

```powershell
python -m venv velocity_env
```

### Step 3: Activate the virtual environment

```powershell
.\velocity_env\Scripts\Activate.ps1
```

### Step 4: Install dependencies

```powershell
pip install -r requirements.txt
```

### Step 5: Initialize the database

```powershell
python database.py
```

### Step 6: Run the application

```powershell
python app.py
```

### Step 7: Open the application

Visit:

http://127.0.0.1:5000/

## 8. API Endpoints

The application provides REST API endpoints for managing the system.

| Module | Endpoint | Method |
|---|---|---|
| Vehicles | `/api/vehicles` | GET, POST |
| Vehicles | `/api/vehicles/<id>` | GET, PUT, DELETE |
| Customers | `/api/customers` | GET, POST |
| Customers | `/api/customers/<id>` | GET, PUT, DELETE |
| Bookings | `/api/bookings` | GET, POST |
| Bookings | `/api/bookings/<id>` | GET |
| Bookings | `/api/bookings/<id>/status` | PUT |
| Rentals | `/api/rentals` | GET, POST |
| Rentals | `/api/rentals/<id>` | GET |
| Rentals | `/api/rentals/<id>/charges` | PUT |
| Rentals | `/api/rentals/<id>/payment` | PUT |
| Dashboard | `/api/dashboard/stats` | GET |

## 9. Validation and Testing

The application includes validation for:

- Duplicate vehicle registration numbers.
- Duplicate customer email addresses and license numbers.
- Invalid booking dates.
- Overlapping bookings.
- Invalid customer or vehicle references.
- Booking status transitions.
- Negative additional rental charges.
- Invalid payment status values.
- Duplicate rental creation for the same booking.

The REST API functionality is tested using the `test_api.py` script.

Run the tests using:

```powershell
python test_api.py
```

## 10. Future Enhancements

- Online payment gateway integration.
- Customer login and administrator authentication.
- Automated email and SMS notifications.
- Vehicle maintenance scheduling.
- Advanced revenue and business reports.
- Booking invoice generation.
- Improved vehicle availability automation.
- Cloud deployment.

## 11. Conclusion

VELOCITY provides a centralized solution for vehicle rental and fleet management. By combining a Flask backend, SQLite database, REST APIs, and an interactive frontend, the system simplifies vehicle management, customer records, booking operations, rental calculations, and analytics.

The project demonstrates practical implementation of database management, backend development, frontend-backend integration, CRUD operations, REST API development, and software testing.

---

**Project Name:** VELOCITY  
**Project Type:** Web-Based Vehicle Rental and Fleet Management System  
**Backend:** Python Flask  
**Database:** SQLite  
**Frontend:** HTML, CSS, JavaScript
