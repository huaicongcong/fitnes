export interface UserInfo {
  weight: number;
  height: number;
  age: number;
  gender: 'male' | 'female';
  activityLevel: number;
  goal: string;
}

export const DEFAULT_USER_INFO: UserInfo = {
  weight: 75,
  height: 176,
  age: 28,
  gender: 'male',
  activityLevel: 1.55,
  goal: '减脂增肌',
};
