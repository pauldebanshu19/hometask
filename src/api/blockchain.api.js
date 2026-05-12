import client from './client';
import ENDPOINTS from './endpoints';

export const fetchChain = () => client.get(ENDPOINTS.CHAIN);

export const fetchChainValidity = () => client.get(ENDPOINTS.CHAIN_VALID);

export const fetchStats = () => client.get(ENDPOINTS.STATS);

export const fetchPendingTransactions = () =>
  client.get(ENDPOINTS.TRANSACTIONS_PENDING);

export const fetchAllTransactions = () =>
  client.get(ENDPOINTS.TRANSACTIONS_ALL);

/**
 * Search confirmed transactions by partial addresses, amount range, and date range.
 * Empty / null / undefined values are stripped before the request is sent.
 *
 * @param {Object} [filters]
 * @param {string} [filters.fromAddress] - Partial, case-insensitive sender filter.
 * @param {string} [filters.toAddress]   - Partial, case-insensitive recipient filter.
 * @param {number|string} [filters.minAmount] - Inclusive minimum amount.
 * @param {number|string} [filters.maxAmount] - Inclusive maximum amount.
 * @param {number|string} [filters.startDate] - Inclusive Unix-ms lower bound.
 * @param {number|string} [filters.endDate]   - Inclusive Unix-ms upper bound.
 * @returns {Promise<{ success: boolean, results: Object[], count: number }>}
 */
export const searchTransactions = (filters = {}) => {
  const params = {};
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params[key] = value;
    }
  });
  return client.get(ENDPOINTS.TRANSACTIONS_SEARCH, { params });
};

export const addTransaction = (fromAddress, toAddress, amount) =>
  client.post(ENDPOINTS.TRANSACTIONS, { fromAddress, toAddress, amount });

export const mineBlock = (miningRewardAddress = 'miner1') =>
  client.post(ENDPOINTS.MINE, { miningRewardAddress });

export const fetchBalance = (address) =>
  client.get(ENDPOINTS.balance(address));

export const fetchDashboard = () =>
  Promise.all([fetchChain(), fetchStats()]).then(([chainData, statsData]) => ({
    chainData,
    statsData,
  }));
