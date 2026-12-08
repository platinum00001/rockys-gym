/* Bodybuilding macro math and the boxing round timer.
   The calculator works with nobody signed in. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.RockysTools = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var GOALS = {
    maintain: { delta: 0, name: "Maintain" },
    "lean-bulk": { delta: 250, name: "Lean bulk" },
    bulk: { delta: 500, name: "Bulk" },
    cut: { delta: -500, name: "Cut" },
    shred: { delta: -750, name: "Contest prep" }
  };

  function bmr(sex, kg, cm, age) {
    var base = (10 * kg) + (6.25 * cm) - (5 * age);
    return sex === "female" ? base - 161 : base + 5;
  }

  function clamp(value, min, max, fallback) {
    var number = Number(value);
    if (!number && number !== 0) return fallback;
    return Math.min(max, Math.max(min, number));
  }

  function dayMacros(calories, proteinTarget, carbShare) {
    var protein = proteinTarget;
    var note = "";
    if (protein * 4 > calories * 0.75) {
      protein = Math.max(0, Math.floor((calories * 0.5) / 4));
      note = "Protein was lowered so carbs and fat still fit these calories.";
    }
    var remaining = Math.max(0, calories - protein * 4);
    return {
      calories: Math.round(calories),
      protein: protein,
      carbs: Math.round((remaining * carbShare) / 4),
      fat: Math.round((remaining * (1 - carbShare)) / 9),
      note: note
    };
  }

  function mealSplit(total, meals) {
    var base = Math.floor(total / meals);
    var extra = total - base * meals;
    var rows = [];
    for (var i = 0; i < meals; i += 1) rows.push(i === meals - 1 ? base + extra : base);
    return rows;
  }

  function withMeals(day, meals) {
    var protein = mealSplit(day.protein, meals);
    var carbs = mealSplit(day.carbs, meals);
    var fat = mealSplit(day.fat, meals);
    day.meals = protein.map(function (grams, index) {
      return { protein: grams, carbs: carbs[index], fat: fat[index] };
    });
    return day;
  }

  function macroPlan(input) {
    var weight = Number(input.weightLb);
    var kg = weight * 0.45359237;
    var cm = Number(input.heightIn) * 2.54;
    var resting = bmr(input.sex === "female" ? "female" : "male", kg, cm, Number(input.age));
    var activity = clamp(input.activity, 1.1, 2.2, 1.55);
    var maintain = resting * activity;
    var goal = GOALS[input.goal] || GOALS["lean-bulk"];
    var average = maintain + goal.delta;
    var floor = input.sex === "female" ? 1400 : 1600;
    var floored = false;
    if (average < floor) {
      average = floor;
      floored = true;
    }
    var proteinPerLb = clamp(input.proteinPerLb, 0.6, 1.6, 1);
    var protein = Math.round(weight * proteinPerLb);
    var carbPercent = clamp(input.carbPercent, 20, 80, 60);
    var meals = Math.round(clamp(input.meals, 3, 6, 4));
    var trainingDays = Math.round(clamp(input.trainingDays, 1, 6, 4));
    var restDays = 7 - trainingDays;
    var trainRaw = average * 1.12;
    var restRaw = average * 0.88;
    var scale = (average * 7) / (trainRaw * trainingDays + restRaw * restDays);
    var training = withMeals(dayMacros(trainRaw * scale, protein, carbPercent / 100), meals);
    var rest = withMeals(dayMacros(restRaw * scale, protein, carbPercent / 100), meals);
    var weeklyLb = Math.round(((average - maintain) * 7 / 3500) * 10) / 10;
    var direction = weeklyLb > 0 ? "gain" : weeklyLb < 0 ? "loss" : "hold";
    var weeklyText = direction === "hold"
      ? "Hold your weight. Weigh in once a week under the same conditions."
      : "About " + Math.abs(weeklyLb) + " lb a week of " + direction + " if you hit both days.";
    if (goal === GOALS.shred) {
      weeklyText += " Contest prep is a faster cut. Eat more if your strength drops hard.";
    }
    if (floored) {
      weeklyText += " Calories were kept at a floor instead of the full preset.";
    }
    return {
      bmr: Math.round(resting),
      maintain: Math.round(maintain),
      average: Math.round(average),
      calories: Math.round(average),
      goalName: goal.name,
      proteinPerLb: proteinPerLb,
      carbPercent: carbPercent,
      fatPercent: 100 - carbPercent,
      meals: meals,
      trainingDays: trainingDays,
      restDays: restDays,
      weeklyLb: weeklyLb,
      weeklyText: weeklyText,
      training: training,
      rest: rest
    };
  }

  function tdee(input) {
    var plan = macroPlan(input);
    return {
      bmr: plan.bmr,
      maintain: plan.maintain,
      calories: plan.average,
      protein: plan.training.protein,
      carbs: plan.training.carbs,
      fat: plan.training.fat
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

  return { macroPlan: macroPlan, tdee: tdee, bmi: bmi, bmiLabel: bmiLabel, goals: GOALS };
});
