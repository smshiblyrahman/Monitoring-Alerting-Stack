# Complete Monitoring & Alerting Stack Implementation Guide

> Build a production-ready observability stack with Node.js/NestJS, Prometheus, Grafana, and ELK

## 📋 Table of Contents

1. [Tech Stack Overview](#tech-stack-overview)
2. [Prerequisites](#prerequisites)
3. [Project Architecture](#project-architecture)
4. [Step 1: NestJS Application Setup](#step-1-nestjs-application-setup)
5. [Step 2: Prometheus Integration](#step-2-prometheus-integration)
6. [Step 3: Grafana Setup](#step-3-grafana-setup)
7. [Step 4: ELK Stack Integration](#step-4-elk-stack-integration)
8. [Step 5: Alert Rules Configuration](#step-5-alert-rules-configuration)
9. [Step 6: Docker Compose Setup](#step-6-docker-compose-setup)
10. [Testing & Verification](#testing--verification)
11. [Portfolio Screenshots](#portfolio-screenshots)
12. [Troubleshooting](#troubleshooting)

---

## Tech Stack Overview

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Application** | NestJS + Node.js | Backend API with built-in observability |
| **Metrics** | prom-client | Expose metrics in Prometheus format |
| **Metrics Storage** | Prometheus | Scrape and store time-series metrics |
| **Visualization** | Grafana | Create dashboards and alerts |
| **Log Collection** | Logstash | Aggregate and parse logs |
| **Log Storage** | Elasticsearch | Store and index logs |
| **Log Visualization** | Kibana | Explore and visualize logs |
| **Containerization** | Docker & Docker Compose | Orchestrate all services |

---

## Prerequisites

### Required Software

```bash
# Check versions
node --version    # v18+ recommended
npm --version     # v9+ recommended
docker --version  # v24+ recommended
docker-compose --version  # v2.20+
```

### Install Cursor IDE

Download from [cursor.sh](https://cursor.sh) or use VS Code as alternative.

---

## Project Architecture

```
monitoring-stack/
├── app/                          # NestJS application
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── metrics/
│   │   │   ├── metrics.module.ts
│   │   │   ├── metrics.service.ts
│   │   │   └── metrics.controller.ts
│   │   ├── logger/
│   │   │   └── winston.logger.ts
│   │   └── api/
│   │       └── sample.controller.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
├── prometheus/
│   ├── prometheus.yml
│   └── alerts.yml
├── grafana/
│   ├── dashboards/
│   │   └── app-dashboard.json
│   └── provisioning/
│       ├── datasources/
│       │   └── prometheus.yml
│       └── dashboards/
│           └── dashboard.yml
├── logstash/
│   ├── logstash.conf
│   └── pipeline/
│       └── logstash.conf
├── elasticsearch/
│   └── elasticsearch.yml
├── docker-compose.yml
└── README.md
```

---

## Step 1: NestJS Application Setup

### 1.1 Initialize Project

Open Cursor IDE and create a new terminal:

```bash
# Create project directory
mkdir monitoring-stack && cd monitoring-stack

# Create NestJS app
npx @nestjs/cli new app
cd app

# Install dependencies
npm install @willsoto/nestjs-prometheus prom-client
npm install winston winston-elasticsearch
npm install @nestjs/axios axios
```

### 1.2 Create Metrics Module

**File: `src/metrics/metrics.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';

@Module({
  imports: [
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: {
        enabled: true,
        config: {
          prefix: 'nestjs_app_',
        },
      },
    }),
  ],
  controllers: [MetricsController],
  providers: [MetricsService],
  exports: [MetricsService],
})
export class MetricsModule {}
```

**File: `src/metrics/metrics.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Gauge, register } from 'prom-client';

@Injectable()
export class MetricsService {
  // HTTP request counter
  public httpRequestCounter: Counter<string>;
  
  // HTTP request duration histogram
  public httpRequestDuration: Histogram<string>;
  
  // Active connections gauge
  public activeConnections: Gauge<string>;
  
  // Error counter
  public errorCounter: Counter<string>;
  
  // Custom business metrics
  public orderCounter: Counter<string>;
  public paymentDuration: Histogram<string>;

  constructor() {
    this.initializeMetrics();
  }

  private initializeMetrics() {
    // HTTP Metrics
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

    // Business Metrics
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
    this.httpRequestCounter.inc({ method, route, status_code: statusCode });
  }

  observeHttpDuration(method: string, route: string, statusCode: number, duration: number) {
    this.httpRequestDuration.observe({ method, route, status_code: statusCode }, duration);
  }

  incrementError(type: string, endpoint: string) {
    this.errorCounter.inc({ type, endpoint });
  }

  setActiveConnections(count: number) {
    this.activeConnections.set(count);
  }
}
```

**File: `src/metrics/metrics.controller.ts`**

```typescript
import { Controller, Get } from '@nestjs/common';
import { MetricsService } from './metrics.service';

@Controller()
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get('metrics')
  async getMetrics(): Promise<string> {
    return this.metricsService.getMetrics();
  }
}
```

### 1.3 Create Metrics Interceptor

**File: `src/metrics/metrics.interceptor.ts`**

```typescript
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

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, route } = request;
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse();
          const duration = (Date.now() - startTime) / 1000;
          
          this.metricsService.incrementHttpRequest(
            method,
            route?.path || request.url,
            response.statusCode,
          );
          
          this.metricsService.observeHttpDuration(
            method,
            route?.path || request.url,
            response.statusCode,
            duration,
          );
        },
        error: (error) => {
          const duration = (Date.now() - startTime) / 1000;
          const statusCode = error.status || 500;
          
          this.metricsService.incrementHttpRequest(
            method,
            route?.path || request.url,
            statusCode,
          );
          
          this.metricsService.observeHttpDuration(
            method,
            route?.path || request.url,
            statusCode,
            duration,
          );
          
          this.metricsService.incrementError(
            error.name || 'UnknownError',
            route?.path || request.url,
          );
        },
      }),
    );
  }
}
```

### 1.4 Create Winston Logger

**File: `src/logger/winston.logger.ts`**

```typescript
import * as winston from 'winston';
import { ElasticsearchTransport } from 'winston-elasticsearch';

const esTransportOpts = {
  level: 'info',
  clientOpts: {
    node: process.env.ELASTICSEARCH_URL || 'http://elasticsearch:9200',
    maxRetries: 5,
    requestTimeout: 10000,
  },
  index: 'app-logs',
};

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  defaultMeta: {
    service: 'nestjs-app',
    environment: process.env.NODE_ENV || 'development',
  },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
      ),
    }),
    new ElasticsearchTransport(esTransportOpts),
  ],
});

export default logger;
```

### 1.5 Create Sample API Endpoints

**File: `src/api/sample.controller.ts`**

```typescript
import { Controller, Get, Post, Body, HttpException, HttpStatus } from '@nestjs/common';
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
    
    // Simulate processing time
    await this.simulateDelay(Math.random() * 1000);
    
    return [
      { id: 1, name: 'John Doe' },
      { id: 2, name: 'Jane Smith' },
    ];
  }

  @Post('orders')
  async createOrder(@Body() orderData: any) {
    const timer = this.metricsService.paymentDuration.startTimer();
    
    try {
      logger.info('Creating new order', { orderData });
      
      // Simulate order processing
      await this.simulateDelay(Math.random() * 2000);
      
      // Random failure for testing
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
      
      logger.error('Order creation failed', { error: error.message });
      throw new HttpException('Order processing failed', HttpStatus.INTERNAL_SERVER_ERROR);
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
    throw new HttpException('Intentional error for testing', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('cpu-intensive')
  async cpuIntensive() {
    logger.info('CPU intensive operation started');
    
    // Simulate CPU load
    let result = 0;
    for (let i = 0; i < 10000000; i++) {
      result += Math.sqrt(i);
    }
    
    logger.info('CPU intensive operation completed');
    return { result, message: 'CPU intensive task completed' };
  }

  private simulateDelay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### 1.6 Update App Module

**File: `src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MetricsModule } from './metrics/metrics.module';
import { MetricsInterceptor } from './metrics/metrics.interceptor';
import { SampleController } from './api/sample.controller';

@Module({
  imports: [MetricsModule],
  controllers: [SampleController],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
  ],
})
export class AppModule {}
```

### 1.7 Update Main File

**File: `src/main.ts`**

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import logger from './logger/winston.logger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  app.enableCors();
  
  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  logger.info(`Application started on port ${port}`);
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📊 Metrics available at: http://localhost:${port}/metrics`);
}

bootstrap();
```

### 1.8 Create Dockerfile

**File: `app/Dockerfile`**

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["node", "dist/main"]
```

### 1.9 Update Package.json

**File: `app/package.json`** (add these scripts)

```json
{
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main"
  }
}
```

---

## Step 2: Prometheus Integration

### 2.1 Create Prometheus Configuration

**File: `prometheus/prometheus.yml`**

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s
  external_labels:
    cluster: 'monitoring-stack'
    environment: 'development'

# Alertmanager configuration
alerting:
  alertmanagers:
    - static_configs:
        - targets:
            - alertmanager:9093

# Load rules
rule_files:
  - '/etc/prometheus/alerts.yml'

# Scrape configurations
scrape_configs:
  # Prometheus itself
  - job_name: 'prometheus'
    static_configs:
      - targets: ['localhost:9090']

  # NestJS Application
  - job_name: 'nestjs-app'
    metrics_path: '/metrics'
    scrape_interval: 10s
    static_configs:
      - targets: ['app:3000']
        labels:
          service: 'nestjs-backend'
          team: 'platform'

  # Node Exporter (system metrics)
  - job_name: 'node-exporter'
    static_configs:
      - targets: ['node-exporter:9100']

  # cAdvisor (container metrics)
  - job_name: 'cadvisor'
    static_configs:
      - targets: ['cadvisor:8080']
```

### 2.2 Create Alert Rules

**File: `prometheus/alerts.yml`**

```yaml
groups:
  - name: application_alerts
    interval: 30s
    rules:
      # High Error Rate
      - alert: HighErrorRate
        expr: |
          rate(nestjs_app_errors_total[5m]) > 0.05
        for: 2m
        labels:
          severity: critical
          team: platform
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value | humanize }} errors/sec for {{ $labels.endpoint }}"

      # HTTP 5xx Errors
      - alert: High5xxRate
        expr: |
          sum(rate(nestjs_app_http_requests_total{status_code=~"5.."}[5m])) 
          / 
          sum(rate(nestjs_app_http_requests_total[5m])) 
          > 0.05
        for: 2m
        labels:
          severity: critical
          team: platform
        annotations:
          summary: "High 5xx error rate"
          description: "5xx error rate is {{ $value | humanizePercentage }} of total requests"

      # High Latency (P95)
      - alert: HighLatency
        expr: |
          histogram_quantile(0.95, 
            rate(nestjs_app_http_request_duration_seconds_bucket[5m])
          ) > 2
        for: 5m
        labels:
          severity: warning
          team: platform
        annotations:
          summary: "High request latency detected"
          description: "P95 latency is {{ $value | humanize }}s for {{ $labels.route }}"

      # Very High Latency (P99)
      - alert: VeryHighLatency
        expr: |
          histogram_quantile(0.99, 
            rate(nestjs_app_http_request_duration_seconds_bucket[5m])
          ) > 5
        for: 3m
        labels:
          severity: critical
          team: platform
        annotations:
          summary: "Very high request latency detected"
          description: "P99 latency is {{ $value | humanize }}s for {{ $labels.route }}"

  - name: system_alerts
    interval: 30s
    rules:
      # High CPU Usage
      - alert: HighCPUUsage
        expr: |
          100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 80
        for: 5m
        labels:
          severity: warning
          team: infrastructure
        annotations:
          summary: "High CPU usage detected"
          description: "CPU usage is {{ $value | humanize }}% on {{ $labels.instance }}"

      # Critical CPU Usage
      - alert: CriticalCPUUsage
        expr: |
          100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 95
        for: 2m
        labels:
          severity: critical
          team: infrastructure
        annotations:
          summary: "Critical CPU usage detected"
          description: "CPU usage is {{ $value | humanize }}% on {{ $labels.instance }}"

      # High Memory Usage
      - alert: HighMemoryUsage
        expr: |
          (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100 > 80
        for: 5m
        labels:
          severity: warning
          team: infrastructure
        annotations:
          summary: "High memory usage detected"
          description: "Memory usage is {{ $value | humanize }}% on {{ $labels.instance }}"

      # Low Disk Space
      - alert: LowDiskSpace
        expr: |
          (node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"}) * 100 < 20
        for: 5m
        labels:
          severity: warning
          team: infrastructure
        annotations:
          summary: "Low disk space"
          description: "Only {{ $value | humanize }}% disk space remaining on {{ $labels.instance }}"

  - name: availability_alerts
    interval: 30s
    rules:
      # Service Down
      - alert: ServiceDown
        expr: up{job="nestjs-app"} == 0
        for: 1m
        labels:
          severity: critical
          team: platform
        annotations:
          summary: "Service is down"
          description: "{{ $labels.job }} has been down for more than 1 minute"

      # High Request Rate
      - alert: HighRequestRate
        expr: |
          sum(rate(nestjs_app_http_requests_total[5m])) > 1000
        for: 5m
        labels:
          severity: info
          team: platform
        annotations:
          summary: "High request rate detected"
          description: "Request rate is {{ $value | humanize }} requests/sec"
```

---

## Step 3: Grafana Setup

### 3.1 Create Datasource Provisioning

**File: `grafana/provisioning/datasources/prometheus.yml`**

```yaml
apiVersion: 1

datasources:
  - name: Prometheus
    type: prometheus
    access: proxy
    url: http://prometheus:9090
    isDefault: true
    editable: true
    jsonData:
      timeInterval: "15s"
      queryTimeout: "60s"

  - name: Elasticsearch
    type: elasticsearch
    access: proxy
    url: http://elasticsearch:9200
    database: "app-logs-*"
    jsonData:
      interval: Daily
      timeField: "@timestamp"
      esVersion: "8.0.0"
      logMessageField: message
      logLevelField: level
```

### 3.2 Create Dashboard Provisioning

**File: `grafana/provisioning/dashboards/dashboard.yml`**

```yaml
apiVersion: 1

providers:
  - name: 'Default'
    orgId: 1
    folder: ''
    type: file
    disableDeletion: false
    updateIntervalSeconds: 10
    allowUiUpdates: true
    options:
      path: /etc/grafana/provisioning/dashboards
```

### 3.3 Create Application Dashboard

**File: `grafana/dashboards/app-dashboard.json`**

```json
{
  "annotations": {
    "list": [
      {
        "builtIn": 1,
        "datasource": "-- Grafana --",
        "enable": true,
        "hide": true,
        "iconColor": "rgba(0, 211, 255, 1)",
        "name": "Annotations & Alerts",
        "type": "dashboard"
      }
    ]
  },
  "editable": true,
  "gnetId": null,
  "graphTooltip": 0,
  "id": null,
  "links": [],
  "panels": [
    {
      "datasource": "Prometheus",
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "drawStyle": "line",
            "fillOpacity": 10,
            "gradientMode": "none",
            "hideFrom": {
              "tooltip": false,
              "viz": false,
              "legend": false
            },
            "lineInterpolation": "linear",
            "lineWidth": 1,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "never",
            "spanNulls": true
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green",
                "value": null
              },
              {
                "color": "red",
                "value": 80
              }
            ]
          },
          "unit": "reqps"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 8,
        "w": 12,
        "x": 0,
        "y": 0
      },
      "id": 1,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "list",
          "placement": "bottom"
        },
        "tooltip": {
          "mode": "single"
        }
      },
      "targets": [
        {
          "expr": "sum(rate(nestjs_app_http_requests_total[5m])) by (status_code)",
          "refId": "A"
        }
      ],
      "title": "Request Rate by Status Code",
      "type": "timeseries"
    },
    {
      "datasource": "Prometheus",
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green",
                "value": null
              },
              {
                "color": "yellow",
                "value": 1
              },
              {
                "color": "red",
                "value": 2
              }
            ]
          },
          "unit": "s"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 8,
        "w": 12,
        "x": 12,
        "y": 0
      },
      "id": 2,
      "options": {
        "orientation": "auto",
        "reduceOptions": {
          "values": false,
          "calcs": [
            "lastNotNull"
          ],
          "fields": ""
        },
        "showThresholdLabels": false,
        "showThresholdMarkers": true,
        "text": {}
      },
      "targets": [
        {
          "expr": "histogram_quantile(0.95, sum(rate(nestjs_app_http_request_duration_seconds_bucket[5m])) by (le))",
          "refId": "A"
        }
      ],
      "title": "P95 Latency",
      "type": "gauge"
    },
    {
      "datasource": "Prometheus",
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "drawStyle": "line",
            "fillOpacity": 10,
            "gradientMode": "none",
            "hideFrom": {
              "tooltip": false,
              "viz": false,
              "legend": false
            },
            "lineInterpolation": "linear",
            "lineWidth": 1,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "never",
            "spanNulls": true
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green",
                "value": null
              }
            ]
          },
          "unit": "percentunit"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 8,
        "w": 12,
        "x": 0,
        "y": 8
      },
      "id": 3,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "list",
          "placement": "bottom"
        },
        "tooltip": {
          "mode": "single"
        }
      },
      "targets": [
        {
          "expr": "sum(rate(nestjs_app_http_requests_total{status_code=~\"5..\"}[5m])) / sum(rate(nestjs_app_http_requests_total[5m]))",
          "refId": "A",
          "legendFormat": "5xx Error Rate"
        }
      ],
      "title": "Error Rate",
      "type": "timeseries"
    },
    {
      "datasource": "Prometheus",
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green",
                "value": null
              },
              {
                "color": "yellow",
                "value": 70
              },
              {
                "color": "red",
                "value": 85
              }
            ]
          },
          "unit": "percent"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 8,
        "w": 12,
        "x": 12,
        "y": 8
      },
      "id": 4,
      "options": {
        "orientation": "auto",
        "reduceOptions": {
          "values": false,
          "calcs": [
            "lastNotNull"
          ],
          "fields": ""
        },
        "showThresholdLabels": false,
        "showThresholdMarkers": true,
        "text": {}
      },
      "targets": [
        {
          "expr": "100 - (avg(rate(node_cpu_seconds_total{mode=\"idle\"}[5m])) * 100)",
          "refId": "A"
        }
      ],
      "title": "CPU Usage",
      "type": "gauge"
    }
  ],
  "schemaVersion": 27,
  "style": "dark",
  "tags": ["nestjs", "monitoring"],
  "templating": {
    "list": []
  },
  "time": {
    "from": "now-6h",
    "to": "now"
  },
  "timepicker": {},
  "timezone": "",
  "title": "NestJS Application Monitoring",
  "uid": "nestjs-app-monitoring",
  "version": 0
}
```

---

## Step 4: ELK Stack Integration

### 4.1 Elasticsearch Configuration

**File: `elasticsearch/elasticsearch.yml`**

```yaml
cluster.name: "monitoring-cluster"
network.host: 0.0.0.0
discovery.type: single-node
xpack.security.enabled: false
xpack.monitoring.collection.enabled: true
```

### 4.2 Logstash Configuration

**File: `logstash/logstash.conf`**

```conf
input {
  beats {
    port => 5044
  }
  
  tcp {
    port => 5000
    codec => json
  }
  
  http {
    port => 8080
  }
}

