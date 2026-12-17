// ==============================================================================
// Day 38 (D38): MongoDB Aggregation Framework & Pipelines
// Real-World Use Case: E-Commerce Analytics & Sales Reporting System
// ==============================================================================

//const mongoose = require('mongoose');

// npx mongosh "mongodb://admin:secretpassword@localhost:27017/ecommerce_d38?authSource=admin" --quiet --file 01_d38_aggregation_queries.js

//mongoose.connect(process.env.MONGODB_URI || 'mongodb://admin:secretpassword@localhost:27017/ecommerce_d38?authSource=admin')


// Switch database
db = db.getSiblingDB("ecom_d38");

// Sample Seed Data Injection
db.users.drop();
db.products.drop();
db.orders.drop();

db.users.insertMany([
  { _id: ObjectId("60d5ecb8b3b3a00015c8a001"), name: "Alice Smith", email: "alice@example.com", status: "active" },
  { _id: ObjectId("60d5ecb8b3b3a00015c8a002"), name: "Bob Jones", email: "bob@example.com", status: "active" },
  { _id: ObjectId("60d5ecb8b3b3a00015c8a003"), name: "Charlie Brown", email: "charlie@example.com", status: "inactive" }
]);

db.products.insertMany([
  { _id: ObjectId("60d5ecb8b3b3a00015c8a010"), title: "Pro Wireless Mouse", category: "Electronics", price: 79.99 },
  { _id: ObjectId("60d5ecb8b3b3a00015c8a011"), title: "Mechanical Keyboard", category: "Electronics", price: 129.99 },
  { _id: ObjectId("60d5ecb8b3b3a00015c8a012"), title: "Ergonomic Desk Chair", category: "Furniture", price: 299.00 },
  { _id: ObjectId("60d5ecb8b3b3a00015c8a013"), title: "USB-C Multiport Adapter", category: "Electronics", price: 34.50 }
]);

db.orders.insertMany([
  {
    orderId: "ORD-1001",
    customer: ObjectId("60d5ecb8b3b3a00015c8a001"),
    status: "completed",
    paymentMethod: "Credit Card",
    createdAt: ISODate("2026-03-01T10:00:00Z"),
    items: [
      { product: ObjectId("60d5ecb8b3b3a00015c8a010"), quantity: 2, price: 79.99 },
      { product: ObjectId("60d5ecb8b3b3a00015c8a013"), quantity: 1, price: 34.50 }
    ]
  },
  {
    orderId: "ORD-1002",
    customer: ObjectId("60d5ecb8b3b3a00015c8a002"),
    status: "completed",
    paymentMethod: "PayPal",
    createdAt: ISODate("2026-03-02T14:30:00Z"),
    items: [
      { product: ObjectId("60d5ecb8b3b3a00015c8a011"), quantity: 1, price: 129.99 },
      { product: ObjectId("60d5ecb8b3b3a00015c8a012"), quantity: 1, price: 299.00 }
    ]
  },
  {
    orderId: "ORD-1003",
    customer: ObjectId("60d5ecb8b3b3a00015c8a001"),
    status: "completed",
    paymentMethod: "Credit Card",
    createdAt: ISODate("2026-03-05T09:15:00Z"),
    items: [
      { product: ObjectId("60d5ecb8b3b3a00015c8a011"), quantity: 2, price: 129.99 }
    ]
  },
  {
    orderId: "ORD-1004",
    customer: ObjectId("60d5ecb8b3b3a00015c8a003"),
    status: "cancelled",
    paymentMethod: "Credit Card",
    createdAt: ISODate("2026-03-06T11:00:00Z"),
    items: [
      { product: ObjectId("60d5ecb8b3b3a00015c8a010"), quantity: 5, price: 79.99}
    ]
  }
]);

// ==============================================================================
// 10 REAL-WORLD AGGREGATION QUERIES FOR E-COMMERCE ANALYTICS
// ==============================================================================

// Query 1: Total Revenue and Total Orders for Completed Sales ($match, $group, $sum)
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $unwind: "$items" },
  {
    $group: {
      _id: null,
      totalRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
      totalItemsSold: { $sum: "$items.quantity" },
      avgItemPrice: { $avg: "$items.price" }
    }
  },
  {
    $project: {
      _id: 0,
      totalRevenue: { $round: ["$totalRevenue", 2] },
      totalItemsSold: 1,
      avgItemPrice: { $round: ["$avgItemPrice", 2] }
    }
  }
]);

// Query 2: Sales Revenue Breakdown by Payment Method ($match, $unwind, $group, $sort)
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $unwind: "$items" },
  {
    $group: {
      _id: "$paymentMethod",
      methodRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
      ordersCount: { $addToSet: "$orderId" }
    }
  },
  {
    $project: {
      paymentMethod: "$_id",
      _id: 0,
      methodRevenue: { $round: ["$methodRevenue", 2] },
      totalOrders: { $size: "$ordersCount" }
    }
  },
  { $sort: { methodRevenue: -1 } }
]);

