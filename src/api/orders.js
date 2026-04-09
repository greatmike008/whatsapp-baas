import express from 'express';
import Order from '../models/Order.js';
import { requireAuth } from './auth.js';
import { getSession } from '../bot/sessionManager.js';

const router = express.Router();

// All routes require auth
router.use(requireAuth);

// GET /api/orders - Get all orders for this business
router.get('/', async (req, res) => {
  try {
    const { businessId } = req.user;
    const { status } = req.query;

    const filter = { businessId };
    if (status) {
      filter.status = status;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/orders/:orderId/status - Update order status
router.patch('/:orderId/status', async (req, res) => {
  try {
    const { businessId } = req.user;
    const { newStatus } = req.body;

    const validStatuses = ['pending', 'confirmed', 'delivering', 'delivered', 'rejected'];
    if (!validStatuses.includes(newStatus)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const update = { status: newStatus };

    if (newStatus === 'confirmed') {
      update.paymentStatus = 'paid';
    } else if (newStatus === 'rejected') {
      update.paymentStatus = 'unpaid';
    }

    const order = await Order.findOneAndUpdate(
      { _id: req.params.orderId, businessId },
      update,
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ error: 'Commande introuvable' });
    }

    // Notify customer via WhatsApp
    const sock = getSession(order.businessId.toString());

    const statusMessages = {
      confirmed: 'Votre commande a été confirmée ✅ Elle sera livrée sous peu!',
      rejected: "Désolé, votre commande a été annulée. Contactez-nous pour plus d'infos.",
      delivering: 'Votre commande est en chemin 🛵 Préparez-vous!',
      delivered: 'Votre commande a été livrée. Merci et à bientôt! 🙏'
    };

    if (sock && statusMessages[newStatus]) {
      const customerJid = order.customerPhone + '@s.whatsapp.net';
      await sock.sendMessage(customerJid, { text: statusMessages[newStatus] });
    }

    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
