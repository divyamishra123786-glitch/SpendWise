(function () {
  "use strict";
  var currentMonth = new Date();
  var state = { transactions: [], budgets: {} };
  var settings = { theme: "dark", currency: "INR" };
  var currencySymbols = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
  var returnFocusElement = null;
  var editingBudgetCategory = "";
  var escapeHtml = window.SpendWiseUI.escapeHtml;
  var friendlyDate = window.SpendWiseUI.friendlyDate;
  var showToast = window.SpendWiseUI.showToast;

  function initializeShell() {
    var saved = window.SpendWiseStorage.load();
    if (saved.error) state = { transactions: [], budgets: {} };
    else if (saved.exists) state = saved.data;
    else {
      state = {
        transactions: window.SpendWiseData.createSampleData(new Date()),
        budgets: { Food: 12000, Transport: 4000, Shopping: 7000, Bills: 5000 }
      };
      persistState();
    }
    settings = window.SpendWiseStorage.loadSettings();
    applyPreferences();
    document.getElementById("footerYear").textContent = String(new Date().getFullYear());
    document.getElementById("monthLabel").textContent = currentMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    var primaryNav = document.getElementById("primaryNav");
    document.querySelectorAll(".nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(function (item) { item.classList.remove("active"); });
        link.classList.add("active");
        primaryNav.dataset.active = link.dataset.view;
      });
    });
    document.getElementById("dateInput").value = formatDateInput(new Date());
    populateCategories();
    document.querySelectorAll('input[name="type"]').forEach(function (input) {
      input.addEventListener("change", populateCategories);
    });
    document.getElementById("categoryChips").addEventListener("click", handleCategoryChipClick);
    document.getElementById("openTransaction").addEventListener("click", openTransactionForm);
    document.getElementById("closeDrawer").addEventListener("click", closeTransactionForm);
    document.getElementById("cancelDrawer").addEventListener("click", closeTransactionForm);
    document.getElementById("drawerBackdrop").addEventListener("click", closeTransactionForm);
    document.getElementById("transactionForm").addEventListener("submit", saveTransaction);
    document.getElementById("transactionList").addEventListener("click", handleTransactionAction);
    document.getElementById("cancelConfirm").addEventListener("click", closeConfirm);
    document.getElementById("confirmBackdrop").addEventListener("click", closeConfirm);
    document.getElementById("acceptConfirm").addEventListener("click", function () {
      if (typeof pendingConfirmAction === "function") pendingConfirmAction();
      closeConfirm();
    });
    document.getElementById("previousMonth").addEventListener("click", function () { shiftMonth(-1); });
    document.getElementById("nextMonth").addEventListener("click", function () { shiftMonth(1); });
    document.getElementById("themeToggle").addEventListener("click", toggleTheme);
    document.getElementById("currencySelect").addEventListener("change", changeCurrency);
    document.getElementById("addBudget").addEventListener("click", function () { openBudgetEditor(""); });
    document.getElementById("manageBudgets").addEventListener("click", function () { openBudgetEditor(""); });
    document.getElementById("budgetList").addEventListener("click", handleBudgetAction);
    document.getElementById("budgetForm").addEventListener("submit", saveBudget);
    document.getElementById("cancelBudget").addEventListener("click", closeBudgetEditor);
    document.getElementById("budgetBackdrop").addEventListener("click", closeBudgetEditor);
    ["searchInput", "typeFilter", "categoryFilter", "sortFilter"].forEach(function (id) {
      document.getElementById(id).addEventListener(id === "searchInput" ? "input" : "change", renderTransactions);
    });
    populateCategoryFilter();
    document.getElementById("viewAllTransactions").addEventListener("click", function () {
      document.getElementById("transactions").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    document.getElementById("clearSamples").addEventListener("click", clearSampleData);
    document.getElementById("exportCsv").addEventListener("click", exportTransactions);
    document.getElementById("resetData").addEventListener("click", resetAllData);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        if (document.getElementById("confirmModal").classList.contains("open")) closeConfirm();
        else if (document.getElementById("budgetModal").classList.contains("open")) closeBudgetEditor();
        else if (document.getElementById("transactionDrawer").classList.contains("open")) closeTransactionForm();
      } else if (event.key === "Tab") {
        var activeDialog = document.querySelector('[role="dialog"].open, [role="alertdialog"].open');
        if (activeDialog) trapFocus(activeDialog, event);
      }
    });
    updateDashboard();
    if (saved.recovered) showToast("Some invalid saved entries were skipped.");
    else if (saved.error) showToast("Saved data could not be read. Changes may not persist.");
    if (window.lucide) window.lucide.createIcons();
  }

  function isValidDateInput(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    var parts = value.split("-").map(Number);
    var date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.getFullYear() === parts[0] && date.getMonth() === parts[1] - 1 && date.getDate() === parts[2];
  }

  function persistState() {
    return window.SpendWiseStorage.save(state);
  }

  function formatDateInput(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }

  function populateCategories() {
    var type = document.querySelector('input[name="type"]:checked').value;
    var select = document.getElementById("categoryInput");
    var chips = document.getElementById("categoryChips");
    select.innerHTML = "";
    chips.innerHTML = "";
    window.SpendWiseData.categories[type].forEach(function (category) {
      var option = document.createElement("option");
      option.value = category.name;
      option.textContent = category.name;
      select.appendChild(option);
      var button = document.createElement("button");
      button.type = "button";
      button.className = "category-chip";
      button.dataset.category = category.name;
      button.setAttribute("aria-pressed", "false");
      var icon = document.createElement("i");
      icon.setAttribute("data-lucide", category.icon);
      var label = document.createElement("span");
      label.textContent = category.name;
      button.appendChild(icon);
      button.appendChild(label);
      chips.appendChild(button);
    });
    updateCategoryChips();
    if (window.lucide) window.lucide.createIcons();
  }

  function handleCategoryChipClick(event) {
    var button = event.target.closest("button[data-category]");
    if (!button) return;
    document.getElementById("categoryInput").value = button.dataset.category;
    updateCategoryChips();
  }

  function updateCategoryChips() {
    var selected = document.getElementById("categoryInput").value;
    document.querySelectorAll("#categoryChips .category-chip").forEach(function (button) {
      var isSelected = button.dataset.category === selected;
      button.classList.toggle("selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });
  }

  function populateCategoryFilter() {
    var select = document.getElementById("categoryFilter");
    var names = window.SpendWiseData.categories.Expense.concat(window.SpendWiseData.categories.Income).map(function (item) { return item.name; });
    Array.from(new Set(names)).sort().forEach(function (name) {
      var option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    });
  }

  function openTransactionForm() {
    returnFocusElement = document.activeElement;
    document.getElementById("transactionForm").reset();
    document.getElementById("transactionId").value = "";
    document.getElementById("drawerTitle").textContent = "Add transaction";
    document.getElementById("dateInput").value = formatDateInput(new Date());
    document.getElementById("amountError").textContent = "";
    document.getElementById("dateError").textContent = "";
    document.getElementById("formError").textContent = "";
    document.getElementById("amountInput").setAttribute("aria-invalid", "false");
    document.getElementById("dateInput").setAttribute("aria-invalid", "false");
    populateCategories();
    document.getElementById("transactionDrawer").removeAttribute("inert");
    document.getElementById("transactionDrawer").classList.add("open");
    document.getElementById("drawerBackdrop").classList.add("open");
    document.getElementById("transactionDrawer").setAttribute("aria-hidden", "false");
    document.getElementById("drawerBackdrop").setAttribute("aria-hidden", "false");
    window.setTimeout(function () { document.getElementById("amountInput").focus(); }, 120);
  }

  function closeTransactionForm() {
    var wasOpen = document.getElementById("transactionDrawer").classList.contains("open");
    document.getElementById("transactionDrawer").classList.remove("open");
    document.getElementById("drawerBackdrop").classList.remove("open");
    document.getElementById("transactionDrawer").setAttribute("aria-hidden", "true");
    document.getElementById("drawerBackdrop").setAttribute("aria-hidden", "true");
    document.getElementById("transactionDrawer").setAttribute("inert", "");
    if (wasOpen && returnFocusElement && returnFocusElement.isConnected) returnFocusElement.focus();
  }

  function saveTransaction(event) {
    event.preventDefault();
    var amountInput = document.getElementById("amountInput");
    var dateInput = document.getElementById("dateInput");
    var amount = Number(amountInput.value);
    var amountError = document.getElementById("amountError");
    var dateError = document.getElementById("dateError");
    var validDate = dateInput.value && !Number.isNaN(new Date(dateInput.value + "T00:00:00").getTime());
    validDate = Boolean(validDate && isValidDateInput(dateInput.value));
    amountError.textContent = Number.isFinite(amount) && amount > 0 ? "" : "Enter an amount greater than zero.";
    dateError.textContent = validDate ? "" : "Choose a valid transaction date.";
    amountInput.setAttribute("aria-invalid", String(!Number.isFinite(amount) || amount <= 0));
    dateInput.setAttribute("aria-invalid", String(!validDate));
    if (!Number.isFinite(amount) || amount <= 0 || !validDate) return;

    var transaction = {
      id: document.getElementById("transactionId").value || createId(),
      type: document.querySelector('input[name="type"]:checked').value,
      amount: amount,
      category: document.getElementById("categoryInput").value,
      date: dateInput.value,
      note: document.getElementById("noteInput").value.trim()
    };
    var existingIndex = state.transactions.findIndex(function (item) { return item.id === transaction.id; });
    if (existingIndex >= 0) state.transactions[existingIndex] = transaction;
    else state.transactions.push(transaction);
    var savedSuccessfully = persistState();
    closeTransactionForm();
    document.getElementById("transactionForm").reset();
    document.getElementById("dateInput").value = formatDateInput(new Date());
    updateDashboard();
    showToast(savedSuccessfully ? (existingIndex >= 0 ? "Transaction updated" : "Transaction added") : "Could not save changes to this device.");
  }

  function renderTransactions() {
    var list = document.getElementById("transactionList");
    var monthItems = state.transactions.filter(function (transaction) {
      var date = new Date(transaction.date + "T00:00:00");
      return date.getFullYear() === currentMonth.getFullYear() && date.getMonth() === currentMonth.getMonth();
    });
    var query = document.getElementById("searchInput").value.trim().toLocaleLowerCase();
    var type = document.getElementById("typeFilter").value;
    var category = document.getElementById("categoryFilter").value;
    var sort = document.getElementById("sortFilter").value;
    monthItems = monthItems.filter(function (transaction) {
      var matchesQuery = !query || transaction.note.toLocaleLowerCase().includes(query) || transaction.category.toLocaleLowerCase().includes(query);
      return matchesQuery && (type === "all" || transaction.type === type) && (category === "all" || transaction.category === category);
    });
    monthItems.sort(function (a, b) {
      if (sort === "date-asc") return a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
      if (sort === "amount-desc") return b.amount - a.amount || b.date.localeCompare(a.date);
      if (sort === "amount-asc") return a.amount - b.amount || b.date.localeCompare(a.date);
      return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
    });
    if (!monthItems.length) {
      var filtered = query || type !== "all" || category !== "all";
      list.innerHTML = '<div class="empty-state"><i data-lucide="' + (filtered ? "search-x" : "receipt") + '"></i><strong>' + (filtered ? "No matching transactions" : "No transactions this month") + '</strong><p>' + (filtered ? "Try adjusting your search or filters." : "Add your first transaction to get started.") + '</p></div>';
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    var grouped = {};
    monthItems.forEach(function (transaction) {
      if (!grouped[transaction.date]) grouped[transaction.date] = [];
      grouped[transaction.date].push(transaction);
    });
    list.innerHTML = Object.keys(grouped).map(function (dateKey) {
      var label = friendlyDate(dateKey);
      var rows = grouped[dateKey].map(function (transaction) {
        var category = window.SpendWiseData.getCategory(transaction.type, transaction.category);
        var note = escapeHtml(transaction.note || transaction.category);
        var dateText = new Date(transaction.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        var sign = transaction.type === "Income" ? "+" : "−";
        return '<div class="transaction-row"><span class="category-icon" style="color:' + category.color + ';background:' + category.soft + '"><i data-lucide="' + category.icon + '"></i></span><span class="transaction-info"><strong>' + note + '</strong><small>' + escapeHtml(transaction.category) + ' · ' + dateText + '</small></span><span class="transaction-amount ' + (transaction.type === "Income" ? "amount-income" : "amount-expense") + '">' + sign + formatCurrency(transaction.amount) + '</span><span class="row-actions"><button type="button" data-action="edit" data-id="' + escapeHtml(transaction.id) + '" aria-label="Edit ' + escapeHtml(transaction.category) + ' transaction"><i data-lucide="pencil"></i></button><button type="button" data-action="delete" data-id="' + escapeHtml(transaction.id) + '" aria-label="Delete ' + escapeHtml(transaction.category) + ' transaction"><i data-lucide="trash-2"></i></button></span></div>';
      }).join("");
      return '<div class="date-group"><p class="date-group-label">' + label + '</p>' + rows + '</div>';
    }).join("");
    if (window.lucide) window.lucide.createIcons();
  }

  function shiftMonth(offset) {
    currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset, 1);
    updateDashboard();
  }

  function updateDashboard() {
    document.getElementById("monthLabel").textContent = currentMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    renderSummary();
    renderTransactions();
    window.SpendWiseCharts.renderCategoryChart(state.transactions, currentMonth, formatCurrency);
    window.SpendWiseCharts.renderCashflowChart(state.transactions, currentMonth, formatCurrency);
    window.SpendWiseCharts.renderDailyChart(state.transactions, currentMonth, formatCurrency);
    renderBudgets();
  }

  function monthKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
  }

  function monthlyTotals(date) {
    var key = monthKey(date);
    return state.transactions.reduce(function (totals, transaction) {
      if (transaction.date.slice(0, 7) === key) totals[transaction.type] += transaction.amount;
      return totals;
    }, { Income: 0, Expense: 0 });
  }

  function renderSummary() {
    var selected = monthlyTotals(currentMonth);
    var previous = monthlyTotals(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    var selectedKey = monthKey(currentMonth);
    var balance = state.transactions.reduce(function (total, transaction) {
      if (transaction.date.slice(0, 7) <= selectedKey) return total + (transaction.type === "Income" ? transaction.amount : -transaction.amount);
      return total;
    }, 0);
    var savings = selected.Income > 0 ? ((selected.Income - selected.Expense) / selected.Income) * 100 : 0;
    var previousSavings = previous.Income > 0 ? ((previous.Income - previous.Expense) / previous.Income) * 100 : 0;
    countUp(document.getElementById("balanceAmount"), balance, true);
    countUp(document.getElementById("incomeAmount"), selected.Income, true);
    countUp(document.getElementById("expenseAmount"), selected.Expense, true);
    countUp(document.getElementById("savingsAmount"), savings, false, "%");
    var previousKey = monthKey(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    var previousBalance = state.transactions.reduce(function (total, transaction) {
      if (transaction.date.slice(0, 7) <= previousKey) return total + (transaction.type === "Income" ? transaction.amount : -transaction.amount);
      return total;
    }, 0);
    setChange("balanceChange", balance, previousBalance, false);
    setChange("incomeChange", selected.Income, previous.Income, false);
    setChange("expenseChange", selected.Expense, previous.Expense, true);
    setChange("savingsChange", savings, previousSavings, false, "pp");
  }

  function countUp(element, target, currency, suffix) {
    var start = Number(element.dataset.value || 0);
    var end = Number.isFinite(target) ? target : 0;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      element.textContent = currency ? formatCurrency(end) : end.toFixed(1) + (suffix || "");
      element.dataset.value = String(end);
      return;
    }
    var startedAt = performance.now();
    var duration = 420;
    function frame(now) {
      var progress = Math.min(1, (now - startedAt) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = start + (end - start) * eased;
      element.textContent = currency ? formatCurrency(value) : value.toFixed(1) + (suffix || "");
      if (progress < 1) window.requestAnimationFrame(frame);
      else element.dataset.value = String(end);
    }
    window.requestAnimationFrame(frame);
  }

  function setChange(id, current, previous, reverse, suffix) {
    var element = document.getElementById(id);
    if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
      element.textContent = "—";
      element.className = "change-pill positive";
      return;
    }
    var difference = current - previous;
    var change = suffix === "pp" ? difference.toFixed(1) + " pp" : (Math.abs(difference / previous) * 100).toFixed(0) + "%";
    element.textContent = (difference > 0 ? "↑ " : difference < 0 ? "↓ " : "") + change;
    var isPositive = reverse ? difference <= 0 : difference >= 0;
    element.className = "change-pill " + (isPositive ? "positive" : "negative");
  }

  function renderBudgets() {
    var entries = Object.keys(state.budgets).filter(function (name) { return Number.isFinite(state.budgets[name]) && state.budgets[name] > 0; });
    var spentByCategory = {};
    state.transactions.forEach(function (transaction) {
      if (transaction.type === "Expense" && transaction.date.slice(0, 7) === monthKey(currentMonth)) {
        spentByCategory[transaction.category] = (spentByCategory[transaction.category] || 0) + transaction.amount;
      }
    });
    var budgetTotal = entries.reduce(function (sum, category) { return sum + state.budgets[category]; }, 0);
    var spentTotal = Object.keys(spentByCategory).reduce(function (sum, category) { return sum + spentByCategory[category]; }, 0);
    document.getElementById("budgetTotal").textContent = budgetTotal ? formatCurrency(budgetTotal) : "Not set";
    document.getElementById("budgetSpent").textContent = formatCurrency(spentTotal);
    document.getElementById("budgetSubtitle").textContent = budgetTotal ? "Your plan for " + currentMonth.toLocaleDateString("en-IN", { month: "long" }) : "A little plan goes a long way";
    setProgress(document.getElementById("overallProgress").parentElement, document.getElementById("overallProgress"), budgetTotal ? spentTotal / budgetTotal : 0);
    var list = document.getElementById("budgetList");
    if (!entries.length) {
      list.innerHTML = '<div class="empty-state budget-empty"><i data-lucide="target"></i><strong>No budgets yet</strong><p>Set a limit for a category to start tracking.</p></div>';
      if (window.lucide) window.lucide.createIcons();
      return;
    }
    list.innerHTML = entries.sort(function (a, b) { return a.localeCompare(b); }).map(function (categoryName) {
      var category = window.SpendWiseData.getCategory("Expense", categoryName);
      var spent = spentByCategory[categoryName] || 0;
      var limit = state.budgets[categoryName];
      var ratio = spent / limit;
      var statusClass = ratio >= 1 ? "over-budget" : ratio >= .8 ? "warning" : "";
      return '<div class="budget-item"><div class="budget-item-head"><span class="budget-item-title"><i style="background:' + category.color + '"></i>' + escapeHtml(categoryName) + '</span><span class="budget-item-value">' + formatCurrency(spent) + ' <span class="budget-muted">/ ' + formatCurrency(limit) + '</span></span></div><div class="progress-track ' + statusClass + '"><span style="width:' + Math.min(ratio * 100, 100) + '%"></span></div><div class="budget-item-foot"><span>' + (ratio >= 1 ? "Budget reached" : formatCurrency(Math.max(limit - spent, 0)) + " left") + '</span><span class="budget-row-actions"><button type="button" data-action="edit-budget" data-category="' + escapeHtml(categoryName) + '" aria-label="Edit ' + escapeHtml(categoryName) + ' budget"><i data-lucide="pencil"></i></button><button type="button" data-action="remove-budget" data-category="' + escapeHtml(categoryName) + '" aria-label="Remove ' + escapeHtml(categoryName) + ' budget"><i data-lucide="trash-2"></i></button></span></div></div>';
    }).join("");
    if (window.lucide) window.lucide.createIcons();
  }

  function setProgress(track, bar, ratio) {
    track.classList.toggle("warning", ratio >= .8 && ratio < 1);
    track.classList.toggle("over-budget", ratio >= 1);
    bar.style.width = Math.min(ratio * 100, 100) + "%";
  }

  function openBudgetEditor(category) {
    returnFocusElement = document.activeElement;
    editingBudgetCategory = category;
    var select = document.getElementById("budgetCategory");
    select.innerHTML = "";
    window.SpendWiseData.categories.Expense.forEach(function (item) {
      var option = document.createElement("option");
      option.value = item.name;
      option.textContent = item.name;
      select.appendChild(option);
    });
    if (category) select.value = category;
    document.getElementById("budgetAmount").value = category && state.budgets[category] ? String(state.budgets[category]) : "";
    document.getElementById("budgetError").textContent = "";
    document.getElementById("budgetModalTitle").textContent = category ? "Edit category budget" : "Set a category budget";
    document.getElementById("budgetModal").removeAttribute("inert");
    document.getElementById("budgetModal").classList.add("open");
    document.getElementById("budgetBackdrop").classList.add("open");
    document.getElementById("budgetModal").setAttribute("aria-hidden", "false");
    document.getElementById("budgetBackdrop").setAttribute("aria-hidden", "false");
    if (category) select.disabled = true;
    else select.disabled = false;
    document.getElementById("budgetAmount").focus();
  }

  function closeBudgetEditor() {
    var wasOpen = document.getElementById("budgetModal").classList.contains("open");
    document.getElementById("budgetModal").classList.remove("open");
    document.getElementById("budgetBackdrop").classList.remove("open");
    document.getElementById("budgetModal").setAttribute("aria-hidden", "true");
    document.getElementById("budgetBackdrop").setAttribute("aria-hidden", "true");
    document.getElementById("budgetModal").setAttribute("inert", "");
    document.getElementById("budgetCategory").disabled = false;
    if (wasOpen && returnFocusElement && returnFocusElement.isConnected) returnFocusElement.focus();
  }

  function saveBudget(event) {
    event.preventDefault();
    var amount = Number(document.getElementById("budgetAmount").value);
    if (!Number.isFinite(amount) || amount <= 0) {
      document.getElementById("budgetError").textContent = "Enter a budget greater than zero.";
      return;
    }
    var category = editingBudgetCategory || document.getElementById("budgetCategory").value;
    state.budgets[category] = amount;
    var savedSuccessfully = persistState();
    closeBudgetEditor();
    updateDashboard();
    showToast(savedSuccessfully ? category + " budget saved" : "Could not save changes to this device.");
  }

  function handleBudgetAction(event) {
    var button = event.target.closest("button[data-action]");
    if (!button) return;
    var category = button.dataset.category;
    if (button.dataset.action === "edit-budget") openBudgetEditor(category);
    else openConfirm("Remove " + category + " budget?", "This category budget will be removed.", "Remove", function () {
      delete state.budgets[category];
      var savedSuccessfully = persistState();
      updateDashboard();
      showToast(savedSuccessfully ? "Budget removed" : "Could not save changes to this device.");
    });
  }

  function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: settings.currency, maximumFractionDigits: 2 }).format(amount);
  }

  function applyPreferences() {
    document.body.dataset.theme = settings.theme;
    document.getElementById("currencySelect").value = settings.currency;
    document.getElementById("amountCurrency").textContent = currencySymbols[settings.currency];
    document.getElementById("budgetCurrency").textContent = currencySymbols[settings.currency];
    document.getElementById("themeToggle").innerHTML = '<i data-lucide="' + (settings.theme === "dark" ? "sun" : "moon") + '"></i>';
    document.getElementById("themeToggle").setAttribute("aria-label", settings.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    document.querySelector('meta[name="theme-color"]').content = settings.theme === "dark" ? "#07080d" : "#f4f1ea";
    if (window.lucide) window.lucide.createIcons();
  }

  function toggleTheme() {
    settings.theme = settings.theme === "dark" ? "light" : "dark";
    applyPreferences();
    updateDashboard();
    showToast(window.SpendWiseStorage.saveSettings(settings) ? "Theme preference saved" : "Could not save your preference.");
  }

  function changeCurrency(event) {
    settings.currency = event.target.value;
    applyPreferences();
    updateDashboard();
    showToast(window.SpendWiseStorage.saveSettings(settings) ? "Currency updated" : "Could not save your preference.");
  }

  var pendingConfirmAction = null;

  function createId() {
    return window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2);
  }

  function handleTransactionAction(event) {
    var button = event.target.closest("button[data-action]");
    if (!button) return;
    var transaction = state.transactions.find(function (item) { return item.id === button.dataset.id; });
    if (!transaction) return;
    if (button.dataset.action === "edit") {
      openTransactionForm();
      document.getElementById("drawerTitle").textContent = "Edit transaction";
      document.getElementById("transactionId").value = transaction.id;
      document.querySelector('input[name="type"][value="' + transaction.type + '"]').checked = true;
      populateCategories();
      document.getElementById("amountInput").value = String(transaction.amount);
      document.getElementById("categoryInput").value = transaction.category;
      updateCategoryChips();
      document.getElementById("dateInput").value = transaction.date;
      document.getElementById("noteInput").value = transaction.note;
      return;
    }
    openConfirm("Delete transaction?", "This transaction will be permanently removed.", "Delete", function () {
      state.transactions = state.transactions.filter(function (item) { return item.id !== transaction.id; });
      var savedSuccessfully = persistState();
      updateDashboard();
      showToast(savedSuccessfully ? "Transaction deleted" : "Could not save changes to this device.");
    });
  }

  function clearSampleData() {
    if (!state.transactions.some(function (transaction) { return transaction.sample === true; })) {
      showToast("There is no sample data to clear.");
      return;
    }
    openConfirm("Clear sample data?", "Only the example transactions will be removed. Your transactions and budgets will stay.", "Clear samples", function () {
      state.transactions = state.transactions.filter(function (transaction) { return transaction.sample !== true; });
      var savedSuccessfully = persistState();
      updateDashboard();
      showToast(savedSuccessfully ? "Sample transactions cleared" : "Could not save changes to this device.");
    });
  }

  function exportTransactions() {
    var columns = ["Date", "Type", "Category", "Amount", "Note"];
    var rows = state.transactions.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).map(function (item) {
      return [item.date, item.type, item.category, item.amount, item.note];
    });
    var csv = [columns].concat(rows).map(function (row) {
      return row.map(csvCell).join(",");
    }).join("\r\n");
    var blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "spendwise-transactions-" + formatDateInput(new Date()) + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast(rows.length ? "Your CSV export is ready" : "Exported an empty transaction list");
  }

  function csvCell(value) {
    var text = String(value == null ? "" : value);
    if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function resetAllData() {
    openConfirm("Reset all data?", "All transactions and category budgets will be permanently removed. This can’t be undone.", "Reset everything", function () {
      state = { transactions: [], budgets: {} };
      var savedSuccessfully = persistState();
      updateDashboard();
      showToast(savedSuccessfully ? "All data reset" : "Could not save changes to this device.");
    });
  }

  function openConfirm(title, message, actionLabel, action) {
    returnFocusElement = document.activeElement;
    pendingConfirmAction = action;
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmMessage").textContent = message;
    document.getElementById("acceptConfirm").textContent = actionLabel;
    document.getElementById("confirmModal").removeAttribute("inert");
    document.getElementById("confirmModal").classList.add("open");
    document.getElementById("confirmBackdrop").classList.add("open");
    document.getElementById("confirmModal").setAttribute("aria-hidden", "false");
    document.getElementById("confirmBackdrop").setAttribute("aria-hidden", "false");
    document.getElementById("cancelConfirm").focus();
  }

  function closeConfirm() {
    var wasOpen = document.getElementById("confirmModal").classList.contains("open");
    document.getElementById("confirmModal").classList.remove("open");
    document.getElementById("confirmBackdrop").classList.remove("open");
    document.getElementById("confirmModal").setAttribute("aria-hidden", "true");
    document.getElementById("confirmBackdrop").setAttribute("aria-hidden", "true");
    document.getElementById("confirmModal").setAttribute("inert", "");
    pendingConfirmAction = null;
    if (wasOpen && returnFocusElement && returnFocusElement.isConnected) returnFocusElement.focus();
  }

  function trapFocus(container, event) {
    var focusable = Array.prototype.slice.call(container.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')).filter(function (element) {
      return element.getAttribute("aria-hidden") !== "true" && element.offsetParent !== null;
    });
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener("DOMContentLoaded", initializeShell);
}());
