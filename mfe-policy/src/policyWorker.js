// Web Worker: Policy Risk & Analytics Calculator
// Runs heavy computation off the main thread

self.onmessage = function (e) {
  const { type, payload } = e.data;

  if (type === "CALCULATE_RISK") {
    const result = calculateRiskScore(payload.policies, payload.payments);
    self.postMessage({ type: "RISK_RESULT", payload: result });
  }

  if (type === "CALCULATE_ANALYTICS") {
    const result = calculateAnalytics(payload.policies, payload.payments);
    self.postMessage({ type: "ANALYTICS_RESULT", payload: result });
  }
};

function calculateRiskScore(policies, payments) {
  // Simulate heavy computation with risk modeling
  const scores = policies.map((policy) => {
    let score = 100;

    // Deduct for overdue policies
    if (policy.status === "due") score -= 30;
    if (policy.status === "overdue") score -= 60;

    // Payment history analysis
    const policyPayments = payments.filter((p) => p.policyId === policy.id);
    const latePayments = policyPayments.filter((p) => p.late).length;
    score -= latePayments * 10;

    // Coverage adequacy
    const coverageRatio = policy.coverage / (policy.premium * 12 * 20);
    if (coverageRatio > 10) score += 5;

    // Clamp 0-100
    score = Math.max(0, Math.min(100, score));

    return { id: policy.id, type: policy.type, score, grade: getGrade(score) };
  });

  const overall = Math.round(scores.reduce((a, b) => a + b.score, 0) / scores.length);

  return { scores, overall, grade: getGrade(overall) };
}

function calculateAnalytics(policies, payments) {
  const totalPremium = policies.reduce((sum, p) => sum + p.premium, 0);
  const totalCoverage = policies.reduce((sum, p) => sum + p.coverage, 0);
  const activePolicies = policies.filter((p) => p.status === "active").length;
  const duePolicies = policies.filter((p) => p.status === "due").length;

  // Monthly spend breakdown
  const monthlyBreakdown = policies.map((p) => ({
    type: p.type,
    amount: p.premium,
    percentage: ((p.premium / totalPremium) * 100).toFixed(1),
  }));

  // Payment trend (last 6 months simulated)
  const trend = Array.from({ length: 6 }, (_, i) => {
    const month = new Date();
    month.setMonth(month.getMonth() - (5 - i));
    return {
      month: month.toLocaleString("default", { month: "short" }),
      amount: totalPremium + Math.floor(Math.random() * 50 - 25),
    };
  });

  return { totalPremium, totalCoverage, activePolicies, duePolicies, monthlyBreakdown, trend };
}

function getGrade(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}
