# Price Drop & Restock Alert Platform

A full-stack price tracking web app that lets users monitor products and receive alerts when prices drop below a target price or when out-of-stock products become available again.

## What it does

Users can:

- create an account and log in
- browse seeded products
- add products to a watchlist
- set target prices
- enable restock alerts
- view product price history
- receive in-app and email-style notifications
- view alert and notification history
- configure notification preferences

The backend runs scheduled monitoring jobs that check product sources, record price and stock history, evaluate alert conditions, and process queued email notifications.

## Tech stack

### Backend

- C#
- .NET 10
- ASP.NET Core Web API
- Entity Framework Core
- PostgreSQL
- Redis
- Docker / Docker Compose
- xUnit
- FluentAssertions

### Frontend

- React
- TypeScript
- Tailwind CSS
- React Router

## Core features

- JWT authentication
- protected frontend routes
- product catalog
- watchlist CRUD
- price-drop alerts
- restock alerts
- price history chart
- notification preferences
- notification history
- background monitoring worker
- queued email notification worker
- Dockerized API, worker, PostgreSQL, and Redis
- GitHub Actions backend CI

## Architecture

The project is split into backend layers:

- `PriceTracker.Api` - API controllers and request/response contracts
- `PriceTracker.Application` - application-level logic and contracts
- `PriceTracker.Domain` - core entities and enums
- `PriceTracker.Infrastructure` - EF Core, database, monitoring, notifications, and infrastructure services
- `PriceTracker.Worker` - background workers for product monitoring and email notification processing

## Running locally

### 1. Start backend infrastructure, API, and worker

From the project root:

```bash
docker compose up --build