filter {
  # Parse JSON logs
  if [message] =~ /^\{.*\}$/ {
    json {
      source => "message"
    }
  }
  
  # Add tags based on log level
  if [level] == "error" {
    mutate {
      add_tag => ["error"]
    }
  } else if [level] == "warn" {
    mutate {
      add_tag => ["warning"]
    }
  }
  
  # Extract HTTP status codes
  if [status_code] {
    mutate {
      convert => { "status_code" => "integer" }
    }
  }
  
  # Add geoip if IP exists
  if [ip] {
    geoip {
      source => "ip"
    }
  }
  
  # Parse timestamps
  date {
    match => ["timestamp", "ISO8601"]
    target => "@timestamp"
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "app-logs-%{+YYYY.MM.dd}"
    document_type => "_doc"
  }
  
  # Debug output
  stdout {
    codec => rubydebug
  }
}
```

**File: `logstash/pipeline/logstash.conf`** (same as above)

---

## Step 5: Alert Rules Configuration

### 5.1 Alertmanager Configuration

**File: `alertmanager/alertmanager.yml`**

```yaml
global:
  resolve_timeout: 5m
  smtp_smarthost: 'smtp.gmail.com:587'
  smtp_from: 'alerts@yourcompany.com'
  smtp_auth_username: 'your-email@gmail.com'
  smtp_auth_password: 'your-app-password'

