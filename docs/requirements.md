# Event Ticket Booking System — Requirements

## 1. Project Objective

Develop a full-stack event ticket booking application using Test-Driven Development, with a focus on software craftsmanship, maintainability, security and correctness.

## 2. Functional Requirements

### FR-01: User Authentication

- Users can register and log in.
- Passwords must be securely hashed using bcrypt.
- Authentication must use JWT.
- Protected endpoints require valid authentication.
- Administrative operations require administrator privileges.

### FR-02: Event Management

- Administrators can create, update and delete events.
- Each event has a unique ID and event code.
- Each event contains a name, venue, category, date and time, ticket price and available seats.
- Event codes must remain unique during creation and updates.

### FR-03: Event Discovery

- Authenticated users can view upcoming events.
- Users can search by event name, venue and category.
- Users can filter by date range and price range.

### FR-04: Ticket Booking

- Authenticated users can book tickets.
- Ticket quantity must be a positive integer.
- Requested tickets must not exceed available seats.
- Booking is prohibited at or after the event start time.
- Successful bookings reduce available seats.
- Failed bookings must not modify inventory.
- Each booking records its user, event, ticket quantity, total price, booking timestamp and status.

### FR-05: Seat Management

- Administrators can add seats to existing events.
- Seat additions must use positive integer quantities.

### FR-06: Booking Management

- Users can retrieve their own booking history.
- Only the booking owner can cancel a booking.
- Cancellation is allowed only before the event starts.
- Successful cancellation restores the booked seats.
- A booking cannot restore seats more than once.
- Cancelled bookings remain in booking history.

### FR-07: Frontend Application

- Registration and login pages.
- Event discovery dashboard.
- Event search and filtering.
- Ticket quantity selection and booking.
- My Bookings page with cancellation.
- Administrator event management interface.
- Responsive layout for mobile and desktop.

## 3. Non-Functional Requirements

### NFR-01: Security

Use password hashing, JWT authentication, role-based authorization, ownership checks, input validation and parameterized SQL queries.

### NFR-02: Data Integrity

Use persistent SQLite storage, database constraints and atomic transactions for inventory-changing operations.

### NFR-03: Maintainability

Follow clean code principles, SOLID principles where appropriate, separation of concerns and meaningful naming.

### NFR-04: Testability

Use isolated test databases, deterministic tests and the Red-Green-Refactor development cycle.

### NFR-05: Usability

Provide responsive layouts, accessible controls, clear feedback, loading states and understandable error messages.

### NFR-06: Reproducibility

Provide dependency lock files, environment variable examples, database migrations and complete setup instructions.

## 4. Required API Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| POST | /api/events | Admin |
| GET | /api/events | Authenticated |
| GET | /api/events/search | Authenticated |
| PUT | /api/events/:id | Admin |
| DELETE | /api/events/:id | Admin |
| POST | /api/events/:id/book | Authenticated |
| POST | /api/events/:id/add-seats | Admin |
| GET | /api/bookings/me | Authenticated |
| POST | /api/bookings/:id/cancel | Booking owner |

## 5. Development Methodology

- Write a failing test before implementing each business behavior.
- Verify the test fails for the expected reason.
- Implement the minimum code required to pass.
- Refactor while maintaining passing tests.
- Commit meaningful development increments.
- Preserve actual test results and AI conversation history.

## 6. Submission Deliverables

- Fresh Git repository.
- Complete source code.
- Automated tests and test report.
- README with setup instructions.
- Application screenshots.
- My AI Usage documentation.
- Complete AI conversation history.
