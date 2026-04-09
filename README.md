# WhatsApp BaaS 🟢

> **Backend-as-a-Service for WhatsApp-based restaurant ordering systems**

A multi-tenant platform that enables restaurants and food businesses to run their entire ordering and delivery operations through WhatsApp. Customers place orders via conversational WhatsApp messages, while business owners manage everything through a sleek web dashboard.

![Status](https://img.shields.io/badge/status-active-success)
![Node](https://img.shields.io/badge/node-%3E%3D18-green)
![License](https://img.shields.io/badge/license-ISC-blue)

---

## ✨ Features

### 🤖 WhatsApp Bot
- **Conversational ordering** - Customers browse menu, add to cart, and place orders entirely through WhatsApp
- **Interactive state machine** - Smart multi-step flow (menu → cart → name → address → payment → confirmation)
- **Real-time notifications** - Automatic order status updates sent to customers
- **QR code pairing** - Easy WhatsApp session setup via terminal QR scan

### 📊 Admin Dashboard
- **Order management** - View, filter, accept, reject, and update order statuses
- **Menu editor** - Full CRUD for categories and products with availability toggles
- **Business settings** - Customize welcome messages, hours, payment info, and more
- **Dark-themed UI** - Modern, responsive design (desktop sidebar + mobile bottom nav)

### 🔐 Multi-Tenant Architecture
- **Business isolation** - Each restaurant has its own WhatsApp session, menu, and orders
- **JWT authentication** - Secure login with token-based auth
- **Role-based access** - Owner and staff role support

### 💰 Payment Integration
- **Mobile Money support** - MTN MoMo payment instructions built into the flow
- **Manual payment verification** - Owners confirm payments via dashboard

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js + Express.js v5 (ES Modules) |
| **Database** | MongoDB Atlas + Mongoose ORM v9 |
| **WhatsApp API** | `@whiskeysockets/baileys` v7 |
| **Authentication** | JWT (`jsonwebtoken`) + bcrypt |
| **Dashboard** | Vanilla JS SPA (no framework) |
| **Error Handling** | `@hapi/boom` |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- WhatsApp account for bot session

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/greatmike008/whatsapp-baas.git
   cd whatsapp-baas
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your settings:
   ```env
   PORT=3000
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/whatsapp-baas
   JWT_SECRET=your-super-secret-jwt-key-here
   ```

4. **Seed sample data** *(optional)*
   ```bash
   npm run seed
   ```
   Creates a demo restaurant "Chez Marie" with sample menu and user:
   - **Email**: `marie@test.com`
   - **Password**: `password123`

5. **Start the server**
   ```bash
   # Development mode (with auto-reload)
   npm run dev

   # Production mode
   npm start
   ```

6. **Connect WhatsApp**
   - Scan the QR code printed in your terminal with WhatsApp
   - Go to WhatsApp > Linked Devices > Link a Device

7. **Access the dashboard**
   - Open `http://localhost:3000` in your browser
   - Login with the seed credentials or create a new business

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with email/password |

### Businesses
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| GET | `/api/businesses` | ❌ | List all businesses |
| POST | `/api/businesses` | ❌ | Onboard new business |
| PUT | `/api/businesses/me` | ✅ | Update current business |

### Menu Management
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| GET | `/api/menu/categories` | ✅ | List categories |
| POST | `/api/menu/categories` | ✅ | Create category |
| PATCH | `/api/menu/categories/:id` | ✅ | Update category |
| DELETE | `/api/menu/categories/:id` | ✅ | Delete category (+ products) |
| GET | `/api/menu/products` | ✅ | List products |
| POST | `/api/menu/products` | ✅ | Create product |
| PATCH | `/api/menu/products/:id` | ✅ | Update product |
| DELETE | `/api/menu/products/:id` | ✅ | Delete product |

### Orders
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| GET | `/api/orders` | ✅ | List orders (optional `?status=` filter) |
| PATCH | `/api/orders/:orderId/status` | ✅ | Update order status + notify customer |

---

## 🤖 WhatsApp Bot Flow

```
Customer sends "Hi" or "Menu"
         ↓
    Welcome message + Main menu
         ↓
    [1] View Menu  →  Browse categories → Select products → Add to cart
         ↓
    Type "commander" (order)
         ↓
    Enter name → Enter address
         ↓
    Payment instructions (MTN MoMo)
         ↓
    Type "confirmer" → Order created ✅
         ↓
    Owner notified via WhatsApp
```

### Supported Commands
- `menu`, `hi`, `bonjour` - Start ordering
- `1` - View menu categories
- `2` - Check order status
- `commander` - Proceed to checkout
- `confirmer` - Confirm order
- `0` - Go back (in product selection)

---

## 📁 Project Structure

```
whatsapp-baas/
├── src/
│   ├── index.js                 # Express app entry point
│   ├── api/
│   │   ├── auth.js              # Authentication endpoints
│   │   ├── businesses.js        # Business management
│   │   ├── menu.js              # Menu CRUD endpoints
│   │   └── orders.js            # Order management
│   ├── bot/
│   │   ├── sessionManager.js    # WhatsApp session lifecycle
│   │   ├── messageHandler.js    # Bot conversation flow
│   │   └── notifyOwner.js       # Owner notifications
│   └── models/
│       ├── Business.js          # Tenant/restaurant model
│       ├── User.js              # Dashboard user model
│       ├── Category.js          # Menu category model
│       ├── Product.js           # Menu item model
│       ├── Order.js             # Order model
│       ├── Customer.js          # Customer registry
│       └── ConversationSession.js # Bot state machine
├── dashboard/
│   └── index.html               # Admin dashboard SPA
├── sessions/                    # WhatsApp auth sessions (gitignored)
├── seed.js                      # Database seeder
├── .env.example                 # Environment variables template
└── package.json
```

---

## 🎯 Use Cases

- **Restaurants** - Accept orders via WhatsApp without building a custom app
- **Cloud kitchens** - Manage delivery operations from a single dashboard
- **Food trucks** - Take pre-orders before customers arrive
- **Catering services** - Handle custom orders and special requests

---

## 🔒 Security Notes

- Passwords are hashed with bcrypt
- JWT tokens expire after 7 days
- All queries are scoped to `businessId` (multi-tenant isolation)
- WhatsApp sessions stored on disk (gitignored)

**Recommended enhancements for production:**
- Add rate limiting (`express-rate-limit`)
- Input validation (`express-validator`)
- Security headers (`helmet`)
- Payment verification automation
- HTTPS enforcement

---

## 🚧 Future Roadmap

- [ ] Automated payment verification (MoMo API integration)
- [ ] Analytics dashboard (sales reports, popular items)
- [ ] Customer loyalty program
- [ ] Multi-language support
- [ ] Subscription billing (premium features)
- [ ] Delivery driver assignment
- [ ] WhatsApp template message support

---

## 📝 License

ISC

---

## 👨‍💻 Author

**Mike**  
GitHub: [@greatmike008](https://github.com/greatmike008)

---

## 🙏 Acknowledgments

- [@whiskeysockets/baileys](https://github.com/WhiskeySockets/Baileys) - Unofficial WhatsApp Web API
- MongoDB Atlas - Cloud database hosting

---

<div align="center">
  <strong>⭐ Star this repo if you found it helpful!</strong>
</div>
