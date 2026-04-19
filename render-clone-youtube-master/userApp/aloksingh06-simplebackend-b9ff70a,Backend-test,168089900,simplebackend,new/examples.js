// Example: MongoDB से data fetch करने के लिए test करें

// 1. सभी data fetch करें
fetch('http://localhost:3000/data')
  .then(res => res.json())
  .then(data => console.log('सभी data:', data))
  .catch(err => console.error('Error:', err));

// 2. नया data add करें
fetch('http://localhost:3000/data', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'राज कुमार',
    email: 'raj@example.com',
    age: 28,
    city: 'दिल्ली'
  })
})
  .then(res => res.json())
  .then(data => console.log('Data added:', data))
  .catch(err => console.error('Error:', err));

// 3. Filter के साथ data fetch करें
fetch('http://localhost:3000/data/filter/city/दिल्ली')
  .then(res => res.json())
  .then(data => console.log('Filtered data:', data))
  .catch(err => console.error('Error:', err));

// 4. ID से data fetch करें (पहले ID प्राप्त करें)
fetch('http://localhost:3000/data/64a1b2c3d4e5f6g7h8i9j0k1')
  .then(res => res.json())
  .then(data => console.log('Data by ID:', data))
  .catch(err => console.error('Error:', err));

// 5. Data update करें
fetch('http://localhost:3000/data/64a1b2c3d4e5f6g7h8i9j0k1', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'राज कुमार सिंह',
    age: 29
  })
})
  .then(res => res.json())
  .then(data => console.log('Data updated:', data))
  .catch(err => console.error('Error:', err));

// 6. Data delete करें
fetch('http://localhost:3000/data/64a1b2c3d4e5f6g7h8i9j0k1', {
  method: 'DELETE'
})
  .then(res => res.json())
  .then(data => console.log('Data deleted:', data))
  .catch(err => console.error('Error:', err));
