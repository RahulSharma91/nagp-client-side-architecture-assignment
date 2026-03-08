# 🛡️ InsureVault — Micro-Frontend Insurance Platform

A production-grade MFE application for an insurance company, enabling policyholders to **view insurance details** and **pay premiums**. Built with React 18, Webpack 5 Module Federation, SCSS, and Web Workers.

---

## 📁 Project Structure

```
insurance-mfe/
├── container/          # Shell app — orchestrates MFEs (Port 3000)
├── mfe-policy/         # MFE 1 — Policy list, risk scoring, analytics (Port 3001)
├── mfe-payment/        # MFE 2 — Premium payment + payment history (Port 3002)
└── docs/               # High Level Design document
```

---

## 🏗️ Architecture

| App | Port | Role |
|-----|------|------|
| Container | 3000 | Shell — Navbar, routing, MFE host |
| mfe-policy | 3001 | Remote — Policy cards, web worker risk engine |
| mfe-payment | 3002 | Remote — Payment form, transaction history |

**Module Federation:** The container consumes `mfePolicy/PolicyApp` and `mfePayment/PaymentApp` as remote components via Webpack 5 Module Federation.

---

## ✅ Cross-Cutting Concerns

| Concern | Implementation |
|---------|---------------|
| **Web Worker** | `mfe-policy` — Inline blob worker for risk scoring & analytics computation (off-thread) |
| **Webpack Bundling** | Each app has independent `webpack.config.js` with `ModuleFederationPlugin` |
| **CSS Pre-processor** | SCSS (Sass) across all 3 apps with shared design tokens ($primary, $accent, etc.) |
| **Cross-MFE Communication** | Custom Event Bus on `window` using `CustomEvent` API — bidirectional between MFEs |

### Cross-MFE Events
```
mfe-policy  ──[POLICY_SELECTED]──►  mfe-payment   (policy pre-fill on payment form)
mfe-payment ──[PAYMENT_COMPLETED]►  mfe-policy    (triggers risk recalculation via worker)
```

---

## 🚀 Local Deployment

### Prerequisites
- **Node.js** v18 or higher
- **npm** v9 or higher
- **3 terminal windows** (one per app)

### Step-by-Step

**Terminal 1 — Start Policy MFE**
```bash
cd mfe-policy
npm install
npm start
# → Running at http://localhost:3001
```

**Terminal 2 — Start Payment MFE**
```bash
cd mfe-payment
npm install
npm start
# → Running at http://localhost:3002
```

**Terminal 3 — Start Container App**
```bash
cd container
npm install
npm start
# → Running at http://localhost:3000
```

**Open your browser:**
```
http://localhost:3000
```

> ⚠️ **All three servers must be running simultaneously.** The container dynamically loads MFEs from ports 3001 and 3002 at runtime. If an MFE server is stopped, the container will show a graceful error boundary.

---

## 🎯 Usage Guide

1. **View Policies** — The "My Policies" tab shows all 4 insurance policies with status chips (active/due), coverage amounts, and premium costs.
2. **Risk Score** — The Web Worker computes a risk score (0–100 with grade A–F) based on policy statuses. Score appears in the top-right badge after async computation.
3. **Analytics** — Scroll down to see a premium breakdown bar chart and 6-month spend trend — also computed by the Web Worker.
4. **Pay a Premium** — Click "Pay Now" on any policy card. This emits a `POLICY_SELECTED` event.
5. **Navigate to Pay Premium tab** — The payment form will be pre-populated with the selected policy's details.
6. **Fill in payment details** — Card number, expiry (MM/YY), CVV. Supports Visa, Mastercard, and Amex detection.
7. **Submit payment** — A 2-second processing simulation runs, then a success modal appears.
8. **Back on Policies tab** — The policy status updates to "active" and the risk score recalculates.

---

## 🔧 Individual MFE Access

Each MFE can also be run standalone (useful for development):
- **Policy MFE only:** http://localhost:3001
- **Payment MFE only:** http://localhost:3002

---

## 🗄️ Data Storage

No backend required. All data is stored in **browser localStorage**:

| Key | Contents |
|-----|----------|
| `iv_user` | User profile (seeded on first load) |
| `iv_policies` | 4 insurance policies |
| `iv_payments` | Payment transaction history |
| `iv_selected_policy` | Cross-MFE policy handoff |

To reset data: Open DevTools → Application → Local Storage → Clear all `iv_*` keys and refresh.

---

## 🛠️ Build for Production

```bash
# Build each app
cd mfe-policy && npm run build
cd mfe-payment && npm run build
cd container && npm run build
```

Each app's production bundle is in its `dist/` folder. Deploy to static hosting (Netlify, Vercel, S3, etc.) — update the remote URLs in `container/webpack.config.js` to point to the deployed MFE URLs.

---

## 📦 Tech Stack

| Technology | Version | Role |
|-----------|---------|------|
| React | 18.2 | UI framework |
| Webpack | 5.88 | Bundler + Module Federation |
| Sass/SCSS | 1.63 | CSS pre-processor |
| Babel | 7.22 | JSX + ES6+ transpilation |
| Web Workers | Native Browser API | Off-thread computation |
| localStorage | Native Browser API | Client-side persistence |

---

## 📄 Documents

See `docs/InsureVault_HLD.docx` for the complete High Level Design document including architecture diagrams, component designs, data flow, and deployment guide.
