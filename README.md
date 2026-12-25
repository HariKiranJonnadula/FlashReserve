Live Link : https://flash-reserve.vercel.app/


# FlashReserve ⚡
### Enterprise High-Concurrency Flash Ticket & Travel Reservation Engine

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![NestJS](https://img.shields.io/badge/NestJS-10.4-E0234E.svg)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](https://reactjs.org/)
[![Redis](https://img.shields.io/badge/Redis-7.0-DC382D.svg)](https://redis.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg)](https://www.postgresql.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF.svg)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC.svg)](https://tailwindcss.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-1.30-326CE5.svg)](https://kubernetes.io/)

FlashReserve is an enterprise distributed reservation system engineered for **extreme flash-sale traffic spikes (10,000+ RPS) with mathematical zero double-booking**. Built with a 4-tier concurrency defense architecture combining Redis distributed mutexes, BullMQ delayed queue workers, PostgreSQL row-level locks, WebSocket real-time synchronization, and Kubernetes Horizontal Pod Autoscaling (HPA).

---

## 🎯 Key Highlights & Features

### 1. Dual Real-World Event Booking Categories
* **🎵 Stadium Concerts & Acoustic Theatres**: 600-seat and 200-seat venue seat matrices with stage line-of-sight visualizers, tiered pricing (VIP, Premium, General Admission), and interactive row-by-row selection (*e.g., Coldplay Music of the Spheres, The Phantom of the Opera*).
* **🚌 Luxury AC Sleeper Bus Booking (2+1)**: Double-decker coach layouts with **Lower Deck** (`L1–L18`) and **Upper Deck** (`U1–U18`), Single Sleeper cabins, Double Berths (Window & Aisle), driver cabin orientation, and route/schedule metadata (*e.g., Bangalore ➔ Hyderabad, Mumbai ➔ Goa*).

### 2. The 4-Tier Zero-Race-Condition Defense
1. **Tier 1: Atomic Redis Lua Distributed Mutex (`O(1)`)**: In-memory seat state transitions execute in a single atomic Redis thread via `SET lock:seat:<id> <user> NX PX 3000`. Deflects contention at the edge in sub-milliseconds without touching PostgreSQL.
2. **Tier 2: Asynchronous Distributed Delay Queue (BullMQ + Redis Sorted Sets)**: Drift-free 10-minute hold expiration worker (`ZADD seat_expiry_queue <epoch_now + 600> <seatId>`). Automatically reverts unconfirmed seat holds back to available inventory.
3. **Tier 3: Relational ACID Row-Level Locking (PostgreSQL + Prisma)**: Atomic `SELECT ... FOR UPDATE` transactions and immutable `UNIQUE(event_id, seat_id)` constraints guarantee that duplicate ticket issuance is physically impossible at the storage layer.
4. **Tier 4: Sub-Millisecond Real-Time Push (WebSockets & Redis Pub/Sub)**: Pushes seat holds, lock expirations, and booking confirmations to all connected browser clients across cluster instances instantaneously.

### 3. Interactive Live Flash Swarm Simulator (`/demo`)
* **100% Dynamic & Random (Zero Hardcoding)**: Injects randomized virtual user personas (*Aarav Patel, Sophia Martinez, Liam O'Connor, Elena Rostova, Chen Wong*, etc.) with unique avatars, simulated IP addresses, and human think-time jitter (50ms–700ms).
* **Realistic Seat Contention**: Users dynamically pick available seats with realistic clustering towards popular front rows and lower-deck window sleeper berths.
* **Live Visual Seatmap Updates**: Seats dynamically transition in real time from **Grey (Available)** ➔ **Pulsing Amber (Held)** ➔ **Vibrant Emerald Green (Booked with ✓)**.
* **Proof of Zero Double-Bookings**: Live KPI dashboard displaying total requests, holds placed, bookings confirmed, and lock collisions caught (**Double Bookings: strictly 0**).
* **1-Click Reset Demo Seats**: Dedicated endpoint (`POST /api/v1/events/:eventId/reset-demo`) resets all event seats in PostgreSQL and flushes Redis distributed locks for instant repeat simulations.

### 4. Dynamic Kubernetes Auto-Scaling Visualizer (`/scaling`)
* Demonstrates Horizontal Pod Autoscaling (HPA v2) scaling API pods out from 2 up to 10 instances under flash-sale traffic surges.
* Real-time Ingress NGINX round-robin traffic distribution visualizer with collision-free pod hash badges (`#hash`).
* Clear architectural separation and metrics between **HTTP API Gateway pods** (`HTTP: 45+ req/s`) and **BullMQ Background Queue Worker pods** (`Jobs: ~5 /s`).

---

## 🏛 System Architecture

```
                                [ CLIENT TRAFFIC ]
                         Web Browsers / Virtual User Swarm
                                        │
                                        ▼
                           [ NGINX INGRESS CONTROLLER ]
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
           [ API Pod 1 ]           [ API Pod 2 ]       [ API Pod N ]
           (NestJS Gateway)       (NestJS Gateway)    (Auto-Scaled via HPA)
                    │                   │                   │
                    ├───────────────────┴───────────────────┤
                    │                                       │
                    ▼                                       ▼
        [ UPSTASH / REDIS 7 ]                    [ SUPABASE POSTGRESQL ]
     • Atomic Lua SETNX Mutex                  • Row-Level Lock Transactions
     • 600s Hold Expiration Keys               • UNIQUE(event_id, seat_id)
     • Redis Pub/Sub WebSocket Bus             • Immutable Bookings & Audit
                    │
                    ▼
       [ BULLMQ DELAY WORKER ]
     • Scans seat_expiry_queue
     • Auto-reverts abandoned holds
```

---

## 📁 Repository Structure

```
FlashReserve/
├── apps/
│   ├── api/                    # NestJS REST & WebSocket API Gateway
│   │   ├── src/
│   │   │   ├── auth/           # Supabase & Local JWT Authentication
│   │   │   ├── bookings/       # Atomic Booking Confirmations
│   │   │   ├── cluster/        # Kubernetes Telemetry & HPA Simulation
│   │   │   ├── database/       # Prisma PostgreSQL Service
│   │   │   ├── events/         # Event Management (Concert & Bus)
│   │   │   ├── idempotency/    # Distributed Idempotency Guards
│   │   │   ├── rate-limit/     # Redis Sliding-Window Rate Limiting
│   │   │   ├── redis/          # Distributed Lock & Pub/Sub Client
│   │   │   ├── seats/          # Atomic Hold & Seat Management
│   │   │   └── websocket/      # Socket.IO Real-Time Gateway
│   ├── web/                    # React 18 + Vite + Tailwind CSS Frontend
│   │   ├── src/
│   │   │   ├── components/     # SurgeSimulator, SeatMap, Navbar, etc.
│   │   │   ├── pages/          # HomePage, DemoPage, K8sScalingPage, LoginPage
│   │   │   └── stores/         # Zustand State Management (Auth, Seats)
│   └── worker/                 # BullMQ Background Delay Queue Worker
│       └── src/                # Seat Expiration Reversion Service
├── packages/
│   ├── shared-types/           # Shared TypeScript DTOs, Enums, Socket Events
│   └── lua-scripts/            # Redis Lua Atomic Scripts
├── prisma/
│   ├── schema.prisma           # Relational Schema (Users, Events, Seats, Bookings)
│   └── seed.ts                 # Database Seeder (Concerts & Sleeper Buses)
├── k8s/                        # Kubernetes Production Manifests
│   ├── deployment.yaml         # API & Worker Deployments
│   ├── hpa.yaml                # Horizontal Pod Autoscaler Config
│   ├── ingress.yaml            # NGINX Ingress Routing
│   └── service.yaml            # ClusterIP & LoadBalancer Services
├── scripts/                    # Benchmark & Seed Scripts
│   ├── run-load-test.js        # High-Concurrency Load Tester
│   └── seed-events.ts          # Event Seeder Script
├── tests/                      # Concurrency & Unit Tests
├── start.bat / stop.bat        # Windows 1-Click Startup / Teardown
├── start.sh / stop.sh          # Unix/macOS 1-Click Startup / Teardown
├── docker-compose.yml          # Containerized Multi-Service Composition
└── README.md                   # System Documentation
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: v18.0 or higher (v20+ recommended)
- **npm**: v9.0 or higher
- Connection to PostgreSQL (Supabase or Local) and Redis (Upstash or Local)

### 1. Installation
Clone the repository and install all workspace dependencies:
```bash
git clone https://github.com/HariKiranJonnadula/FlashReserve.git
cd FlashReserve
npm install
```

### 2. Environment Configuration
Copy the sample environment file and configure your database and Redis credentials:
```bash
cp .env.example .env
```

### 3. Database Setup & Seeding
Generate the Prisma client and seed initial events (Concert, Theatre, and Luxury Sleeper Buses):
```bash
npx prisma generate
npx prisma db push
npm run seed
```

### 4. Launch Services

#### On Windows:
```cmd
start.bat
```
*(To stop all services: run `stop.bat`)*

#### On Linux / macOS:
```bash
chmod +x start.sh stop.sh
./start.sh
```
*(To stop all services: run `./stop.sh`)*

---

## 🌐 Application Endpoints & Ports

When the stack is running:

| Service | URL / Port | Description |
| :--- | :--- | :--- |
| **Web Frontend** | [http://localhost:5173](http://localhost:5173) | Interactive Booking Web Application |
| **Flash Swarm Simulator** | [http://localhost:5173/demo](http://localhost:5173/demo) | Live High-Concurrency Swarm Testing Lab |
| **Kubernetes Scaling** | [http://localhost:5173/scaling](http://localhost:5173/scaling) | Live Ingress & HPA Pod Visualizer |
| **REST API Server** | [http://localhost:3000](http://localhost:3000) | NestJS REST & WebSocket Backend |
| **Swagger API Docs** | [http://localhost:3000/api/docs](http://localhost:3000/api/docs) | Interactive OpenAPI Specification |
| **Prometheus Metrics** | [http://localhost:3000/metrics](http://localhost:3000/metrics) | Telemetry & Observability Exporter |

---

## 📡 Core API Specification

### Seats & Reservations
* `GET /api/v1/events/:eventId/seats` — Fetch seat catalog with real-time hold and booking statuses.
* `POST /api/v1/seats/:id/hold` — Atomically acquire a 10-minute hold on a seat via Redis distributed lock.
  * Body: `{ "eventId": string, "userId": string }`
  * Response: `201 Created` with hold token, or `409 Conflict` if held by another user.
* `POST /api/v1/seats/:id/confirm` — Confirm payment and row-lock seat permanently in PostgreSQL.
  * Body: `{ "userId": string, "amount": number }`
  * Response: `200 OK` with booking reference, or `409 Conflict`.
* `POST /api/v1/events/:eventId/reset-demo` — Reset all seats for an event to `AVAILABLE` and clear Redis locks.

### Cluster & Autoscaling
* `GET /api/v1/cluster/scaling-state` — Get current Kubernetes pod replicas, CPU core load, and Ingress routing.
* `POST /api/v1/cluster/simulate-load` — Inject virtual concurrent traffic to trigger HPA scaling evaluations.
  * Body: `{ "concurrentUsers": number }`

---

## 🧪 Concurrency Verification & Load Testing

### 1,000 Concurrent Requests Against 1 Seat
Run the automated concurrency verification test to prove mathematical zero double-booking:
```bash
npm run test:concurrency
```
*Dispatches 1,000 parallel requests at the exact same millisecond against a single seat. Verifies that exactly 1 request acquires the lock (`HTTP 201`) and 999 requests receive graceful conflict deflections (`HTTP 409`), with zero storage-level duplicates.*

### 10,000 RPS Load Benchmark
```bash
node scripts/run-load-test.js
```

---

## 📄 License

This project is licensed under the MIT License.
