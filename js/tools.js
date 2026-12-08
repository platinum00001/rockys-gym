/* Calorie math and the boxing round timer. Both work with nobody signed in. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.RockysTools = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function bmr(sex, kg, cm, age) {
    var base = (10 * kg) + (6.25 * cm) - (5 * age);
    return sex === "female" ? base - 161 : base + 5;
  }

  function tdee(input) {
    var kg = Number(input.weightLb) * 0.45359237;
    var cm = Number(input.heightIn) * 2.54;
    var age = Number(input.age);
    var activity = Number(input.activity) || 1.2;
    var resting = bmr(input.sex, kg, cm, age);
    var maintain = resting * activity;
    var goal = input.goal === "cut" ? maintain - 500 : input.goal === "bulk" ? maintain + 300 : maintain;
    var proteinPerLb = input.goal === "cut" ? 1 : 0.8;
    var protein = Math.round(Number(input.weightLb) * proteinPerLb);
    var fat = Math.round(Number(input.weightLb) * 0.3);
    var carbs = Math.max(0, Math.round((goal - (protein * 4) - (fat * 9)) / 4));
    return {
      bmr: Math.round(resting),
      maintain: Math.round(maintain),
      calories: Math.round(goal),
      protein: protein,
      fat: fat,
      carbs: carbs
    };
  }

  function bmi(weightLb, heightIn) {
    var value = (Number(weightLb) / (Number(heightIn) * Number(heightIn))) * 703;
    return Math.round(value * 10) / 10;
  }

  function bmiLabel(value) {
    if (value < 18.5) return "Under the usual range";
    if (value < 25) return "In the usual range";
    if (value < 30) return "Above the usual range";
    return "Well above the usual range";
  }

  return { tdee: tdee, bmi: bmi, bmiLabel: bmiLabel };
});
