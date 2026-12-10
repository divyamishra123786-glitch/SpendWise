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
    if (window.lucide) window.lucide.createIcons();
  }

  document.addEventListener("DOMContentLoaded", initializeShell);
}());