// Query 3: Multi-Table Join - Order History with Customer Profile ($lookup, $project)
db.orders.aggregate([
  { $match: { status: "completed" } },
  {
    $lookup: {
      from: "users",
      localField: "customer",
      foreignField: "_id",
      as: "customerDetails"
    }
  },
  { $unwind: "$customerDetails" },
  {
    $project: {
      _id: 0,
      orderId: 1,
      status: 1,
      customerName: "$customerDetails.name",
      customerEmail: "$customerDetails.email",
      itemCount: { $size: "$items" }
    }
  }
]);

// Query 4: Customer Spending Leaderboard ($unwind, $group, $lookup, $sort, $limit)
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $unwind: "$items" },
  {
    $group: {
      _id: "$customer",
      totalSpent: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
      orderCount: { $addToSet: "$orderId" }
    }
  },
  {
    $lookup: {
      from: "users",
      localField: "_id",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
  {
    $project: {
      _id: 0,
      customerName: "$user.name",
      customerEmail: "$user.email",
      totalSpent: { $round: ["$totalSpent", 2] },
      totalOrders: { $size: "$orderCount" }
    }
  },
  { $sort: { totalSpent: -1 } },
  { $limit: 5 }
]);

// Query 5: Product Sales Performance & Unwinding ($unwind, $group, $lookup, $project)
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $unwind: "$items" },
  {
    $group: {
      _id: "$items.product",
      totalQuantitySold: { $sum: "$items.quantity" },
      totalRevenueGenerated: { $sum: { $multiply: ["$items.quantity", "$items.price"] } }
    }
  },
  {
    $lookup: {
      from: "products",
      localField: "_id",
      foreignField: "_id",
      as: "productDoc"
    }
  },
  { $unwind: "$productDoc" },
  {
    $project: {
      _id: 0,
      productName: "$productDoc.title",
      category: "$productDoc.category",
      totalQuantitySold: 1,
      totalRevenueGenerated: { $round: ["$totalRevenueGenerated", 2] }
    }
  },
  { $sort: { totalRevenueGenerated: -1 } }
]);

// Query 6: Category-Level Revenue Analytics ($unwind, $lookup for Product, $group by Category)
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $unwind: "$items" },
  {
    $lookup: {
      from: "products",
      localField: "items.product",
      foreignField: "_id",
      as: "productInfo"
    }
  },
  { $unwind: "$productInfo" },
  {
    $group: {
      _id: "$productInfo.category",
      categoryRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
      uniqueProductsSold: { $addToSet: "$productInfo.title" }
    }
  },
  {
    $project: {
      category: "$_id",
      _id: 0,
      categoryRevenue: { $round: ["$categoryRevenue", 2] },
      productCount: { $size: "$uniqueProductsSold" },
      products: "$uniqueProductsSold"
    }
  }
]);

// Query 7: Monthly Sales Trends Aggregation ($match, $group with Date operators)
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $unwind: "$items" },
  {
    $group: {
      _id: {
        year: { $year: "$createdAt" },
        month: { $month: "$createdAt" }
      },
      monthlyRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
      orderCount: { $addToSet: "$orderId" }
    }
  },
  {
    $project: {
      _id: 0,
      period: { $concat: [{ $toString: "$_id.year" }, "-", { $toString: "$_id.month" }] },
      monthlyRevenue: { $round: ["$monthlyRevenue", 2] },
      totalOrders: { $size: "$orderCount" }
    }
  }
]);

// Query 8: Pagination Pattern ($sort, $skip, $limit, $project)
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $sort: { createdAt: -1 } },
  { $skip: 0 },  // (page - 1) * pageSize
  { $limit: 2 }, // pageSize
  {
    $project: {
      _id: 0,
      orderId: 1,
      status: 1,
      paymentMethod: 1,
      createdAt: 1
    }
  }
]);

// Query 9: Min, Max, and Average Item Price across Categories ($group, $min, $max, $avg)
db.products.aggregate([
  {
    $group: {
      _id: "$category",
      minPrice: { $min: "$price" },
      maxPrice: { $max: "$price" },
      avgPrice: { $avg: "$price" },
      productTitles: { $push: "$title" }
    }
  },
  {
    $project: {
      category: "$_id",
      _id: 0,
      minPrice: 1,
      maxPrice: 1,
      avgPrice: { $round: ["$avgPrice", 2] },
      productTitles: 1
    }
  }
]);

// Query 10: Multi-Stage Order Cancellation Analysis ($match, $group)
db.orders.aggregate([
  {
    $group: {
      _id: "$status",
      count: { $sum: 1 }
    }
  },
  {
    $project: {
      status: "$_id",
      _id: 0,
      count: 1
    }
  }
]);
