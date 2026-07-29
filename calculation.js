(function exposeReturnMath(root, factory) {
  const api = factory();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (root) {
    root.AquaRiseReturnMath = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createReturnMath() {
  function calculateMonthlyCompoundValue(monthlyAmount, annualRatePercent, years) {
    const amount = Number(monthlyAmount);
    const annualRate = Number(annualRatePercent) / 100;
    const totalMonths = Math.max(0, Math.round(Number(years) * 12));

    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError("monthlyAmount must be a non-negative number");
    }

    if (!Number.isFinite(annualRate) || annualRate <= -1) {
      throw new RangeError("annualRatePercent must be greater than -100");
    }

    if (!Number.isFinite(totalMonths)) {
      throw new RangeError("years must be a finite number");
    }

    if (totalMonths === 0 || amount === 0) {
      return 0;
    }

    const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
    let balance = 0;

    for (let month = 0; month < totalMonths; month += 1) {
      balance = (balance + amount) * (1 + monthlyRate);
    }

    return balance;
  }

  return { calculateMonthlyCompoundValue };
});
