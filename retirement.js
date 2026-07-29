const retirementDefaults = {
  monthlySavings: 5000,
  firstPayoutYear: 6,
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
const retirementResults = document.querySelector("#retirement-results");
const requiredResult = document.querySelector("#retirement-required-result");
const requiredMonthlySavings = document.querySelector("#required-monthly-savings");
const reverseTargetLabel = document.querySelector("#reverse-target-label");
const annualPayoutLabel = document.querySelector("#annual-payout-label");
const monthlyPayoutLabel = document.querySelector("#monthly-payout-label");
const annualRetirementPayout = document.querySelector("#annual-retirement-payout");
const monthlyRetirementPayout = document.querySelector("#monthly-retirement-payout");
const retirementStartLabel = document.querySelector("#retirement-start-label");
const totalPersonalContributions = document.querySelector("#total-personal-contributions");
const totalReinvestedPayouts = document.querySelector("#total-reinvested-payouts");
const totalRetirementCapital = document.querySelector("#total-retirement-capital");
const totalRounds = document.querySelector("#total-rounds");
const roundsPill = document.querySelector("#rounds-pill");
const roundVisuals = document.querySelector("#retirement-round-visuals");
const roundsBody = document.querySelector("#retirement-rounds-body");
const resetRetirement = document.querySelector("#reset-retirement");
let activeRetirementMode = "forward";

const retirementCurrencyFormatter = new Intl.NumberFormat("en-HK", {
  style: "currency",
  currency: "HKD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function formatRetirementCurrency(value) {
  return retirementCurrencyFormatter.format(value).replace("HK$", "$");
}

function readInputValue(input) {
  if (input.value.trim() === "") return null;
  const value = Number(input.value);
  return Number.isFinite(value) ? value : null;
}

function getForwardInput() {
  return {
    monthlySavings: readInputValue(monthlySavingsInput),
    firstPayoutYear: readInputValue(firstPayoutYearInput),
    payoutRatePercent: readInputValue(payoutRateInput),
    contributionYears: readInputValue(contributionYearsInput)
  };
}

function updateCycleControls() {
  if (activeRetirementMode === "reverse") {
    const cycleYears = readInputValue(cycleYearsInput);

    if (!Number.isInteger(cycleYears) || cycleYears < 1) {
      retirementCycleNote.textContent = "";
      return;
    }

    reverseContributionYearsInput.min = String(cycleYears);
    reverseContributionYearsInput.step = String(cycleYears);
    retirementCycleNote.textContent =
      `每輪 ${cycleYears} 年；供款年期需為 ${cycleYears} 的倍數。`;
    return;
  }

  const firstPayoutYear = readInputValue(firstPayoutYearInput);

  if (!Number.isInteger(firstPayoutYear) || firstPayoutYear < 2) {
    retirementCycleNote.textContent = "";
    return;
  }

  const cycleYears = firstPayoutYear - 1;
  contributionYearsInput.min = String(cycleYears);
  contributionYearsInput.step = String(cycleYears);
  retirementCycleNote.textContent =
    `每輪 ${cycleYears} 年；供款年期需為 ${cycleYears} 的倍數。`;
}

function renderRounds(result) {
  roundsPill.textContent = `${result.rounds.length} 輪`;
  totalRounds.textContent = `${result.rounds.length} 輪`;

  roundVisuals.innerHTML = result.rounds
    .map(
      (round) => `
        <article class="retirement-round-card">
          <span>第 ${round.round} 輪 · 第 ${round.payoutStartYear} 年起派息</span>
          <strong>${formatRetirementCurrency(round.annualPayout)} / 年</strong>
          <div>
            <small>該輪本金</small>
            <b>${formatRetirementCurrency(round.capital)}</b>
          </div>
        </article>
      `
    )
    .join("");

  roundsBody.innerHTML = result.rounds
    .map(
      (round) => `
        <tr>
          <td>第 ${round.round} 輪</td>
          <td>第 ${round.accumulationStartYear}–${round.accumulationEndYear} 年</td>
          <td>${formatRetirementCurrency(round.personalContribution)}</td>
          <td>${formatRetirementCurrency(round.reinvestedPayout)}</td>
          <td>${formatRetirementCurrency(round.capital)}</td>
          <td>第 ${round.payoutStartYear} 年</td>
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
  roundsBody.innerHTML = "";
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
    retirementError.textContent = "";
    retirementResults.hidden = false;
    requiredResult.hidden = activeRetirementMode !== "reverse";

    if (reverseResult) {
      requiredMonthlySavings.textContent = formatRetirementCurrency(
        reverseResult.requiredMonthlySavings
      );
      reverseTargetLabel.textContent =
        `目標每月 ${formatRetirementCurrency(reverseResult.targetMonthlyPayout)}；` +
        "所需儲蓄已向上取至仙位。";
      annualPayoutLabel.textContent = "反算後預計每年總派息";
      monthlyPayoutLabel.textContent = "反算後預計每月派息";
    } else {
      annualPayoutLabel.textContent = "停止供款後每年總派息";
      monthlyPayoutLabel.textContent = "每月平均派息";
    }

    annualRetirementPayout.textContent = formatRetirementCurrency(
      result.annualRetirementPayout
    );
    monthlyRetirementPayout.textContent = formatRetirementCurrency(
      result.monthlyRetirementPayout
    );
    retirementStartLabel.textContent = `第 ${result.retirementStartYear} 年開始`;
    totalPersonalContributions.textContent = formatRetirementCurrency(
      result.totalPersonalContributions
    );
    totalReinvestedPayouts.textContent = formatRetirementCurrency(
      result.totalReinvestedPayouts
    );
    totalRetirementCapital.textContent = formatRetirementCurrency(
      result.totalRetirementCapital
    );
    renderRounds(result);
  } catch (error) {
    const cycleYears =
      activeRetirementMode === "reverse"
        ? Math.max(1, Number(input.cycleYears))
        : Math.max(1, Number(input.firstPayoutYear) - 1);
    const message =
      error instanceof RangeError &&
      error.message.includes("complete payout cycles")
        ? `供款年期必須是 ${cycleYears} 的倍數。`
        : error instanceof RangeError &&
            error.message.includes("positive payout rate")
          ? "目標派息大於 $0 時，派息率必須大於 0%。"
          : "請檢查輸入：金額不可為負數、年份須為整數，派息率須介乎 0% 至 100%。";
    showRetirementError(message);
  }
}

function resetRetirementPlan() {
  monthlySavingsInput.value = retirementDefaults.monthlySavings;
  firstPayoutYearInput.value = retirementDefaults.firstPayoutYear;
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
