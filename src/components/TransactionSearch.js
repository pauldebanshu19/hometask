import React, { useState } from 'react';
import './TransactionSearch.css';
import { searchTransactions } from '../api/blockchain.api';
import { formatTimestamp, formatAmount, formatAddress } from '../utils/formatters';

const EMPTY_FORM = {
  fromAddress: '',
  toAddress: '',
  minAmount: '',
  maxAmount: '',
  startDate: '',
  endDate: '',
};

/**
 * Converts a datetime-local input value ("YYYY-MM-DDTHH:mm") into Unix ms.
 * Returns the original string if empty so the form can show a cleared field.
 */
const toUnixMs = (value) => {
  if (!value) return '';
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : '';
};

/**
 * Controlled-form search panel for confirmed transactions.
 *
 * Renders inputs for `fromAddress`, `toAddress`, `minAmount`, `maxAmount`,
 * `startDate`, `endDate`. On submit, calls `GET /api/transactions/search` via
 * the API client and renders the results, a "No results." state, or a loading
 * state. The **Clear** button resets the form and discards prior results.
 *
 * @returns {JSX.Element}
 */
const TransactionSearch = () => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResults(null);

    try {
      const data = await searchTransactions({
        fromAddress: form.fromAddress,
        toAddress: form.toAddress,
        minAmount: form.minAmount,
        maxAmount: form.maxAmount,
        startDate: toUnixMs(form.startDate),
        endDate: toUnixMs(form.endDate),
      });
      setResults(data.results || []);
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setForm(EMPTY_FORM);
    setResults(null);
    setError('');
  };

  return (
    <div className="transaction-search">
      <h2 className="panel-title">Search Transactions</h2>

      <form onSubmit={handleSubmit} className="search-form">
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="fromAddress">From Address</label>
            <input
              type="text"
              id="fromAddress"
              name="fromAddress"
              value={form.fromAddress}
              onChange={handleChange}
              placeholder="e.g., address1"
            />
          </div>

          <div className="form-group">
            <label htmlFor="toAddress">To Address</label>
            <input
              type="text"
              id="toAddress"
              name="toAddress"
              value={form.toAddress}
              onChange={handleChange}
              placeholder="e.g., address2"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="minAmount">Min Amount</label>
            <input
              type="number"
              id="minAmount"
              name="minAmount"
              value={form.minAmount}
              onChange={handleChange}
              step="0.01"
              min="0"
              placeholder="e.g., 10"
            />
          </div>

          <div className="form-group">
            <label htmlFor="maxAmount">Max Amount</label>
            <input
              type="number"
              id="maxAmount"
              name="maxAmount"
              value={form.maxAmount}
              onChange={handleChange}
              step="0.01"
              min="0"
              placeholder="e.g., 1000"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="startDate">Start Date</label>
            <input
              type="datetime-local"
              id="startDate"
              name="startDate"
              value={form.startDate}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="endDate">End Date</label>
            <input
              type="datetime-local"
              id="endDate"
              name="endDate"
              value={form.endDate}
              onChange={handleChange}
            />
          </div>
        </div>

        {error && <div className="form-message error">{error}</div>}

        <div className="button-row">
          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
          <button type="button" className="clear-button" onClick={handleClear} disabled={loading}>
            Clear
          </button>
        </div>
      </form>

      <div className="search-results">
        {loading && <p className="results-status">Loading...</p>}
        {!loading && results !== null && results.length === 0 && (
          <p className="results-status">No results.</p>
        )}
        {!loading && results !== null && results.length > 0 && (
          <>
            <p className="results-count">{results.length} result(s)</p>
            <ul className="results-list">
              {results.map((tx, idx) => (
                <li key={idx} className="result-item">
                  <div className="result-amount">{formatAmount(tx.amount)}</div>
                  <div className="result-flow">
                    <span className="result-addr">{formatAddress(tx.fromAddress)}</span>
                    <span className="result-arrow">→</span>
                    <span className="result-addr">{formatAddress(tx.toAddress)}</span>
                  </div>
                  <div className="result-time">{formatTimestamp(tx.timestamp)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

export default TransactionSearch;
