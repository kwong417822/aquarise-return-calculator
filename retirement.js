const retirementDefaults = {
  monthlySavings: 5000,
  payoutRatePercent: 7,
  contributionYears: 10,
  targetMonthlyPayout: 4112.5,
  cycleYears: 5
};

const retirementForm = document.querySelector("#retirement-form");
const modeButtons = Array.from(document.querySelectorAll("[data-retirement-mode]"));
const modePanels = Array.from(document.querySelectorAll("[data-retirement-panel]"));
const monthlySavingsInput = document.querySelector("#retirement-monthly-savings");
const firstPayoutYearInput = document.querySelector("#retirement-first-payout-year");
const payoutRateInput = document.querySelector("#retirement-payout-rate");
const contributionYearsInput = document.querySelector("#retirement-contribution-years");
const targetMonthlyPayoutInput = document.querySelector("#retirement-target-monthly-payout");
const reverseContributionYearsInput = document.querySelector(
  "#retirement-reverse-contribution-years"
);
const reversePayoutRateInput = document.querySelector("#retirement-reverse-payout-rate");
const cycleYearsInput = document.querySelector("#retirement-cycle-years");
const retirementError = document.querySelector("#retirement-error");
const retirementCycleNote = document.querySelector("#retirement-cycle-note");
const retirementCycleHint = document.querySelector("#retirement-cycle-hint");
const retirementReverseCycleHint = document.querySelector("#retirement-reverse-cycle-hint");
const retirementResults = document.querySelector("#retirement-results");
const requiredResult = document.querySelector("#retirement-required-result");
const requiredMonthlySavings = document.querySelector("#required-monthly-savings");
const reverseTargetLabel = document.querySelector("#reverse-target-label");
const annualPayoutLabel = document.querySelector("#annual-payout-label");
const monthlyPayoutLabel = document.querySelector("#monthly-payout-label");
const annualRetirementPayout = document.querySelector("#annual-retirement-payout");
const monthlyRetirementPayout = document.querySelector("#monthly-retirement-payout");
const retirementStartLabel = document.querySelector("#retirement-start-label");
const retirementReverseStartLabel = document.querySelector("#retirement-reverse-start-label");
const totalPersonalContributions = document.querySelector("#total-personal-contributions");
const totalReinvestedPayouts = document.querySelector("#total-reinvested-payouts");
const totalRetirementCapital = document.querySelector("#total-retirement-capital");
const assumptionCycle = document.querySelector("#assumption-cycle");
const assumptionContributionYears = document.querySelector("#assumption-contribution-years");
const assumptionRate = document.querySelector("#assumption-rate");
const assumptionReinvest = document.querySelector("#assumption-reinvest");
const retirementResultNarrative = document.querySelector("#retirement-result-narrative");
const roundVisuals = document.querySelector("#retirement-round-visuals");
const timeline = document.querySelector("#retirement-timeline");
const roundsBody = document.querySelector("#retirement-rounds-body");
const retirementDetailsCount = document.querySelector("#retirement-details-count");
const resetRetirement = document.querySelector("#reset-retirement");
let activeRetirementMode = "forward";

function formatRetirementNumber(value, fractionDigits = 2) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "0";
  return numericValue.toLocaleString("en-HK", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  });
}

function formatRetirementCurrency(value) {
  return `HK$${formatRetirementNumber(value)}`;
}

function formatWholeCurrency(value) {
  return `HK$${formatRetirementNumber(Math.round(Number(value)), 0)}`;
}

function formatCeilingCurrency(value) {
  return `HK$${formatRetirementNumber(Math.ceil(Number(value)), 0)}`;
}

function formatRetirementRate(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "0%";
  return `${numericValue.toLocaleString("en-HK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })}%`;
}

function readInputValue(input) {
  if (input.value.trim() === "") return null;
  const value = Number(input.value);
  return Number.isFinite(value) ? value : null;
}

