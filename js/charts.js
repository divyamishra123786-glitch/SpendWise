(function () {
  "use strict";
  var categoryChart = null;
  var cashflowChart = null;
  var dailyChart = null;
  var palette = ["#f29d38", "#4f8fea", "#9b6ee8", "#e46e74", "#e874a7", "#17a99b", "#5886d8", "#8993a5"];

  function chartOptions(extra) {
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return Object.assign({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: reduceMotion ? 0 : 550 },
      plugins: { legend: { display: false }, tooltip: { padding: 10, cornerRadius: 8 } }
    }, extra || {});
  }

  function chartTheme() {
    var dark = document.body.dataset.theme === "dark";
    return { text: dark ? "#a7b0c7" : "#8993a5", grid: dark ? "#293251" : "#eef0f5" };
  }

  function renderCategoryChart(transactions, monthDate, formatCurrency) {
    var totals = {};
    transactions.forEach(function (transaction) {
      if (transaction.type === "Expense" && transaction.date.slice(0, 7) === monthKey(monthDate)) {
        totals[transaction.category] = (totals[transaction.category] || 0) + transaction.amount;
      }
    });
    var categories = Object.keys(totals).sort(function (a, b) { return totals[b] - totals[a]; });
    var values = categories.map(function (category) { return totals[category]; });
    var total = values.reduce(function (sum, value) { return sum + value; }, 0);
    document.getElementById("donutTotal").textContent = formatCurrency(total);
    var legend = document.getElementById("categoryLegend");
    legend.innerHTML = categories.length ? categories.slice(0, 5).map(function (category, index) {
      var color = window.SpendWiseData.getCategory("Expense", category).color || palette[index % palette.length];
      return '<div class="legend-item"><i class="legend-dot" style="background:' + color + '"></i><span>' + escapeHtml(category) + '</span><strong>' + Math.round((totals[category] / total) * 100) + '%</strong></div>';
    }).join("") : '<div class="chart-empty">No spending yet</div>';
    document.getElementById("categoryChartSummary").textContent = categories.length
      ? "Expenses by category: " + categories.map(function (category) { return category + ", " + formatCurrency(totals[category]); }).join("; ")
      : "No expenses recorded in this month.";

    if (categoryChart) categoryChart.destroy();
    if (!window.Chart) return;
    categoryChart = new window.Chart(document.getElementById("categoryChart"), {
      type: "doughnut",
      data: { labels: categories, datasets: [{ data: values, backgroundColor: categories.map(function (category, index) {
        return window.SpendWiseData.getCategory("Expense", category).color || palette[index % palette.length];
      }), borderWidth: 0, hoverOffset: 4 }] },
      options: chartOptions({ cutout: "74%", plugins: { legend: { display: false }, tooltip: { padding: 10, cornerRadius: 8, callbacks: { label: function (context) { return " " + context.label + ": " + formatCurrency(context.raw); } } } } })
    });
  }

  function renderCashflowChart(transactions, monthDate, formatCurrency) {
    var colors = chartTheme();
    var labels = [];
    var income = [];
    var expense = [];
    for (var offset = 5; offset >= 0; offset -= 1) {
      var date = new Date(monthDate.getFullYear(), monthDate.getMonth() - offset, 1);
      var key = monthKey(date);
      var totals = transactions.reduce(function (sum, transaction) {
        if (transaction.date.slice(0, 7) === key) sum[transaction.type] += transaction.amount;
        return sum;
      }, { Income: 0, Expense: 0 });
      labels.push(date.toLocaleDateString("en-IN", { month: "short" }));
      income.push(totals.Income);
      expense.push(totals.Expense);
    }
    document.getElementById("cashflowChartSummary").textContent = "Income: " + labels.map(function (label, index) {
      return label + " " + formatCurrency(income[index]);
    }).join(", ") + ". Expenses: " + labels.map(function (label, index) {
      return label + " " + formatCurrency(expense[index]);
    }).join(", ") + ".";
    if (cashflowChart) cashflowChart.destroy();
    if (!window.Chart) return;
    cashflowChart = new window.Chart(document.getElementById("cashflowChart"), {
      type: "bar",
      data: { labels: labels, datasets: [
        { label: "Income", data: income, backgroundColor: "#16b89f", borderRadius: 5, maxBarThickness: 19 },
        { label: "Expenses", data: expense, backgroundColor: "#7969e8", borderRadius: 5, maxBarThickness: 19 }
      ] },
      options: chartOptions({ scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: colors.text, font: { size: 9 } } },
        y: { beginAtZero: true, border: { display: false, dash: [3, 4] }, grid: { color: colors.grid }, ticks: { color: colors.text, font: { size: 9 }, maxTicksLimit: 5, callback: function (value) { return formatCurrency(value); } } }
      }, plugins: { legend: { display: false }, tooltip: { padding: 10, cornerRadius: 8, callbacks: { label: function (context) { return " " + context.dataset.label + ": " + formatCurrency(context.raw); } } } } })
    });
  }

  function renderDailyChart(transactions, monthDate, formatCurrency) {
    var colors = chartTheme();
    var days = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
    var labels = [];
    var values = [];
    var total = 0;
    for (var day = 1; day <= days; day += 1) {
      var dateKey = monthKey(monthDate) + "-" + String(day).padStart(2, "0");
      var amount = transactions.reduce(function (sum, transaction) {
        return transaction.type === "Expense" && transaction.date === dateKey ? sum + transaction.amount : sum;
      }, 0);
      labels.push(String(day));
      values.push(amount);
      total += amount;
    }
    document.getElementById("dailyTotal").textContent = formatCurrency(total) + " spent";
    document.getElementById("dailyChartSummary").textContent = "Daily spending for " + monthDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" }) + ": " + formatCurrency(total) + " total. " + values.filter(function (value) { return value > 0; }).length + " days with recorded expenses.";
    if (dailyChart) dailyChart.destroy();
    if (!window.Chart) return;
    dailyChart = new window.Chart(document.getElementById("dailyChart"), {
      type: "line",
      data: { labels: labels, datasets: [{ label: "Daily expenses", data: values, borderColor: "#7465e8", backgroundColor: "rgba(116, 101, 232, .11)", borderWidth: 2, pointRadius: 2, pointHoverRadius: 4, pointBackgroundColor: "#7465e8", fill: true, tension: .36 }] },
      options: chartOptions({ interaction: { intersect: false, mode: "index" }, scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: colors.text, font: { size: 9 }, maxTicksLimit: 10 } },
        y: { beginAtZero: true, border: { display: false }, grid: { color: colors.grid }, ticks: { color: colors.text, font: { size: 9 }, maxTicksLimit: 4, callback: function (value) { return formatCurrency(value); } } }
      }, plugins: { legend: { display: false }, tooltip: { padding: 10, cornerRadius: 8, callbacks: { label: function (context) { return " " + formatCurrency(context.raw); } } } } })
    });
  }

  function monthKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  window.SpendWiseCharts = {
    renderCategoryChart: renderCategoryChart,
    renderCashflowChart: renderCashflowChart,
    renderDailyChart: renderDailyChart
  };
}());
