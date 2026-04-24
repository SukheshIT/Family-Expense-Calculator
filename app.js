const STORAGE_KEY = "family_expenses_uae";
const BUDGET_KEY = "family_budget_uae";
const LEGACY_STORAGE_KEY = "family_expenses_dubai";
const LEGACY_BUDGET_KEY = "family_budget_dubai";

const expenseForm = document.getElementById("expenseForm");
const budgetForm = document.getElementById("budgetForm");
const summaryCards = document.getElementById("summaryCards");
const topCategories = document.getElementById("topCategories");
const memberBreakdown = document.getElementById("memberBreakdown");
const areaBreakdown = document.getElementById("areaBreakdown");
const recurringList = document.getElementById("recurringList");
const expenseTableBody = document.getElementById("expenseTableBody");
const filterMonth = document.getElementById("filterMonth");
const filterEmirate = document.getElementById("filterEmirate");
const filterArea = document.getElementById("filterArea");
const filterCategory = document.getElementById("filterCategory");
const clearFilters = document.getElementById("clearFilters");
const exportCsv = document.getElementById("exportCsv");
const clearAllData = document.getElementById("clearAllData");

function loadExpenses() {
  const current = localStorage.getItem(STORAGE_KEY);
  if (current) {
    return JSON.parse(current);
  }

  const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (legacy) {
    const expenses = JSON.parse(legacy);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    return expenses;
  }

  return [];
}

function saveExpenses(expenses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function loadBudgets() {
  const current = localStorage.getItem(BUDGET_KEY);
  if (current) {
    return JSON.parse(current);
  }

  const legacy = localStorage.getItem(LEGACY_BUDGET_KEY);
  if (legacy) {
    const budgets = JSON.parse(legacy);
    localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
    return budgets;
  }

  return {};
}

function saveBudgets(budgets) {
  localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
}

function formatAED(value) {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: 2,
  }).format(value || 0);
}

function getCurrentMonthKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getFilteredExpenses() {
  const expenses = loadExpenses();
  const month = filterMonth.value;
  const emirate = filterEmirate.value;
  const area = filterArea.value;
  const category = filterCategory.value;

  return expenses.filter((expense) => {
    const monthMatch = month ? expense.date.startsWith(month) : true;
    const emirateMatch = emirate ? expense.emirate === emirate : true;
    const areaMatch = area ? expense.area === area : true;
    const categoryMatch = category ? expense.category === category : true;
    return monthMatch && emirateMatch && areaMatch && categoryMatch;
  });
}

function aggregateBy(items, key) {
  return items.reduce((acc, item) => {
    acc[item[key]] = (acc[item[key]] || 0) + Number(item.amount);
    return acc;
  }, {});
}

function renderCategoryFilterOptions() {
  const expenses = loadExpenses();
  const categories = [...new Set(expenses.map((e) => e.category))].sort();
  const current = filterCategory.value;

  filterCategory.innerHTML = '<option value="">All categories</option>';
  categories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    filterCategory.append(option);
  });

  if (categories.includes(current)) {
    filterCategory.value = current;
  }
}

function renderAreaFilterOptions() {
  const expenses = loadExpenses();
  const areas = [...new Set(expenses.map((e) => e.area))].filter(Boolean).sort();
  const current = filterArea.value;

  filterArea.innerHTML = '<option value="">All areas</option>';
  areas.forEach((area) => {
    const option = document.createElement("option");
    option.value = area;
    option.textContent = area;
    filterArea.append(option);
  });

  if (areas.includes(current)) {
    filterArea.value = current;
  }
}

function renderEmirateFilterOptions() {
  const expenses = loadExpenses();
  const emirates = [...new Set(expenses.map((e) => e.emirate))].filter(Boolean).sort();
  const current = filterEmirate.value;

  filterEmirate.innerHTML = '<option value="">All emirates</option>';
  emirates.forEach((emirate) => {
    const option = document.createElement("option");
    option.value = emirate;
    option.textContent = emirate;
    filterEmirate.append(option);
  });

  if (emirates.includes(current)) {
    filterEmirate.value = current;
  }
}

