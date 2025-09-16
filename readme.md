Proyecto: Asistente de WhatsApp para Pedidos con IA Económica

Voy a crear un proyecto completo que integre un modelo de IA económico con WhatsApp para gestionar consultas de productos y tomar pedidos.

Arquitectura del Sistema

text
Cliente WhatsApp → API WhatsApp (Meta) → Servidor Node.js → Modelo IA (GPT-3.5-turbo) → Base de datos (SQLite)
1. Requisitos Previos

Cuenta de desarrollador de Meta para WhatsApp API
API key de OpenAI (económica: GPT-3.5-turbo)
Node.js instalado
Servidor con HTTPS (puede usarse Ngrok para desarrollo)
2. Estructura del Proyecto

text
whatsapp-ai-assistant/
├── config/
│   └── database.js
├── models/
│   ├── Product.js
│   └── Order.js
├── services/
│   ├── openaiService.js
│   └── whatsappService.js
├── routes/
│   └── webhook.js
├── data/
│   └── products.json
├── app.js
├── package.json
└── .env
3. Implementación Paso a Paso

a. Configuración del Package.json

json
{
  "name": "whatsapp-ai-assistant",
  "version": "1.0.0",
  "description": "Asistente de IA para WhatsApp que responde sobre productos y toma pedidos",
  "main": "app.js",
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "axios": "^1.4.0",
    "sqlite3": "^5.1.6",
    "dotenv": "^16.1.4",
    "body-parser": "^1.20.2"
  },
  "devDependencies": {
    "nodemon": "^2.0.22"
  }
}
b. Configuración del Servidor Principal (app.js)

javascript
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
  console.log(Servidor ejecutándose en el puerto ${port});
});
c. Configuración de la Base de Datos (config/database.js)

javascript
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

let db = null;

const initDatabase = () => {
  const dbPath = path.join(__dirname, '..', 'data', 'store.db');
  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('Error al conectar con la base de datos:', err);
    } else {
      console.log('Conectado a la base de datos SQLite');
      createTables();
    }
  });
};

const createTables = () => {
  // Tabla de productos
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    category TEXT,
    available INTEGER DEFAULT 1
  )`);

  // Tabla de pedidos
  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT,
    customer_phone TEXT NOT NULL,
    items TEXT NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
};

const getDb = () => {
  return db;
};

module.exports = {
  initDatabase,
  getDb
};
d. Modelo de Productos (models/Product.js)

javascript
const { getDb } = require('../config/database');

class Product {
  static getAll() {
    return new Promise((resolve, reject) => {
      const db = getDb();
      db.all("SELECT * FROM products WHERE available = 1", (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  static findById(id) {
    return new Promise((resolve, reject) => {
      const db = getDb();
      db.get("SELECT * FROM products WHERE id = ? AND available = 1", [id], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  static findByCategory(category) {
    return new Promise((resolve, reject) => {
      const db = getDb();
      db.all("SELECT * FROM products WHERE category = ? AND available = 1", [category], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }
}

module.exports = Product;
e. Servicio de OpenAI (services/openaiService.js)

javascript
const axios = require('axios');
const Product = require('../models/Product');

class OpenAIService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.apiUrl = 'https://api.openai.com/v1/chat/completions';
  }

  async generateResponse(message, phoneNumber) {
    try {
      // Obtener información de productos para el contexto
      const products = await Product.getAll();
      const productsText = products.map(p => 
        ${p.name}: ${p.description} - $${p.price}
      ).join('\n');

      const prompt = `
Eres un asistente virtual de una tienda. Responde a las preguntas del cliente de manera amable y profesional.

Productos disponibles:
${productsText}

Instrucciones importantes:
1. Para preguntas sobre productos, proporciona información clara y precisa
2. Para pedidos, ayuda al cliente a seleccionar productos y confirma el pedido
3. Siempre pregunta si hay algo más en lo que puedas ayudar
4. Si el cliente quiere hacer un pedido, solicita su nombre para el registro
5. Los precios están en dólares

Conversación actual:
Cliente: ${message}

Asistente:`;

      const response = await axios.post(this.apiUrl, {
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 500,
        temperature: 0.7
      }, {
        headers: {
          'Authorization': Bearer ${this.apiKey},
          'Content-Type': 'application/json'
        }
      });

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Error al llamar a OpenAI:', error);
      return "Lo siento, estoy teniendo dificultades técnicas. Por favor, intenta nuevamente en unos momentos.";
    }
  }

  // Método para procesar y extraer información de pedidos
  async processOrder(message, context) {
    // Aquí se implementaría lógica específica para procesar pedidos
    // Podría usar otro prompt especializado para extraer productos, cantidades, etc.
    
    const prompt = `
Analiza el siguiente mensaje para identificar si es un pedido y extrae los productos solicitados y sus cantidades.

Mensaje: "${message}"

Contexto anterior: "${context}"