function getForwardInput() {
  const cycleYears = readInputValue(firstPayoutYearInput);
  return {
    monthlySavings: readInputValue(monthlySavingsInput),
    firstPayoutYear:
      cycleYears === null ? null : cycleYears < 2 ? cycleYears : cycleYears + 1,
    payoutRatePercent: readInputValue(payoutRateInput),
    contributionYears: readInputValue(contributionYearsInput)
  };
}

function updateCycleControls() {
  if (activeRetirementMode === "reverse") {
    const cycleYears = readInputValue(cycleYearsInput);

    if (!Number.isInteger(cycleYears) || cycleYears < 1) {
      retirementCycleNote.textContent = "";
      retirementReverseCycleHint.textContent = "";
      return;
    }

    reverseContributionYearsInput.min = String(cycleYears);
    reverseContributionYearsInput.step = String(cycleYears);
    retirementCycleNote.textContent =
      `每輪為${cycleYears}年，持續儲蓄年期需要是${cycleYears}的倍數。`;
    retirementReverseCycleHint.textContent =
      `累積${cycleYears}年，第${cycleYears + 1}年起開始產生派息。`;
    return;
  }

  const cycleYears = readInputValue(firstPayoutYearInput);

  if (!Number.isInteger(cycleYears) || cycleYears < 2) {
    retirementCycleNote.textContent = "";
    retirementCycleHint.textContent = "";
    return;
  }

  contributionYearsInput.min = String(cycleYears);
  contributionYearsInput.step = String(cycleYears);
  retirementCycleNote.textContent =
    `每輪為${cycleYears}年，持續儲蓄年期需要是${cycleYears}的倍數。`;
  retirementCycleHint.textContent =
    `累積${cycleYears}年，第${cycleYears + 1}年起開始產生派息。`;
}

function renderTimeline(result, monthlySavings) {
  const steps = result.rounds.map((round, index) => {
    const isFirstRound = index === 0;
    const accumulationLabel = `第${round.accumulationStartYear}至${round.accumulationEndYear}年`;
    const heading = isFirstRound
      ? `${accumulationLabel}｜建立第一階段本金`
      : `${accumulationLabel}｜繼續儲蓄＋派息再投入`;
    const bullets = isFirstRound
      ? [
          `每月儲蓄${formatWholeCurrency(monthlySavings)}`,
          `個人投入合共${formatWholeCurrency(round.personalContribution)}`,
          `第${round.payoutStartYear}年起，每年估算派息${formatWholeCurrency(round.annualPayout)}`
        ]
      : [
          `再投入個人供款${formatWholeCurrency(round.personalContribution)}`,
          `第一階段${result.cycleYears}年派息${formatWholeCurrency(round.reinvestedPayout)}全數再投入`,
          `建立第${round.round}階段本金${formatWholeCurrency(round.capital)}`
        ];

    if (!isFirstRound) {
      const previousRound = result.rounds[index - 1];
      bullets[1] = `之前各階段派息${formatWholeCurrency(round.reinvestedPayout)}全數再投入`;
      if (index === 1) {
        bullets[1] = `第一階段${result.cycleYears}年派息${formatWholeCurrency(round.reinvestedPayout)}全數再投入`;
      } else if (previousRound) {
        bullets[1] = `之前階段派息${formatWholeCurrency(round.reinvestedPayout)}全數再投入`;
      }
    }

    return { heading, bullets };
  });

  const finalStageName = result.rounds.length === 2 ? "兩階段" : `${result.rounds.length}個階段`;
  const finalBullets = result.rounds.map(
    (round) => `第${round.round}階段每年派息${formatWholeCurrency(round.annualPayout)}`
  );
  finalBullets.push(`每年合計${formatWholeCurrency(result.annualRetirementPayout)}`);
  finalBullets.push(`折算平均每月約${formatWholeCurrency(result.monthlyRetirementPayout)}`);
  steps.push({
    heading: `第${result.retirementStartYear}年起｜停止供款，合併${finalStageName}收入`,
    bullets: finalBullets
  });

  timeline.innerHTML = steps
    .map(
      (step, index) => `
        <article class="retirement-timeline-step">
          <span class="retirement-timeline-marker" aria-hidden="true">${index + 1}</span>
          <h3>${step.heading}</h3>
          <ul>${step.bullets.map((bullet) => `<li>${bullet}</li>`).join("")}</ul>
        </article>
      `
    )
    .join("");
}

