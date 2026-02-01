/**
 * Database Seed Script
 *
 * Populates the database with sample news articles for testing.
 *
 * Usage:
 *   tsx src/db/seed.ts
 */

import { db } from './client.js';
import { news } from './schema.js';

const sampleNews = [
  {
    title: 'Bitcoin Surges Past $100,000 Mark',
    content: 'Bitcoin has reached a historic milestone, surpassing $100,000 for the first time...',
    summary: 'Bitcoin breaks six-figure threshold amid institutional adoption',
    source: 'CoinDesk',
    originalUrl: 'https://coindesk.com/bitcoin-100k-milestone',
    category: 'MARKET_UPDATE',
    impactDirection: 'bullish',
    impactStrength: 'high',
    impactReasoning: 'Historic price level breakthrough signals strong institutional demand',
    relatedCoins: ['BTC'],
  },
  {
    title: 'SEC Approves Bitcoin ETF Applications',
    content: 'The Securities and Exchange Commission has approved multiple spot Bitcoin ETF applications...',
    summary: 'Regulatory approval opens doors for mainstream institutional investment',
    source: 'Bloomberg',
    originalUrl: 'https://bloomberg.com/sec-bitcoin-etf-approval',
    category: 'REGULATORY',
    impactDirection: 'bullish',
    impactStrength: 'high',
    impactReasoning: 'ETF approval provides traditional finance access to Bitcoin exposure',
    relatedCoins: ['BTC'],
  },
  {
    title: 'Ethereum Layer 2 Scaling Solution Reduces Fees by 99%',
    content: 'A new Layer 2 scaling solution has launched on Ethereum, dramatically reducing transaction costs...',
    summary: 'Major scalability improvement could boost Ethereum adoption',
    source: 'CryptoSlate',
    originalUrl: 'https://cryptoslate.com/ethereum-l2-scaling',
    category: 'TECHNICAL',
    impactDirection: 'bullish',
    impactStrength: 'medium',
    impactReasoning: 'Lower fees improve user experience and DeFi accessibility',
    relatedCoins: ['ETH'],
  },
  {
    title: 'Major Exchange Reports Security Incident',
    content: 'A leading cryptocurrency exchange has reported a security breach affecting user funds...',
    summary: 'Security concerns raise market volatility',
    source: 'The Block',
    originalUrl: 'https://theblock.com/exchange-security-breach',
    category: 'SECURITY',
    impactDirection: 'bearish',
    impactStrength: 'high',
    impactReasoning: 'Exchange hacks typically trigger short-term market panic and sell pressure',
    relatedCoins: ['BTC', 'ETH'],
  },
  {
    title: 'Federal Reserve Signals Interest Rate Cuts',
    content: 'The Federal Reserve has indicated potential interest rate reductions in the coming months...',
    summary: 'Monetary policy shift could benefit risk assets including cryptocurrencies',
    source: 'Reuters',
    originalUrl: 'https://reuters.com/fed-rate-cuts-signaled',
    category: 'MACRO',
    impactDirection: 'bullish',
    impactStrength: 'medium',
    impactReasoning: 'Lower interest rates typically increase investment in risk assets',
    relatedCoins: ['BTC', 'ETH'],
  },
];

async function seed() {
  console.log('Starting database seed...');
  console.log(`Inserting ${sampleNews.length} sample news articles...`);

  try {
    // Insert sample data
    await db.insert(news).values(sampleNews);

    console.log('Database seeded successfully!');
    console.log('');
    console.log('Sample data includes:');
    console.log('  - Market updates (price milestones)');
    console.log('  - Regulatory news (ETF approvals)');
    console.log('  - Technical developments (scaling solutions)');
    console.log('  - Security incidents (exchange hacks)');
    console.log('  - Macro economic events (Fed policies)');
    console.log('');
    console.log('You can now start the application with: npm run dev');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