Responde en formato JSON con: 
{
  "isOrder": true/false,
  "products": [{"name": "nombre del producto", "quantity": cantidad}],
  "customerName": "nombre si se menciona"
}
`;

    try {
      const response = await axios.post(this.apiUrl, {
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 200,
        temperature: 0.3
      }, {
        headers: {
          'Authorization': Bearer ${this.apiKey},
          'Content-Type': 'application/json'
        }
      });

      return JSON.parse(response.data.choices[0].message.content);
    } catch (error) {
      console.error('Error al procesar el pedido:', error);
      return { isOrder: false, products: [] };
    }
  }
}

module.exports = OpenAIService;
f. Servicio de WhatsApp (services/whatsappService.js)

javascript
const axios = require('axios');

class WhatsAppService {
  constructor() {
    this.apiVersion = 'v18.0';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  }

  async sendMessage(phoneNumber, message) {
    try {
      const url = https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages;
      
      const response = await axios.post(url, {
        messaging_product: "whatsapp",
        to: phoneNumber,
        text: { body: message }
      }, {
        headers: {
          'Authorization': Bearer ${this.accessToken},
          'Content-Type': 'application/json'
        }
      });

      return response.data;
    } catch (error) {
      console.error('Error al enviar mensaje por WhatsApp:', error.response?.data || error.message);
      throw error;
    }
  }

  // Método para procesar mensajes entrantes
  processIncomingMessage(body) {
    try {
      const entry = body.entry[0];
      const changes = entry.changes[0];
      const value = changes.value;
      
      if (value.messages && value.messages.length > 0) {
        const message = value.messages[0];
        return {
          phoneNumber: message.from,
          message: message.text?.body,
          messageId: message.id,
          timestamp: message.timestamp
        };
      }
    } catch (error) {
      console.error('Error al procesar mensaje entrante:', error);
    }
    
    return null;
  }
}

module.exports = WhatsAppService;
g. Ruta del Webhook (routes/webhook.js)

javascript
const express = require('express');
const router = express.Router();
const WhatsAppService = require('../services/whatsappService');
const OpenAIService = require('../services/openaiService');
const Order = require('../models/Order');

const whatsappService = new WhatsAppService();
const openaiService = new OpenAIService(process.env.OPENAI_API_KEY);

// Almacenamiento simple de conversaciones (en producción usarías una base de datos)
const conversations = new Map();

// Verificación del webhook
router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
      console.log('WEBHOOK_VERIFIED');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
});

// Procesamiento de mensajes entrantes
router.post('/', async (req, res) => {
  try {
    // Procesar mensaje entrante
    const incomingMessage = whatsappService.processIncomingMessage(req.body);
    
    if (!incomingMessage || !incomingMessage.message) {
      return res.sendStatus(200);
    }

    const { phoneNumber, message } = incomingMessage;

    // Obtener contexto de conversación previa
    const conversationContext = conversations.get(phoneNumber) || [];
    
    // Generar respuesta usando OpenAI
    const aiResponse = await openaiService.generateResponse(message, phoneNumber);
    
    // Verificar si es un pedido
    const orderData = await openaiService.processOrder(message, conversationContext.join(' '));
    
    if (orderData.isOrder && orderData.products.length > 0) {
      // Crear pedido en la base de datos
      const order = await Order.create({
        customer_phone: phoneNumber,
        customer_name: orderData.customerName || '',
        items: JSON.stringify(orderData.products),
        total: await calculateTotal(orderData.products)
      });
      
      // Agregar confirmación de pedido a la respuesta
      const orderConfirmation = \n\n✅ Pedido registrado #${order.id}. Total: $${order.total};
      aiResponse += orderConfirmation;
    }
    
    // Enviar respuesta por WhatsApp
    await whatsappService.sendMessage(phoneNumber, aiResponse);
    
    // Actualizar contexto de conversación
    conversationContext.push(Cliente: ${message});
    conversationContext.push(Asistente: ${aiResponse});
    conversations.set(phoneNumber, conversationContext.slice(-10)); // Mantener solo las últimas 10 interacciones

    res.sendStatus(200);
  } catch (error) {
    console.error('Error en webhook:', error);
    res.sendStatus(500);
  }
});

// Función auxiliar para calcular total
async function calculateTotal(products) {
  const Product = require('../models/Product');
  let total = 0;
  
  for (const item of products) {
    const product = await Product.findByName(item.name);
    if (product) {
      total += product.price * (item.quantity || 1);
    }
  }
  
  return total.toFixed(2);
}

module.exports = router;
h. Variables de Entorno (.env)

env
PORT=3000
OPENAI_API_KEY=tu_api_key_de_openai
WHATSAPP_ACCESS_TOKEN=tu_token_de_acceso_de_whatsapp
WHATSAPP_PHONE_NUMBER_ID=tu_id_de_número_de_whatsapp
VERIFY_TOKEN=tu_token_de_verificacion_personalizado
DATABASE_PATH=./data/store.db
4. Configuración e Instalación

Instalar dependencias:

bash
npm install
Configurar variables de entorno en el archivo .env
Configurar Webhook de WhatsApp:

Usa Ngrok para exponer tu servidor local: ngrok http 3000
En el dashboard de developers de Facebook, configura el webhook con la URL de Ngrok
Poblar la base de datos con productos:

javascript
// scripts/seedProducts.js
const { getDb } = require('../config/database');
const products = require('../data/products.json');

const db = getDb();

products.forEach(product => {
  db.run(
    INSERT INTO products (name, description, price, category) VALUES (?, ?, ?, ?),
    [product.name, product.description, product.price, product.category]
  );
});

console.log('Productos insertados correctamente');
5. Uso y Funcionalidades

Los clientes envían mensajes a tu número de WhatsApp empresarial
La IA responde preguntas sobre productos, precios y disponibilidad
La IA puede tomar pedidos y generar un número de seguimiento
Los pedidos se almacenan en la base de datos para su procesamiento
6. Consideraciones de Costo

GPT-3.5-turbo es el modelo más económico de OpenAI (~$0.002 por 1K tokens)
WhatsApp Business API tiene costos por mensaje (consulta precios actualizados)
Hosting en servidor económico (desde $5/mes en servicios como DigitalOcean)
Este proyecto proporciona una base sólida para un asistente de WhatsApp con IA que puede escalarse según las necesidades del negocio.