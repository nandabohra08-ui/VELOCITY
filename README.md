# VELOCITY
## Vehicle Rental and Fleet Management System

### 1. Project Overview

VELOCITY is a web-based Vehicle Rental and Fleet Management System developed using Python Flask, SQLite, HTML, CSS, and JavaScript. The application simplifies the management of vehicle rentals by providing a centralized platform for handling vehicles, customers, bookings, rental charges, payments, and business analytics.

The system supports both two-wheelers and four-wheelers, making it suitable for managing a diverse rental fleet.

### 2. Objectives

- To develop a centralized vehicle rental management platform.
- To maintain vehicle and customer records efficiently.
- To manage booking and rental operations.
- To calculate rental charges and additional expenses.
- To track payment statuses.
- To provide fleet and revenue analytics.
- To implement CRUD operations with validation.
- To integrate the frontend with RESTful APIs.

### 3. Technologies Used

| Component | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Python Flask |
| Database | SQLite |
| API Architecture | REST API |
| Data Visualization | Chart.js |
| Development Environment | Visual Studio Code |
| Testing | Python API testing |

### 4. System Modules

#### 4.1 Dashboard
Displays an overview of the system, including total vehicles, customers, bookings, revenue, fleet availability, and recent bookings.

#### 4.2 Fleet Management
Provides functionality to:
- Add new vehicles.
- View vehicle details.
- Update vehicle information.
- Delete vehicle records.
- Search and filter vehicles.
- Manage two-wheelers and four-wheelers.
- Track vehicle availability.

#### 4.3 Customer Management
Maintains customer details such as name, phone number, email address, and driving license number. Supports customer registration, searching, updating, and deletion.

#### 4.4 Booking Management
Allows users to:
- Create bookings for available vehicles.
- Select customers and vehicles.
- Specify pickup and return dates.
- Calculate estimated booking amounts.
- Confirm or cancel bookings.
- Update booking statuses.

#### 4.5 Rental Management and Payments
Manages rental records associated with confirmed bookings. The module calculates rental charges, supports additional charges, and tracks payment status as Pending or Paid.

#### 4.6 Analytics and Business Intelligence
Provides visual insights into:
- Monthly rental revenue.
- Fleet availability.
- Booking status distribution.
- Top-performing vehicles.
- Two-wheeler and four-wheeler performance.
- Category-wise rental and payment statistics.

### 5. Database Design

The application uses an SQLite relational database.

#### Vehicles
Stores vehicle information.

- vehicle_id – Primary Key
- vehicle_name
- brand
- registration_number – Unique
- vehicle_type
- vehicle_category
- price_per_day
- availability
- image_url

#### Customers
Stores customer information.

- customer_id – Primary Key
- customer_name
- phone
- email – Unique
- license_number – Unique

#### Bookings
Stores vehicle booking information.

- booking_id – Primary Key
- customer_id – Foreign Key
- vehicle_id – Foreign Key
- pickup_date
- return_date
- booking_status
- total_amount

#### Rentals
Stores rental and payment information.

- rental_id – Primary Key
- booking_id – Foreign Key and Unique
- rental_days
- price_per_day
- additional_charges
- total_charge
- payment_status

### 6. REST API Development

The application uses REST APIs to connect the frontend and backend.

| API Endpoint | Method | Description |
|---|---|---|
| `/api/vehicles` | GET | Retrieve vehicles |
| `/api/vehicles` | POST | Add a vehicle |
| `/api/vehicles/<id>` | GET | Retrieve vehicle details |
| `/api/vehicles/<id>` | PUT | Update vehicle |
| `/api/vehicles/<id>` | DELETE | Delete vehicle |
| `/api/customers` | GET | Retrieve customers |
| `/api/customers` | POST | Add a customer |
| `/api/customers/<id>` | PUT | Update customer |
| `/api/customers/<id>` | DELETE | Delete customer |
| `/api/bookings` | GET | Retrieve bookings |
| `/api/bookings` | POST | Create a booking |
| `/api/bookings/<id>/status` | PUT | Update booking status |
| `/api/rentals` | GET | Retrieve rental records |
| `/api/rentals` | POST | Create a rental |
| `/api/rentals/<id>/charges` | PUT | Update rental charges |
| `/api/rentals/<id>/payment` | PUT | Update payment status |
| `/api/dashboard/stats` | GET | Retrieve dashboard statistics |

### 7. Validation and Error Handling

The system implements validation to maintain data integrity.

- Unique vehicle registration numbers.
- Unique customer email addresses and license numbers.
- Positive vehicle rental rates.
- Valid pickup and return dates.
- Return date must be after pickup date.
- Booking requires a valid customer and vehicle.
- Booking availability and overlapping date validation.
- Rental creation restricted to eligible confirmed bookings.
- Additional charges cannot be negative.
- Booking status transitions are validated.
- Appropriate HTTP error responses are returned.

### 8. Project Structure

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

### 9. Installation and Execution

#### Prerequisites
- Python 3.x
- Visual Studio Code
- Flask and required dependencies

#### Steps

1. Open the VELOCITY project folder in Visual Studio Code.
2. Create and activate a Python virtual environment.
3. Install the dependencies.

```bash
pip install -r requirements.txt
```

4. Run the Flask application.

```bash
python app.py
```

5. Open the application in a web browser.

```text
http://127.0.0.1:5000
```

### 10. Testing

The application is tested using API testing scripts and manual frontend validation.

Testing includes:
- Vehicle CRUD operations.
- Customer CRUD operations.
- Booking creation and status updates.
- Rental creation and charge updates.
- Payment status updates.
- Input validation.
- Duplicate record validation.
- Invalid status transition validation.
- Frontend and backend integration.
- Dashboard and analytics functionality.

### 11. Future Enhancements

- Online payment gateway integration.
- Automated email and SMS notifications.
- PDF invoice generation.
- User authentication and role-based access control.
- Advanced vehicle availability scheduling.
- GPS-based vehicle tracking.
- Cloud deployment.
- Automated rental reminders.

### 12. Conclusion

VELOCITY provides an integrated solution for managing vehicle rental operations. The application combines fleet management, customer management, bookings, rentals, payment tracking, and analytics into a single web-based platform.

The project demonstrates the practical implementation of Flask-based backend development, SQLite database management, REST API development, frontend-backend integration, CRUD operations, validation, and data visualization.

VELOCITY helps improve operational efficiency, reduce manual record maintenance, and provide useful business insights for vehicle rental management.

---

**Project Name:** VELOCITY  
**Project Type:** Web-Based Vehicle Rental and Fleet Management System  
**Backend:** Python Flask  
**Database:** SQLite
