import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

/**
 * FLASHRESERVE k6 CONCURRENCY & AUTOSCALING STRESS TEST SUITE
 * 
 * Technical Specifications:
 * Scenario A: High-Concurrency Single-Seat Race Condition
 *   - 50 concurrent VUs hit POST /api/v1/seats/:id/hold for the same seatId at the exact same millisecond.
 *   - Assertions: Exactly 1 request returns HTTP 200/201, exactly 49 return HTTP 409 Conflict, 0 duplicate bookings.
 * 
 * Scenario B: Autoscaling Spike (350+ to 1,200 RPS)
 *   - Ramp traffic from 50 to 1,200 RPS over 30s against /api/v1/seats catalog endpoint.
 *   - Assertions: p95 latency < 150ms, error rate < 1%.
 */

const BASE_URL = __ENV.API_URL || 'http://localhost:3000';
const TARGET_SEAT_ID = __ENV.SEAT_ID || '00000000-0000-0000-0001-000000000001';

// Custom Metrics
export const successfulHolds = new Counter('successful_seat_holds');
export const conflictHolds = new Counter('conflict_seat_holds');
export const unexpectedFailures = new Counter('failed_unexpected_holds');
export const catalogDuration = new Trend('catalog_request_duration');
export const catalogErrorRate = new Rate('catalog_error_rate');

export const options = {
  scenarios: {
    // -------------------------------------------------------------------------
    // Scenario A: 50 VUs Race Condition on the EXACT SAME Seat
    // -------------------------------------------------------------------------
    scenario_a_race_condition: {
      executor: 'per-vu-iterations',
      vus: 50,
      iterations: 1,
      maxDuration: '10s',
      startTime: '0s',
      exec: 'raceConditionHold',
    },

    // -------------------------------------------------------------------------
    // Scenario B: Autoscaling Spike (350+ to 1,200 RPS Ramp)
    // -------------------------------------------------------------------------
    scenario_b_autoscaling_spike: {
      executor: 'ramping-arrival-rate',
      startRate: 50,
      timeUnit: '1s',
      preAllocatedVUs: 100,
      maxVUs: 600,
      stages: [
        { target: 350, duration: '10s' },   // Ramp to 350 RPS (Autoscaling trigger threshold)
        { target: 1200, duration: '15s' },  // Peak flash surge to 1,200 RPS
        { target: 50, duration: '5s' },     // Cooldown down to 50 RPS
      ],
      startTime: '12s', // Executes right after Scenario A finishes
      exec: 'catalogBrowse',
    },
  },

  thresholds: {
    // Scenario A: Mathematical Zero Double-Booking Assertions
    'successful_seat_holds': ['count==1'],     // Exactly 1 winner!
    'conflict_seat_holds': ['count==49'],      // Exactly 49 HTTP 409 rejections!
    'failed_unexpected_holds': ['count==0'],   // Zero internal server errors (500)

    // Scenario B: Low-Latency High-Throughput SLA Assertions
    'http_req_duration{scenario:scenario_b_autoscaling_spike}': ['p(95)<150'], // p95 < 150ms
    'http_req_failed{scenario:scenario_b_autoscaling_spike}': ['rate<0.01'],    // < 1% errors
  },
};

// =============================================================================
// Scenario A Function: Single-Seat Lock Race Condition
// =============================================================================
export function raceConditionHold() {
  const vuId = __VU;
  const uniqueUserId = `k6-virtual-user-${vuId}-${Date.now()}`;
  const url = `${BASE_URL}/api/v1/seats/${TARGET_SEAT_ID}/hold`;

  const payload = JSON.stringify({
    userId: uniqueUserId,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'X-User-Id': uniqueUserId,
      'Idempotency-Key': `k6-idemp-${vuId}-${TARGET_SEAT_ID}`,
    },
  };

  const res = http.post(url, payload, params);

  if (res.status === 200 || res.status === 201) {
    successfulHolds.add(1);
    check(res, {
      'Hold acquired (Winner)': (r) => r.status === 200 || r.status === 201,
      'Hold token returned': (r) => r.json('heldBy') !== undefined || r.json('status') === 'HELD',
    });
  } else if (res.status === 409) {
    conflictHolds.add(1);
    check(res, {
      'Conflict returned (409 Rejection)': (r) => r.status === 409,
      'Conflict error message': (r) => r.body.includes('currently being reserved') || r.body.includes('SEAT_ALREADY_HELD'),
    });
  } else {
    unexpectedFailures.add(1);
    check(res, {
      'Unexpected status code': (r) => false,
    });
  }
}

// =============================================================================
// Scenario B Function: High-Throughput Catalog Browsing (350+ to 1,200 RPS)
// =============================================================================
export function catalogBrowse() {
  const url = `${BASE_URL}/api/v1/seats`;
  const res = http.get(url, {
    headers: {
      'Accept': 'application/json',
    },
  });

  catalogDuration.add(res.timings.duration);
  const success = check(res, {
    'Status is 200 OK': (r) => r.status === 200,
    'Returns seat catalog array': (r) => Array.isArray(r.json()),
  });

  catalogErrorRate.add(!success);
}
