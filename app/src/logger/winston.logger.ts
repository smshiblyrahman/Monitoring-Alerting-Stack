import * as winston from 'winston';
import { ElasticsearchTransport } from 'winston-elasticsearch';

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple(),
    ),
  }),
];

if (process.env.ELASTICSEARCH_URL) {
  const esTransport = new ElasticsearchTransport({
    level: 'info',
    clientOpts: {
      node: process.env.ELASTICSEARCH_URL,
      maxRetries: 5,
      requestTimeout: 10000,
    },
    index: 'app-logs',
  });

  esTransport.on('error', (err) => {
    console.error('Elasticsearch transport error:', err.message);
  });

  transports.push(esTransport);
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  defaultMeta: {
    service: 'nestjs-app',
    environment: process.env.NODE_ENV || 'development',
  },
  transports,
});

export default logger;
