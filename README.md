# Hotel Room Booking Management System (REST API)

A RESTful backend API for managing hotel rooms, customers, and room bookings, built with **Node.js**, **Express.js**, **MongoDB**, and **Mongoose** using a clean **MVC architecture** and **CommonJS** modules.

---

## Features

- **Room Management**: Create, view, update, and delete hotel rooms with unique room numbers, type validation (`Single`, `Double`, `Deluxe`), positive pricing/capacity checks, status control (`Available`, `Maintenance`), and protection against deleting rooms with active (`Confirmed`) bookings.
- **Customer Management**: Full CRUD operations with required field checks, email format validation, case-insensitive unique email enforcement, phone validation, and protection against deleting customers with active (`Confirmed`) bookings.
- **Booking Management**: Full CRUD operations linking `Customer` and `Room` via Mongoose `ObjectId` references, automatic `totalPrice` calculation (`pricePerNight * numberOfNights`), guest capacity checks, room maintenance checks, valid date verification, and overlapping-date conflict prevention (cancelled bookings do not block availability).
- **Centralized Error Handling**: Consistent JSON responses with appropriate HTTP status codes (`200`, `201`, `400`, `404`, `409`, `500`) without leaking internal details or database credentials.

---

## Project Structure

```text
Hotel-Room-Booking/
├── config/
│   └── db.js                               # MongoDB connection setup
├── controllers/
│   ├── roomController.js                   # Room CRUD & business logic
│   ├── customerController.js               # Customer CRUD & business logic
│   └── bookingController.js                # Booking CRUD, validation & pricing logic
├── middleware/
│   └── errorMiddleware.js                  # 404 handler & centralized error handler
├── models/
│   ├── Room.js                             # Room Mongoose schema
│   ├── Customer.js                         # Customer Mongoose schema
│   └── Booking.js                          # Booking Mongoose schema (refs Room & Customer)
├── routes/
│   ├── roomRoutes.js                       # /api/rooms routes
│   ├── customerRoutes.js                   # /api/customers routes
│   └── bookingRoutes.js                    # /api/bookings routes
├── .env                                    # Environment variables (ignored by Git)
├── .gitignore                              # Excludes node_modules and .env
├── Hotel-Room-Booking.postman_collection.json  # Importable Postman v2.1 collection
├── package.json                            # Dependencies & npm scripts
├── server.js                               # Express server entry point
└── README.md                               # Project documentation & Postman guide
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (running locally on `127.0.0.1:27017` or a MongoDB Atlas connection string)
- **Postman** (for testing API endpoints)
- **Git**

---

## Installation & Setup

1. **Clone or open the project directory:**
   ```bash
   cd Hotel-Room-Booking
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Ensure `.env` exists in the project root with:
   ```env
   PORT=3000
   MONGO_URI=mongodb://127.0.0.1:27017/hotelBookingDB
   ```

4. **Start MongoDB:**
   Make sure your local MongoDB server (`mongod` / MongoDB Windows service) is running on `127.0.0.1:27017`.

5. **Run the server:**
   ```bash
   npm start
   ```
   The server connects to MongoDB first and then starts listening on `http://localhost:3000`.

---

## API Endpoints Overview

Base URL: `http://localhost:3000`

### Room Management (`/api/rooms`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/rooms` | Add a new room |
| `GET` | `/api/rooms` | Get all rooms |
| `GET` | `/api/rooms/:id` | Get a single room by ID |
| `PUT` | `/api/rooms/:id` | Update room details |
| `DELETE` | `/api/rooms/:id` | Delete a room (blocked if active bookings exist) |

### Customer Management (`/api/customers`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/customers` | Create a new customer |
| `GET` | `/api/customers` | Get all customers |
| `GET` | `/api/customers/:id` | Get a single customer by ID |
| `PUT` | `/api/customers/:id` | Update customer details |
| `DELETE` | `/api/customers/:id` | Delete a customer (blocked if active bookings exist) |

### Booking Management (`/api/bookings`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/bookings` | Create a booking (auto-calculates `totalPrice`) |
| `GET` | `/api/bookings` | Get all bookings (with populated customer & room) |
| `GET` | `/api/bookings/:id` | Get a single booking by ID |
| `PUT` | `/api/bookings/:id` | Update a booking (re-validates & recalculates `totalPrice`) |
| `DELETE` | `/api/bookings/:id` | Delete a booking |

