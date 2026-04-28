// In-memory store (replace with PostgreSQL in production)
const users = [];
const portfolios = new Map();
const orders = [];
const trades = [];
const watchlists = new Map();
const alerts = [];

export const db = {
  users,
  portfolios,
  orders,
  trades,
  watchlists,
  alerts,

  findUserByEmail(email) {
    return users.find((u) => u.email === email);
  },

  findUserById(id) {
    return users.find((u) => u.id === id);
  },

  createUser(user) {
    users.push(user);
    // Initialize portfolio with $100,000 virtual cash
    portfolios.set(user.id, {
      userId: user.id,
      cash: 100000,
      initialCash: 100000,
      holdings: [],
      createdAt: new Date().toISOString(),
    });
    // Initialize empty watchlist
    watchlists.set(user.id, []);
    return user;
  },

  getPortfolio(userId) {
    return portfolios.get(userId);
  },

  updatePortfolio(userId, portfolio) {
    portfolios.set(userId, portfolio);
  },

  getOrders(userId) {
    return orders.filter((o) => o.userId === userId);
  },

  addOrder(order) {
    orders.push(order);
    return order;
  },

  updateOrder(orderId, updates) {
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx !== -1) {
      orders[idx] = { ...orders[idx], ...updates };
      return orders[idx];
    }
    return null;
  },

  getTrades(userId) {
    return trades.filter((t) => t.userId === userId);
  },

  addTrade(trade) {
    trades.push(trade);
    return trade;
  },

  getWatchlist(userId) {
    return watchlists.get(userId) || [];
  },

  setWatchlist(userId, list) {
    watchlists.set(userId, list);
  },

  getAlerts(userId) {
    return alerts.filter((a) => a.userId === userId);
  },

  addAlert(alert) {
    alerts.push(alert);
    return alert;
  },

  removeAlert(alertId) {
    const idx = alerts.findIndex((a) => a.id === alertId);
    if (idx !== -1) {
      alerts.splice(idx, 1);
      return true;
    }
    return false;
  },
};