route:
  group_by: ['alertname', 'cluster', 'service']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 12h
  receiver: 'default'
  routes:
    - match:
        severity: critical
      receiver: 'critical-alerts'
      continue: true
    - match:
        severity: warning
      receiver: 'warning-alerts'

receivers:
  - name: 'default'
    webhook_configs:
      - url: 'http://localhost:5001/webhook'

  - name: 'critical-alerts'
    email_configs:
      - to: 'team@yourcompany.com'
        headers:
          Subject: '🚨 CRITICAL: {{ .GroupLabels.alertname }}'
    slack_configs:
      - api_url: 'YOUR_SLACK_WEBHOOK_URL'
        channel: '#alerts-critical'
        title: '🚨 Critical Alert'
        text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'

  - name: 'warning-alerts'
    email_configs:
      - to: 'team@yourcompany.com'
        headers:
          Subject: '⚠️  WARNING: {{ .GroupLabels.alertname }}'

inhibit_rules:
  - source_match:
      severity: 'critical'
    target_match:
      severity: 'warning'
    equal: ['alertname', 'instance']
```

---

## Step 6: Docker Compose Setup

### 6.1 Main Docker Compose File

**File: `docker-compose.yml`**

```yaml
version: '3.8'

services:
  # NestJS Application
  app:
    build: ./app
    container_name: nestjs-app
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - ELASTICSEARCH_URL=http://elasticsearch:9200
    depends_on:
      - elasticsearch
      - logstash
    networks:
      - monitoring-network
    restart: unless-stopped

  # Prometheus
  prometheus:
    image: prom/prometheus:latest
    container_name: prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus/prometheus.yml:/etc/prometheus/prometheus.yml
      - ./prometheus/alerts.yml:/etc/prometheus/alerts.yml
      - prometheus-data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
      - '--web.console.libraries=/usr/share/prometheus/console_libraries'
      - '--web.console.templates=/usr/share/prometheus/consoles'
      - '--web.enable-lifecycle'
    networks:
      - monitoring-network
    restart: unless-stopped

  # Grafana
  grafana:
    image: grafana/grafana:latest
    container_name: grafana
    ports:
      - "3001:3000"
    environment:
      - GF_SECURITY_ADMIN_USER=admin
      - GF_SECURITY_ADMIN_PASSWORD=admin
      - GF_USERS_ALLOW_SIGN_UP=false
    volumes:
      - ./grafana/provisioning:/etc/grafana/provisioning
      - ./grafana/dashboards:/etc/grafana/provisioning/dashboards
      - grafana-data:/var/lib/grafana
    depends_on:
      - prometheus
    networks:
      - monitoring-network
    restart: unless-stopped

  # Elasticsearch
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
    container_name: elasticsearch
    ports:
      - "9200:9200"
      - "9300:9300"
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
      - "ES_JAVA_OPTS=-Xms512m -Xmx512m"
    volumes:
      - elasticsearch-data:/usr/share/elasticsearch/data
      - ./elasticsearch/elasticsearch.yml:/usr/share/elasticsearch/config/elasticsearch.yml
    networks:
      - monitoring-network
    restart: unless-stopped

  # Logstash
  logstash:
    image: docker.elastic.co/logstash/logstash:8.11.0
    container_name: logstash
    ports:
      - "5000:5000/tcp"
      - "5044:5044"
      - "9600:9600"
    environment:
      - "LS_JAVA_OPTS=-Xms256m -Xmx256m"
    volumes:
      - ./logstash/logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    depends_on:
      - elasticsearch
    networks:
      - monitoring-network
    restart: unless-stopped

  # Kibana
  kibana:
    image: docker.elastic.co/kibana/kibana:8.11.0
    container_name: kibana
    ports:
      - "5601:5601"
    environment:
      - ELASTICSEARCH_HOSTS=http://elasticsearch:9200
    depends_on:
      - elasticsearch
    networks:
      - monitoring-network
    restart: unless-stopped

  # Alertmanager
  alertmanager:
    image: prom/alertmanager:latest
    container_name: alertmanager
    ports:
      - "9093:9093"
    volumes:
      - ./alertmanager/alertmanager.yml:/etc/alertmanager/alertmanager.yml
      - alertmanager-data:/alertmanager
    command:
      - '--config.file=/etc/alertmanager/alertmanager.yml'
      - '--storage.path=/alertmanager'
    networks:
      - monitoring-network
    restart: unless-stopped

  # Node Exporter (System Metrics)
  node-exporter:
    image: prom/node-exporter:latest
    container_name: node-exporter
    ports:
      - "9100:9100"
    command:
      - '--path.procfs=/host/proc'
      - '--path.sysfs=/host/sys'
      - '--collector.filesystem.mount-points-exclude=^/(sys|proc|dev|host|etc)($$|/)'
    volumes:
      - /proc:/host/proc:ro
      - /sys:/host/sys:ro
      - /:/rootfs:ro
    networks:
      - monitoring-network
    restart: unless-stopped

  # cAdvisor (Container Metrics)
  cadvisor:
    image: gcr.io/cadvisor/cadvisor:latest
    container_name: cadvisor
    ports:
      - "8080:8080"
    volumes:
      - /:/rootfs:ro
      - /var/run:/var/run:ro
      - /sys:/sys:ro
      - /var/lib/docker/:/var/lib/docker:ro
      - /dev/disk/:/dev/disk:ro
    privileged: true
    devices:
      - /dev/kmsg
    networks:
      - monitoring-network
    restart: unless-stopped

