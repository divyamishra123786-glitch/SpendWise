(function () {
  "use strict";
  var currentMonth = new Date();
  var state = { transactions: [], budgets: {} };

  function initializeShell() {
    document.getElementById("footerYear").textContent = String(new Date().getFullYear());
    document.getElementById("monthLabel").textContent = currentMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    document.querySelectorAll(".nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(function (item) { item.classList.remove("active"); });
        link.classList.add("active");
      });
    });
    document.getElementById("dateInput").value = formatDateInput(new Date());
    populateCategories();
    document.querySelectorAll('input[name="type"]').forEach(function (input) {
      input.addEventListener("change", populateCategories);
    });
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
    ["searchInput", "typeFilter", "categoryFilter", "sortFilter"].forEach(function (id) {
      document.getElementById(id).addEventListener(id === "searchInput" ? "input" : "change", renderTransactions);
    });
    populateCategoryFilter();
    document.getElementById("viewAllTransactions").addEventListener("click", function () {
      document.getElementById("transactions").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        if (document.getElementById("confirmModal").classList.contains("open")) closeConfirm();
        else closeTransactionForm();
      }
    });
    updateDashboard();
    if (window.lucide) window.lucide.createIcons();
  }

  function formatDateInput(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }

  function populateCategories() {
    var type = document.querySelector('input[name="type"]:checked').value;
    var select = document.getElementById("categoryInput");
    select.innerHTML = "";
    window.SpendWiseData.categories[type].forEach(function (category) {
      var option = document.createElement("option");
      option.value = category.name;
      option.textContent = category.name;
      select.appendChild(option);
    });
  }

  function openTransactionForm() {
    document.getElementById("transactionForm").reset();
    document.getElementById("transactionId").value = "";
    document.getElementById("drawerTitle").textContent = "Add transaction";
    document.getElementById("dateInput").value = formatDateInput(new Date());
    document.getElementById("amountError").textContent = "";
    document.getElementById("dateError").textContent = "";
    document.getElementById("formError").textContent = "";
    populateCategories();
    document.getElementById("transactionDrawer").classList.add("open");
    document.getElementById("drawerBackdrop").classList.add("open");
    document.getElementById("transactionDrawer").setAttribute("aria-hidden", "false");
    document.getElementById("drawerBackdrop").setAttribute("aria-hidden", "false");
    window.setTimeout(function () { document.getElementById("amountInput").focus(); }, 120);
  }

  function closeTransactionForm() {
    document.getElementById("transactionDrawer").classList.remove("open");
    document.getElementById("drawerBackdrop").classList.remove("open");
    document.getElementById("transactionDrawer").setAttribute("aria-hidden", "true");
    document.getElementById("drawerBackdrop").setAttribute("aria-hidden", "true");
  }

  function saveTransaction(event) {
    event.preventDefault();
    var amountInput = document.getElementById("amountInput");
    var dateInput = document.getElementById("dateInput");
    var amount = Number(amountInput.value);
    var amountError = document.getElementById("amountError");
    var dateError = document.getElementById("dateError");
    var validDate = dateInput.value && !Number.isNaN(new Date(dateInput.value + "T00:00:00").getTime());
    amountError.textContent = Number.isFinite(amount) && amount > 0 ? "" : "Enter an amount greater than zero.";
    dateError.textContent = validDate ? "" : "Choose a valid transaction date.";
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
    closeTransactionForm();
    document.getElementById("transactionForm").reset();
    document.getElementById("dateInput").value = formatDateInput(new Date());
    updateDashboard();
    showToast(existingIndex >= 0 ? "Transaction updated" : "Transaction added");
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

  function friendlyDate(dateKey) {
    var target = new Date(dateKey + "T00:00:00");
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (target.getTime() === today.getTime()) return "Today";
    if (target.getTime() === yesterday.getTime()) return "Yesterday";
    return target.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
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
      document.getElementById("dateInput").value = transaction.date;
      document.getElementById("noteInput").value = transaction.note;
      return;
    }
    openConfirm("Delete transaction?", "This transaction will be permanently removed.", "Delete", function () {
      state.transactions = state.transactions.filter(function (item) { return item.id !== transaction.id; });
      updateDashboard();
      showToast("Transaction deleted");
    });
  }

  function openConfirm(title, message, actionLabel, action) {
    pendingConfirmAction = action;
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmMessage").textContent = message;
    document.getElementById("acceptConfirm").textContent = actionLabel;
    document.getElementById("confirmModal").classList.add("open");
    document.getElementById("confirmBackdrop").classList.add("open");
    document.getElementById("confirmModal").setAttribute("aria-hidden", "false");
    document.getElementById("confirmBackdrop").setAttribute("aria-hidden", "false");
  }

  function closeConfirm() {
    document.getElementById("confirmModal").classList.remove("open");
    document.getElementById("confirmBackdrop").classList.remove("open");
    document.getElementById("confirmModal").setAttribute("aria-hidden", "true");
    document.getElementById("confirmBackdrop").setAttribute("aria-hidden", "true");
    pendingConfirmAction = null;
  }

  function showToast(message) {
    var toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    document.getElementById("toastRegion").appendChild(toast);
    window.setTimeout(function () { toast.remove(); }, 2800);
  }

  document.addEventListener("DOMContentLoaded", initializeShell);
}());
