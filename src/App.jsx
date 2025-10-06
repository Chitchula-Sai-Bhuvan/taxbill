import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";

export default function CorporationTaxBillCalculator() {
  const [baseTariff, setBaseTariff] = useState(0);
  const [houseTax, setHouseTax] = useState(0);
  const [drainageTax, setDrainageTax] = useState(0);
  const [maintenanceTax, setMaintenanceTax] = useState(0);
  const [advancePayment, setAdvancePayment] = useState(0);
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [paymentDate, setPaymentDate] = useState(getTodayISO());

  const discountRules = [
    { min: 100000, pct: 10 },
    { min: 50000, pct: 7 },
    { min: 20000, pct: 5 },
    { min: 5000, pct: 2 },
  ];
  const lateFeeMonthlyPct = 1.5;

  const calculations = useMemo(() => {
    const b = sanitizeNumber(baseTariff);
    const h = sanitizeNumber(houseTax);
    const d = sanitizeNumber(drainageTax);
    const m = sanitizeNumber(maintenanceTax);
    const adv = sanitizeNumber(advancePayment);

    const subtotal = round2(b + h + d + m);
    let discountPct = 0;
    for (const rule of discountRules) {
      if (subtotal >= rule.min) {
        discountPct = rule.pct;
        break;
      }
    }

    const discountAmount = round2((discountPct / 100) * subtotal);
    const afterDiscount = round2(subtotal - discountAmount);

    const due = parseDateOrNull(dueDate);
    const pay = parseDateOrNull(paymentDate);
    let daysLate = 0;
    if (due && pay) {
      const diff = Math.floor((pay - due) / (1000 * 60 * 60 * 24));
      daysLate = diff > 0 ? diff : 0;
    }

    const fineRatePerDay = (lateFeeMonthlyPct / 100) / 30;
    const fineAmount = round2(afterDiscount * fineRatePerDay * daysLate);

    const totalBeforeAdvance = round2(afterDiscount + fineAmount);
    const finalPayable = round2(Math.max(0, totalBeforeAdvance - adv));

    return {
      subtotal,
      discountPct,
      discountAmount,
      afterDiscount,
      daysLate,
      fineAmount,
      totalBeforeAdvance,
      finalPayable,
      adv,
    };
  }, [baseTariff, houseTax, drainageTax, maintenanceTax, advancePayment, dueDate, paymentDate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-950 flex items-center justify-center p-8">
      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-12">
        
        {/* Input Section */}
        <div className="backdrop-blur-lg bg-gray-800/70 border border-gray-700 p-10 rounded-3xl shadow-2xl">
          <h1 className="text-3xl font-bold text-orange-400 mb-10 text-center tracking-wide">
            Corporation Tax Bill Calculator
          </h1>

          <div className="grid grid-cols-2 gap-8 mb-8">
            <Input label="Base Tariff" value={baseTariff} onChange={setBaseTariff} />
            <Input label="House Tax" value={houseTax} onChange={setHouseTax} />
          </div>

          <div className="grid grid-cols-1 gap-8 mb-8">
            <Input label="Drainage Tax" value={drainageTax} onChange={setDrainageTax} />
            <Input label="Maintenance Tax" value={maintenanceTax} onChange={setMaintenanceTax} />
            <Input label="Advance Payment" value={advancePayment} onChange={setAdvancePayment} />
          </div>

          <div className="grid grid-cols-2 gap-8">
            <DateInput label="Due Date" value={dueDate} onChange={setDueDate} />
            <DateInput label="Payment Date" value={paymentDate} onChange={setPaymentDate} />
          </div>
        </div>

        {/* Summary Section */}
        <div className="backdrop-blur-lg bg-gray-800/70 border border-gray-700 p-10 rounded-3xl shadow-2xl flex flex-col justify-between">
          <h2 className="text-3xl font-bold text-orange-400 mb-10 text-center tracking-wide">
            Summary
          </h2>

          <div className="space-y-5 text-lg">
            <Row label="Subtotal" value={formatCurrency(calculations.subtotal)} />
            <Row label={`Discount (${calculations.discountPct}%)`} value={`- ${formatCurrency(calculations.discountAmount)}`} />
            <Row label="After Discount" value={formatCurrency(calculations.afterDiscount)} bold />
            <Row label="Days Late" value={`${calculations.daysLate} day(s)`} />
            <Row label="Late Fine" value={formatCurrency(calculations.fineAmount)} />
            <Row label="Total before Advance" value={formatCurrency(calculations.totalBeforeAdvance)} bold />
            <Row label="Advance Payment" value={`- ${formatCurrency(calculations.adv)}`} />
          </div>

          <motion.div
            key={calculations.finalPayable}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="mt-12 text-center"
          >
            <p className="text-xl text-gray-400">Final Payable Amount</p>
            <p className="text-5xl font-extrabold text-green-400 mt-3">
              {formatCurrency(calculations.finalPayable)}
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Reusable Components ---------- */
function Input({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-lg text-gray-300 mb-2">{label}</label>
      <input
        type="number"
        className="w-full p-4 rounded-lg bg-gray-900 text-white border border-gray-700 focus:outline-none focus:border-orange-400 text-lg shadow-inner transition-all"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function DateInput({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-lg text-gray-300 mb-2">{label}</label>
      <input
        type="date"
        className="w-full p-4 rounded-lg bg-gray-900 text-white border border-gray-700 focus:outline-none focus:border-orange-400 text-lg shadow-inner transition-all"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Row({ label, value, bold }) {
  return (
    <div className={`flex justify-between py-2 ${bold ? "font-semibold" : ""}`}>
      <span className="text-gray-300">{label}</span>
      <span className={`${bold ? "text-white" : "text-gray-200"}`}>{value}</span>
    </div>
  );
}

/* ---------- Helper Functions ---------- */
function sanitizeNumber(v) {
  if (!v) return 0;
  const n = Number(v);
  return isNaN(n) ? 0 : n;
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function formatCurrency(n) {
  return "₹ " + n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

function parseDateOrNull(iso) {
  if (!iso) return null;
  const d = new Date(iso + "T00:00:00");
  return isNaN(d.getTime()) ? null : d;
}

function getTodayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
