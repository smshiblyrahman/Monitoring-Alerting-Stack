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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SampleController = void 0;
const common_1 = require("@nestjs/common");
const metrics_service_1 = require("../metrics/metrics.service");
const winston_logger_1 = __importDefault(require("../logger/winston.logger"));
let SampleController = class SampleController {
    metricsService;
    constructor(metricsService) {
        this.metricsService = metricsService;
    }
    healthCheck() {
        winston_logger_1.default.info('Health check endpoint called');
        return { status: 'ok', timestamp: new Date().toISOString() };
    }
    async getUsers() {
        winston_logger_1.default.info('Fetching users list');
        await this.simulateDelay(Math.random() * 1000);
        return [
            { id: 1, name: 'John Doe' },
            { id: 2, name: 'Jane Smith' },
        ];
    }
    async createOrder(orderData) {
        const timer = this.metricsService.paymentDuration.startTimer();
        try {
            winston_logger_1.default.info('Creating new order', { orderData });
            await this.simulateDelay(Math.random() * 2000);
            if (Math.random() < 0.1) {
                throw new Error('Payment processing failed');
            }
            this.metricsService.orderCounter.inc({ status: 'success' });
            timer();
            winston_logger_1.default.info('Order created successfully', { orderId: Date.now() });
            return { success: true, orderId: Date.now() };
        }
        catch (error) {
            this.metricsService.orderCounter.inc({ status: 'failed' });
            timer();
            const message = error instanceof Error ? error.message : 'Unknown error';
            winston_logger_1.default.error('Order creation failed', { error: message });
            throw new common_1.HttpException('Order processing failed', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async slowEndpoint() {
        winston_logger_1.default.warn('Slow endpoint called - this will take time');
        await this.simulateDelay(5000);
        return { message: 'This took 5 seconds' };
    }
    async errorEndpoint() {
        winston_logger_1.default.error('Error endpoint called - throwing error');
        throw new common_1.HttpException('Intentional error for testing', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
    }
    async cpuIntensive() {
        winston_logger_1.default.info('CPU intensive operation started');
        let result = 0;
        for (let i = 0; i < 10_000_000; i++) {
            result += Math.sqrt(i);
        }
        winston_logger_1.default.info('CPU intensive operation completed');
        return { result, message: 'CPU intensive task completed' };
    }
    simulateDelay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
};
exports.SampleController = SampleController;
__decorate([
    (0, common_1.Get)('health'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SampleController.prototype, "healthCheck", null);
__decorate([
    (0, common_1.Get)('users'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SampleController.prototype, "getUsers", null);
__decorate([
    (0, common_1.Post)('orders'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SampleController.prototype, "createOrder", null);
__decorate([
    (0, common_1.Get)('slow'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SampleController.prototype, "slowEndpoint", null);
__decorate([
    (0, common_1.Get)('error'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SampleController.prototype, "errorEndpoint", null);
__decorate([
    (0, common_1.Get)('cpu-intensive'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SampleController.prototype, "cpuIntensive", null);
exports.SampleController = SampleController = __decorate([
    (0, common_1.Controller)('api'),
    __metadata("design:paramtypes", [metrics_service_1.MetricsService])
], SampleController);
//# sourceMappingURL=sample.controller.js.map