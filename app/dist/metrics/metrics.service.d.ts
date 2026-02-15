import { Counter, Histogram, Gauge } from 'prom-client';
export declare class MetricsService {
    httpRequestCounter: Counter<string>;
    httpRequestDuration: Histogram<string>;
    activeConnections: Gauge<string>;
    errorCounter: Counter<string>;
    orderCounter: Counter<string>;
    paymentDuration: Histogram<string>;
    constructor();
    private initializeMetrics;
    getMetrics(): Promise<string>;
    incrementHttpRequest(method: string, route: string, statusCode: number): void;
    observeHttpDuration(method: string, route: string, statusCode: number, duration: number): void;
    incrementError(type: string, endpoint: string): void;
    setActiveConnections(count: number): void;
}
