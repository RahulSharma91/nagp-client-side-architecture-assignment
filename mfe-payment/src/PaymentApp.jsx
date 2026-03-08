import React, { useState, useEffect } from "react";
import "./styles.scss";
import { store, eventBus } from "./shared";

function formatCard(val) {
  return val.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}
function formatExpiry(val) {
  return val.replace(/\D/g, "").slice(0, 4).replace(/^(\d{2})(\d)/, "$1/$2");
}
function getCardType(num) {
  const n = num.replace(/\s/g, "");
  if (/^4/.test(n)) return "💳 Visa";
  if (/^5[1-5]/.test(n)) return "💳 MC";
  if (/^3[47]/.test(n)) return "💳 Amex";
  return "💳";
}

export default function PaymentApp() {
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState({ name: "", card: "", expiry: "", cvv: "", method: "card" });
  const [errors, setErrors] = useState({});
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    store.seedData();
    setPayments(store.getPayments());

    // Restore selected policy
    const saved = store.getSelectedPolicy();
    if (saved) setSelectedPolicy(saved);

    // Cross-MFE: listen for policy selection from mfe-policy
    const unsub = eventBus.on("POLICY_SELECTED", ({ policy }) => {
      setSelectedPolicy(policy);
    });

    return () => unsub();
  }, []);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Cardholder name required";
    if (form.method === "card") {
      const cardNum = form.card.replace(/\s/g, "");
      if (cardNum.length < 16) errs.card = "Enter valid 16-digit card number";
      if (form.expiry.length < 5) errs.expiry = "Enter expiry (MM/YY)";
      if (form.cvv.length < 3) errs.cvv = "Enter 3-digit CVV";
    }
    return errs;
  };

  const handleSubmit = async () => {
    if (!selectedPolicy) return;
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setProcessing(true);

    // Simulate payment processing
    await new Promise((r) => setTimeout(r, 2000));

    const payment = {
      id: `PAY-${Date.now()}`,
      policyId: selectedPolicy.id,
      policyType: selectedPolicy.type,
      amount: selectedPolicy.premium,
      date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
      method: form.method === "card" ? `••••${form.card.replace(/\s/g, "").slice(-4)}` : form.method,
      status: "success",
    };

    store.addPayment(payment);
    setPayments(store.getPayments());

    // Cross-MFE: notify policy MFE that payment was made
    eventBus.emit("PAYMENT_COMPLETED", { policyId: selectedPolicy.id, amount: selectedPolicy.premium });

    setProcessing(false);
    setSuccess(payment);
    setForm({ name: "", card: "", expiry: "", cvv: "", method: "card" });
  };

  return (
    <div className="payment-app">
      <div className="payment-header">
        <div className="header-title">
          <h1>Pay Premium</h1>
          <p>Secure, encrypted payment processing</p>
        </div>
      </div>

      <div className="payment-layout">
        <div className="payment-form-section">
          {selectedPolicy ? (
            <div className="selected-policy-banner">
              <span className="policy-icon">{selectedPolicy.icon}</span>
              <div className="policy-info">
                <div className="policy-type">{selectedPolicy.type} — {selectedPolicy.plan}</div>
                <div className="policy-id">{selectedPolicy.id}</div>
              </div>
              <div className="policy-amount">
                <div className="amount">${selectedPolicy.premium}</div>
                <div className="freq">/ month</div>
              </div>
            </div>
          ) : (
            <div className="no-policy-state">
              <div className="icon">←</div>
              <p>Select a policy from the Policies tab to pay its premium</p>
            </div>
          )}

          <div className="form-card">
            <h2>Payment Details</h2>

            <div className="form-group">
              <label>Payment Method</label>
              <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                <option value="card">Credit / Debit Card</option>
                <option value="ach">Bank Transfer (ACH)</option>
                <option value="wallet">Digital Wallet</option>
              </select>
            </div>

            <div className="form-group">
              <label>Cardholder / Account Name</label>
              <input
                placeholder="Full name on card"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={errors.name ? "error" : ""}
              />
              {errors.name && <div className="error-msg">{errors.name}</div>}
            </div>

            {form.method === "card" && (
              <>
                <div className="form-group">
                  <label>Card Number</label>
                  <div className="card-number-wrapper">
                    <input
                      placeholder="1234 5678 9012 3456"
                      value={form.card}
                      onChange={(e) => setForm({ ...form, card: formatCard(e.target.value) })}
                      className={errors.card ? "error" : ""}
                    />
                    <span className="card-type">{form.card ? getCardType(form.card) : "💳"}</span>
                  </div>
                  {errors.card && <div className="error-msg">{errors.card}</div>}
                  <div className="card-icons"><span>💳</span><span>🏦</span><span>🛡️</span></div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Expiry Date</label>
                    <input
                      placeholder="MM/YY"
                      value={form.expiry}
                      onChange={(e) => setForm({ ...form, expiry: formatExpiry(e.target.value) })}
                      className={errors.expiry ? "error" : ""}
                    />
                    {errors.expiry && <div className="error-msg">{errors.expiry}</div>}
                  </div>
                  <div className="form-group">
                    <label>CVV</label>
                    <input
                      placeholder="123"
                      maxLength={4}
                      value={form.cvv}
                      onChange={(e) => setForm({ ...form, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                      className={errors.cvv ? "error" : ""}
                    />
                    {errors.cvv && <div className="error-msg">{errors.cvv}</div>}
                  </div>
                </div>
              </>
            )}

            <button
              className={`submit-btn ${processing ? "processing" : ""}`}
              onClick={handleSubmit}
              disabled={processing || !selectedPolicy}
            >
              {processing ? (
                <><span>⏳</span> Processing Payment...</>
              ) : (
                <><span>🔒</span> Pay {selectedPolicy ? `$${selectedPolicy.premium}` : "Premium"}</>
              )}
            </button>
            <div className="security-note">🔐 256-bit SSL encrypted · PCI DSS compliant</div>
          </div>
        </div>

        <div className="payment-sidebar">
          <div className="history-card">
            <h2>Payment History</h2>
            {payments.length === 0 ? (
              <div className="empty-history">No payments yet</div>
            ) : (
              payments.slice(0, 8).map((p) => (
                <div key={p.id} className="payment-record">
                  <div className={`record-icon ${p.status}`}>
                    {p.status === "success" ? "✅" : "⏳"}
                  </div>
                  <div className="record-info">
                    <div className="record-type">{p.policyType}</div>
                    <div className="record-date">{p.date} · {p.method}</div>
                  </div>
                  <div className="record-amount">${p.amount}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {success && (
        <div className="success-overlay" onClick={() => setSuccess(null)}>
          <div className="success-modal" onClick={(e) => e.stopPropagation()}>
            <div className="success-icon">🎉</div>
            <h2>Payment Successful!</h2>
            <p>Your premium has been processed successfully.</p>
            <div className="success-amount">${success.amount}</div>
            <p style={{ fontSize: "0.8rem", color: "#6b7280", marginBottom: 24 }}>
              Reference: {success.id}
            </p>
            <button className="close-btn" onClick={() => setSuccess(null)}>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
