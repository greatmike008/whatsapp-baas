import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Business from './src/models/Business.js';
import Category from './src/models/Category.js';
import Product from './src/models/Product.js';
import User from './src/models/User.js';

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('\n🧹 Clearing existing data...');
    await Business.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await User.deleteMany({});
    console.log('✅ Collections cleared');

    // Create business
    console.log('\n🏢 Creating business: Chez Marie');
    const business = await Business.create({
      name: 'Chez Marie',
      ownerPhone: '22961000000',
      whatsappNumber: '22961111111',
      sessionId: 'session_marie',
      welcomeMessage: 'Bienvenue chez Chez Marie! 🍽️ Nous sommes ravis de vous servir.',
      active: false,
      plan: 'basic'
    });
    console.log(`  → Business ID: ${business._id}`);

    // Create categories
    console.log('\n📂 Creating categories...');
    const plats = await Category.create({ businessId: business._id, name: 'Plats', order: 1 });
    const boissons = await Category.create({ businessId: business._id, name: 'Boissons', order: 2 });
    console.log(`  → ${plats.name} (ID: ${plats._id})`);
    console.log(`  → ${boissons.name} (ID: ${boissons._id})`);

    // Create products for Plats
    console.log('\n🍲 Creating products (Plats)...');
    const platsProducts = await Product.create([
      { businessId: business._id, categoryId: plats._id, name: 'Riz sauce tomate', price: 1500, order: 1 },
      { businessId: business._id, categoryId: plats._id, name: 'Riz sauce arachide', price: 1500, order: 2 },
      { businessId: business._id, categoryId: plats._id, name: 'Poulet braisé', price: 2500, order: 3 }
    ]);
    platsProducts.forEach(p => console.log(`  → ${p.name} — ${p.price} XAF`));

    // Create products for Boissons
    console.log('\n🥤 Creating products (Boissons)...');
    const boissonsProducts = await Product.create([
      { businessId: business._id, categoryId: boissons._id, name: 'Coca Cola', price: 500, order: 1 },
      { businessId: business._id, categoryId: boissons._id, name: 'Eau minérale', price: 300, order: 2 },
      { businessId: business._id, categoryId: boissons._id, name: 'Jus bissap', price: 500, order: 3 }
    ]);
    boissonsProducts.forEach(p => console.log(`  → ${p.name} — ${p.price} XAF`));

    // Create user
    console.log('\n👤 Creating user...');
    const passwordHash = await bcrypt.hash('password123', 10);
    const user = await User.create({
      businessId: business._id,
      email: 'marie@test.com',
      passwordHash,
      role: 'owner'
    });
    console.log(`  → ${user.email} (role: ${user.role})`);

    console.log('\n✅ Seed complete! Ready for development.');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

seed();
