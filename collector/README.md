# SWMS Collector Web Portal 🚛

A dedicated web application for waste collection agents connected directly to the **Smart Waste Management System (SWMS)** customer portal backend.

---

## 🌟 Key Features

1. **No Login Required**:
   - Opens directly into active duty mode with live status and assigned pickups.
   - Defaults to the online collector duty profile.

2. **Accept Scheduled Requests**:
   - Lists all upcoming scheduled requests submitted by citizens in real-time.
   - One-click **"Accept & Start Drive"** button.

3. **Live Customer App Simulation**:
   - Accepting a pickup triggers the backend GPS simulator.
   - Waypoints along actual road geometry (OSRM) animate the vehicle's position.
   - Emits real-time Server-Sent Events (SSE) directly to the customer's live tracking view.

4. **Interactive Leaflet Map with Pickup Location**:
   - Visualizes customer location with a custom recyclable marker pin.
   - Displays real-time collector GPS location and dashed road route.
   - Includes **"Open in Google Maps"** navigation button with exact customer coordinates.

5. **Customer OTP / Doorstep PIN Verification**:
   - Once the collector arrives at the doorstep, the customer app displays a 4-digit verification PIN.
   - Collector enters the 4 digits in the **OTP Verification Modal**.
   - Verification completes the pickup legally through the backend state machine, awards customer eco points, and triggers real-time completion alerts.

6. **Full Visual Identity Match**:
   - Same design tokens, typography, badges, pills, and color palette (`#F0EDE6` cream background, `#3E8E41` forest green, `#8BC83F` lime accent, `#1A1B20` dark sidebar) as the customer app.
   - Responsive layout: desktop sidebar and mobile bottom navigation bar.

7. **Additional Features**:
   - **Today's Payout & Pickups**: Summary counter of daily completed pickups and earnings.
   - **Live SSE Event Toasts**: Real-time popups when new requests arrive or statuses update.
   - **Click-to-Call Customer**: Direct phone link for rapid doorstep communication.
   - **Status Journey Timeline**: Complete audit trail of past status events for each pickup.
   - **Offline Detection Banner**: Notifies the collector if internet connectivity drops.

---

## 🚀 Running the App

### 1. Ensure SWMS Backend is Running
From the customer app directory (`SWMS-prod/SWMS-prod`):
```bash
npm run dev
# Running on http://localhost:3000
```

### 2. Start Collector Web App
From `d:\admin3\admin\collector`:
```bash
npm run dev
# Running on http://localhost:5174
```
Or from the root directory:
```bash
npm run collector
```

Open your browser to `http://localhost:5174`.

