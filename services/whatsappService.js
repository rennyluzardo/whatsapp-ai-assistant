const axios = require('axios');

class WhatsAppService {
  constructor() {
    this.apiVersion = 'v18.0';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  }

  async sendMessage(phoneNumber, message) {
    try {
      const url = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages`;
      
      const response = await axios.post(url, {
        messaging_product: "whatsapp",
        to: phoneNumber,
        text: { body: message }
      }, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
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