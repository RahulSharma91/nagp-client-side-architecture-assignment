import React, { useState, useEffect, useRef } from "react";
import "./styles.scss";
import { store, eventBus } from "./shared";

export default function PolicyApp() {
  const [policies, setPolicies] = useState([]);
  const [riskData, setRiskData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [workerReady, setWorkerReady] = useState(false);
  const workerRef = useRef(null);

  useEffect(() => {
    store.seedData();
    const loadedPolicies = store.getPolicies();
    setPolicies(loadedPolicies);

    // Restore selected policy from storage
    const saved = store.getSelectedPolicy();
    if (saved) setSelectedPolicy(saved);

    // ── Web Worker: Risk & Analytics computation ──
    const workerCode = `
      self.onmessage = function(e) {
        const { type, payload } = e.data;
        if (type === 'CALCULATE_RISK') {
          const scores = payload.policies.map(policy => {
            let score = 100;
            if (policy.status === 'due') score -= 30;
            if (policy.status === 'overdue') score -= 60;
            const policyPayments = payload.payments.filter(p => p.policyId === policy.id);
            const latePayments = policyPayments.filter(p => p.late).length;
            score -= latePayments * 10;
            score = Math.max(0, Math.min(100, score));
            const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
            return { id: policy.id, type: policy.type, score, grade };
          });
          const overall = Math.round(scores.reduce((a, b) => a + b.score, 0) / scores.length);
          const grade = overall >= 90 ? 'A' : overall >= 80 ? 'B' : overall >= 70 ? 'C' : overall >= 60 ? 'D' : 'F';
          self.postMessage({ type: 'RISK_RESULT', payload: { scores, overall, grade } });
        }
        if (type === 'CALCULATE_ANALYTICS') {
          const totalPremium = payload.policies.reduce((sum, p) => sum + p.premium, 0);
          const totalCoverage = payload.policies.reduce((sum, p) => sum + p.coverage, 0);
          const activePolicies = payload.policies.filter(p => p.status === 'active').length;
          const duePolicies = payload.policies.filter(p => p.status === 'due').length;
          const monthlyBreakdown = payload.policies.map(p => ({
            type: p.type, amount: p.premium, percentage: ((p.premium / totalPremium) * 100).toFixed(1)
          }));
          const trend = Array.from({ length: 6 }, (_, i) => {
            const d = new Date(); d.setMonth(d.getMonth() - (5 - i));
            return { month: d.toLocaleString('default', { month: 'short' }), amount: totalPremium + Math.floor((i - 2) * 15) };
          });
          self.postMessage({ type: 'ANALYTICS_RESULT', payload: { totalPremium, totalCoverage, activePolicies, duePolicies, monthlyBreakdown, trend } });
        }
      };
    `;
    const blob = new Blob([workerCode], { type: "application/javascript" });
    const workerUrl = URL.createObjectURL(blob);
    workerRef.current = new Worker(workerUrl);
    setWorkerReady(true);

    workerRef.current.onmessage = (e) => {
      const { type, payload } = e.data;
      if (type === "RISK_RESULT") setRiskData(payload);
      if (type === "ANALYTICS_RESULT") setAnalytics(payload);
    };

    workerRef.current.postMessage({ type: "CALCULATE_RISK", payload: { policies: loadedPolicies, payments: store.getPayments() } });
    workerRef.current.postMessage({ type: "CALCULATE_ANALYTICS", payload: { policies: loadedPolicies, payments: store.getPayments() } });

    // Listen for payment events from mfe-payment
    const unsub = eventBus.on("PAYMENT_COMPLETED", (data) => {
      workerRef.current?.postMessage({ type: "CALCULATE_RISK", payload: { policies: loadedPolicies, payments: store.getPayments() } });
      setPolicies((prev) =>
        prev.map((p) => (p.id === data.policyId ? { ...p, status: "active" } : p))
      );
    });

    return () => {
      workerRef.current?.terminate();
      URL.revokeObjectURL(workerUrl);
      unsub();
    };
  }, []);

  const handlePayNow = (policy, e) => {
    e.stopPropagation();
    setSelectedPolicy(policy);
    store.setSelectedPolicy(policy);
    // Cross-MFE communication: tell payment MFE which policy to pay
    eventBus.emit("POLICY_SELECTED", { policy });
  };

  const handleCardClick = (policy) => {
    setSelectedPolicy(policy);
    store.setSelectedPolicy(policy);
    eventBus.emit("POLICY_SELECTED", { policy });
  };

  const formatCurrency = (n) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  if (!policies.length) return <div className="policy-app"><div style={{ padding: 40, color: "#6b7280" }}>Loading policies...</div></div>;

  return (
    <div className="policy-app">
      <div className="policy-header">
        <div className="header-title">
          <h1>My Insurance Policies</h1>
          <p>
            {workerReady ? "✓ Risk engine active" : "Loading risk engine..."} •{" "}
            {policies.length} active policies
          </p>
        </div>
        <div className="risk-badge">
          <div>
            <div className="badge-label">Risk Score</div>
            {riskData ? (
              <>
                <span className="badge-score">{riskData.overall}</span>
                <span className="badge-grade"> / Grade {riskData.grade}</span>
              </>
            ) : (
              <div className="loading-pulse" />
            )}
          </div>
        </div>
      </div>

      {analytics && (
        <div className="summary-bar">
          <div className="summary-item">
            <div className="label">Monthly Premium</div>
            <div className="value">{formatCurrency(analytics.totalPremium)}</div>
            <div className="sub">across all policies</div>
          </div>
          <div className="summary-item">
            <div className="label">Total Coverage</div>
            <div className="value">{formatCurrency(analytics.totalCoverage / 1000)}K</div>
            <div className="sub">combined limit</div>
          </div>
          <div className="summary-item">
            <div className="label">Active Policies</div>
            <div className="value">{analytics.activePolicies}</div>
            <div className="sub">of {policies.length} total</div>
          </div>
          <div className="summary-item">
            <div className="label">Due Payments</div>
            <div className="value">{analytics.duePolicies}</div>
            <div className="sub">{analytics.duePolicies > 0 ? "action required" : "all clear"}</div>
          </div>
        </div>
      )}

      <div className="policies-grid">
        {policies.map((policy) => (
          <div
            key={policy.id}
            className={`policy-card ${selectedPolicy?.id === policy.id ? "selected" : ""}`}
            onClick={() => handleCardClick(policy)}
          >
            <div className="card-header">
              <div className="type-info">
                <span className="icon">{policy.icon}</span>
                <div className="type-text">
                  <div className="type">{policy.type}</div>
                  <div className="plan">{policy.plan}</div>
                </div>
              </div>
              <span className={`status-chip ${policy.status}`}>{policy.status}</span>
            </div>
            <div className="card-body">
              <div className="detail highlight">
                <div className="detail-label">Monthly Premium</div>
                <div className="detail-value">{formatCurrency(policy.premium)}</div>
              </div>
              <div className="detail highlight">
                <div className="detail-label">Coverage</div>
                <div className="detail-value">{formatCurrency(policy.coverage / 1000)}K</div>
              </div>
              <div className="detail">
                <div className="detail-label">Due Date</div>
                <div className="detail-value">{new Date(policy.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
              </div>
              <div className="detail">
                <div className="detail-label">Insured</div>
                <div className="detail-value">{policy.insured.length} member{policy.insured.length > 1 ? "s" : ""}</div>
              </div>
            </div>
            <div className="card-footer">
              <span className="policy-id">{policy.id}</span>
              <button
                className={`pay-btn ${policy.status === "due" ? "due-highlight" : ""}`}
                onClick={(e) => handlePayNow(policy, e)}
              >
                {policy.status === "due" ? "Pay Now ⚡" : "Pay Premium"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {analytics && (
        <div className="analytics-section">
          <h2>Spending Analytics</h2>
          <div className="analytics-grid">
            <div className="analytics-card">
              <h3>Premium Breakdown</h3>
              {analytics.monthlyBreakdown.map((item) => (
                <div key={item.type} className="breakdown-row">
                  <span className="breakdown-label">{item.type.split(" ")[0]}</span>
                  <div className="breakdown-bar-wrap">
                    <div className="breakdown-bar" style={{ width: `${item.percentage}%` }} />
                  </div>
                  <span className="breakdown-amount">${item.amount}</span>
                </div>
              ))}
            </div>
            <div className="analytics-card">
              <h3>6-Month Trend</h3>
              <div className="trend-chart">
                {analytics.trend.map((item, i) => {
                  const max = Math.max(...analytics.trend.map((t) => t.amount));
                  const pct = (item.amount / max) * 100;
                  return (
                    <div key={item.month} className="trend-bar-wrap">
                      <div
                        className={`trend-bar ${i === analytics.trend.length - 1 ? "current" : ""}`}
                        style={{ height: `${pct}%` }}
                      />
                      <span className="trend-label">{item.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
