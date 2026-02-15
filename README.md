# Monitoring & Alerting Stack

Production-ready observability stack with NestJS, Prometheus, Grafana, and ELK.

## Quick Start

```bash
# Build and start all services
docker compose up -d --build

# Check status
docker compose ps
```

## Services

| Service | URL | Credentials |
|---------|-----|-------------|
| Application | http://localhost:3000 | - |
| Prometheus | http://localhost:9090 | - |
| Grafana | http://localhost:3001 | admin/admin |
| Kibana | http://localhost:5601 | - |
| Alertmanager | http://localhost:9093 | - |

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/users` - Sample users
- `POST /api/orders` - Create order (body: `{"item": "product-1"}`)
- `GET /api/slow` - Slow endpoint (5s)
- `GET /api/error` - Trigger error
- `GET /api/cpu-intensive` - CPU load
- `GET /metrics` - Prometheus metrics

## Load Testing

```bash
chmod +x scripts/load-test.sh
./scripts/load-test.sh
```

## Prerequisites

- Node.js 18+
- Docker & Docker Compose
- For Elasticsearch on Linux: `sudo sysctl -w vm.max_map_count=262144`
