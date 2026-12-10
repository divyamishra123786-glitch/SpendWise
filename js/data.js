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
    }
  };
}());
