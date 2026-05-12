const { blockchain, Transaction } = require('../models');
const { sendSuccess, sendCreated, sendError } = require('../utils/response');
const { isValidAddress, isValidAmount, sanitizeAddress, sanitizeAmount } = require('../utils/validator');

const addTransaction = (req, res, next) => {
  try {
    const { fromAddress, toAddress, amount } = req.body;

    if (!isValidAddress(fromAddress) || !isValidAddress(toAddress)) {
      return sendError(res, 'Invalid wallet address format', 400);
    }

    if (!isValidAmount(amount)) {
      return sendError(res, 'Amount must be a positive number', 400);
    }

    const transaction = new Transaction(
      sanitizeAddress(fromAddress),
      sanitizeAddress(toAddress),
      sanitizeAmount(amount)
    );

    blockchain.addTransaction(transaction);

    sendCreated(res, {
      message: 'Transaction added to pending pool',
      transaction,
    });
  } catch (err) {
    next(err);
  }
};

const getPendingTransactions = (req, res) => {
  sendSuccess(res, {
    pendingTransactions: blockchain.pendingTransactions,
    count: blockchain.pendingTransactions.length,
  });
};

const getAllTransactions = (req, res) => {
  const transactions = blockchain.getAllTransactions();
  sendSuccess(res, { transactions, count: transactions.length });
};

/**
 * Parses an optional numeric query param. Returns a discriminated result so
 * the caller can short-circuit with a 400 instead of throwing.
 *
 * @param {string|undefined} raw - Raw query string value.
 * @param {string} label - Human-readable param name used in error messages.
 * @param {{ allowNegative?: boolean }} [options]
 * @returns {{ ok: true, value: number|undefined } | { ok: false, error: string }}
 */
const parseOptionalNumber = (raw, label, { allowNegative = false } = {}) => {
  if (raw === undefined || raw === '') return { ok: true, value: undefined };
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return { ok: false, error: `${label} must be a number` };
  }
  if (!allowNegative && parsed < 0) {
    return { ok: false, error: `${label} must be non-negative` };
  }
  return { ok: true, value: parsed };
};

/**
 * GET /api/transactions/search
 *
 * Optional query params: `fromAddress`, `toAddress`, `minAmount`, `maxAmount`,
 * `startDate`, `endDate`. Address filters are case-insensitive partial
 * matches; date filters are Unix ms inclusive bounds. Iterates every
 * confirmed transaction in the chain (not pending). Rejects non-numeric or
 * negative amount/date values with a 400.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const searchTransactions = (req, res, next) => {
  try {
    const { fromAddress, toAddress } = req.query;

    const minAmount = parseOptionalNumber(req.query.minAmount, 'minAmount');
    if (!minAmount.ok) return sendError(res, minAmount.error, 400);

    const maxAmount = parseOptionalNumber(req.query.maxAmount, 'maxAmount');
    if (!maxAmount.ok) return sendError(res, maxAmount.error, 400);

    const startDate = parseOptionalNumber(req.query.startDate, 'startDate');
    if (!startDate.ok) return sendError(res, startDate.error, 400);

    const endDate = parseOptionalNumber(req.query.endDate, 'endDate');
    if (!endDate.ok) return sendError(res, endDate.error, 400);

    const fromNeedle = typeof fromAddress === 'string' ? fromAddress.trim().toLowerCase() : '';
    const toNeedle = typeof toAddress === 'string' ? toAddress.trim().toLowerCase() : '';

    const results = blockchain.getAllTransactions().filter((tx) => {
      if (fromNeedle) {
        const from = (tx.fromAddress || '').toLowerCase();
        if (!from.includes(fromNeedle)) return false;
      }
      if (toNeedle) {
        const to = (tx.toAddress || '').toLowerCase();
        if (!to.includes(toNeedle)) return false;
      }
      if (minAmount.value !== undefined && tx.amount < minAmount.value) return false;
      if (maxAmount.value !== undefined && tx.amount > maxAmount.value) return false;
      if (startDate.value !== undefined && tx.timestamp < startDate.value) return false;
      if (endDate.value !== undefined && tx.timestamp > endDate.value) return false;
      return true;
    });

    sendSuccess(res, { results, count: results.length });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  addTransaction,
  getPendingTransactions,
  getAllTransactions,
  searchTransactions,
};
