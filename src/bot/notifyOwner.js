import { getSession } from './sessionManager.js';

export async function notifyOwner(business, order) {
  const sock = getSession(business.sessionId);
  if (!sock) {
    console.log("No active session for owner");
    return;
  }

  const notificationText = `🛒 NOUVELLE COMMANDE !
Client: ${order.customerName}
Téléphone: ${order.customerPhone}
Adresse: ${order.address}
Total: ${order.total} XAF

Articles:
${order.items.map(item => `• ${item.quantity}x ${item.name} (${item.price} XAF)`).join('\n')}

Statut: ${order.paymentStatus.toUpperCase()}
Commande ID: ${order._id}`;

  const ownerJid = business.ownerPhone + '@s.whatsapp.net';
  await sock.sendMessage(ownerJid, { text: notificationText });
}
