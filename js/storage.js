(function () {
  "use strict";
  var STORAGE_KEY = "spendwise-data-v1";

  function load() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) return { exists: false, data: null, recovered: false, error: false };
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        console.warn("SpendWise: saved data had an unexpected format; starting with an empty account.");
        return { exists: true, data: { transactions: [], budgets: {} }, recovered: true, error: false };
      }
      var recovered = false;
      var transactions = [];
      var seen = {};
      if (Array.isArray(parsed.transactions)) {
        parsed.transactions.forEach(function (item) {
          if (!isValidTransaction(item) || seen[item.id]) {
            recovered = true;
            return;
          }
          seen[item.id] = true;
          transactions.push({
            id: item.id,
            type: item.type,
            amount: item.amount,
            category: item.category,
            date: item.date,
            note: item.note.trim().slice(0, 80),
            sample: item.sample === true
          });
        });
      } else {
        recovered = true;
      }
      var budgets = {};
      if (parsed.budgets && typeof parsed.budgets === "object" && !Array.isArray(parsed.budgets)) {
        Object.keys(parsed.budgets).forEach(function (category) {
          var validCategory = window.SpendWiseData.categories.Expense.some(function (item) { return item.name === category; });
          var amount = parsed.budgets[category];
          if (validCategory && typeof amount === "number" && Number.isFinite(amount) && amount > 0) budgets[category] = amount;
          else recovered = true;
        });
      } else {
        recovered = true;
      }
      if (recovered) console.warn("SpendWise: invalid saved entries were skipped.");
      return { exists: true, data: { transactions: transactions, budgets: budgets }, recovered: recovered, error: false };
    } catch (error) {
      console.error("SpendWise could not read local storage.", error);
      return { exists: true, data: { transactions: [], budgets: {} }, recovered: false, error: true };
    }
  }

  function save(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        transactions: data.transactions,
        budgets: data.budgets
      }));
      return true;
    } catch (error) {
      console.error("SpendWise could not save to local storage.", error);
      return false;
    }
  }

  function loadSettings() {
    try {
      var raw = window.localStorage.getItem("spendwise-settings-v1");
      var settings = raw ? JSON.parse(raw) : {};
      if (!settings || typeof settings !== "object" || Array.isArray(settings)) settings = {};
      return {
        theme: settings.theme === "dark" ? "dark" : "light",
        currency: ["INR", "USD", "EUR", "GBP"].indexOf(settings.currency) >= 0 ? settings.currency : "INR"
      };
    } catch (error) {
      console.error("SpendWise could not read preferences.", error);
      return { theme: "light", currency: "INR" };
    }
  }

  function saveSettings(settings) {
    try {
      window.localStorage.setItem("spendwise-settings-v1", JSON.stringify({
        theme: settings.theme === "dark" ? "dark" : "light",
        currency: ["INR", "USD", "EUR", "GBP"].indexOf(settings.currency) >= 0 ? settings.currency : "INR"
      }));
      return true;
    } catch (error) {
      console.error("SpendWise could not save preferences.", error);
      return false;
    }
  }

  function isValidTransaction(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    if (typeof item.id !== "string" || !item.id || item.id.length > 100) return false;
    if (item.type !== "Income" && item.type !== "Expense") return false;
    if (typeof item.amount !== "number" || !Number.isFinite(item.amount) || item.amount <= 0) return false;
    if (typeof item.category !== "string" || !window.SpendWiseData.categories[item.type].some(function (category) { return category.name === item.category; })) return false;
    if (typeof item.date !== "string" || !isValidDate(item.date)) return false;
    return typeof item.note === "string";
  }

  function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    var parts = value.split("-").map(Number);
    var date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.getFullYear() === parts[0] && date.getMonth() === parts[1] - 1 && date.getDate() === parts[2];
  }

  window.SpendWiseStorage = { load: load, save: save, loadSettings: loadSettings, saveSettings: saveSettings };
}());
