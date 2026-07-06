import type { UserInfo } from './userInfo';

export interface NutritionGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function calculateDailyGoals(userInfo: UserInfo): NutritionGoals {
  const bmr = userInfo.gender === 'male'
    ? 88.362 + (13.397 * userInfo.weight) + (4.799 * userInfo.height) - (5.677 * userInfo.age)
    : 447.593 + (9.247 * userInfo.weight) + (3.098 * userInfo.height) - (4.330 * userInfo.age);

  const tdee = bmr * userInfo.activityLevel;

  let targetCalories: number;
  if (userInfo.goal === '减脂') {
    targetCalories = tdee - 500;
  } else if (userInfo.goal === '增肌') {
    targetCalories = tdee + 300;
  } else {
    targetCalories = tdee;
  }

  const targetProtein = userInfo.weight * 2.0;
  const proteinCalories = targetProtein * 4;
  const remainingCalories = targetCalories - proteinCalories;
  const carbsCalories = remainingCalories * 0.8;
  const fatCalories = remainingCalories * 0.2;

  return {
    calories: Math.round(targetCalories),
    protein: Math.round(targetProtein),
    carbs: Math.round(carbsCalories / 4),
    fat: Math.round(fatCalories / 9),
  };
}

export interface NutritionRecord {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function calculateTotalIntake(records: NutritionRecord[]): NutritionGoals {
  return records.reduce(
    (acc, food) => ({
      calories: acc.calories + (food.calories || 0),
      protein: acc.protein + (food.protein || 0),
      carbs: acc.carbs + (food.carbs || 0),
      fat: acc.fat + (food.fat || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
