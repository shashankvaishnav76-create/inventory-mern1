# Warehouse & Inventory Management (MERN)

Stack: MongoDB (Mongoose) + Express + React (Vite) + Node.js

## Folder structure
- `server/`  Express API, Mongoose models, seed script
- `client/`  React frontend (pages, components, charts, rule-based insights)

## Local setup
1. Install Node.js 22 LTS and VS Code.
2. Create a free MongoDB Atlas cluster and copy its connection string.
3. Server:
   ```
   cd server
   cp .env.example .env        # then set MONGODB_URI to your Atlas string
   npm install
   npm run seed                # one-time sample data
   npm run dev                 # API on http://localhost:5000
   ```
4. Client (new terminal):
   ```
   cd client
   npm install
   npm run dev                 # app on http://localhost:5173
   ```

## Deploy
- API: Render or Railway. Set `MONGODB_URI` and `CLIENT_ORIGIN` (your Vercel URL).
- Client: Vercel. Set `VITE_API_URL` to the API URL (no trailing slash).

## API routes
- `GET  /api/bootstrap`           all data for the dashboard
- `GET  /api/products`            product list
- `POST /api/products`            create product
- `GET  /api/products/:id`        product detail, movements, purchase orders
- `PUT  /api/products/:id`        edit product (stock changes are logged)
- `GET  /api/movements`           movement history (filter: type, productId)
- `POST /api/movements`           stock in / stock out / transfer
- `GET  /api/purchase-orders`     list
- `POST /api/purchase-orders`     create purchase order
- `POST /api/purchase-orders/:id/receive`  receive into a warehouse (stock in)
