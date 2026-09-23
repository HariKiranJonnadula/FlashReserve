import { Injectable } from '@nestjs/common';
import * as client from 'prom-client';

@Injectable()
export class MetricsService {
  public readonly register: client.Registry;

  public readonly reservationAttempts: client.Counter<string>;
  public readonly reservationSuccess: client.Counter<string>;
  public readonly reservationConflicts: client.Counter<string>;
  public readonly reservationExpired: client.Counter<string>;
  public readonly bookingsConfirmed: client.Counter<string>;
  public readonly paymentFailures: client.Counter<string>;
  public readonly rateLimitRejections: client.Counter<string>;
  public readonly requestDuration: client.Histogram<string>;
  public readonly httpRequestsTotal: client.Counter<string>;

  constructor() {
    this.register = new client.Registry();
    client.collectDefaultMetrics({ register: this.register, prefix: 'flashreserve_' });

    this.httpRequestsTotal = new client.Counter({
      name: 'http_requests_total',
      help: 'Total HTTP requests count for Prometheus and KEDA autoscaling triggers',
      labelNames: ['method', 'path', 'status'],
      registers: [this.register],
    });

    this.reservationAttempts = new client.Counter({
      name: 'flashreserve_reservation_attempts_total',
      help: 'Total count of seat hold attempts',
      labelNames: ['eventId', 'section'],
      registers: [this.register],
    });

    this.reservationSuccess = new client.Counter({
      name: 'flashreserve_reservation_success_total',
      help: 'Total count of successful seat holds',
      labelNames: ['eventId', 'section'],
      registers: [this.register],
    });

    this.reservationConflicts = new client.Counter({
      name: 'flashreserve_reservation_conflict_total',
      help: 'Total count of seat hold conflicts (409)',
      labelNames: ['eventId'],
      registers: [this.register],
    });

    this.reservationExpired = new client.Counter({
      name: 'flashreserve_reservation_expired_total',
      help: 'Total count of seat reservations expired by worker',
      labelNames: ['eventId'],
      registers: [this.register],
    });

    this.bookingsConfirmed = new client.Counter({
      name: 'flashreserve_booking_confirmed_total',
      help: 'Total count of confirmed ticket bookings',
      labelNames: ['eventId'],
      registers: [this.register],
    });

    this.paymentFailures = new client.Counter({
      name: 'flashreserve_payment_failure_total',
      help: 'Total count of simulated payment failures',
      labelNames: ['reason'],
      registers: [this.register],
    });

    this.rateLimitRejections = new client.Counter({
      name: 'flashreserve_rate_limit_rejections_total',
      help: 'Total count of rate limit 429 rejections',
      labelNames: ['endpoint'],
      registers: [this.register],
    });

    this.requestDuration = new client.Histogram({
      name: 'flashreserve_api_request_duration_seconds',
      help: 'API Request duration histogram in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
      registers: [this.register],
    });
  }

  async getMetrics(): Promise<string> {
    return this.register.metrics();
  }
}
