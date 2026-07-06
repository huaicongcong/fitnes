export interface ExerciseInfo {
  name: string;
  sets: number;
  reps: string;
}

export function getExerciseMET(exerciseName: string): number {
  const name = exerciseName.toLowerCase();
  if (name.includes('蹲') || name.includes('硬拉') || name.includes('腿') || name.includes('臀')) {
    return 7;
  }
  if (name.includes('卧推') || name.includes('飞鸟') || name.includes('胸') || name.includes('划船') || name.includes('下拉') || name.includes('背')) {
    return 6;
  }
  if (name.includes('肩') || name.includes('推肩')) {
    return 5.5;
  }
  if (name.includes('弯举') || name.includes('臂屈伸') || name.includes('二头') || name.includes('三头')) {
    return 4;
  }
  return 5;
}

export function getExerciseDurationMinutes(exercise: ExerciseInfo): number {
  const sets = parseInt(String(exercise.sets)) || 4;
  const repsMatch = String(exercise.reps).match(/(\d+)/);
  const reps = repsMatch ? parseInt(repsMatch[1]) : 10;
  const workSeconds = sets * reps * 4;
  const restSeconds = sets * 60;
  return (workSeconds + restSeconds) / 60;
}

export function calculateSingleExerciseCalories(
  exercise: ExerciseInfo,
  bodyWeight: number,
  liftedWeight: number,
): number {
  const minutes = getExerciseDurationMinutes(exercise);
  const met = getExerciseMET(exercise.name);
  const weightCoef = liftedWeight > 0 ? (liftedWeight / 100) * 0.4 : 0;
  const effectiveMET = met * (1 + weightCoef);
  return Math.round(minutes * effectiveMET * bodyWeight / 60);
}

export function calculateWorkoutCalories(
  exercises: ExerciseInfo[],
  completedNames: Set<string>,
  bodyWeight: number,
  exerciseWeights: Record<string, string>,
): number {
  if (completedNames.size === 0) return 0;

  let totalMinutes = 0;
  let totalWeightedMET = 0;

  completedNames.forEach(exName => {
    const ex = exercises.find(e => e.name === exName);
    if (!ex) return;
    const minutes = getExerciseDurationMinutes(ex);
    totalMinutes += minutes;

    const met = getExerciseMET(exName);
    const liftedWeight = exerciseWeights[exName] ? parseFloat(exerciseWeights[exName]) : 0;
    const weightCoef = liftedWeight > 0 ? (liftedWeight / 100) * 0.4 : 0;
    const effectiveMET = met * (1 + weightCoef);
    totalWeightedMET += effectiveMET * minutes;
  });

  if (totalMinutes === 0) return 0;
  const avgWeightedMET = totalWeightedMET / totalMinutes;
  return Math.round(totalMinutes * avgWeightedMET * bodyWeight / 60);
}

export function calculateInclineCalories(minutes: number, bodyWeight: number): number {
  const inclineMET = 5;
  return Math.round(minutes * inclineMET * bodyWeight / 60);
}
