// Cross-MFE Communication via Custom Event Bus
const createEventBus = () => {
  return {
    emit(event, data) {
      window.dispatchEvent(new CustomEvent(`nagpinsure:${event}`, { detail: data }));
    },
    on(event, callback) {
      const handler = (e) => callback(e.detail);
      window.addEventListener(`nagpinsure:${event}`, handler);
      return () => window.removeEventListener(`nagpinsure:${event}`, handler);
    },
  };
};

if (!window.__NAGPINSURE_BUS__) {
  window.__NAGPINSURE_BUS__ = createEventBus();
}

export const eventBus = window.__NAGPINSURE_BUS__;

export const store = {
  getUser: () => JSON.parse(localStorage.getItem("ni_user") || "null"),
  setUser: (user) => localStorage.setItem("ni_user", JSON.stringify(user)),
  getPolicies: () => JSON.parse(localStorage.getItem("ni_policies") || "[]"),
  setPolicies: (p) => localStorage.setItem("ni_policies", JSON.stringify(p)),
  getPayments: () => JSON.parse(localStorage.getItem("ni_payments") || "[]"),
  addPayment: (payment) => {
    const payments = store.getPayments();
    payments.unshift(payment);
    localStorage.setItem("ni_payments", JSON.stringify(payments));
  },
  getSelectedPolicy: () => JSON.parse(localStorage.getItem("ni_selected_policy") || "null"),
  setSelectedPolicy: (p) => localStorage.setItem("ni_selected_policy", JSON.stringify(p)),
  seedData: () => {
    if (!store.getUser()) {
      store.setUser({ id: "U001", name: "Rahul Sharma", email: "rahul.sharma@nagpinsure.com", memberSince: "2021" });
    }
    if (!store.getPolicies().length) {
      store.setPolicies([
        {
          id: "POL-2024-001",
          type: "Health Insurance",
          plan: "Platinum Plus",
          status: "active",
          premium: 420,
          dueDate: "2025-04-15",
          coverage: 500000,
          nextReview: "2026-01-01",
          insured: ["Rahul Sharma", "Priya Sharma"],
          icon: "🏥",
        },
        {
          id: "POL-2024-002",
          type: "Auto Insurance",
          plan: "Comprehensive",
          status: "active",
          premium: 185,
          dueDate: "2025-03-28",
          coverage: 100000,
          nextReview: "2025-09-01",
          insured: ["Rahul Sharma"],
          icon: "🚗",
        },
        {
          id: "POL-2024-003",
          type: "Home Insurance",
          plan: "Elite Shield",
          status: "due",
          premium: 310,
          dueDate: "2025-03-10",
          coverage: 750000,
          nextReview: "2025-06-01",
          insured: ["Rahul Sharma", "Priya Sharma"],
          icon: "🏠",
        },
        {
          id: "POL-2024-004",
          type: "Life Insurance",
          plan: "Term 30",
          status: "active",
          premium: 95,
          dueDate: "2025-05-01",
          coverage: 1000000,
          nextReview: "2026-03-01",
          insured: ["Rahul Sharma"],
          icon: "❤️",
        },
      ]);
    }
  },
};
