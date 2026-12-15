# SalesDrive → OLX — Backend

A service that imports a product catalog from **SalesDrive CRM** and publishes products as **OLX** listings. It can also edit prices and descriptions in bulk before publishing.

Frontend: [salesdrive-olx-front](https://github.com/danylo-manuliak/salesdrive-olx-front)

## Features

- **Catalog import** from the SalesDrive YML feed (XML parsed with fast-xml-parser) with upsert into MongoDB
- **Product browsing**: paginated list and search
- **OLX integration** through the OLX Group Partner API (OAuth2 client credentials):
  - create a listing from one product or many
  - change prices in bulk by a percentage
  - append text to descriptions in bulk
  - publish selected products
- **Auto-cleanup**: every 6 hours a cron job deactivates OLX listings for products that are no longer available

## Tech stack

NestJS · TypeScript · MongoDB (Mongoose) · axios · fast-xml-parser · OLX Partner API

## API

| Method | Route | Description |
|---|---|---|
| `GET` | `/salesdrive/import` | Import or update products from the SalesDrive feed |
| `GET` | `/salesdrive/page/:pageNum` | Paginated products |
| `GET` | `/salesdrive/search?query=` | Search products |
| `POST` | `/olx/create/:productId` | Create an OLX listing |
| `POST` | `/olx/create-multiple` | Create listings `{ productIds }` |
| `POST` | `/olx/update-prices` | Change prices `{ productIds, percentageChange }` |
| `POST` | `/olx/append-description` | Append text `{ productIds, additionalText }` |
| `POST` | `/olx/publish` | Publish listings `{ productIds }` |

## Getting started

```bash
npm install
# create a .env file with the variables below
npm run start:dev
```

| Variable | Description |
|---|---|
| `SALESDRIVE_PRODUCTS` | SalesDrive YML feed URL |
| `OLX_API_KEY`, `CLIENT_ID`, `CLIENT_SECRET`, `SCOPE` | OLX Partner API credentials |
| `MONGO_LINK` | MongoDB connection string |
| `PORT` | HTTP port (default `8000`) |