networks:
  monitoring-network:
    driver: bridge

volumes:
  prometheus-data:
  grafana-data:
  elasticsearch-data:
  alertmanager-data:
```

---

## Step 7: Implementation in Cursor IDE

### 7.1 Create Project Structure

```bash
# In Cursor terminal
cd ~/projects
mkdir monitoring-stack
cd monitoring-stack

# Create directory structure
mkdir -p app/src/{metrics,logger,api}
mkdir -p prometheus
mkdir -p grafana/{provisioning/{datasources,dashboards},dashboards}
mkdir -p logstash/pipeline
mkdir -p elasticsearch
mkdir -p alertmanager

# Initialize NestJS app
cd app
npm init -y
npm install @nestjs/core @nestjs/common @nestjs/platform-express
npm install @willsoto/nestjs-prometheus prom-client
npm install winston winston-elasticsearch
npm install --save-dev @nestjs/cli typescript
```

### 7.2 Copy Configuration Files

Use Cursor's file creation feature to create all the configuration files listed above.

### 7.3 Build and Run

```bash
# Return to root directory
cd ..

# Build the application
cd app && npm run build && cd ..

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f app
```

---

## Testing & Verification

### 1. Check Services Status

```bash
# Check all containers are running
docker-compose ps

# Expected output:
# nestjs-app       running   0.0.0.0:3000->3000/tcp
# prometheus       running   0.0.0.0:9090->9090/tcp
# grafana          running   0.0.0.0:3001->3000/tcp
# elasticsearch    running   0.0.0.0:9200->9200/tcp
# kibana           running   0.0.0.0:5601->5601/tcp
# logstash         running   0.0.0.0:5000->5000/tcp
```

### 2. Test Application Endpoints

```bash
# Health check
curl http://localhost:3000/api/health

