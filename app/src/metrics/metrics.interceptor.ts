import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const route =
      request.route?.path ?? request.url?.split('?')[0] ?? request.path ?? '/';
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse();
          const duration = (Date.now() - startTime) / 1000;

          this.metricsService.incrementHttpRequest(
            method,
            route,
            response.statusCode,
          );
          this.metricsService.observeHttpDuration(
            method,
            route,
            response.statusCode,
            duration,
          );
        },
        error: (error: { status?: number; name?: string }) => {
          const duration = (Date.now() - startTime) / 1000;
          const statusCode = error.status ?? 500;

          this.metricsService.incrementHttpRequest(method, route, statusCode);
          this.metricsService.observeHttpDuration(
            method,
            route,
            statusCode,
            duration,
          );
          this.metricsService.incrementError(
            error.name ?? 'UnknownError',
            route,
          );
        },
      }),
    );
  }
}
