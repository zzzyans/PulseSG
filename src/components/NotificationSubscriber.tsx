// src/components/NotificationSubscriber.tsx
"use client";

import React, { useState } from "react";

export default function NotificationSubscriber() {
  const [status, setStatus] = useState("Idle");
  const [phoneNumber, setPhoneNumber] = useState(""); // State for the phone number input

  const handleSubscribe = async () => {
    if (!phoneNumber || !/^\+\d{10,15}$/.test(phoneNumber)) {
      setStatus("Please enter a valid phone number with country code (e.g., +6512345678).");
      return;
    }
  
    setStatus("Subscribing...");
    try {
      const location = "Woodgrove View / Woodlands Ave 1 (Blk 307, 308, 340, 341) / Woodlands St 31 (Blk 304, 310, 311, 312, 313, 314, 316, 317, 318, 319) / Woodlands St 32 (Blk 320, 322, 323, 326, 329, 344, 345, 346) / Woodlands St 41 (Blk 402, 408, 418, 419, 420)";
      const region = "north"; 
  
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber, location, region }),
      });
      const result = await response.json().catch(() => ({}));

      // 503 means SMS is switched off in the public demo; show the server's explanation.
      if (!response.ok && response.status !== 503) {
        throw new Error(`Server responded with status: ${response.status}`);
      }
      setStatus(result.message ?? `Subscribed ${phoneNumber} for region: ${region}!`);
    } catch (error) {
      setStatus("Subscription failed.");
      console.error("Failed to subscribe:", error);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
      <h3 className="font-bold text-lg text-slate-900">SMS Alerts</h3>
      <p className="text-sm text-slate-500 mt-1 mb-4">
        Enter a phone number to simulate a citizen subscribing to dengue and PSI alerts.
      </p>
      <div className="flex flex-col sm:flex-row gap-2 sm:max-w-lg">
        <input
          type="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="+6512345678"
          className="flex-1 p-2 border border-slate-300 rounded-md text-sm"
        />
        <button
          onClick={handleSubscribe}
          className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm hover:bg-blue-700"
        >
          Subscribe
        </button>
      </div>
      {status !== "Idle" && <p className="text-xs text-slate-500 mt-2">{status}</p>}
    </div>
  );
}