# Metrics endpoint
curl http://localhost:3000/metrics

# Generate some traffic
for i in {1..100}; do
  curl http://localhost:3000/api/users
  curl -X POST http://localhost:3000/api/orders -H "Content-Type: application/json" -d '{"item":"test"}'
done

# Trigger errors
for i in {1..10}; do
  curl http://localhost:3000/api/error
done

# Test slow endpoint
curl http://localhost:3000/api/slow
```

### 3. Access Dashboards

| Service | URL | Credentials |
|---------|-----|-------------|
| **Application** | http://localhost:3000 | - |
| **Prometheus** | http://localhost:9090 | - |
| **Grafana** | http://localhost:3001 | admin/admin |
| **Kibana** | http://localhost:5601 | - |
| **Alertmanager** | http://localhost:9093 | - |

### 4. Verify Prometheus Metrics

1. Go to http://localhost:9090
2. Click "Status" → "Targets"
3. Verify all targets are "UP"
4. Try queries:
   ```promql
   # Request rate
   rate(nestjs_app_http_requests_total[5m])
   
   # P95 latency
   histogram_quantile(0.95, rate(nestjs_app_http_request_duration_seconds_bucket[5m]))
   
   # Error rate
   rate(nestjs_app_errors_total[5m])
   ```

### 5. Configure Grafana Dashboard

1. Go to http://localhost:3001
2. Login with admin/admin
3. Navigate to Dashboards
4. Open "NestJS Application Monitoring"
5. You should see:
   - Request rate graphs
   - Latency metrics
   - Error rates
   - CPU usage

### 6. Verify Logs in Kibana

1. Go to http://localhost:5601
2. Navigate to "Discover"
3. Create index pattern: `app-logs-*`
4. Set time field: `@timestamp`
5. View logs and create visualizations

---

## Portfolio Screenshots

### 📸 Essential Screenshots to Capture

#### 1. Grafana Dashboard (Main Attraction)

**Full Dashboard View**
- Show all panels: Request rate, Latency, Error rate, CPU usage
- Include time range selector
- Ensure data is flowing (not empty graphs)
- Use dark theme for professional look

**Individual Panel Close-ups**
- P95/P99 latency gauge
- Request rate by status code
- Error rate trends
- Resource utilization

#### 2. Prometheus Targets Page

- Show all targets in "UP" state
- Highlight scrape intervals
- Display labels

#### 3. Alert Rules

- Show active alerts in Prometheus
- Alertmanager UI with firing alerts
- Alert history

#### 4. Kibana Log Explorer

- Log search with filters
- Log visualization
- Error log aggregation

#### 5. System Architecture Diagram

Create a diagram showing:
```
┌─────────────┐
│   NestJS    │──┐
│ Application │  │
└─────────────┘  │
                 │  Metrics
                 ▼
         ┌──────────────┐
         │  Prometheus  │
         └──────────────┘
                 │
                 │  Query
                 ▼
         ┌──────────────┐      ┌──────────────┐
         │   Grafana    │◄─────│    Alerts    │
         └──────────────┘      │ Alertmanager │
                               └──────────────┘
                 
         ┌──────────────┐
         │   Logstash   │◄──── Logs
         └──────────────┘
                 │
                 ▼
         ┌──────────────┐
         │Elasticsearch │
         └──────────────┘
                 │
                 ▼
         ┌──────────────┐
         │    Kibana    │
         └──────────────┘