function renderRounds(result) {
  retirementDetailsCount.textContent = `完整輪次：${result.rounds.length}輪`;
  roundVisuals.innerHTML = result.rounds
    .map(
      (round) => `
        <article class="retirement-round-card">
          <div class="retirement-round-card-header">
            <span>第${round.round}階段</span>
            <small>第${round.accumulationStartYear}至${round.accumulationEndYear}年累積</small>
          </div>
          <strong>第${round.payoutStartYear}年起每年派息${formatWholeCurrency(round.annualPayout)}</strong>
          <div class="retirement-round-card-grid">
            <div>
              <span>個人投入</span>
              <b>${formatWholeCurrency(round.personalContribution)}</b>
            </div>
            <div>
              <span>上一階段派息再投入</span>
              <b>${formatWholeCurrency(round.reinvestedPayout)}</b>
            </div>
            <div>
              <span>本階段本金</span>
              <b>${formatWholeCurrency(round.capital)}</b>
            </div>
            <div>
              <span>平均每月相等於</span>
              <b>${formatWholeCurrency(round.annualPayout / 12)}</b>
            </div>
          </div>
        </article>
      `
    )
    .join("");

  roundsBody.innerHTML = result.rounds
    .map(
      (round) => `
        <tr>
          <td>第${round.round}階段</td>
          <td>第${round.accumulationStartYear}至${round.accumulationEndYear}年</td>
          <td>${formatRetirementCurrency(round.personalContribution)}</td>
          <td>${formatRetirementCurrency(round.reinvestedPayout)}</td>
          <td>${formatRetirementCurrency(round.capital)}</td>
          <td>第${round.payoutStartYear}年</td>
          <td class="retirement-payout-cell">${formatRetirementCurrency(round.annualPayout)}</td>
        </tr>
      `
    )
    .join("");
}

function showRetirementError(message) {
  retirementError.textContent = message;
  retirementResults.hidden = true;
  roundVisuals.innerHTML = "";
  timeline.innerHTML = "";
  roundsBody.innerHTML = "";
  retirementDetailsCount.textContent = "";
}

