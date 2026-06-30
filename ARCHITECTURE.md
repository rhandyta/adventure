# Open Trip Management System - Architecture Blueprint (Revised & Finalized)

This document is the **Source of Truth (SoT)** for the system design, business domain partitioning, database schemas, application directory layout, and development roadmap.

---

## 1. Business Workflow & Actor Flows

### End-to-End Operational Lifecycle
```mermaid
graph TD
    A[Admin: Create Trip with Quota & Slug] --> B[Admin: Map Itinerary & Base Vendors]
    B --> C[Admin: Publish Trip]
    C --> D[Customer: Browse Trips via /trips/slug]
    D --> E[Customer: Book Package & Select total_pax]
    E --> F[System: Dynamic Quota Check SUM total_pax]
    F -- Quota OK --> G[Customer: Enter Details for all Pax]
    F -- Quota Full --> Z[System: Reject Booking Request]
    G --> H{Payment Method Selection}
    H -- Manual Bank Transfer --> I[Customer: Upload Receipt to Polymorphic Media]
    I --> J[Admin: Verify & Approve Payment]
    H -- Midtrans Gateway --> K[Midtrans: Auto-Process & Webhook]
    J --> L[System: Finalize Booking & Lock Quota]
    K --> L
    L --> M[Admin: Assign Tour Leader & Confirm Vendors]
    M --> N[On-Trip: Tour Leader Checks-in Participants]
    N --> O[On-Trip: Tour Leader Uploads Expense Receipts to Polymorphic Media]
    O --> P[Post-Trip: System Generates P&L Financial Report]
    P --> Q[Post-Trip: Queue CRM Surveys & Notifications via Fonnte/Resend]
```

### Actor Descriptions & Operations
1.  **Super Admin**: Global administrative control, role assignments, financial audit, soft-delete management, and system configurations.
2.  **Admin Operasional**: Trip creation, itinerary building, vendor mapping, manual payment verification, soft-delete operations, and Tour Leader assignments.
3.  **Tour Leader (TL)**: Mobile check-in checklist for participants, real-time operating expense entry (e.g., parking, food) with physical receipt uploads via Polymorphic Media.
4.  **Customer**: Browses trips via SEO-friendly routes, books packages, inputs participant details, pays via Midtrans/Manual bank transfer, and submits reviews.

---

## 2. Domain Business Design

*   **Core Domain**: 
    *   *Trip Scheduling & Package Rules*: Quotas, slug generation, pricing structures, date checks.
    *   *Booking & Transaction Engine*: Booking lifecycle, dynamic transaction-based quota calculations summing `total_pax`, expired-booking cancelation logic, and soft delete safeguards.
    *   *Participant Management & Check-in*: Traveler identity logging, on-site check-in states.
*   **Supporting Domain**:
    *   *Itineraries*: Timelines and location routing per trip.
    *   *Vendor & Service Contracts*: Vendor directory and price agreements.
    *   *Expenses*: Field cost logs, receipt uploads, reimbursement approvals, and P&L sheets.
    *   *Feedback & CRM*: Feedback ratings and customer value segments.
*   **Generic Domain**:
    *   *Custom JWT Session Authentication*: Login, credentials checks hashed with **Argon2id**, SHA-256 session token hashing, and role-based guards.
    *   *Polymorphic Media Management*: Centralized media upload entity supporting `TRIP`, `PAYMENT`, `EXPENSE`, `USER`, `VENDOR`, and `ITINERARY`.
    *   *Audit Logging*: Traceability logs tracking state modifications.
    *   *Notification Queue*: Job state transitions (`PENDING`, `PROCESSING`, `SENT`, `FAILED`) ready for Redis/BullMQ processing.

---

## 3. Database Schema Design (MySQL 8)

### Soft Delete Strategy Rules
*   **Entities Impacted**: `User`, `Trip`, `Vendor`, `Booking`.
*   **Implementation**: Add `deleted_at DATETIME NULL` to these tables.
*   **Application Query Rules**:
    *   Default queries in Prisma/actions must filter out records where `deleted_at IS NOT NULL` (e.g., `where: { deleted_at: null }`).
    *   Past booking statistics, financial reports, or logs referring to soft-deleted entities must resolve safely without throwing foreign key errors.
    *   *Hard Delete* operations are restricted to maintenance scripts and database administrators.