```

### 📝 Screenshot Tips

1. **Use High Resolution**: 1920x1080 minimum
2. **Clean Data**: Generate realistic traffic before capturing
3. **Time Range**: Show 6-24 hour range for meaningful trends
4. **Annotations**: Add arrows or highlights to important metrics
5. **Dark Theme**: Use Grafana's dark theme for professional appearance
6. **Mobile View**: Capture responsive dashboard on mobile

### 🎨 Grafana Aesthetics

```bash
# Set custom theme
GF_USERS_DEFAULT_THEME=dark

# Recommended color schemes
# Green: Success/Healthy
# Yellow: Warning
# Red: Critical/Error
# Blue: Info/Normal
```

---

## Load Testing for Screenshots

### Generate Realistic Traffic

**File: `scripts/load-test.sh`**

```bash
#!/bin/bash

echo "Starting load test..."

# Normal traffic
for i in {1..1000}; do
  curl -s http://localhost:3000/api/users > /dev/null &
  sleep 0.1
done

# Some orders
for i in {1..200}; do
  curl -s -X POST http://localhost:3000/api/orders \
    -H "Content-Type: application/json" \
    -d '{"item":"product-'$i'"}' > /dev/null &
  sleep 0.2
done

# Generate some errors (5%)
for i in {1..50}; do
  curl -s http://localhost:3000/api/error > /dev/null &
  sleep 0.5
