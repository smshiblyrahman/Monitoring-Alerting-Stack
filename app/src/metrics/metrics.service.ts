import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Gauge, register } from 'prom-client';

@Injectable()
export class MetricsService {
  public httpRequestCounter: Counter<string>;
  public httpRequestDuration: Histogram<string>;
  public activeConnections: Gauge<string>;
  public errorCounter: Counter<string>;
  public orderCounter: Counter<string>;
  public paymentDuration: Histogram<string>;

  constructor() {
    this.initializeMetrics();
  }

  private initializeMetrics() {
    this.httpRequestCounter = new Counter({
      name: 'nestjs_app_http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
    });

    this.httpRequestDuration = new Histogram({
      name: 'nestjs_app_http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.1, 0.5, 1, 2, 5, 10],
    });

    this.activeConnections = new Gauge({
      name: 'nestjs_app_active_connections',
      help: 'Number of active connections',
    });

    this.errorCounter = new Counter({
      name: 'nestjs_app_errors_total',
      help: 'Total number of errors',
      labelNames: ['type', 'endpoint'],
    });

    this.orderCounter = new Counter({
      name: 'nestjs_app_orders_total',
      help: 'Total number of orders processed',
      labelNames: ['status'],
    });

    this.paymentDuration = new Histogram({
      name: 'nestjs_app_payment_duration_seconds',
      help: 'Duration of payment processing',
      buckets: [0.5, 1, 2, 5, 10, 30],
    });
  }

  getMetrics(): Promise<string> {
    return register.metrics();
  }

  incrementHttpRequest(method: string, route: string, statusCode: number) {
    this.httpRequestCounter.inc({
      method,
      route: route || '/',
      status_code: String(statusCode),
    });
  }

  observeHttpDuration(
    method: string,
    route: string,
    statusCode: number,
    duration: number,
  ) {
    this.httpRequestDuration.observe(
      { method, route: route || '/', status_code: String(statusCode) },
      duration,
    );
  }

  incrementError(type: string, endpoint: string) {
    this.errorCounter.inc({ type, endpoint: endpoint || '/' });
  }

  setActiveConnections(count: number) {
    this.activeConnections.set(count);
  }
}