### Polymorphic Media Entity Rules
*   Instead of establishing concrete foreign keys in `Payment` or `Expense` referencing a `Media` table, the `Media` entity functions polymorphically using `entity_type` and `entity_id`.
*   Supported `entity_type` values:
    *   `TRIP` (Trip Image Gallery)
    *   `PAYMENT` (Manual Bank Transfer Payment Proof)
    *   `EXPENSE` (On-Trip Expense Receipt Image)
    *   `USER` (User Avatar File)
    *   `VENDOR` (Vendor Legals / Contract PDF Documents)
    *   `ITINERARY` (Destination/Itinerary Activity Illustration)
*   Application/Service Layer is responsible for maintaining logical integrity and executing cleanup actions when a parent record is deleted/soft-deleted.

### Relationship Rules
*   `User` has many `Session` (1:N)
*   `User` has many `UserRole` (1:N) ↔ `Role` (N:1)
*   `Role` has many `RolePermission` (1:N) ↔ `Permission` (N:1)
*   `Trip` has many `TripPackage` (1:N)
*   `Trip` has many `Itinerary` (1:N) 
*   `Itinerary` has many `ItineraryActivity` (1:N)
*   `TripPackage` has many `Booking` (1:N)
*   `User` (Customer) has many `Booking` (1:N)
*   `Booking` has many `Participant` (1:N)
*   `Booking` has many `Payment` (1:N)
*   `User` (TL) assigned to multiple `Trip` via pivot `TripTourLeader` (N:N)
*   `Trip` has many `VendorContract` (1:N)
*   `Vendor` has many `VendorContract` (1:N)
*   `VendorContract` has one `Expense` (1:1)
*   `ExpenseCategory` has many `Expense` (1:N)
*   `User` (Customer) has one `CRMContact` (1:1)
*   `User` has many `Feedback` (1:N)
*   `Trip` has many `Feedback` (1:N)
*   `User` has many `Notification` (1:N)
*   `User` uploads many `Media` (1:N)
*   `User` triggers many `AuditLog` (1:N)

### Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Session : maintains
    User ||--o{ UserRole : has
    Role ||--o{ UserRole : assigns
    Role ||--o{ RolePermission : has
    Permission ||--o{ RolePermission : belongs
    User ||--o{ AuditLog : generates
    User ||--o{ Media : uploads
    
    Trip ||--o{ TripPackage : offers
    Trip ||--o{ Itinerary : schedules
    Trip ||--o{ VendorContract : contracts
    Trip ||--o{ Expense : incurs
    Trip ||--o{ Feedback : receives
    Trip ||--o{ TripTourLeader : guides
    User ||--o{ TripTourLeader : leads
    
    Itinerary ||--o{ ItineraryActivity : details
    
    User ||--o{ Booking : places
    TripPackage ||--o{ Booking : targets
    Booking ||--o{ Participant : includes
    Booking ||--o{ Payment : generates
    
    Vendor ||--o{ VendorContract : operates
    VendorContract ||--o| Expense : clears
    ExpenseCategory ||--o{ Expense : classifies
    
    User ||--o| CRMContact : profiles
    User ||--o{ Feedback : submits
    User ||--o{ Notification : receives
    
    User {
        string id PK
        string email UK
        string password_hash "Argon2id"
        string name
        string phone
        string status
        datetime deleted_at "nullable"
        datetime created_at
        datetime updated_at
    }
    Session {
        string id PK
        string user_id FK
        string refresh_token_hash UK "SHA-256"
        string user_agent
        string ip_address
        datetime revoked_at "nullable"
        datetime expires_at
        datetime created_at
    }
    Role {
        string id PK
        string name UK
        string description
    }
    Permission {
        string id PK
        string code UK
        string description
    }
    UserRole {
        string user_id PK, FK
        string role_id PK, FK
    }
    RolePermission {
        string role_id PK, FK
        string permission_id PK, FK
    }
    AuditLog {
        string id PK
        string user_id FK "nullable"
        string action
        string entity_name
        string entity_id
        json old_values
        json new_values
        string ip_address
        string user_agent
        datetime created_at
    }
    Media {
        string id PK
        string entity_type "TRIP | PAYMENT | EXPENSE | USER | VENDOR | ITINERARY"
        string entity_id "polymorphic FK"
        string filename
        string mime_type
        int file_size
        string url
        string storage_provider "LOCAL | S3"
        string uploaded_by_user_id FK
        datetime created_at
    }
    Trip {
        string id PK
        string slug UK
        string title
        string description
        int quota
        string status "DRAFT | PUBLISHED | RUNNING | COMPLETED | CANCELLED"
        datetime departure_date
        datetime return_date
        string meeting_point
        decimal base_price
        string created_by_user_id FK
        string updated_by_user_id FK "nullable"
        datetime deleted_at "nullable"
        datetime created_at
        datetime updated_at
    }
    TripTourLeader {
        string trip_id PK, FK
        string user_id PK, FK
    }
    TripPackage {
        string id PK
        string trip_id FK
        string name
        decimal price
        string description
        int quota_limit
    }
    Itinerary {
        string id PK
        string trip_id FK
        int day_number
        string title
        string description
    }
    ItineraryActivity {
        string id PK
        string itinerary_id FK
        time time_start
        time time_end
        string activity_name
        string location
        string description
    }
    Booking {
        string id PK
        string booking_code UK
        string customer_id FK
        string trip_package_id FK
        int total_pax
        decimal total_amount
        string payment_status "PENDING_PAYMENT | PAID | EXPIRED | CANCELLED | REJECTED"
        string booking_status "ACTIVE | CANCELLED"
        string notes
        datetime expired_at
        datetime deleted_at "nullable"
        datetime created_at
        datetime updated_at
    }
    Participant {
        string id PK
        string booking_id FK
        string name
        string identity_type "KTP | PASSPORT"
        string identity_number
        string phone
        string gender
        string email
        string special_notes
        string check_in_status "PENDING | PRESENT | ABSENT"
        datetime checked_in_at
    }
    Payment {
        string id PK
        string booking_id FK
        decimal amount
        string payment_method "MANUAL | GATEWAY"
        string payment_gateway_transaction_id UK "nullable"
        string status "PENDING | APPROVED | REJECTED"
        datetime verified_at
        string verified_by_user_id FK "nullable"
        datetime created_at
        datetime updated_at
    }
    Vendor {
        string id PK
        string name
        string contact_person
        string phone
        string email
        string category "HOTEL | TRANSPORT | CATERING | GUIDE | OTHER"
        string address
        string created_by_user_id FK
        string updated_by_user_id FK "nullable"
        datetime deleted_at "nullable"
        datetime created_at
        datetime updated_at
    }
    VendorContract {
        string id PK
        string vendor_id FK
        string trip_id FK
        decimal agreed_price
        string notes
        string status "ACTIVE | PAID | CANCELLED"
        string created_by_user_id FK
        string updated_by_user_id FK "nullable"
    }
    ExpenseCategory {
        string id PK
        string name UK
        string description
    }
    Expense {
        string id PK
        string trip_id FK
        string vendor_contract_id FK, UK "nullable"
        string category_id FK
        decimal amount
        string description
        string status "PENDING | APPROVED | REJECTED"
        string paid_by_user_id FK
        datetime paid_at
        string created_by_user_id FK
        string updated_by_user_id FK "nullable"
        datetime created_at
        datetime updated_at
    }
    CRMContact {
        string id PK
        string customer_id FK, UK
        string segment "NEW | ACTIVE | VIP | CHURNED"
        string notes
        datetime updated_at
    }
    Feedback {
        string id PK
        string trip_id FK
        string customer_id FK
        int rating
        string comment
        datetime created_at
    }
    Notification {
        string id PK
        string user_id FK
        string title
        string body
        string status "PENDING | PROCESSING | SENT | FAILED"
        string type "EMAIL | WHATSAPP | IN_APP"
        string provider "FONNTE | RESEND | MIDTRANS"
        string provider_message_id UK "nullable"
        datetime processed_at "nullable"
        datetime created_at
    }
```

### Table Normalization Analysis
*   **1NF Compliance**: Every attribute holds atomic values. Unique identity is enforced by primary keys (UUIDs). Repeating columns are avoided.
*   **2NF Compliance**: Packages (`TripPackage`) are decoupled from standard schedules (`Trip`). Booking entities record transactional references, preventing data anomalies when trip descriptions change.
*   **3NF Compliance**: Transitive dependencies are removed.
    *   Vendor details are locked within `Vendor`.
    *   `Expense` links to `VendorContract` by foreign keys rather than storing flat redundant data.
    *   Authentication is decoupled: `Session` manages session details, and `User` retains core attributes.
    *   `Media` is completely polymorphic, housing its own source types dynamically.

---

## 4. Custom JWT Authentication Design & Session Security Hardening

To bypass reliance on NextAuth, we implement a custom JWT rotation mechanism:

```
[Client Login Request] 
      │
      ▼
[Validate Credentials] 
      │
      ├─► Password hashed and verified using Argon2id
      ├─► Error: Invalid credentials
      ▼
[Create Session in DB]
      │
      ├─► Plaintext Refresh Token generated (cryptographically secure hex string)
      ├─► SHA-256 Hash computed: hash(Plaintext Refresh Token)
      ├─► Save SHA-256 Hash into Session.refresh_token_hash
      ▼
[Generate Access Token] (Short-lived: 15m JWT containing userId, email, roles)
      │
      ▼
[Send Response]
      ├─► Access Token: JSON payload / Authorization header
      └─► Plaintext Refresh Token: HttpOnly, Secure, SameSite=Strict cookie
```

### Session Lifecycle and Access Token Rotation
1.  **Access Token Expiry**: When the client attempts a request and receives an expired token error (JWT expired), it triggers the rotation route:
    *   The client requests `POST /api/auth/refresh` sending the Refresh Token cookie.
    *   Server reads the Plaintext Refresh Token from the cookie.
    *   Server computes the SHA-256 hash of this Plaintext Refresh Token.
    *   Server queries the `Session` table using the computed hash (`refresh_token_hash`).
    *   If no matching active session is found, or if `revoked_at` is not null, or `expires_at` has passed:
        *   Clear the client cookies and return `401 Unauthorized` status (forces login).
    *   If valid:
        *   Generate a new Access Token.
        *   Generate a new Plaintext Refresh Token.
        *   Compute the hash of the new token and update the existing database record (`refresh_token_hash` rotated, `expires_at` extended).
        *   Set the new Plaintext Refresh Token in the HttpOnly cookie and send the new Access Token to the client.
2.  **Logout**: Triggers removal of cookies and updates the database row `revoked_at = NOW()`.
3.  **Security Safeguards**: Audit logs track every login, failed login, session rotation, and logout action. In the event of a database leak, active session tokens cannot be hijacked because only their SHA-256 hashes are stored in the DB.

---

## 5. Dynamic Quota Calculation Business Logic & Booking Rules

Rather than relying on an error-prone database counter (`remaining_quota`), all quota validation queries are run dynamically inside database transactions using aggregated transaction data:

$$Available\ Quota = Total\ Quota - \sum(total\_pax)$$

### Rules for Quota Calculations
*   **Booked Slots Criteria**: A slot is locked if a Booking matches:
    *   `booking_status = 'ACTIVE'`
    *   **AND** `payment_status` is any of: `'PAID'`, `'PENDING_PAYMENT'`.
    *   **AND** `expired_at > NOW()` (Booking is not expired).
    *   **AND** `deleted_at IS NULL` (Soft delete bypass).
*   Exclude bookings where:
    *   `booking_status = 'CANCELLED'`
    *   `payment_status` is in `('EXPIRED', 'CANCELLED', 'REJECTED')`
    *   `expired_at <= NOW()` (Expired booking)
    *   `deleted_at IS NOT NULL`

### Booking Expiration & Cancelation Policy
1.  **Status Initialization**: A booking is created with `payment_status = 'PENDING_PAYMENT'`.
2.  **Expiration Window**: Every booking receives an `expired_at` timestamp set exactly 30 minutes from its `created_at` timestamp.
3.  **Expiration Checks**: 
    *   During active quota checks, any booking with `payment_status = 'PENDING_PAYMENT'` and `expired_at <= NOW()` is ignored (quota is released).
    *   A background job worker or a dynamic read interceptor updates expired records: if `payment_status = 'PENDING_PAYMENT'` and `expired_at <= NOW()`, update `payment_status = 'EXPIRED'`, `booking_status = 'CANCELLED'`.
    *   Audit Logs trace this automatic cancellation.

### Booking Business Rules
1.  **Strict Transaction Lock**: Selecting current bookings must use `SELECT FOR UPDATE` or Prisma transaction locks to prevent double-booking under high concurrency.
2.  **Participant Reconciliation**: The system must validate that the number of detail records created in the `Participant` table matches the value stored in `Booking.total_pax`.

### Booking Reservation Flow
```
[Customer Checkout Request for TripPackage (total_pax = N)]
      │
      ▼
[Open DB Transaction]
      │
      ▼
[Lock Trip & Bookings for Update]
      │
      ▼
[Calculate Current Booked Pax]
      │   SELECT SUM(total_pax) FROM Booking 
      │   WHERE trip_package_id = X 
      │     AND booking_status = 'ACTIVE' 
      │     AND payment_status IN ('PAID', 'PENDING_PAYMENT')
      │     AND expired_at > NOW()
      │     AND deleted_at IS NULL
      ▼
[Check Capacity]
      │   Is (Current Booked Pax + N) <= TripPackage.quota_limit?
      │   AND Is (Total Booked Pax for Trip + N) <= Trip.quota?
      │
      ├─► No: [Quota Exceeded] ──► Rollback transaction & return "Sold Out"
      ▼
[Insert Booking] (Insert row with status 'ACTIVE', payment_status 'PENDING_PAYMENT', total_pax = N, expired_at = NOW() + 30 mins)
      │
      ▼
[Commit Transaction] (Locks slots successfully)
```

---

## 6. Route & SEO-friendly URL Design

To optimize search indexing, public trip details are queried using a clean string representation (`slug`) rather than numerical or UUID parameters:

### Route Mapping
*   **Public Landing Page**: `/`
*   **Public Trip Browser**: `/trips`
*   **Public Trip Details**: `/trips/[slug]` (e.g., `/trips/open-trip-bromo-3d2n-juli-2026`)
*   **Booking Checkout**: `/checkout/[slug]`

### Slug Generation Mechanics
1.  Admin enters basic trip details (Title, departure dates).
2.  The system automatically generates a slug by converting characters to lowercase, replacing spaces/special characters with hyphens, and appending the departure month/year.
3.  A unique check is run against the database before saving. If a collision is found, a 5-character alphanumeric hash is appended (e.g., `-abc12`).

---

## 7. Polymorphic Media Module Design

A single unified media engine is used to upload and process files.

```
                  ┌───────────────┐
                  │ Upload Action │
                  └───────┬───────┘
                          │ (Accepts File, entity_type, entity_id)
                          ▼
             [Write File to S3 or Local]
                          │
                          ▼
             [Insert Media Database Row]
             - entity_type: e.g., 'TRIP'
             - entity_id: e.g., 'trip_uuid_123'
             - url: path/to/file
```

### Retrieval Examples
*   **Trip Gallery**: `SELECT * FROM Media WHERE entity_type = 'TRIP' AND entity_id = :trip_id`
*   **Payment Proof**: `SELECT * FROM Media WHERE entity_type = 'PAYMENT' AND entity_id = :payment_id LIMIT 1`
*   **Expense Receipt**: `SELECT * FROM Media WHERE entity_type = 'EXPENSE' AND entity_id = :expense_id LIMIT 1`
*   **User Avatar**: `SELECT * FROM Media WHERE entity_type = 'USER' AND entity_id = :user_id LIMIT 1`

---

## 8. CRM & Notification Architecture (Queue-Ready)

Notifications are designed for asynchronous processing to prevent blockages during synchronous HTTP requests.

```
[System Event] ──► [Insert Notification (Status: PENDING)]
                         │
                         ▼
           [Job Dispatched to BullMQ Queue]
                         │
                  (Worker Thread)
                         ▼
           [Update Status: PROCESSING]
                         │
         [Call Provider: Fonnte / Resend]
                         │
        ┌────────────────┴────────────────┐
        ▼ (Success)                       ▼ (Error)
  [Save provider_message_id]        [Increment retry count]
  [Update Status: SENT]             [Update Status: FAILED]
  [Save processed_at]
```

### Notification Database Layout
*   `status`: `'PENDING'`, `'PROCESSING'`, `'SENT'`, `'FAILED'`
*   `provider`: `'FONNTE'` (WhatsApp), `'RESEND'` (Email)
*   `provider_message_id`: Message transaction code returned by the API provider.
*   `processed_at`: DateTime of delivery resolution.

---

## 9. Next.js 16 Folder Structure

```
adventure/
├── prisma/
│   ├── schema.prisma       # Database design
│   └── seed.ts             # Default roles, categories & admin credentials
├── src/
│   ├── app/                # NEXT.JS 16 APP ROUTER
│   │   ├── (auth)/         # Auth page layouts
│   │   │   ├── signin/
│   │   │   │   └── page.tsx
│   │   │   └── signup/
│   │   │       └── page.tsx
│   │   ├── (customer)/     # Client pages
│   │   │   ├── page.tsx
│   │   │   ├── trips/
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx # SEO Friendly route
│   │   │   └── my-bookings/
│   │   ├── (dashboard)/    # Back-office dashboards
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx    # Unified analytics view
│   │   │   ├── trips/      # Planner desk
│   │   │   ├── bookings/   # Transaction audits
│   │   │   ├── payments/   # Payment checks
│   │   │   ├── vendors/    # Vendor contracts
│   │   │   ├── expenses/   # TL operational cost list
│   │   │   └── crm/        # Client reviews
│   │   ├── api/            # API Route Handlers
│   │   │   ├── auth/
│   │   │   │   └── refresh/
│   │   │   │       └── route.ts # Refresh Token API
│   │   │   └── webhooks/
│   │   │       └── midtrans/
│   │   │           └── route.ts # Midtrans notification listener
│   │   ├── layout.tsx
│   │   └── providers.tsx
│   ├── components/         # Shared component tree
│   ├── features/           # DOMAIN-DRIVEN FEATURE MODULES
│   │   ├── auth/           # Custom JWT auth actions & guards
│   │   ├── trips/          # Trip & Itinerary operations
│   │   ├── bookings/       # Booking & dynamic quota transactions
│   │   ├── payments/       # Midtrans SDK integrations & manual validations
│   │   ├── media/          # Centralized Polymorphic file upload logic
│   │   ├── vendors/        # Vendor CRUD & contracts
│   │   ├── expenses/       # TL mobile forms & validations
│   │   ├── audit/          # Logging helper utilities
│   │   ├── reports/        # P&L calculators
│   │   └── crm/            # Fonnte & Resend integrations
│   ├── hooks/
│   ├── lib/
│   │   ├── jwt.ts          # Custom JWT Sign/Verify library
│   │   └── prisma.ts       # Database client
│   ├── middleware.ts       # Custom JWT Route Guard middleware
│   └── types/
```

---

## 10. Implementation Roadmap & Phases

---

### Phase 1: Authentication & Authorization (Custom JWT)

*   **Objective**: Secure app routes using Custom JWT, refresh token hashing, database sessions, and Audit Logging.
*   **Features**:
    *   Credentials verification using **Argon2id**.
    *   Database sessions (`Session` table storing SHA-256 hashes of refresh tokens).
    *   Cookie management (HttpOnly Access and Refresh tokens).
    *   RBAC middleware protecting `/dashboard/*` with soft-delete checks (blocked users cannot log in).
    *   Audit log entry on authentication events.
*   **Database Tables**: `User`, `Role`, `Permission`, `RolePermission`, `UserRole`, `Session`, `AuditLog`.
*   **API & Server Actions**:
    *   `signUpAction(data: RegisterSchema)`: Validates credentials, inserts customer, creates audit log.
    *   `signInAction(data: LoginSchema)`: Verifies user, registers `Session`, issues tokens, creates audit log.
    *   `signOutAction()`: Revokes active session ID in db, clears cookies, creates audit log.
    *   `POST /api/auth/refresh`: Resolves rotation, verifies hash, issues new token pair.
*   **Pages**: `/auth/signin`, `/auth/signup`, `/dashboard/users`.

---

### Phase 2: Trip & Itinerary Management (Dynamic Quota)

*   **Objective**: Enable trip directory creation, package variations, day itineraries, and media attachments.
*   **Features**:
    *   Trip (with unique slug generation) and Package CRUD.
    *   Polymorphic Media module integration (upload image files locally, save media entry with `entity_type = 'TRIP'`).
    *   Building multi-day itinerary sequences.
    *   Soft-delete logic: Trips are soft-deleted, preventing appearance on public pages while retaining past bookings reference.
    *   Track modifications by capturing `created_by_user_id` and `updated_by_user_id`.
*   **Database Tables**: `Trip`, `TripPackage`, `Itinerary`, `ItineraryActivity`, `Media`, `AuditLog`.
*   **API & Server Actions**:
    *   `createTripAction(data)`: Validates inputs, generates unique slug, saves details, writes audit log.
    *   `updateTripAction(id, data)`: Modifies fields, writes audit log.
    *   `deleteTripAction(id)`: Soft-deletes trip by setting `deleted_at`.
    *   `saveItineraryAction(tripId, data)`: Re-saves itineraries, writes audit log.
*   **Pages**: `/trips`, `/trips/[slug]`, `/dashboard/trips`, `/dashboard/trips/new`.

---

### Phase 3: Booking & Participant Management

*   **Objective**: Process booking transactions using transaction-level quota guarantees and expiration policies.
*   **Features**:
    *   Database transactional reservation checks based on `SUM(total_pax)`.
    *   Booking created under status `PENDING_PAYMENT` with `expired_at` set to +30 minutes.
    *   Participant detail entries (KTP/Passport validation).
    *   Mobile checklist for Tour Leaders (check-in/check-out toggles).
    *   Soft-deleting bookings to handle cancellations, releasing quota.
*   **Database Tables**: `Booking`, `Participant`, `Trip`, `TripPackage`, `AuditLog`.
*   **API & Server Actions**:
    *   `createBookingAction(data)`: Runs SELECT SUM checks, creates pending booking with `total_pax`, writes audit log.
    *   `submitParticipantsAction(bookingId, list)`: Validates forms, verifies number of participants matches `total_pax`.
    *   `checkInParticipantAction(participantId, status)`: Updates checklist state.
*   **Pages**: `/checkout/[slug]`, `/my-bookings`, `/my-bookings/[id]`, `/dashboard/bookings`, `/dashboard/trips/[id]/participants`.

---

### Phase 4: Payment Management (Midtrans)

*   **Objective**: Payment channels via Midtrans gateway and manual bank transfers.
*   **Features**:
    *   Midtrans SNAP SDK client integrations.
    *   Manual receipt upload referencing the central Polymorphic `Media` entity with `entity_type = 'PAYMENT'`.
    *   Midtrans webhook Route Handler verifying transaction codes.
    *   Audit Logging on all status updates.
*   **Database Tables**: `Payment`, `Booking`, `Media`, `AuditLog`.
*   **API & Server Actions**:
    *   `uploadPaymentProofAction(bookingId, file)`: Uploads image file, registers `Media` record under `PAYMENT` type, attaches relation.
    *   `verifyPaymentAction(paymentId, status)`: Approves/rejects manually, writes audit log.
    *   `initiateGatewayPaymentAction(bookingId)`: Contacts Midtrans API, generates snap token.
    *   `POST /api/webhooks/midtrans`: Validates signature, resolves invoice states.
*   **Pages**: `/my-bookings/[id]/payment`, `/dashboard/payments`.

---

### Phase 5: Vendor & Finance (P&L calculations)

*   **Objective**: Manage vendor profiles, contract rates, and expense submissions by Tour Leaders.
*   **Features**:
    *   Vendor CRUD, soft-deletes, and contract mapping.
    *   Field expense tracking with receipt upload to the central Polymorphic `Media` entity with `entity_type = 'EXPENSE'`.
    *   Consolidated Profit & Loss (P&L) balance sheets per trip.
    *   Track modifications by capturing `created_by_user_id` and `updated_by_user_id`.
*   **Database Tables**: `Vendor`, `VendorContract`, `Expense`, `ExpenseCategory`, `Media`, `AuditLog`.
*   **API & Server Actions**:
    *   `logExpenseAction(data)`: Uploads receipt to `Media`, saves pending expense, writes audit log.
    *   `approveExpenseAction(expenseId, status)`: Validates expense claim, updates status, writes audit log.
    *   `getFinancialReportAction(tripId)`: Aggregates revenue vs expenses to compile profit margins.
*   **Pages**: `/dashboard/vendors`, `/dashboard/expenses`, `/dashboard/trips/[id]/finance`, `/dashboard/reports`.

---

### Phase 6: CRM & Notification Center (Fonnte & Resend)

*   **Objective**: Coordinate surveys, customer history metrics, and automated notifications.
*   **Features**:
    *   Customer feedback forms.
    *   WhatsApp notification queue dispatching via Fonnte.
    *   Email notification queue dispatching via Resend.
    *   Customer profile summaries and classification tracking.
*   **Database Tables**: `CRMContact`, `Feedback`, `Notification`, `AuditLog`.
*   **API & Server Actions**:
    *   `submitFeedbackAction(data)`: Saves rating scores and comments, updates client records.
    *   `sendNotificationAction(userId, template)`: Inserts notification with status `PENDING`, ready for dispatch by queue runner.
*   **Pages**: `/trips/[slug]/feedback`, `/dashboard/crm`, `/dashboard/notifications`.

---

## 11. Architecture Final Review

### Daftar Perubahan yang Diterapkan
1.  **Dynamic Quota SUM(total_pax)**: Penambahan field `Booking.total_pax` dan perubahan metode perhitungan kuota sisa yang sebelumnya berbasis hitungan record menjadi akumulasi jumlah peserta riil per booking (`SUM(total_pax)`).
2.  **Soft Delete Strategy**: Penerapan kolom `deleted_at DATETIME NULL` pada entitas `User`, `Trip`, `Vendor`, dan `Booking`. Hal ini menjamin integritas relasional data masa lalu.
3.  **SEO-Friendly URL (Slug)**: Penambahan field `Trip.slug` (Unique, Not Null). Mengubah format rute publik dari ID ke slug: `/trips/[slug]`.
4.  **Polymorphic Media Entity**: Mengubah skema `Media` dari yang semula statis (hanya milik Payment & Expense) menjadi entitas polimorfik generik dengan field `entity_type` dan `entity_id`.
5.  **Session Security Hardening**: Penggantian penyimpanan token plaintext menjadi `refresh_token_hash` menggunakan SHA-256 pada tabel `Session`. Password user di-hash menggunakan Argon2id.
6.  **Notification Queue Ready**: Mengubah status Notification menjadi status antrean (`PENDING`, `PROCESSING`, `SENT`, `FAILED`) dan menambahkan metadata provider (`provider`, `provider_message_id`, `processed_at`).
7.  **Audit Ownership**: Penambahan kolom `created_by_user_id` dan `updated_by_user_id` pada entitas `Trip`, `Vendor`, `VendorContract`, dan `Expense`.
8.  **Booking Expiration Policy**: Mengubah status awal pembayaran menjadi `PENDING_PAYMENT`, menetapkan `expired_at` (default 30 menit), dan membatalkan booking serta membebaskan kuota jika tenggat terlewati.

### Dampak Perubahan
*   **Akurasi Kapasitas**: Sistem tidak akan mengalami *overbooking* pada skenario di mana satu pemesan memesan beberapa kursi sekaligus.
*   **Keamanan Terhadap Kebocoran Data**: Token refresh aktif yang disimpan di database diubah menjadi hash, mencegah pembajakan sesi sekiranya terjadi eksploitasi pada database. Password dilindungi secara modern menggunakan standar industri terbaik (Argon2id).
*   **Integritas Laporan Keuangan**: Vendor atau Trip yang dinonaktifkan tidak akan merusak data P&L perjalanan masa lalu karena data tidak benar-benar dihapus dari database.
*   **Audit Trail Kepemilikan**: Mempermudah pelacakan staf pelaksana (`created_by_user_id` / `updated_by_user_id`) yang bertanggung jawab atas penambahan maupun pengeditan data operasional.
*   **Struktur Aset yang Skalabel**: Fleksibilitas untuk menambahkan jenis media baru di masa depan (misal: Itinerary Photo, User Avatar, dll.) tanpa melakukan migrasi skema tabel baru.

### Risiko yang Berhasil Diikuti / Dihindari
*   **Risiko Overbooking & Race Conditions**: Berhasil dihindari dengan mengkombinasikan kalkulasi agregat `SUM(total_pax)` dengan skema transaksi database (`SELECT FOR UPDATE`).
*   **Risiko Yatim Relasional (Orphaned Records)**: Berhasil dicegah melalui soft delete. Jika Vendor dihapus secara fisik, semua riwayat pengeluaran yang terhubung dengannya akan mengalami error integritas relasi SQL (foreign key constraint error). Soft delete menghindari masalah ini secara total.
*   **Risiko Performansi Transaksi (Blocking Threads)**: Dengan merancang model data notifikasi yang ramah antrean (queue-ready), pengiriman pesan via WhatsApp & Email tidak akan membebani siklus request HTTP server actions Next.js secara synchronous.

### Rekomendasi
Arsitektur sistem ini dinyatakan **SANGAT MATANG & SIAP** untuk dilanjutkan ke tahap implementasi **Phase 1: Authentication & Authorization**. Fondasi skema database telah diuji untuk menopang kebutuhan finansial, CRM, penanganan media, dan keamanan transaksi tingkat tinggi tanpa risiko refaktor besar di tengah jalan.
