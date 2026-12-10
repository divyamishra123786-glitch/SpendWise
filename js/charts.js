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

  function monthKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  window.SpendWiseCharts = { renderCategoryChart: renderCategoryChart };
}());
