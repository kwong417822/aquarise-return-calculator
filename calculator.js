const YEARS = 30;
const BASE_MONTHLY_AMOUNT = 3000;

const savingsTools = [
  { id: "bank-current", label: "銀行活期", rate: 0.01 },
  { id: "bank-fixed", label: "銀行定期", rate: 1.9 },
  { id: "inflation", label: "現時通脹率", rate: 3.8, highlight: true },
  { id: "dividend-plan", label: "派息計劃", rate: 5, compoundMonthly: true },
  { id: "savings-plan", label: "儲蓄計劃", rate: 6.5, best: true, compoundMonthly: true }
];

const fundPortfolios = [
  { id: "guaranteed", label: "保證基金", rate: 1.1 },
  { id: "bond", label: "債券基金", rate: 1.9 },
  { id: "mixed", label: "混合資產基金", rate: 4.5 },
  { id: "equity", label: "股票基金", rate: 5 },
  { id: "selected", label: "特選基金組合", rate: 7, best: true }
];

const allProducts = [...savingsTools, ...fundPortfolios];

const amountInput = document.querySelector("#monthly-amount");
const amountError = document.querySelector("#amount-error");
const savingsTable = document.querySelector("#savings-table");
const fundsTable = document.querySelector("#funds-table");
const rateEditor = document.querySelector("#rate-editor");
const resetButton = document.querySelector("#reset-rates");
const summaryPrincipal = document.querySelector("#summary-principal");
const summaryBest = document.querySelector("#summary-best");
const summaryGap = document.querySelector("#summary-gap");

const currencyFormatter = new Intl.NumberFormat("en-HK", {
  style: "currency",
  currency: "HKD",
  maximumFractionDigits: 0
});

function formatCurrency(value) {
  return currencyFormatter.format(Math.round(value)).replace("HK$", "$");
}

function parseAmount() {
  const amount = Number(amountInput.value);

  if (amountInput.value.trim() === "" || Number.isNaN(amount)) {
    return { valid: false, message: "請輸入有效的每月儲蓄金額。" };
  }

  if (amount < 0) {
    return { valid: false, message: "每月儲蓄金額不能少於 0。" };
  }

  return { valid: true, amount };
}

function getCurrentProducts() {
  return allProducts.map((product) => {
    const input = document.querySelector(`[data-rate-id="${product.id}"]`);
    const rate = input ? Number(input.value) : product.rate;

    return {
      ...product,
      rate: Number.isNaN(rate) ? product.rate : rate
    };
  });
}

function calculateRows(monthlyAmount, products) {
  const annualContribution = monthlyAmount * 12;
  const scale = monthlyAmount / BASE_MONTHLY_AMOUNT;

  return Array.from({ length: YEARS }, (_, index) => {
    const year = index + 1;
    const principal = annualContribution * year;
    const values = {};

    products.forEach((product) => {
      if (product.compoundMonthly) {
        values[product.id] = Math.round(
          AquaRiseReturnMath.calculateMonthlyCompoundValue(monthlyAmount, product.rate, year)
        );
        return;
      }

      const annualRate = product.rate / 100;
      let total = 0;

      for (let i = 1; i <= year; i += 1) {
        total += BASE_MONTHLY_AMOUNT * 12 * Math.pow(1 + annualRate, i);
      }

      values[product.id] = Math.round(Math.round(total) * scale);
    });

    return { year, principal, values };
  });
}

function renderTable(table, products, rows) {
  const headerCells = products
    .map((product) => {
      const method = product.compoundMonthly ? "<br /><small>每月複利</small>" : "";
      return `<th scope="col">${product.label}<br />${product.rate.toFixed(2)}%${method}</th>`;
    })
    .join("");

  const bodyRows = rows
    .map((row) => {
      const valueCells = products
        .map((product) => {
          const className = [
            product.highlight ? "highlight-column" : "",
            product.best ? "best-column" : ""
          ]
            .filter(Boolean)
            .join(" ");

          return `<td class="${className}">${formatCurrency(row.values[product.id])}</td>`;
        })
        .join("");

      return `
        <tr>
          <td>${row.year}</td>
          <td class="principal-cell">${formatCurrency(row.principal)}</td>
          ${valueCells}
        </tr>
      `;
    })
    .join("");

  table.innerHTML = `
    <caption>${table.dataset.caption ?? "累積回報表"}</caption>
    <thead>
      <tr>
        <th scope="col">年份</th>
        <th scope="col">累積金額</th>
        ${headerCells}
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  `;
}

function renderSummary(monthlyAmount, products) {
  const allRows = calculateRows(monthlyAmount, products);
  const finalRow = allRows[YEARS - 1];
  const finalValues = Object.values(finalRow.values);
  const bestValue = Math.max(...finalValues);

  summaryPrincipal.textContent = formatCurrency(finalRow.principal);
  summaryBest.textContent = formatCurrency(bestValue);
  summaryGap.textContent = formatCurrency(bestValue - finalRow.principal);
}

function renderRateEditor() {
  rateEditor.innerHTML = allProducts
    .map(
      (product) => `
        <div class="rate-field">
          <label for="rate-${product.id}">${product.label}</label>
          <input
            id="rate-${product.id}"
            type="number"
            step="0.01"
            value="${product.rate}"
            data-rate-id="${product.id}"
            aria-label="${product.label}年回報率百分比"
          />
        </div>
      `
    )
    .join("");
}

function render() {
  const parsed = parseAmount();

  if (!parsed.valid) {
    amountError.textContent = parsed.message;
    savingsTable.innerHTML = "";
    fundsTable.innerHTML = "";
    summaryPrincipal.textContent = "$0";
    summaryBest.textContent = "$0";
    summaryGap.textContent = "$0";
    return;
  }

  amountError.textContent = "";

  const currentProducts = getCurrentProducts();
  const currentSavingsTools = currentProducts.slice(0, savingsTools.length);
  const currentFundPortfolios = currentProducts.slice(savingsTools.length);

  renderTable(savingsTable, currentSavingsTools, calculateRows(parsed.amount, currentSavingsTools));
  renderTable(fundsTable, currentFundPortfolios, calculateRows(parsed.amount, currentFundPortfolios));
  renderSummary(parsed.amount, currentProducts);
}

function resetRates() {
  allProducts.forEach((product) => {
    const input = document.querySelector(`[data-rate-id="${product.id}"]`);

    if (input) {
      input.value = product.rate;
    }
  });

  render();
}

renderRateEditor();
render();

amountInput.addEventListener("input", render);

document.querySelectorAll("[data-amount]").forEach((button) => {
  button.addEventListener("click", () => {
    amountInput.value = button.dataset.amount;
    render();
  });
});

rateEditor.addEventListener("input", render);
resetButton.addEventListener("click", resetRates);
