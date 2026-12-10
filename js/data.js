(function () {
  "use strict";

  window.SpendWiseData = {
    categories: {
      Expense: [
        { name: "Food", icon: "utensils", color: "#f29d38", soft: "#fff3e5" },
        { name: "Transport", icon: "train-front", color: "#4f8fea", soft: "#eaf2ff" },
        { name: "Shopping", icon: "shopping-bag", color: "#9b6ee8", soft: "#f2ebff" },
        { name: "Bills", icon: "receipt-text", color: "#e46e74", soft: "#ffeded" },
        { name: "Entertainment", icon: "clapperboard", color: "#e874a7", soft: "#fff0f7" },
        { name: "Health", icon: "heart-pulse", color: "#17a99b", soft: "#e7f8f6" },
        { name: "Education", icon: "book-open", color: "#5886d8", soft: "#edf2ff" },
        { name: "Other", icon: "circle-ellipsis", color: "#8993a5", soft: "#eff1f5" }
      ],
      Income: [
        { name: "Salary", icon: "briefcase-business", color: "#16a34a", soft: "#e8f8ee" },
        { name: "Freelance", icon: "laptop-minimal", color: "#4f8fea", soft: "#eaf2ff" },
        { name: "Gift", icon: "gift", color: "#e874a7", soft: "#fff0f7" },
        { name: "Other", icon: "circle-ellipsis", color: "#8993a5", soft: "#eff1f5" }
      ]
    },
    getCategory: function (type, name) {
      var categories = this.categories[type] || [];
      return categories.find(function (category) { return category.name === name; }) || categories[categories.length - 1];
    },
    createSampleData: function (today) {
      var samples = [
        ["Income", 74000, "Salary", "Monthly salary", 0, 1],
        ["Expense", 1860, "Food", "Weekly groceries", 0, 2],
        ["Expense", 420, "Transport", "Metro recharge", 0, 3],
        ["Expense", 2799, "Shopping", "Running shoes", 0, 4],
        ["Expense", 1199, "Bills", "Internet bill", 0, 5],
        ["Expense", 650, "Food", "Coffee with Aditi", 0, 6],
        ["Expense", 890, "Entertainment", "Movie night", 0, 7],
        ["Expense", 750, "Health", "Pharmacy", 0, 8],
        ["Income", 12500, "Freelance", "Brand identity project", 0, 9],
        ["Income", 72000, "Salary", "Monthly salary", -1, 1],
        ["Expense", 3200, "Food", "Monthly groceries", -1, 5],
        ["Expense", 2400, "Bills", "Electricity and water", -1, 9],
        ["Expense", 1450, "Transport", "Cab rides", -1, 13],
        ["Expense", 3100, "Shopping", "Home essentials", -1, 18],
        ["Income", 71500, "Salary", "Monthly salary", -2, 1],
        ["Expense", 2850, "Food", "Dinner with family", -2, 4],
        ["Expense", 1800, "Education", "Design course", -2, 12],
        ["Income", 8200, "Gift", "Birthday gift", -2, 20]
      ];
      return samples.map(function (item, index) {
        var date = new Date(today.getFullYear(), today.getMonth() + item[4], 1);
        var day = Math.min(item[5], new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate());
        if (item[4] === 0) day = Math.min(day, today.getDate());
        date.setDate(day);
        return {
          id: "sample-" + (index + 1),
          type: item[0],
          amount: item[1],
          category: item[2],
          note: item[3],
          date: [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-"),
          sample: true
        };
      });
    }
  };
}());
