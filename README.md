# FlipFit+ — Intelligent Gym Slot Booking System

FlipFit+ is a MERN-based gym slot booking platform that combines real-time availability, surge pricing, VIP access, and automated slot management.

## Live Demo
Frontend: [Frontend URL]

API: [Backend API URL]

## Tech Stack

| Technology | Purpose | Version |
| --- | --- | --- |
| Next.js | Frontend framework | 14.x |
| React | UI components | 18.x |
| Tailwind CSS | Styling | 4.x |
| Express.js | API server | 4.x |
| Node.js | Runtime | 18.x |
| MongoDB | Primary database | 7.x |
| Mongoose | MongoDB ODM | 7.x |
| Redis | Caching and session support | 7.x |
| Socket.IO | Real-time communication | 4.x |
| node-cron | Scheduled jobs | 3.x |

## Architecture Overview

Client (Next.js) → Express API → MongoDB
                              → Redis Cache
                              ↕
                         Socket.IO (real-time)
                              ↕
                         Cron Jobs (surge pricing, auto-cancel)

## Key Features

- Surge Pricing Engine
  - Dynamically adjusts slot pricing based on occupancy thresholds.
  - Uses tiered multipliers: 1.0, 1.1, 1.25, and 1.5 depending on demand.
  - Runs every 5 minutes to keep prices responsive without overloading the system.

- Real-time slot updates via Socket.IO
  - Clients join room-based channels for centers and slots.
  - Price updates, availability changes, and booking events propagate instantly.

- Multi-condition booking validation
  - Ensures slot exists, is available, and has not already started.
  - Enforces VIP-only premium slots and daily booking limits for normal users.
  - Prevents duplicate confirmed bookings per slot.

- Automated booking expiry with cron jobs
  - Every minute, un-checked-in confirmed bookings that are 15 minutes past slot start become expired.
  - Slot availability and counts are automatically corrected.

- VIP / Normal user tier system
  - Normal users have standard access and daily limits.
  - VIP members can book premium slots and receive special pricing indicators.

- Redis caching with smart invalidation
  - Centers and slots are cached for performance.
  - Cache invalidation happens when relevant resources are updated.
  - Slot caches use short TTL to reflect near-real-time inventory changes.

- Race condition prevention via atomic MongoDB updates
  - `findOneAndUpdate` with conditional increments ensures slot bookings cannot exceed capacity.
  - Protects against simultaneous checkout and booking operations.

## API Endpoints

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | No | Register a new user |
| POST | `/api/auth/login` | No | Authenticate and receive token |
| GET | `/api/auth/me` | Yes | Fetch current authenticated user |
| GET | `/api/centers` | No | List active centers |
| GET | `/api/centers/:id` | No | Get center details |
| POST | `/api/centers` | Yes (admin) | Create a new center |
| GET | `/api/slots` | No | List slots by center and date |
| POST | `/api/slots` | Yes (admin) | Create a new slot |
| POST | `/api/slots/bulk` | Yes (admin) | Bulk create slots |
| POST | `/api/bookings` | Yes | Create a booking |
| GET | `/api/bookings/my` | Yes | List user bookings |
| PATCH | `/api/bookings/:id/cancel` | Yes | Cancel a booking |
| GET | `/api/admin/dashboard` | Yes (admin) | Dashboard metrics |
| GET | `/api/admin/analytics/center` | Yes (admin) | Center analytics |
| GET | `/api/admin/bookings` | Yes (admin) | Paginated bookings list |
| GET | `/api/admin/users` | Yes (admin) | Paginated users list |
| PATCH | `/api/admin/users/:id/upgrade-vip` | Yes (admin) | Upgrade user to VIP |

## Database Schema

### Users
- `name`
- `email`
- `passwordHash`
- `type` (`normal` / `vip`)
- `membershipExpiry`
- `isActive`
- `createdAt`, `updatedAt`

### Centers
- `name`
- `city`
- `address`
- `facilities`
- `totalCapacityPerSlot`
- `isActive`
- `imageUrl`
- `createdBy`
- `createdAt`, `updatedAt`

### Slots
- `centerId`
- `date`
- `startTime`
- `endTime`
- `capacity`
- `bookedCount`
- `type` (`normal` / `premium`)
- `basePrice`
- `currentPrice`
- `surgeMultiplier`
- `status`
- `occupancyPercentage` (virtual)
- `createdAt`, `updatedAt`

### Bookings
- `userId`
- `slotId`
- `centerId`
- `date`
- `slotStartTime`
- `slotEndTime`
- `status`
- `userType`
- `pricePaid`
- `checkedIn`
- `checkedInAt`
- `cancellationReason`
- `createdAt`, `updatedAt`

## System Design Decisions

- Redis with 30s TTL for slot caching
  - Keeps availability fast while ensuring freshness for high-frequency inventory updates.

- Atomic `findOneAndUpdate` for booking creation
  - Prevents overbooking by checking capacity and incrementing in a single database operation.

- node-cron over setTimeout for scheduled jobs
  - Provides reliable recurring scheduling even across server restarts and avoids drift.

- Socket.IO rooms instead of broadcasting
  - Limits real-time updates to relevant clients and reduces noise for unrelated viewers.

## Setup Instructions

1. Clone repository
```bash
git clone <repo-url>
cd "Intelligent workout"
```
2. Install backend dependencies
```bash
cd server
npm install
```
3. Install frontend dependencies
```bash
cd ../client
npm install
```
4. Copy env example
```bash
cd ../server
cp .env.example .env
```
5. Run backend server
```bash
npm run dev
```
6. Run frontend app
```bash
cd ../client
npm run dev
```

## Environment Variables

| Variable | Description |
| --- | --- |
| `PORT` | Backend server port |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | JWT access token secret |
| `JWT_EXPIRES_IN` | JWT access token expiry |
| `REFRESH_SECRET` | JWT refresh token secret |
| `REDIS_URL` | Redis connection URL |
| `CLIENT_URL` | Frontend origin for CORS |
| `NODE_ENV` | Node environment |

## Screenshots

- Screenshot 1: Dashboard overview
- Screenshot 2: Center slot booking interface
- Screenshot 3: Real-time surge pricing monitor
- Screenshot 4: Admin analytics panel
