const express = require('express');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Rutas
const webhookRoutes = require('./routes/webhook');
app.use('/webhook', webhookRoutes);

// Inicializar base de datos
const db = require('./config/database');
db.initDatabase();

app.listen(port, () => {
  console.log(`Servidor ejecutándose en el puerto ${port}`);
});