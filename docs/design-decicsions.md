# Design Decisions — Event Ticket Booking System

**Author:** Charan Karthik

**Project:** Incubyte TDD Kata Assessment

## 1. Purpose

This document records the technical, architectural and business decisions made during the development of the Event Ticket Booking System.

The objective is to maintain transparency, explain trade-offs and ensure that the application remains simple, maintainable, secure and testable.

## 2. Technology Decisions

Status: Accepted

| ID    | Decision               | Technology                       | Reason                                         |
| ----- | ---------------------- | -------------------------------- | ---------------------------------------------- |
| TD-01 | Frontend               | React                            | Reusable component-based UI                    |
| TD-02 | Build tool             | Vite                             | Fast development and simple configuration      |
| TD-03 | Language               | JavaScript                       | Familiarity and development efficiency         |
| TD-04 | Backend                | Node.js and Express              | Lightweight REST API development               |
| TD-05 | Database               | SQLite                           | Persistent storage with minimal infrastructure |
| TD-06 | Database access        | better-sqlite3 and raw SQL       | Direct control over queries and transactions   |
| TD-07 | Styling                | Tailwind CSS                     | Responsive and consistent UI development       |
| TD-08 | Authentication         | JWT                              | Token-based authentication                     |
| TD-09 | Password hashing       | bcrypt                           | Secure password storage                        |
| TD-10 | Backend testing        | Vitest and Supertest             | Automated unit and API integration testing     |
| TD-11 | Frontend testing       | Vitest and React Testing Library | User-focused component testing                 |
| TD-12 | Input validation       | Zod                              | Consistent request validation                  |
| TD-13 | Routing                | React Router                     | Client-side navigation                         |
| TD-14 | API communication      | Native Fetch API                 | Avoid unnecessary dependencies                 |
| TD-15 | Code quality           | ESLint and Prettier              | Consistent and maintainable code               |
| TD-16 | Version control        | Git and GitHub                   | Transparent development history                |
| TD-17 | Continuous integration | GitHub Actions                   | Automated quality verification                 |

## 3. Architectural Decisions

Status: Proposed

| ID     | Decision                                   | Reason                                                      |
| ------ | ------------------------------------------ | ----------------------------------------------------------- |
| ADR-01 | Single repository for frontend and backend | Simplifies project management and submission                |
| ADR-02 | Layered backend architecture               | Separates HTTP handling, business logic and database access |
| ADR-03 | Repository pattern                         | Keeps SQL queries separate from business logic              |
| ADR-04 | ES modules                                 | Consistent import and export syntax                         |
| ADR-05 | SQL migrations                             | Tracks database schema changes                              |
| ADR-06 | Parameterized SQL queries                  | Prevents SQL injection                                      |
| ADR-07 | Database transactions                      | Ensures atomic booking and cancellation operations          |
| ADR-08 | Isolated test databases                    | Prevents tests from modifying application data              |
| ADR-09 | Environment variables                      | Keeps secrets outside source code                           |
| ADR-10 | Database constraints                       | Protects data integrity                                     |

## 4. Business Rule Decisions

The following decisions clarify requirements and edge cases.

| ID    | Scenario                             | Proposed decision                                          |
| ----- | ------------------------------------ | ---------------------------------------------------------- |
| BR-01 | Administrator creation               | Use a separate seed script                                 |
| BR-02 | Public registration                  | Users cannot assign themselves administrator privileges    |
| BR-03 | Email normalization                  | Trim and convert to lowercase                              |
| BR-04 | Event code normalization             | Trim and convert to uppercase                              |
| BR-05 | Free events                          | Allow zero ticket price                                    |
| BR-06 | Zero-seat events                     | Allow and display as sold out                              |
| BR-07 | Creating past events                 | Reject                                                     |
| BR-08 | Multiple bookings for the same event | Allow subject to availability                              |
| BR-09 | Administrators booking tickets       | Allow                                                      |
| BR-10 | Deleting events with booking history | Reject to preserve booking records                         |
| BR-11 | Direct inventory editing through PUT | Disallow; use dedicated inventory operations               |
| BR-12 | Currency storage                     | Store integer paise to avoid floating-point errors         |
| BR-13 | Date and time storage                | Store timestamps in UTC                                    |
| BR-14 | Minimum password length              | Eight characters, with bcrypt input-length limits enforced |
| BR-15 | Search filter combination            | AND logic                                                  |
| BR-16 | Search range boundaries              | Inclusive with defined date/time semantics                 |
| BR-17 | JWT expiration                       | 24 hours                                                   |
| BR-18 | Booking at or after event start      | Reject                                                     |
| BR-19 | Cancellation at or after event start | Reject                                                     |
| BR-20 | Repeated cancellation                | Reject without restoring seats again                       |
| BR-21 | Cancelling another user's booking    | Reject, including administrators                           |
| BR-22 | Sold-out event visibility            | Display with booking disabled                              |
| BR-23 | Past events in discovery             | Exclude                                                    |
| BR-24 | Event price changes                  | Preserve existing booking totals                           |
| BR-25 | Cancelled booking history            | Retain booking records                                     |
| BR-26 | Invalid booking requests             | No inventory or booking changes                            |

Explicit assessment requirements are mandatory. Additional business rules remain proposed until reviewed and accepted.

## 5. Database Choice and Trade-offs

### Why SQLite?

- Meets the persistent database requirement.
- Does not require a separate database server.
- Simplifies local development and automated testing.
- Supports transactions, foreign keys and unique constraints.
- Reduces infrastructure complexity.

### Why better-sqlite3 and raw SQL?

- Provides direct control over database operations.
- Supports synchronous transactions.
- Avoids unnecessary ORM abstractions.
- Makes database queries and constraints explicit.

### Known limitations

- SQLite permits only one writer at a time.
- Synchronous database operations can block the Node.js event loop.
- Database migrations must be maintained manually.
- Deployment requires persistent filesystem storage.

These trade-offs are acceptable for the expected scope of this assessment.

## 6. Testing Strategy

The application follows Test-Driven Development.

### Red-Green-Refactor

1. Write a failing test for the required behavior.
2. Verify that the test fails for the expected reason.
3. Implement the minimum functionality needed to pass.
4. Run the tests again.
5. Refactor when necessary.
6. Commit meaningful development increments.

### Testing priorities

- Business rule correctness.
- Authentication and authorization.
- Booking and cancellation safety.
- Database integrity.
- Transaction rollback.
- Concurrent booking requests.
- Frontend user interactions.
- Boundary conditions and invalid inputs.

## 7. Scope and Pragmatism

To meet the assessment deadline, the project prioritizes mandatory functionality, meaningful automated tests, maintainability and correctness.

The following are outside the initial scope:

- Microservices.
- Docker-based infrastructure.
- External caching services.
- Payment gateway integration.
- Email notifications.
- Complex state management libraries.

Optional features will only be considered after completing the mandatory requirements.

## 8. Outstanding Considerations

- Confirm whether the assessment permits plain JavaScript for the Node.js backend instead of TypeScript.
- Review and finalize proposed architectural and business decisions before implementing the corresponding features.

## 9. Decision Maintenance

This document will be updated whenever a significant design decision changes during development. Changes should include the reason and relevant trade-offs.
