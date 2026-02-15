import { MetricsService } from '../metrics/metrics.service';
export declare class SampleController {
    private readonly metricsService;
    constructor(metricsService: MetricsService);
    healthCheck(): {
        status: string;
        timestamp: string;
    };
    getUsers(): Promise<{
        id: number;
        name: string;
    }[]>;
    createOrder(orderData: Record<string, unknown>): Promise<{
        success: boolean;
        orderId: number;
    }>;
    slowEndpoint(): Promise<{
        message: string;
    }>;
    errorEndpoint(): Promise<void>;
    cpuIntensive(): Promise<{
        result: number;
        message: string;
    }>;
    private simulateDelay;
}
