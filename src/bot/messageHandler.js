import Product from '../models/Product.js';
import Category from '../models/Category.js';
import ConversationSession from '../models/ConversationSession.js';
import Order from '../models/Order.js';
import Customer from '../models/Customer.js';
import { notifyOwner } from './notifyOwner.js';

export async function sendMessage(sock, jid, text) {
  await sock.sendMessage(jid, { text });
}

export async function handleMessage(business, message, sock) {
  const phone = message.key.remoteJid;
  const text = (message.message?.conversation || message.message?.extendedTextMessage?.text || '').toLowerCase().trim();
  const jid = phone;

  let session = await ConversationSession.findOne({
    businessId: business._id,
    customerPhone: phone
  });

  if (!session) {
    session = await ConversationSession.create({
      businessId: business._id,
      customerPhone: phone,
      step: 'start'
    });
  }

  // Upsert customer
  await Customer.findOneAndUpdate(
    { businessId: business._id, phone },
    { phone, name: session.customerName || undefined },
    { upsert: true, new: true }
  );

  const step = session.step;

  // ---- STEP: start / menu / hi / bonjour ----
  if (step === 'start' || text === 'menu' || text === 'hi' || text === 'bonjour') {
    if (business.welcomeMessage) {
      await sendMessage(sock, jid, business.welcomeMessage);
    }

    await sendMessage(sock, jid,
      `Tapez 1 pour voir le menu\nTapez 2 pour suivre ma commande`
    );

    session.step = 'main_menu';
    await session.save();
    return;
  }

  // ---- STEP: main_menu ----
  if (step === 'main_menu') {
    if (text === '1') {
      const categories = await Category.find({ businessId: business._id }).sort({ order: 1 });

      if (categories.length === 0) {
        await sendMessage(sock, jid, 'Aucune catégorie disponible pour le moment.');
        return;
      }

      const list = categories.map((cat, i) => `${i + 1}. ${cat.name}`).join('\n');
      await sendMessage(sock, jid, `*Nos catégories:*\n\n${list}\n\nRépondez avec le numéro de la catégorie.`);

      session.step = 'select_category';
      await session.save();
    } else if (text === '2') {
      const latestOrder = await Order.findOne({
        businessId: business._id,
        customerPhone: phone
      }).sort({ createdAt: -1 });

      if (!latestOrder) {
        await sendMessage(sock, jid, 'Aucune commande trouvée.');
      } else {
        const statusMap = {
          pending: 'En attente',
          confirmed: 'Confirmée',
          delivering: 'En cours de livraison',
          delivered: 'Livrée',
          rejected: 'Annulée'
        };
        await sendMessage(sock, jid,
          `Statut de votre commande: *${statusMap[latestOrder.status]}*\nRéférence: ${latestOrder._id}`
        );
      }
    }
    return;
  }

  // ---- STEP: select_category ----
  if (step === 'select_category') {
    const num = parseInt(text, 10);
    const categories = await Category.find({ businessId: business._id }).sort({ order: 1 });

    if (isNaN(num) || num < 1 || num > categories.length) {
      await sendMessage(sock, jid, 'Numéro invalide. Veuillez choisir un numéro de la liste.');
      return;
    }

    const category = categories[num - 1];
    session.categoryId = category._id;

    const products = await Product.find({ categoryId: category._id, available: true }).sort({ order: 1 });

    if (products.length === 0) {
      await sendMessage(sock, jid, 'Aucun produit disponible dans cette catégorie.');
      session.step = 'select_category';
      await session.save();
      return;
    }

    const productList = products.map((p, i) => `${i + 1}. ${p.name} - ${p.price} XAF`).join('\n');
    await sendMessage(sock, jid,
      `*${category.name}*\n\n${productList}\n\nTapez 0 pour revenir aux catégories.\nRépondez avec le numéro du produit.`
    );

    session.step = 'select_product';
    await session.save();
    return;
  }

  // ---- STEP: select_product ----
  if (step === 'select_product') {
    if (text === '0') {
      session.step = 'select_category';
      await session.save();

      const categories = await Category.find({ businessId: business._id }).sort({ order: 1 });
      const list = categories.map((cat, i) => `${i + 1}. ${cat.name}`).join('\n');
      await sendMessage(sock, jid, `*Nos catégories:*\n\n${list}\n\nRépondez avec le numéro de la catégorie.`);
      return;
    }

    if (text === 'commander') {
      if (!session.cart || session.cart.length === 0) {
        await sendMessage(sock, jid, 'Votre panier est vide.');
        return;
      }

      const total = session.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const summary = session.cart.map(item => `• ${item.name} x${item.quantity} = ${item.price * item.quantity} XAF`).join('\n');

      await sendMessage(sock, jid,
        `*Votre panier:*\n\n${summary}\n\n*Total: ${total} XAF*\n\nQuel est votre nom?`
      );

      session.step = 'get_name';
      await session.save();
      return;
    }

    const num = parseInt(text, 10);
    const products = await Product.find({ categoryId: session.categoryId, available: true }).sort({ order: 1 });

    if (isNaN(num) || num < 1 || num > products.length) {
      await sendMessage(sock, jid, 'Numéro invalide. Veuillez choisir un numéro de la liste.');
      return;
    }

    const product = products[num - 1];

    const existing = session.cart.find(item => item.productId.equals(product._id));
    if (existing) {
      existing.quantity += 1;
    } else {
      session.cart.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: 1
      });
    }

    session.step = 'select_product';
    session.updatedAt = new Date();
    await session.save();

    const cartTotal = session.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    await sendMessage(sock, jid,
      `Ajouté! Total du panier: *${cartTotal} XAF*\n\nTapez un numéro pour ajouter un autre produit\nTapez 'commander' pour finaliser\nTapez '0' pour changer de catégorie`
    );
    return;
  }

  // ---- STEP: get_name ----
  if (step === 'get_name') {
    session.customerName = message.message?.conversation || message.message?.extendedTextMessage?.text || text;
    session.updatedAt = new Date();
    await session.save();

    await sendMessage(sock, jid, 'Quelle est votre adresse de livraison / quartier?');

    session.step = 'get_address';
    await session.save();
    return;
  }

  // ---- STEP: get_address ----
  if (step === 'get_address') {
    session.address = message.message?.conversation || message.message?.extendedTextMessage?.text || text;
    session.updatedAt = new Date();
    await session.save();

    const total = session.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const summary = session.cart.map(item => `• ${item.name} x${item.quantity} = ${item.price * item.quantity} XAF`).join('\n');

    await sendMessage(sock, jid,
      `*Récapitulatif de votre commande:*\n\nNom: ${session.customerName}\nAdresse: ${session.address}\n\n${summary}\n\n*Total: ${total} XAF*`
    );

    const momoNum = business.momoNumber || business.whatsappNumber;
    await sendMessage(sock, jid,
      `Envoyez ${total} XAF par MTN MoMo au numéro ${momoNum}\nRéférence: votre numéro de téléphone\nTapez 'confirmer' une fois le paiement effectué`
    );

    session.step = 'await_payment';
    session.updatedAt = new Date();
    await session.save();
    return;
  }

  // ---- STEP: await_payment ----
  if (step === 'await_payment' && text === 'confirmer') {
    const total = session.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const order = await Order.create({
      businessId: business._id,
      customerPhone: phone,
      customerName: session.customerName,
      address: session.address,
      items: session.cart.map(item => ({ name: item.name, price: item.price, quantity: item.quantity })),
      total,
      status: 'pending',
      paymentStatus: 'unpaid'
    });

    session.cart = [];
    session.customerName = '';
    session.address = '';
    session.step = 'start';
    session.updatedAt = new Date();
    await session.save();

    await sendMessage(sock, jid,
      'Merci! Votre commande est enregistrée ✅ Nous allons vérifier votre paiement et confirmer rapidement.'
    );

    notifyOwner(business, order).catch(err => console.error('Failed to notify owner:', err.message));
    return;
  }

  // ---- Default: treat as menu command ----
  await sendMessage(sock, jid,
    `Tapez 1 pour voir le menu\nTapez 2 pour suivre ma commande`
  );
  session.step = 'main_menu';
  await session.save();
}