done

# Slow requests
for i in {1..20}; do
  curl -s http://localhost:3000/api/slow > /dev/null &
  sleep 1
done

# CPU intensive
for i in {1..10}; do
  curl -s http://localhost:3000/api/cpu-intensive > /dev/null &
done

echo "Load test complete!"
```

Run before taking screenshots:
```bash
chmod +x scripts/load-test.sh
./scripts/load-test.sh
```

---

## Advanced Configurations

### Custom Metrics Example

Add to `metrics.service.ts`:

```typescript
// Business-specific metrics
public userRegistrations = new Counter({
  name: 'app_user_registrations_total',
  help: 'Total user registrations',
  labelNames: ['source', 'country'],
});

public cacheHitRate = new Gauge({
  name: 'app_cache_hit_rate',
  help: 'Cache hit rate percentage',
});

public queueSize = new Gauge({
  name: 'app_queue_size',
  help: 'Current queue size',
  labelNames: ['queue_name'],
});
```

### Multi-Environment Setup

```yaml
# docker-compose.prod.yml
services:
  app:
    environment:
      - NODE_ENV=production
      - LOG_LEVEL=error
    deploy:
      replicas: 3
      resources:
        limits:
          cpus: '1'
          memory: 512M
```

---

## Troubleshooting

### Common Issues

#### 1. Elasticsearch Won't Start

```bash
# Increase vm.max_map_count
sudo sysctl -w vm.max_map_count=262144

