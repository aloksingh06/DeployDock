# MongoDB Express.js API

MongoDB से data निकालने के लिए Express.js का एक सम्पूर्ण API

## Setup करने के लिए

### 1. Dependencies install करें
```bash
npm install
```

### 2. MongoDB शुरू करें
```bash
mongod
```

### 3. Server चलाएं
```bash
npm start
```

Development mode के लिए:
```bash
npm run dev
```

## API Endpoints

### सभी data प्राप्त करें
```
GET /data
```

### ID से data प्राप्त करें
```
GET /data/:id
```

### Filter के साथ data प्राप्त करें
```
GET /data/filter/:field/:value
```
उदाहरण: `/data/filter/name/John`

### नया data जोड़ें
```
POST /data
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "age": 30
}
```

### Data को update करें
```
PUT /data/:id
Content-Type: application/json

{
  "name": "Jane Doe",
  "age": 25
}
```

### Data को delete करें
```
DELETE /data/:id
```

## .env Configuration

- PORT: Server पोर्ट (डिफ़ॉल्ट: 3000)
- MONGO_URL: MongoDB connection URL
- DB_NAME: Database का नाम
- COLLECTION_NAME: Collection का नाम
