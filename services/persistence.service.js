/**
 * Persistence service for the blockchain singleton.
 *
 * Storage format (`blockchain.json` in project root):
 * {
 *   "version": 1,
 *   "difficulty": <number>,
 *   "miningReward": <number>,
 *   "chain": [
 *     {
 *       "timestamp": <number>,
 *       "previousHash": <string>,
 *       "nonce": <number>,
 *       "hash": <string>,
 *       "transactions": [
 *         { "fromAddress": <string|null>, "toAddress": <string>,
 *           "amount": <number>, "timestamp": <number>, "signature": <string> }
 *       ]
 *     }
 *   ],
 *   "pendingTransactions": [ ...same Transaction shape... ]
 * }
 *
 * Synchronous on purpose: `load` runs at startup before the server begins
 * accepting requests, and `save` runs inside controller success paths where
 * we want the write durable before responding. All file I/O errors are caught
 * and logged — never thrown — so persistence failures cannot crash the server.
 */

const fs = require('fs');
const path = require('path');

const logger = require('../utils/logger');
const { Block, Transaction } = require('../models/blockchain');

const STORAGE_FILE = path.join(__dirname, '..', 'blockchain.json');
const STORAGE_VERSION = 1;

/**
 * Serialise a Transaction-like object to a plain JSON-safe object.
 * @param {Object} tx
 */
const serialiseTransaction = (tx) => ({
  fromAddress: tx.fromAddress,
  toAddress: tx.toAddress,
  amount: tx.amount,
  timestamp: tx.timestamp,
  signature: tx.signature || '',
});

/**
 * Serialise a Block to a plain JSON-safe object.
 * @param {Object} block
 */
const serialiseBlock = (block) => ({
  timestamp: block.timestamp,
  previousHash: block.previousHash,
  nonce: block.nonce,
  hash: block.hash,
  transactions: (block.transactions || []).map(serialiseTransaction),
});

/**
 * Rebuild a Transaction instance, preserving its original timestamp/signature.
 * @param {Object} raw
 * @returns {Transaction}
 */
const hydrateTransaction = (raw) => {
  const tx = new Transaction(raw.fromAddress, raw.toAddress, raw.amount);
  tx.timestamp = raw.timestamp;
  tx.signature = raw.signature || '';
  return tx;
};

/**
 * Rebuild a Block instance, preserving its stored hash/nonce.
 * @param {Object} raw
 * @returns {Block}
 */
const hydrateBlock = (raw) => {
  const transactions = (raw.transactions || []).map(hydrateTransaction);
  const block = new Block(raw.timestamp, transactions, raw.previousHash);
  block.nonce = raw.nonce;
  block.hash = raw.hash;
  return block;
};

/**
 * Shape check on the parsed JSON before we trust it.
 * @param {*} data
 * @returns {boolean}
 */
const isStructurallyValid = (data) => {
  if (!data || typeof data !== 'object') return false;
  if (!Array.isArray(data.chain) || data.chain.length === 0) return false;
  if (!Array.isArray(data.pendingTransactions)) return false;
  return data.chain.every(
    (b) =>
      typeof b === 'object' &&
      b !== null &&
      typeof b.hash === 'string' &&
      typeof b.previousHash === 'string' &&
      typeof b.timestamp === 'number' &&
      Array.isArray(b.transactions)
  );
};

/**
 * Persist the blockchain (chain + pending transactions) to disk.
 * Never throws — logs errors and returns false on failure.
 * @param {Object} blockchain - The Blockchain instance to save.
 * @returns {boolean} true on success, false on failure.
 */
const save = (blockchain) => {
  try {
    const payload = {
      version: STORAGE_VERSION,
      difficulty: blockchain.difficulty,
      miningReward: blockchain.miningReward,
      chain: blockchain.chain.map(serialiseBlock),
      pendingTransactions: blockchain.pendingTransactions.map(serialiseTransaction),
    };
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(payload, null, 2), 'utf8');
    logger.debug(`Persistence: saved chain (${payload.chain.length} blocks)`);
    return true;
  } catch (err) {
    logger.error(`Persistence: save failed — ${err.message}`);
    return false;
  }
};

/**
 * Load blockchain state from disk.
 * @returns {{ chain: Block[], pendingTransactions: Transaction[],
 *             difficulty?: number, miningReward?: number } | null}
 *   Returns null when no file exists, the file is corrupt, or the data fails
 *   integrity checks. Callers should fall back to a fresh chain in that case.
 */
const load = () => {
  let raw;
  try {
    raw = fs.readFileSync(STORAGE_FILE, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      logger.info('Persistence: no saved state, starting fresh');
      return null;
    }
    logger.error(`Persistence: read failed — ${err.message}`);
    return null;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    logger.warn(`Persistence: corrupt JSON, starting fresh — ${err.message}`);
    return null;
  }

  if (!isStructurallyValid(parsed)) {
    logger.warn('Persistence: integrity check failed, starting fresh');
    return null;
  }

  try {
    const chain = parsed.chain.map(hydrateBlock);
    const pendingTransactions = parsed.pendingTransactions.map(hydrateTransaction);
    logger.info(`Persistence: loaded chain (${chain.length} blocks)`);
    return {
      chain,
      pendingTransactions,
      difficulty: parsed.difficulty,
      miningReward: parsed.miningReward,
    };
  } catch (err) {
    logger.warn(`Persistence: hydration failed, starting fresh — ${err.message}`);
    return null;
  }
};

/**
 * Delete the saved state file. Useful for tests / manual reset.
 * Never throws.
 * @returns {boolean}
 */
const clear = () => {
  try {
    fs.unlinkSync(STORAGE_FILE);
    logger.info('Persistence: cleared saved state');
    return true;
  } catch (err) {
    if (err.code === 'ENOENT') return true;
    logger.error(`Persistence: clear failed — ${err.message}`);
    return false;
  }
};

module.exports = { save, load, clear, STORAGE_FILE };