# Make permanent
echo "vm.max_map_count=262144" | sudo tee -a /etc/sysctl.conf
```

#### 2. Prometheus Not Scraping

```bash
# Check app metrics endpoint
curl http://localhost:3000/metrics

# Check Prometheus targets
# Go to http://localhost:9090/targets
# Verify network connectivity
docker-compose exec prometheus ping app
```

#### 3. No Logs in Elasticsearch

```bash
# Check Logstash logs
docker-compose logs logstash

# Verify Elasticsearch indices
curl http://localhost:9200/_cat/indices

# Test log ingestion
curl -X POST http://localhost:5000 \
  -H "Content-Type: application/json" \
  -d '{"message":"test log","level":"info"}'
```

#### 4. Grafana Can't Connect to Prometheus

```bash
# Verify datasource
docker-compose exec grafana curl http://prometheus:9090/api/v1/status/config

# Check Grafana logs
docker-compose logs grafana
```

### Performance Tuning

```yaml
# Increase retention period
prometheus:
  command:
    - '--storage.tsdb.retention.time=30d'
    - '--storage.tsdb.retention.size=10GB'

# Adjust scrape interval
global:
  scrape_interval: 30s  # Reduce for less load
```

---

## Production Checklist

- [ ] Set strong passwords for Grafana
- [ ] Enable Elasticsearch security (X-Pack)
- [ ] Configure proper retention policies
- [ ] Set up backup for Prometheus data
- [ ] Configure email/Slack for alerts
- [ ] Add authentication to metrics endpoint
- [ ] Set up reverse proxy (Nginx)
- [ ] Configure SSL/TLS certificates
- [ ] Implement log rotation
- [ ] Set resource limits in production
- [ ] Configure persistent volumes
- [ ] Set up monitoring for the monitoring stack
- [ ] Document runbooks for common alerts
- [ ] Test disaster recovery procedures

---

## Next Steps

### Enhancements

1. **Add Distributed Tracing** (Jaeger/Zipkin)
2. **Implement APM** (Application Performance Monitoring)
3. **Add Business Metrics Dashboards**
4. **Set Up Log Aggregation from Multiple Services**
5. **Configure Grafana Alerts**
6. **Add Synthetic Monitoring** (Uptime checks)
7. **Implement SLO/SLA Tracking**
8. **Add Anomaly Detection**

### Learning Resources

- [Prometheus Best Practices](https://prometheus.io/docs/practices/)
- [Grafana Tutorials](https://grafana.com/tutorials/)
- [ELK Stack Guide](https://www.elastic.co/guide/)
- [NestJS Documentation](https://docs.nestjs.com/)

---

## Conclusion

You now have a complete, production-ready monitoring and alerting stack! This setup provides:

✅ Real-time metrics collection and visualization
✅ Centralized log management
✅ Automated alerting for critical issues
✅ Beautiful dashboards for your portfolio
✅ Scalable architecture for growth

**Portfolio Impact**: This project demonstrates expertise in DevOps, observability, and production systems—highly valued skills in the industry.

---

## License

MIT License - Feel free to use this guide for your projects!

## Contributing

Found an issue or have a suggestion? Please open an issue or submit a PR.

---

**Created with ❤️ for developers building better observability**
