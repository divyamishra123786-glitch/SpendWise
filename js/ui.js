(function () {
  "use strict";

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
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

  function showToast(message) {
    var toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    toast.style.animation = "toast-enter .25s ease both";
    document.getElementById("toastRegion").appendChild(toast);
    window.setTimeout(function () { toast.remove(); }, 2800);
  }

  window.SpendWiseUI = { escapeHtml: escapeHtml, friendlyDate: friendlyDate, showToast: showToast };
}());
