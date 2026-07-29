(function exposeReturnMath(root, factory) {
  const api = factory();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (root) {
    root.AquaRiseReturnMath = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createReturnMath() {
  function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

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

  function calculateRetirementIncomePlan(input) {
    const monthlySavings = Number(input.monthlySavings);
    const firstPayoutYear = Number(input.firstPayoutYear);
    const payoutRatePercent = Number(input.payoutRatePercent);
    const contributionYears = Number(input.contributionYears);

    if (!Number.isFinite(monthlySavings) || monthlySavings < 0) {
      throw new RangeError("monthlySavings must be a non-negative number");
    }

    if (!Number.isInteger(firstPayoutYear) || firstPayoutYear < 2) {
      throw new RangeError("firstPayoutYear must be an integer of at least 2");
    }

    if (
      !Number.isFinite(payoutRatePercent) ||
      payoutRatePercent < 0 ||
      payoutRatePercent > 100
    ) {
      throw new RangeError("payoutRatePercent must be between 0 and 100");
    }

    if (!Number.isInteger(contributionYears) || contributionYears < 1) {
      throw new RangeError("contributionYears must be a positive integer");
    }

    const cycleYears = firstPayoutYear - 1;

    if (contributionYears % cycleYears !== 0) {
      throw new RangeError("contributionYears must contain complete payout cycles");
    }

    const annualPersonalContribution = round2(monthlySavings * 12);
    const payoutRate = payoutRatePercent / 100;
    const numberOfRounds = contributionYears / cycleYears;
    const rounds = [];
    let activeAnnualPayout = 0;
    let totalPersonalContributions = 0;
    let totalReinvestedPayouts = 0;
    let totalRetirementCapital = 0;

    for (let index = 0; index < numberOfRounds; index += 1) {
      const personalContribution = round2(annualPersonalContribution * cycleYears);
      const reinvestedPayout = round2(activeAnnualPayout * cycleYears);
      const capital = round2(personalContribution + reinvestedPayout);
      const annualPayout = round2(capital * payoutRate);
      const accumulationStartYear = index * cycleYears + 1;
      const accumulationEndYear = (index + 1) * cycleYears;
      const payoutStartYear = accumulationEndYear + 1;

      rounds.push({
        round: index + 1,
        accumulationStartYear,
        accumulationEndYear,
        personalContribution,
        reinvestedPayout,
        capital,
        payoutStartYear,
        annualPayout
      });

      totalPersonalContributions = round2(
        totalPersonalContributions + personalContribution
      );
      totalReinvestedPayouts = round2(totalReinvestedPayouts + reinvestedPayout);
      totalRetirementCapital = round2(totalRetirementCapital + capital);
      activeAnnualPayout = round2(activeAnnualPayout + annualPayout);
    }

    return {
      cycleYears,
      retirementStartYear: contributionYears + 1,
      totalPersonalContributions,
      totalReinvestedPayouts,
      totalRetirementCapital,
      annualRetirementPayout: activeAnnualPayout,
      monthlyRetirementPayout: round2(activeAnnualPayout / 12),
      rounds
    };
  }

  function calculateRequiredMonthlySavings(input) {
    const targetMonthlyPayout = Number(input.targetMonthlyPayout);
    const cycleYears = Number(input.cycleYears);
    const contributionYears = Number(input.contributionYears);
    const payoutRatePercent = Number(input.payoutRatePercent);

    if (!Number.isFinite(targetMonthlyPayout) || targetMonthlyPayout < 0) {
      throw new RangeError("targetMonthlyPayout must be a non-negative number");
    }

    if (!Number.isInteger(cycleYears) || cycleYears < 1) {
      throw new RangeError("cycleYears must be a positive integer");
    }

    const forwardInput = {
      monthlySavings: 0,
      firstPayoutYear: cycleYears + 1,
      payoutRatePercent,
      contributionYears
    };

    calculateRetirementIncomePlan(forwardInput);

    if (targetMonthlyPayout > 0 && payoutRatePercent === 0) {
      throw new RangeError("a positive target requires a positive payout rate");
    }

    const targetAnnualPayout = round2(targetMonthlyPayout * 12);

    if (targetAnnualPayout === 0) {
      const plan = calculateRetirementIncomePlan(forwardInput);
      return {
        targetMonthlyPayout: 0,
        targetAnnualPayout: 0,
        requiredMonthlySavings: 0,
        projectedMonthlyPayout: 0,
        projectedAnnualPayout: 0,
        plan
      };
    }

    const annualPayoutForCents = (monthlySavingsCents) =>
      calculateRetirementIncomePlan({
        ...forwardInput,
        monthlySavings: monthlySavingsCents / 100
      }).annualRetirementPayout;

    let low = 0;
    let high = 100;

    while (annualPayoutForCents(high) < targetAnnualPayout) {
      high *= 2;
      if (!Number.isSafeInteger(high)) {
        throw new RangeError("targetMonthlyPayout is too large");
      }
    }

    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (annualPayoutForCents(middle) >= targetAnnualPayout) {
        high = middle;
      } else {
        low = middle + 1;
      }
    }

    const requiredMonthlySavings = low / 100;
    const plan = calculateRetirementIncomePlan({
      ...forwardInput,
      monthlySavings: requiredMonthlySavings
    });

    return {
      targetMonthlyPayout: round2(targetMonthlyPayout),
      targetAnnualPayout,
      requiredMonthlySavings,
      projectedMonthlyPayout: plan.monthlyRetirementPayout,
      projectedAnnualPayout: plan.annualRetirementPayout,
      plan
    };
  }

  return {
    calculateMonthlyCompoundValue,
    calculateRetirementIncomePlan,
    calculateRequiredMonthlySavings
  };
});
