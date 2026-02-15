"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsService = void 0;
const common_1 = require("@nestjs/common");
const prom_client_1 = require("prom-client");
let MetricsService = class MetricsService {
    httpRequestCounter;
    httpRequestDuration;
    activeConnections;
    errorCounter;
    orderCounter;
    paymentDuration;
    constructor() {
        this.initializeMetrics();
    }
    initializeMetrics() {
        this.httpRequestCounter = new prom_client_1.Counter({
            name: 'nestjs_app_http_requests_total',
            help: 'Total number of HTTP requests',
            labelNames: ['method', 'route', 'status_code'],
        });
        this.httpRequestDuration = new prom_client_1.Histogram({
            name: 'nestjs_app_http_request_duration_seconds',
            help: 'Duration of HTTP requests in seconds',
            labelNames: ['method', 'route', 'status_code'],
            buckets: [0.1, 0.5, 1, 2, 5, 10],
        });
        this.activeConnections = new prom_client_1.Gauge({
            name: 'nestjs_app_active_connections',
            help: 'Number of active connections',
        });
        this.errorCounter = new prom_client_1.Counter({
            name: 'nestjs_app_errors_total',
            help: 'Total number of errors',
            labelNames: ['type', 'endpoint'],
        });
        this.orderCounter = new prom_client_1.Counter({
            name: 'nestjs_app_orders_total',
            help: 'Total number of orders processed',
            labelNames: ['status'],
        });
        this.paymentDuration = new prom_client_1.Histogram({
            name: 'nestjs_app_payment_duration_seconds',
            help: 'Duration of payment processing',
            buckets: [0.5, 1, 2, 5, 10, 30],
        });
    }
    getMetrics() {
        return prom_client_1.register.metrics();
    }
    incrementHttpRequest(method, route, statusCode) {
        this.httpRequestCounter.inc({
            method,
            route: route || '/',
            status_code: String(statusCode),
        });
    }
    observeHttpDuration(method, route, statusCode, duration) {
        this.httpRequestDuration.observe({ method, route: route || '/', status_code: String(statusCode) }, duration);
    }
    incrementError(type, endpoint) {
        this.errorCounter.inc({ type, endpoint: endpoint || '/' });
    }
    setActiveConnections(count) {
        this.activeConnections.set(count);
    }
};
exports.MetricsService = MetricsService;
exports.MetricsService = MetricsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], MetricsService);
//# sourceMappingURL=metrics.service.js.map