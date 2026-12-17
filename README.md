# Day 38 (D38): MongoDB Aggregation Framework & Pipelines

This repository contains real-world examples and queries for **Day 38** of the Fullstack curriculum, focusing on **MongoDB Aggregation Pipelines** ($match, $group, $project, $sort, $limit, $skip, $unwind, $lookup).

## Use Case: E-Commerce Sales Analytics Engine
The queries model an e-commerce platform with `users`, `products`, and `orders` collections to generate real-time financial dashboards, customer leaderboards, and category performance reports.

## Files
- `01_d38_aggregation_queries.js`: 10 comprehensive queries ready to run in `mongosh` or MongoDB Compass.
- `02_d38_express_aggregation_api.js`: Complete Express REST API endpoint executing MongoDB pipeline aggregations.

## Running the Examples
1. Make sure MongoDB is running, then install the project dependencies:
   ```bash
   npm install
   ```
2. Run the aggregation examples. The seed script drops and recreates the `users`, `products`, and `orders` collections in `ecommerce_d38`.
   ```bash
   npx mongosh --quiet --file 01_d38_aggregation_queries.js
   ```
   If your MongoDB server requires authentication, set `MONGODB_URI` to your connection URI and pass it to mongosh:
   ```bash
   export MONGODB_URI='mongodb://admin:secretpassword@127.0.0.1:27017/ecommerce_d38?authSource=admin'
   npx mongosh "$MONGODB_URI" --quiet --file 01_d38_aggregation_queries.js
   
   ```
3. Start the Express Analytics API:
   ```bash
   node 02_d38_express_aggregation_api.js
   ```
   The API uses `mongodb://127.0.0.1:27017/ecommerce_d38` by default. If authentication is enabled, set `MONGODB_URI` in the same terminal before starting it.
4. Request the dashboard:
   ```bash
   curl http://localhost:5000/api/v1/analytics/dashboard
   ```