function renderSummary() {
  const allExpenses = loadExpenses();
  const filtered = getFilteredExpenses();
  const budgets = loadBudgets();
  const currentMonth = getCurrentMonthKey();

  const currentMonthExpenses = allExpenses.filter((e) => e.date.startsWith(currentMonth));
  const monthTotal = currentMonthExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const overallTotal = allExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const filteredTotal = filtered.reduce((sum, e) => sum + Number(e.amount), 0);
  const budget = Number(budgets[currentMonth] || 0);
  const remaining = budget - monthTotal;

  summaryCards.innerHTML = "";
  const cards = [
    { label: "All-Time Expenses", value: formatAED(overallTotal) },
    { label: "Current Month", value: formatAED(monthTotal) },
    { label: "Filtered View", value: formatAED(filteredTotal) },
    { label: "Budget", value: budget ? formatAED(budget) : "Not set" },
    {
      label: "Budget Remaining",
      value: budget ? formatAED(remaining) : "Set budget first",
      className: remaining < 0 ? "warn" : "good",
    },
  ];

  cards.forEach((card) => {
    const cardEl = document.createElement("div");
    cardEl.className = "card";
    cardEl.innerHTML = `<div class="label">${card.label}</div><div class="value ${card.className || ""}">${card.value}</div>`;
    summaryCards.append(cardEl);
  });

  const categoryTotals = Object.entries(aggregateBy(currentMonthExpenses, "category")).sort((a, b) => b[1] - a[1]);
  topCategories.innerHTML = "";
  if (!categoryTotals.length) {
    topCategories.innerHTML = "<li>No data yet for current month.</li>";
  } else {
    categoryTotals.slice(0, 5).forEach(([category, value]) => {
      const li = document.createElement("li");
      li.textContent = `${category}: ${formatAED(value)}`;
      topCategories.append(li);
    });
  }

  const memberTotals = Object.entries(aggregateBy(filtered, "member")).sort((a, b) => b[1] - a[1]);
  memberBreakdown.innerHTML = "";
  if (!memberTotals.length) {
    memberBreakdown.innerHTML = "<li>No matching records.</li>";
  } else {
    memberTotals.forEach(([member, value]) => {
      const li = document.createElement("li");
      li.textContent = `${member}: ${formatAED(value)}`;
      memberBreakdown.append(li);
    });
  }

  const areaTotals = Object.entries(aggregateBy(filtered, "area")).sort((a, b) => b[1] - a[1]);
  areaBreakdown.innerHTML = "";
  if (!areaTotals.length) {
    areaBreakdown.innerHTML = "<li>No matching records.</li>";
  } else {
    areaTotals.forEach(([area, value]) => {
      const li = document.createElement("li");
      li.textContent = `${area}: ${formatAED(value)}`;
      areaBreakdown.append(li);
    });
  }

  recurringList.innerHTML = "";
  const recurring = filtered.filter((e) => e.recurring === "Yes");
  if (!recurring.length) {
    recurringList.innerHTML = "<li>No recurring expenses in this view.</li>";
  } else {
    recurring.slice(0, 10).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.category} (${item.member}) - ${formatAED(item.amount)}`;
      recurringList.append(li);
    });
  }
}

function renderTable() {
  const filtered = getFilteredExpenses().sort((a, b) => (a.date < b.date ? 1 : -1));
  expenseTableBody.innerHTML = "";

  if (!filtered.length) {
    expenseTableBody.innerHTML = '<tr><td colspan="10">No expenses found.</td></tr>';
    return;
  }

  filtered.forEach((expense) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${expense.date}</td>
      <td>${expense.emirate}</td>
      <td>${expense.member}</td>
      <td>${expense.area}</td>
      <td>${expense.category}</td>
      <td>${formatAED(expense.amount)}</td>
      <td>${expense.paymentMethod}</td>
      <td>${expense.merchant || "-"}</td>
      <td>${expense.recurring}</td>
      <td><button class="small-btn danger" data-id="${expense.id}">Delete</button></td>
    `;
    expenseTableBody.append(row);
  });
}

function rerender() {
  renderEmirateFilterOptions();
  renderAreaFilterOptions();
  renderCategoryFilterOptions();
  renderSummary();
  renderTable();
}

expenseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(expenseForm);
  const payload = Object.fromEntries(formData.entries());

  const expense = {
    id: crypto.randomUUID(),
    ...payload,
    amount: Number(payload.amount),
    createdAt: new Date().toISOString(),
  };

  const expenses = loadExpenses();
  expenses.push(expense);
  saveExpenses(expenses);

  expenseForm.reset();
  rerender();
});

budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(budgetForm);
  const month = formData.get("month");
  const budget = Number(formData.get("budget"));

  const budgets = loadBudgets();
  budgets[month] = budget;
  saveBudgets(budgets);
  budgetForm.reset();

  rerender();
});

expenseTableBody.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement) || !target.dataset.id) {
    return;
  }

  const expenses = loadExpenses().filter((item) => item.id !== target.dataset.id);
  saveExpenses(expenses);
  rerender();
});

filterMonth.addEventListener("change", rerender);
filterEmirate.addEventListener("change", rerender);
filterArea.addEventListener("change", rerender);
filterCategory.addEventListener("change", rerender);

clearFilters.addEventListener("click", () => {
  filterMonth.value = "";
  filterEmirate.value = "";
  filterArea.value = "";
  filterCategory.value = "";
  rerender();
});

clearAllData.addEventListener("click", () => {
  const sure = window.confirm("This will permanently delete all expenses and budgets. Continue?");
  if (!sure) {
    return;
  }
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(BUDGET_KEY);
  rerender();
});

exportCsv.addEventListener("click", () => {
  const expenses = getFilteredExpenses();
  if (!expenses.length) {
    window.alert("No records to export for current filter.");
    return;
  }

  const headers = [
    "date",
    "emirate",
    "member",
    "area",
    "category",
    "amount",
    "paymentMethod",
    "merchant",
    "vatIncluded",
    "recurring",
    "notes",
    "createdAt",
  ];

  const rows = [headers.join(",")];
  expenses.forEach((expense) => {
    const row = headers
      .map((key) => {
        const value = String(expense[key] ?? "").replaceAll('"', '""');
        return `"${value}"`;
      })
      .join(",");
    rows.push(row);
  });

  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "family-expenses-uae.csv";
  link.click();
  URL.revokeObjectURL(url);
});

filterMonth.value = getCurrentMonthKey();
rerender();
