import express from 'express';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { requireAuth } from './auth.js';

const router = express.Router();

// All routes require auth
router.use(requireAuth);

// --- CATEGORY ROUTES ---

// GET /api/menu/categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await Category.find({ businessId: req.user.businessId }).sort({ order: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/menu/categories
router.post('/categories', async (req, res) => {
  try {
    const { name, order } = req.body;
    const category = await Category.create({
      businessId: req.user.businessId,
      name,
      order
    });
    res.status(201).json(category);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/menu/categories/:id
router.patch('/categories/:id', async (req, res) => {
  try {
    const { name, order } = req.body;
    const category = await Category.findOne({ _id: req.params.id, businessId: req.user.businessId });

    if (!category) {
      return res.status(404).json({ error: 'Catégorie introuvable' });
    }

    if (name !== undefined) category.name = name;
    if (order !== undefined) category.order = order;
    await category.save();

    res.json(category);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/menu/categories/:id
router.delete('/categories/:id', async (req, res) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, businessId: req.user.businessId });

    if (!category) {
      return res.status(404).json({ error: 'Catégorie introuvable' });
    }

    await Product.deleteMany({ categoryId: category._id });
    await category.deleteOne();

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- PRODUCT ROUTES ---

// GET /api/menu/products
router.get('/products', async (req, res) => {
  try {
    const filter = { businessId: req.user.businessId };
    if (req.query.categoryId) {
      filter.categoryId = req.query.categoryId;
    }
    const products = await Product.find(filter).sort({ order: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/menu/products
router.post('/products', async (req, res) => {
  try {
    const { name, price, categoryId, order } = req.body;

    const category = await Category.findOne({ _id: categoryId, businessId: req.user.businessId });
    if (!category) {
      return res.status(400).json({ error: 'Catégorie invalide pour ce business' });
    }

    const product = await Product.create({
      businessId: req.user.businessId,
      categoryId,
      name,
      price,
      order,
      available: true
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/menu/products/:id
router.patch('/products/:id', async (req, res) => {
  try {
    const { name, price, available, order } = req.body;

    const product = await Product.findOne({ _id: req.params.id, businessId: req.user.businessId });
    if (!product) {
      return res.status(404).json({ error: 'Produit introuvable' });
    }

    if (name !== undefined) product.name = name;
    if (price !== undefined) product.price = price;
    if (available !== undefined) product.available = available;
    if (order !== undefined) product.order = order;
    await product.save();

    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/menu/products/:id
router.delete('/products/:id', async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, businessId: req.user.businessId });

    if (!product) {
      return res.status(404).json({ error: 'Produit introuvable' });
    }

    await product.deleteOne();

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