---

## Postman Testing Guide

You can import `Hotel-Room-Booking.postman_collection.json` directly into Postman (`File -> Import`).
The collection automatically saves `roomId`, `customerId`, and `bookingId` after running the Create requests.

### 1. Create Room — `POST /api/rooms`
**Request Body:**
```json
{
  "roomNumber": "101",
  "roomType": "Deluxe",
  "pricePerNight": 3500,
  "capacity": 2,
  "amenities": ["WiFi", "AC", "Smart TV", "Breakfast"],
  "status": "Available"
}
```
**Expected Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Room created successfully",
  "data": {
    "_id": "676000000000000000000001",
    "roomNumber": "101",
    "roomType": "Deluxe",
    "pricePerNight": 3500,
    "capacity": 2,
    "amenities": ["WiFi", "AC", "Smart TV", "Breakfast"],
    "status": "Available",
    "createdAt": "2026-12-18T08:45:00.000Z"
  }
}
```

### 2. Create Customer — `POST /api/customers`
**Request Body:**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav.sharma@example.com",
  "phone": "+91 9876543210",
  "address": "42 MG Road, Bengaluru"
}
```
**Expected Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Customer created successfully",
  "data": {
    "_id": "676000000000000000000002",
    "name": "Aarav Sharma",
    "email": "aarav.sharma@example.com",
    "phone": "+91 9876543210",
    "address": "42 MG Road, Bengaluru",
    "createdAt": "2026-12-18T08:46:00.000Z"
  }
}
```

### 3. Create Booking — `POST /api/bookings`
Replace `customer` and `room` with the `_id` values returned above.  
**Request Body:**
```json
{
  "customer": "676000000000000000000002",
  "room": "676000000000000000000001",
  "checkInDate": "2026-12-20",
  "checkOutDate": "2026-12-23",
  "numberOfGuests": 2
}
```
**Expected Response (`201 Created`):**
3 nights × `3500` = `10500`
```json
{
  "success": true,
  "message": "Booking created successfully",
  "data": {
    "_id": "676000000000000000000003",
    "customer": {
      "_id": "676000000000000000000002",
      "name": "Aarav Sharma",
      "email": "aarav.sharma@example.com",
      "phone": "+91 9876543210",
      "address": "42 MG Road, Bengaluru"
    },
    "room": {
      "_id": "676000000000000000000001",
      "roomNumber": "101",
      "roomType": "Deluxe",
      "pricePerNight": 3500,
      "capacity": 2,
      "status": "Available"
    },
    "checkInDate": "2026-12-20T00:00:00.000Z",
    "checkOutDate": "2026-12-23T00:00:00.000Z",
    "numberOfGuests": 2,
    "totalPrice": 10500,
    "bookingStatus": "Confirmed",
    "createdAt": "2026-12-18T08:47:00.000Z"
  }
}
```

### 4. Get All Records
- `GET /api/rooms` → `200 OK` (`{ "success": true, "count": ..., "data": [...] }`)
- `GET /api/customers` → `200 OK` (`{ "success": true, "count": ..., "data": [...] }`)
- `GET /api/bookings` → `200 OK` (`{ "success": true, "count": ..., "data": [...] }`)

### 5. Get Record by ID
- `GET /api/rooms/:id` → `200 OK`
- `GET /api/customers/:id` → `200 OK`
- `GET /api/bookings/:id` → `200 OK`

### 6. Update Records
- **Update Room (`PUT /api/rooms/:id`):**
  ```json
  {
    "pricePerNight": 4000,
    "amenities": ["WiFi", "AC", "Smart TV", "Mini Bar"]
  }
  ```
  Expected: `200 OK`
- **Update Customer (`PUT /api/customers/:id`):**
  ```json
  {
    "phone": "+91 9988776655",
    "address": "18 Indiranagar, Bengaluru"
  }
  ```
  Expected: `200 OK`
- **Update Booking (`PUT /api/bookings/:id`):**
  ```json
  {
    "checkOutDate": "2026-12-24",
    "bookingStatus": "Confirmed"
  }
  ```
  Expected: `200 OK` with recalculated `totalPrice`.

### 7. Delete Records
- `DELETE /api/bookings/:id` → `200 OK` (`Booking deleted successfully`)
- `DELETE /api/rooms/:id` → `200 OK` (if no `Confirmed` bookings; otherwise `409 Conflict`: `Cannot delete room because it has active bookings`)
- `DELETE /api/customers/:id` → `200 OK` (if no `Confirmed` bookings; otherwise `409 Conflict`: `Cannot delete customer because they have active bookings`)

---

### Negative & Edge-Case Tests

#### A. Invalid ID Testing
- `GET /api/rooms/invalid-id-123`
- **Expected Response (`400 Bad Request`):**
  ```json
  {
    "success": false,
    "message": "Invalid room ID format"
  }
  ```
- Valid ObjectId that does not exist (`GET /api/rooms/676000000000000000000999`):
  **Expected Response (`404 Not Found`):**
  ```json
  {
    "success": false,
    "message": "Room not found"
  }
  ```

#### B. Duplicate Room Number Testing
- `POST /api/rooms` with an existing `"roomNumber": "101"`:
  ```json
  {
    "roomNumber": "101",
    "roomType": "Single",
    "pricePerNight": 1500,
    "capacity": 1
  }
  ```
- **Expected Response (`409 Conflict`):**
  ```json
  {
    "success": false,
    "message": "Room number '101' already exists"
  }
  ```

#### C. Duplicate Customer Email Testing
- `POST /api/customers` with an existing `"email": "aarav.sharma@example.com"`:
  ```json
  {
    "name": "Another User",
    "email": "Aarav.Sharma@example.com",
    "phone": "9876501234",
    "address": "Delhi"
  }
  ```
- **Expected Response (`409 Conflict`):**
  ```json
  {
    "success": false,
    "message": "Customer with email 'aarav.sharma@example.com' already exists"
  }
  ```

#### D. Booking with Invalid Dates
- `POST /api/bookings` where `checkInDate` is after or equal to `checkOutDate` (or invalid date like `"2026-02-30"`):
  ```json
  {
    "customer": "676000000000000000000002",
    "room": "676000000000000000000001",
    "checkInDate": "2026-12-25",
    "checkOutDate": "2026-12-22",
    "numberOfGuests": 1
  }
  ```
- **Expected Response (`400 Bad Request`):**
  ```json
  {
    "success": false,
    "message": "Check-in date must be before check-out date"
  }
  ```

#### E. Booking Exceeding Room Capacity
- `POST /api/bookings` with `numberOfGuests` greater than room's `capacity` (e.g., `5` for a capacity `2` room):
  ```json
  {
    "customer": "676000000000000000000002",
    "room": "676000000000000000000001",
    "checkInDate": "2026-12-26",
    "checkOutDate": "2026-12-28",
    "numberOfGuests": 5
  }
  ```
- **Expected Response (`400 Bad Request`):**
  ```json
  {
    "success": false,
    "message": "Number of guests (5) exceeds room capacity (2)"
  }
  ```

#### F. Overlapping Booking Testing
- Given a `Confirmed` booking on room `101` for `2026-12-20` to `2026-12-23`, submit another booking for overlapping dates (`2026-12-21` to `2026-12-24`):
  ```json
  {
    "customer": "676000000000000000000002",
    "room": "676000000000000000000001",
    "checkInDate": "2026-12-21",
    "checkOutDate": "2026-12-24",
    "numberOfGuests": 1
  }
  ```
- **Expected Response (`409 Conflict`):**
  ```json
  {
    "success": false,
    "message": "Room 101 is already booked for the selected dates"
  }
  ```
- **Note**: If the existing booking is updated to `"bookingStatus": "Cancelled"`, the same dates can be booked again (`201 Created`). Same-day turnover (checking out on `2026-12-23` and checking in on `2026-12-23`) is also allowed.

---

## Pushing to GitHub

`.gitignore` excludes `node_modules/` and `.env` so sensitive environment settings and dependencies are never committed.

```bash
git status
git add .
git commit -m "Initial commit: Hotel Room Booking Management REST API"
git branch -M main
git remote add origin https://github.com/<your-username>/Hotel-Room-Booking.git
git push -u origin main
```
