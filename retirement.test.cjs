const assert = require("node:assert/strict");
const test = require("node:test");

const {
  calculateRetirementIncomePlan,
  calculateRequiredMonthlySavings
} = require("./calculation.js");

test("retirement calculator matches the two-round example", () => {
  const result = calculateRetirementIncomePlan({
    monthlySavings: 5000,
    firstPayoutYear: 6,
    payoutRatePercent: 7,
    contributionYears: 10
  });

  assert.equal(result.cycleYears, 5);
  assert.equal(result.retirementStartYear, 11);
  assert.equal(result.totalPersonalContributions, 600000);
  assert.equal(result.totalReinvestedPayouts, 105000);
  assert.equal(result.totalRetirementCapital, 705000);
  assert.equal(result.annualRetirementPayout, 49350);
  assert.equal(result.monthlyRetirementPayout, 4112.5);
  assert.deepEqual(result.rounds, [
    {
      round: 1,
      accumulationStartYear: 1,
      accumulationEndYear: 5,
      personalContribution: 300000,
      reinvestedPayout: 0,
      capital: 300000,
      payoutStartYear: 6,
      annualPayout: 21000
    },
    {
      round: 2,
      accumulationStartYear: 6,
      accumulationEndYear: 10,
      personalContribution: 300000,
      reinvestedPayout: 105000,
      capital: 405000,
      payoutStartYear: 11,
      annualPayout: 28350
    }
  ]);
});

test("retirement calculator supports one and three complete rounds", () => {
  const oneRound = calculateRetirementIncomePlan({
    monthlySavings: 5000,
    firstPayoutYear: 6,
    payoutRatePercent: 7,
    contributionYears: 5
  });
  const threeRounds = calculateRetirementIncomePlan({
    monthlySavings: 5000,
    firstPayoutYear: 6,
    payoutRatePercent: 7,
    contributionYears: 15
  });

  assert.equal(oneRound.annualRetirementPayout, 21000);
  assert.equal(oneRound.totalReinvestedPayouts, 0);
  assert.equal(threeRounds.annualRetirementPayout, 87622.5);
  assert.equal(threeRounds.rounds[2].capital, 546750);
});

test("retirement calculator handles zero payout and invalid cycles", () => {
  const result = calculateRetirementIncomePlan({
    monthlySavings: 5000,
    firstPayoutYear: 6,
    payoutRatePercent: 0,
    contributionYears: 10
  });

  assert.equal(result.totalRetirementCapital, 600000);
  assert.equal(result.annualRetirementPayout, 0);
  assert.throws(
    () => calculateRetirementIncomePlan({
      monthlySavings: 5000,
      firstPayoutYear: 6,
      payoutRatePercent: 7,
      contributionYears: 8
    }),
    /complete payout cycles/
  );
});

test("reverse calculator returns the example monthly savings", () => {
  const result = calculateRequiredMonthlySavings({
    targetMonthlyPayout: 4112.5,
    contributionYears: 10,
    payoutRatePercent: 7,
    cycleYears: 5
  });

  assert.equal(result.requiredMonthlySavings, 5000);
  assert.equal(result.targetAnnualPayout, 49350);
  assert.equal(result.projectedMonthlyPayout, 4112.5);
  assert.equal(result.plan.rounds.length, 2);
});

test("reverse calculator rounds up to the minimum cent", () => {
  const input = {
    targetMonthlyPayout: 10000,
    contributionYears: 15,
    payoutRatePercent: 6.5,
    cycleYears: 5
  };
  const result = calculateRequiredMonthlySavings(input);
  const oneCentLower = calculateRetirementIncomePlan({
    monthlySavings: result.requiredMonthlySavings - 0.01,
    firstPayoutYear: input.cycleYears + 1,
    payoutRatePercent: input.payoutRatePercent,
    contributionYears: input.contributionYears
  });

  assert.ok(result.projectedAnnualPayout >= input.targetMonthlyPayout * 12);
  assert.ok(oneCentLower.annualRetirementPayout < input.targetMonthlyPayout * 12);
});

test("reverse calculator handles zero target and impossible rate", () => {
  const zeroTarget = calculateRequiredMonthlySavings({
    targetMonthlyPayout: 0,
    contributionYears: 10,
    payoutRatePercent: 0,
    cycleYears: 5
  });

  assert.equal(zeroTarget.requiredMonthlySavings, 0);
  assert.throws(
    () => calculateRequiredMonthlySavings({
      targetMonthlyPayout: 1000,
      contributionYears: 10,
      payoutRatePercent: 0,
      cycleYears: 5
    }),
    /positive payout rate/
  );
});
