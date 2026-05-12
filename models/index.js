const config = require('../config');
const logger = require('../utils/logger');
const persistence = require('../services/persistence.service');
const { Blockchain, Block, Transaction } = require('./blockchain');

const blockchain = new Blockchain(
  config.blockchain.difficulty,
  config.blockchain.miningReward
);

/**
 * Seeds the blockchain with demo data when persistence has no prior state
 * and the SEED_DEMO_DATA config is enabled.
 */
const seedDemoData = () => {
  if (!config.demoData.enabled) {
    return;
  }

  for (const { from, to, amount } of config.demoData.transactions) {
    blockchain.addTransaction(new Transaction(from, to, amount));
  }

  if (blockchain.pendingTransactions.length > 0) {
    blockchain.minePendingTransactions(config.blockchain.initialMinerAddress);
    logger.info('Seeded demo blockchain data');
  }
};

/**
 * Restore state from disk when available; otherwise seed demo data and
 * write the initial snapshot so subsequent restarts persist as expected.
 */
const initialiseState = () => {
  const saved = persistence.load();

  if (saved) {
    blockchain.chain = saved.chain;
    blockchain.pendingTransactions = saved.pendingTransactions;
    if (typeof saved.difficulty === 'number') blockchain.difficulty = saved.difficulty;
    if (typeof saved.miningReward === 'number') blockchain.miningReward = saved.miningReward;
    return;
  }

  seedDemoData();
  persistence.save(blockchain);
};

initialiseState();

/**
 * Wrap a method on the blockchain so it persists state after a successful
 * invocation. Persistence failures are swallowed inside `persistence.save`,
 * so the original return value still propagates.
 */
const wrapWithPersistence = (methodName) => {
  const original = blockchain[methodName].bind(blockchain);
  blockchain[methodName] = (...args) => {
    const result = original(...args);
    persistence.save(blockchain);
    return result;
  };
};

wrapWithPersistence('addTransaction');
wrapWithPersistence('minePendingTransactions');

module.exports = {
  blockchain,
  Blockchain,
  Block,
  Transaction,
};
