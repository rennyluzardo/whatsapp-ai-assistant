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
        `${p.name}: ${p.description} - $${p.price}`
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
          'Authorization': `Bearer ${this.apiKey}`,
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
          'Authorization': `Bearer ${this.apiKey}`,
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