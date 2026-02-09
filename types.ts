
export type ColorPalette = 'blue' | 'pink' | 'green' | 'purple';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface Ingredient {
  id: string;
  name: string;
  amount: string;
  protein: number;
  carbs: number;
  fat: number;
  calories: number;
}

export interface MealAnalysis {
  name: string;
  ingredients: Ingredient[];
  totalMacros: {
    protein: number;
    carbs: number;
    fat: number;
    calories: number;
  };
}

export interface AppSettings {
  theme: ThemeMode;
  palette: ColorPalette;
}
