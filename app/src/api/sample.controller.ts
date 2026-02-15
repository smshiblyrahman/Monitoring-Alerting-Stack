import {
  Controller,
  Get,
  Post,
  Body,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { MetricsService } from '../metrics/metrics.service';
import logger from '../logger/winston.logger';

@Controller('api')
export class SampleController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get('health')
  healthCheck() {
    logger.info('Health check endpoint called');
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Get('users')
  async getUsers() {
    logger.info('Fetching users list');

    await this.simulateDelay(Math.random() * 1000);

    return [
      { id: 1, name: 'John Doe' },
      { id: 2, name: 'Jane Smith' },
    ];
  }

  @Post('orders')
  async createOrder(@Body() orderData: Record<string, unknown>) {
    const timer = this.metricsService.paymentDuration.startTimer();

    try {
      logger.info('Creating new order', { orderData });

      await this.simulateDelay(Math.random() * 2000);

      if (Math.random() < 0.1) {
        throw new Error('Payment processing failed');
      }

      this.metricsService.orderCounter.inc({ status: 'success' });
      timer();

      logger.info('Order created successfully', { orderId: Date.now() });
      return { success: true, orderId: Date.now() };
    } catch (error) {
      this.metricsService.orderCounter.inc({ status: 'failed' });
      timer();

      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Order creation failed', { error: message });
      throw new HttpException(
        'Order processing failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('slow')
  async slowEndpoint() {
    logger.warn('Slow endpoint called - this will take time');
    await this.simulateDelay(5000);
    return { message: 'This took 5 seconds' };
  }

  @Get('error')
  async errorEndpoint() {
    logger.error('Error endpoint called - throwing error');
    throw new HttpException(
      'Intentional error for testing',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  @Get('cpu-intensive')
  async cpuIntensive() {
    logger.info('CPU intensive operation started');

    let result = 0;
    for (let i = 0; i < 10_000_000; i++) {
      result += Math.sqrt(i);
    }

    logger.info('CPU intensive operation completed');
    return { result, message: 'CPU intensive task completed' };
  }

  private simulateDelay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
