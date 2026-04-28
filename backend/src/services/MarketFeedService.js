import { tickPrices, livePrices } from './MarketDataService.js';

export class MarketFeedService {
  constructor(io) {
    this.io = io;
    this.interval = null;
  }

  start() {
    this.interval = setInterval(() => {
      tickPrices();
      for (const [symbol, priceData] of Object.entries(livePrices)) {
        this.io.to(`price:${symbol}`).emit('price_update', priceData);
      }
      this.io.emit('all_prices', livePrices);
    }, 1000);
    console.log('📊 Market feed service started');
  }

  stop() {
    if (this.interval) clearInterval(this.interval);
  }
}
