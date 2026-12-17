const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://admin:secretpassword@localhost:27017/ecommerce_d38?authSource=admin')

//mongoose_d37_demo?authSource=admin


  .then(() => console.log('✅ Connected to MongoDB for D38 Aggregations'))
  .catch(err => console.error('❌ DB Error:', err.message));

// Schemas & Models
const OrderSchema = new mongoose.Schema({
  orderId: String,
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: String,
  paymentMethod: String,
  createdAt: Date,
  items: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      quantity: Number,
      price: Number
    }
  ]
});

const Order = mongoose.model('Order', OrderSchema);

// GET /api/v1/analytics/dashboard - Real-World Aggregation API Endpoint
app.get('/api/v1/analytics/dashboard', async (req, res) => {
  try {
    const revenueAnalytics = await Order.aggregate([
      { $match: { status: 'completed' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } },
          totalUnitsSold: { $sum: '$items.quantity' },
          avgOrderValue: { $avg: { $multiply: ['$items.quantity', '$items.price'] } }
        }
      },
      {
        $project: {
          _id: 0,
          totalRevenue: { $round: ['$totalRevenue', 2] },
          totalUnitsSold: 1,
          avgOrderValue: { $round: ['$avgOrderValue', 2] }
        }
      }
    ]);

    const categoryBreakdown = await Order.aggregate([
      { $match: { status: 'completed' } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: '$product' },
      {
        $group: {
          _id: '$product.category',
          categoryRevenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } }
        }
      },
      { $sort: { categoryRevenue: -1 } }
    ]);

    res.status(200).json({
      success: true,
      summary: revenueAnalytics[0] || { totalRevenue: 0, totalUnitsSold: 0, avgOrderValue: 0 },
      categoryBreakdown
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Aggregation API running on port ${PORT}`));
