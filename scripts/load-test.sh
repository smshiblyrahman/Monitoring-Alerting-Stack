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
