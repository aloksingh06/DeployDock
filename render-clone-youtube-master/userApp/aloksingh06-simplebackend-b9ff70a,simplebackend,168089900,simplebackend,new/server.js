const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// MongoDB connection URL
const MONGO_URL = process.env.MONGO_URL;
const DB_NAME = process.env.DB_NAME || 'cg-learning-hub';
const COLLECTION_NAME = process.env.COLLECTION_NAME;

let db;
let mongoClient;

// Middleware
app.use(express.json());

// Connect to MongoDB
async function connectMongoDB() {
  try {
    mongoClient = new MongoClient(MONGO_URL);
    await mongoClient.connect();
    db = mongoClient.db(DB_NAME);
    console.log('MongoDB connected successfully!');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

// Route: Get all documents
app.get('/', async (req, res) => {
  try {
    const collection = db.collection(COLLECTION_NAME);
    const data = await collection.find({}).toArray();
    res.json({
      success: true,
      count: data.length,
      data: data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Route: Get document by ID
app.get('/data/:id', async (req, res) => {
  try {
    const collection = db.collection(COLLECTION_NAME);
    const data = await collection.findOne({ _id: new ObjectId(req.params.id) });
    if (!data) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }
    res.json({
      success: true,
      data: data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Route: Get data with filters
app.get('/data/filter/:field/:value', async (req, res) => {
  try {
    const collection = db.collection(COLLECTION_NAME);
    const query = {};
    query[req.params.field] = req.params.value;
    const data = await collection.find(query).toArray();
    res.json({
      success: true,
      count: data.length,
      data: data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Route: Insert data
app.post('/data', async (req, res) => {
  try {
    const collection = db.collection(COLLECTION_NAME);
    const result = await collection.insertOne(req.body);
    res.status(201).json({
      success: true,
      insertedId: result.insertedId,
      data: req.body
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Route: Update data
app.put('/data/:id', async (req, res) => {
  try {
    const collection = db.collection(COLLECTION_NAME);
    const result = await collection.updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: req.body }
    );
    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }
    res.json({
      success: true,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Route: Delete data
app.delete('/data/:id', async (req, res) => {
  try {
    const collection = db.collection(COLLECTION_NAME);
    const result = await collection.deleteOne({ _id: new ObjectId(req.params.id) });
    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }
    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Health check route
app.get('/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

// Start server
async function startServer() {
  await connectMongoDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Server shutting down...');
  if (mongoClient) {
    await mongoClient.close();
  }
  process.exit(0);
});

startServer().catch(console.error);
