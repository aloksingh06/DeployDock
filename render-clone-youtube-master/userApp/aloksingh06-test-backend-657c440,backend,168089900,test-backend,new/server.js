require("dotenv").config();
const express = require("express");

const app = express();
const PORT = process.env.PORT || 80;

app.get("/", (req, res) => {
  res.send(`Hello ${process.env.NAME}`);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on ${PORT}`);
});