function renderRetirementPlan() {
  updateCycleControls();
  const input =
    activeRetirementMode === "forward"
      ? getForwardInput()
      : {
          targetMonthlyPayout: readInputValue(targetMonthlyPayoutInput),
          contributionYears: readInputValue(reverseContributionYearsInput),
          payoutRatePercent: readInputValue(reversePayoutRateInput),
          cycleYears: readInputValue(cycleYearsInput)
        };

  if (Object.values(input).some((value) => value === null)) {
    showRetirementError("請填寫所有計劃設定。");
    return;
  }

  try {
    const reverseResult =
      activeRetirementMode === "reverse"
        ? AquaRiseReturnMath.calculateRequiredMonthlySavings(input)
        : null;
    const result =
      reverseResult?.plan ?? AquaRiseReturnMath.calculateRetirementIncomePlan(input);
    const monthlySavings = reverseResult?.requiredMonthlySavings ?? input.monthlySavings;
    retirementError.textContent = "";
    retirementResults.hidden = false;
    retirementResults.dataset.mode = activeRetirementMode;
    requiredResult.hidden = activeRetirementMode !== "reverse";

    if (reverseResult) {
      requiredMonthlySavings.textContent =
        `每月約需儲蓄${formatCeilingCurrency(reverseResult.requiredMonthlySavings)}`;
      reverseTargetLabel.textContent =
        `要達到平均每月${formatWholeCurrency(reverseResult.targetMonthlyPayout)}的目標`;
      monthlyPayoutLabel.textContent = `第${result.retirementStartYear}年起，平均每月約有`;
    } else {
      monthlyPayoutLabel.textContent = `第${result.retirementStartYear}年起，平均每月約有`;
    }

    annualPayoutLabel.textContent = "每年估算派息約";
    annualRetirementPayout.textContent = formatWholeCurrency(result.annualRetirementPayout);
    monthlyRetirementPayout.textContent = formatWholeCurrency(result.monthlyRetirementPayout);
    retirementStartLabel.textContent = `第${result.retirementStartYear}年起開始產生合併派息`;
    retirementReverseStartLabel.textContent = `第${result.retirementStartYear}年起開始產生合併派息`;
    totalPersonalContributions.textContent = formatWholeCurrency(
      result.totalPersonalContributions
    );
    totalReinvestedPayouts.textContent = formatWholeCurrency(result.totalReinvestedPayouts);
    totalRetirementCapital.textContent = formatWholeCurrency(result.totalRetirementCapital);

    const cycleYears = result.cycleYears;
    const contributionYears = input.contributionYears;
    const payoutRatePercent = input.payoutRatePercent;
    assumptionCycle.textContent = `${cycleYears}年`;
    assumptionContributionYears.textContent = `${contributionYears}年`;
    assumptionRate.textContent = formatRetirementRate(payoutRatePercent);
    assumptionReinvest.textContent = "全數再投入";
    retirementResultNarrative.textContent =
      `你每月儲蓄${formatWholeCurrency(monthlySavings)}，持續${contributionYears}年，個人合共投入${formatWholeCurrency(result.totalPersonalContributions)}。供款期間收到的${formatWholeCurrency(result.totalReinvestedPayouts)}派息會全數再投入，建立合共${formatWholeCurrency(result.totalRetirementCapital)}的派息計算本金。`;

    renderTimeline(result, monthlySavings);
    renderRounds(result);
  } catch (error) {
    const cycleYears =
      activeRetirementMode === "reverse"
        ? Math.max(1, Number(input.cycleYears))
        : Math.max(1, Number(readInputValue(firstPayoutYearInput)));
    const message =
      error instanceof RangeError &&
      error.message.includes("complete payout cycles")
        ? `供款年期必須是${cycleYears}的倍數。`
        : error instanceof RangeError &&
            error.message.includes("positive payout rate")
          ? "目標派息大於HK$0時，派息率必須大於0%。"
          : "請檢查輸入：金額不可為負數、年份須為整數，派息率須介乎0%至100%。";
    showRetirementError(message);
  }
}

function resetRetirementPlan() {
  monthlySavingsInput.value = retirementDefaults.monthlySavings;
  firstPayoutYearInput.value = retirementDefaults.cycleYears;
  payoutRateInput.value = retirementDefaults.payoutRatePercent;
  contributionYearsInput.value = retirementDefaults.contributionYears;
  targetMonthlyPayoutInput.value = retirementDefaults.targetMonthlyPayout;
  reverseContributionYearsInput.value = retirementDefaults.contributionYears;
  reversePayoutRateInput.value = retirementDefaults.payoutRatePercent;
  cycleYearsInput.value = retirementDefaults.cycleYears;
  renderRetirementPlan();
}

function setRetirementMode(mode) {
  activeRetirementMode = mode;
  modeButtons.forEach((button) => {
    button.setAttribute(
      "aria-selected",
      String(button.dataset.retirementMode === activeRetirementMode)
    );
  });
  modePanels.forEach((panel) => {
    panel.hidden = panel.dataset.retirementPanel !== activeRetirementMode;
  });
  renderRetirementPlan();
}

retirementForm.addEventListener("input", renderRetirementPlan);
retirementForm.addEventListener("submit", (event) => event.preventDefault());
resetRetirement.addEventListener("click", resetRetirementPlan);
modeButtons.forEach((button) => {
  button.addEventListener("click", () => setRetirementMode(button.dataset.retirementMode));
});

renderRetirementPlan();
