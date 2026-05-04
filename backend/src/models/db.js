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
    
    // Skill & Discipline System
    user.xp = 0;
    user.level = 1;
    user.missions = [
      { id: 'sl_trades', title: 'The Disciplined Entry', desc: 'Make 10 trades with a stop-loss set.', progress: 0, target: 10, reward: 500, status: 'IN_PROGRESS' },
      { id: 'hold_win', title: 'Diamond Hands', desc: 'Hold a winning trade for 5 days.', progress: 0, target: 1, reward: 1000, status: 'IN_PROGRESS' },
      { id: 'journal_trades', title: 'The Journalist', desc: 'Add notes to 5 trades.', progress: 0, target: 5, reward: 300, status: 'IN_PROGRESS' },
    ];
    user.riskRules = {
      maxLossPerTrade: 2, // 2%
      maxTradesPerDay: 5,
      cooldownAfterLosses: 2,
    };
    user.unlockedFeatures = ['STOCKS', 'CRYPTO'];
    
    return user;
  },

  updateUser(id, updates) {
    const idx = users.findIndex((u) => u.id === id);
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...updates };
      return users[idx];
    }
    return null;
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
