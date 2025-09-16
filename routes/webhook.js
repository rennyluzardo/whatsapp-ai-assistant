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
      const orderConfirmation = `\n\n✅ Pedido registrado #${order.id}. Total: $${order.total}`;
      aiResponse += orderConfirmation;
    }
    
    // Enviar respuesta por WhatsApp
    await whatsappService.sendMessage(phoneNumber, aiResponse);
    
    // Actualizar contexto de conversación
    conversationContext.push(`Cliente: ${message}`);
    conversationContext.push(`Asistente: ${aiResponse}`);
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