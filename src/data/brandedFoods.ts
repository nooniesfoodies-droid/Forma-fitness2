/**
 * Everyday packaged foods and fruit that people look for first. Values are typical
 * label figures per 100 g (or 100 ml for drinks): recipes change by country, so
 * always trust the nutrition table on your own pack if it differs.
 */
export interface CommonFood {
  id: string;
  name: string;
  category: 'Fruit' | 'Snacks' | 'Drinks' | 'Ready Meals' | 'Bread & Bakery';
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fibrePer100g?: number;
  sugarPer100g?: number;
  saturatedFatPer100g?: number;
  saltPer100g?: number;
  commonServingG: number;
  commonServingLabel: string;
  isDrink?: boolean;
}

type Row = [string, string, CommonFood['category'], number, number, number, number, number | undefined, number | undefined, number | undefined, number | undefined, number, string];

// id, name, category, kcal, protein, carbs, fat, fibre, sugar, sat fat, salt, serving g, serving label
const ROWS: Row[] = [
  // Fruit (raw, edible part)
  ['dragon-fruit', 'Dragon fruit / pitaya (raw)', 'Fruit', 60, 1.2, 13, 0.4, 3, 8, 0.1, 0, 200, '1 fruit, flesh (200 g)'],
  ['lychee', 'Lychee (raw)', 'Fruit', 66, 0.8, 16.5, 0.4, 1.3, 15.2, 0.1, 0, 100, '8–10 lychees (100 g)'],
  ['mango', 'Mango (raw)', 'Fruit', 60, 0.8, 15, 0.4, 1.6, 13.7, 0.1, 0, 165, '1 cup sliced (165 g)'],
  ['papaya', 'Papaya (raw)', 'Fruit', 43, 0.5, 10.8, 0.3, 1.7, 7.8, 0.1, 0, 150, '1 cup cubed (150 g)'],
  ['passion-fruit', 'Passion fruit (raw pulp)', 'Fruit', 97, 2.2, 23.4, 0.7, 10.4, 11.2, 0.1, 0.03, 18, '1 fruit (18 g)'],
  ['guava', 'Guava (raw)', 'Fruit', 68, 2.6, 14.3, 1, 5.4, 8.9, 0.3, 0.01, 55, '1 fruit (55 g)'],
  ['pineapple', 'Pineapple (raw)', 'Fruit', 50, 0.5, 13.1, 0.1, 1.4, 9.9, 0, 0, 165, '1 cup chunks (165 g)'],
  ['kiwi', 'Kiwi (raw)', 'Fruit', 61, 1.1, 14.7, 0.5, 3, 9, 0, 0, 75, '1 kiwi (75 g)'],
  ['pomegranate', 'Pomegranate seeds (raw)', 'Fruit', 83, 1.7, 18.7, 1.2, 4, 13.7, 0.1, 0, 85, '½ cup seeds (85 g)'],
  ['persimmon', 'Persimmon / sharon fruit (raw)', 'Fruit', 70, 0.6, 18.6, 0.2, 3.6, 12.5, 0, 0, 170, '1 fruit (170 g)'],
  ['jackfruit', 'Jackfruit (raw)', 'Fruit', 95, 1.7, 23.3, 0.6, 1.5, 19.1, 0.2, 0, 165, '1 cup sliced (165 g)'],
  ['starfruit', 'Star fruit / carambola (raw)', 'Fruit', 31, 1, 6.7, 0.3, 2.8, 4, 0, 0, 120, '1 fruit (120 g)'],
  ['fig', 'Figs (fresh)', 'Fruit', 74, 0.8, 19.2, 0.3, 2.9, 16.3, 0.1, 0, 50, '1 medium fig (50 g)'],
  ['dates', 'Dates, Medjool (dried)', 'Fruit', 277, 1.8, 75, 0.2, 6.7, 66.5, 0, 0, 24, '1 date (24 g)'],
  ['watermelon', 'Watermelon (raw)', 'Fruit', 30, 0.6, 7.6, 0.2, 0.4, 6.2, 0, 0, 280, '1 wedge (280 g)'],
  ['melon', 'Melon, cantaloupe / galia (raw)', 'Fruit', 34, 0.8, 8.2, 0.2, 0.9, 7.9, 0.1, 0.03, 170, '1 wedge (170 g)'],
  ['mandarin', 'Mandarin / clementine (raw)', 'Fruit', 53, 0.8, 13.3, 0.3, 1.8, 10.6, 0, 0, 75, '1 fruit (75 g)'],
  ['grapes', 'Grapes (raw)', 'Fruit', 69, 0.7, 18.1, 0.2, 0.9, 15.5, 0.1, 0, 100, '1 handful (100 g)'],
  ['coconut-water', 'Coconut water', 'Drinks', 19, 0.7, 3.7, 0.2, 1.1, 2.6, 0.2, 0.07, 250, '1 glass (250 ml)'],
  // Chocolate & sweets
  ['milka-alpine', 'Milka Alpine Milk chocolate', 'Snacks', 534, 6.6, 58, 30, 1.5, 56, 18.5, 0.3, 25, '4 squares (25 g)'],
  ['milka-hazelnut', 'Milka Hazelnut chocolate', 'Snacks', 550, 7, 54, 33, 2, 50, 15, 0.2, 25, '4 squares (25 g)'],
  ['milka-oreo', 'Milka Oreo chocolate', 'Snacks', 520, 5.5, 60, 28, 1.5, 50, 14, 0.5, 25, '4 squares (25 g)'],
  ['milka-bar-100', 'Milka chocolate, whole 100 g bar', 'Snacks', 534, 6.6, 58, 30, 1.5, 56, 18.5, 0.3, 100, '1 whole bar (100 g)'],
  ['lindt-70', 'Lindt Excellence 70% dark chocolate', 'Snacks', 570, 9, 30, 42, 11, 24, 26, 0.02, 20, '2 squares (20 g)'],
  ['ritter-sport-milk', 'Ritter Sport Alpine Milk chocolate', 'Snacks', 550, 7.4, 55, 33, 2, 52, 20, 0.2, 25, '4 squares (25 g)'],
  ['kinder-bueno', 'Kinder Bueno', 'Snacks', 572, 8.6, 49.5, 37, 2, 40, 16, 0.3, 43, '1 pack of 2 bars (43 g)'],
  ['kinder-chocolate', 'Kinder Chocolate bar', 'Snacks', 566, 8.7, 53.5, 35.7, 1.5, 53, 22, 0.2, 12.5, '1 bar (12.5 g)'],
  ['toblerone-milk', 'Toblerone milk chocolate', 'Snacks', 535, 5.4, 59.5, 30.5, 2, 58, 17.5, 0.1, 25, '3 triangles (25 g)'],
  ['marabou-milk', 'Marabou milk chocolate', 'Snacks', 535, 6.3, 57, 30.3, 1.5, 55, 18, 0.2, 25, '4 squares (25 g)'],
  ['snickers', 'Snickers bar', 'Snacks', 488, 8.5, 58, 24.5, 2, 49, 9.2, 0.5, 50, '1 bar (50 g)'],
  ['mars', 'Mars bar', 'Snacks', 449, 4.2, 70, 16.5, 1.2, 60, 7.6, 0.4, 51, '1 bar (51 g)'],
  ['twix', 'Twix', 'Snacks', 495, 4.9, 65, 24, 1.5, 46, 14, 0.3, 50, '1 pack of 2 fingers (50 g)'],
  ['bounty', 'Bounty', 'Snacks', 471, 3.9, 55, 25, 3.5, 47, 20, 0.1, 57, '1 pack of 2 bars (57 g)'],
  ['milk-chocolate', 'Milk chocolate bar (typical)', 'Snacks', 535, 7.5, 57, 30, 1.8, 55, 18, 0.25, 25, '4 squares (25 g)'],
  ['white-chocolate', 'White chocolate (typical)', 'Snacks', 540, 5.9, 59, 32, 0, 59, 19, 0.2, 25, '4 squares (25 g)'],
  ['nutella', 'Nutella hazelnut spread', 'Snacks', 539, 6.3, 57.5, 30.9, 3.4, 56.3, 10.6, 0.11, 15, '1 tbsp (15 g)'],
  ['oreo', 'Oreo biscuits', 'Snacks', 480, 4.9, 69, 20, 2.6, 37, 4.8, 0.7, 34, '3 biscuits (34 g)'],
  ['haribo-goldbears', 'Haribo Goldbears gummy bears', 'Snacks', 343, 6.9, 77, 0.5, 0, 46, 0.1, 0.03, 30, '1 handful (30 g)'],
  ['protein-bar', 'Protein bar (typical)', 'Snacks', 370, 33, 35, 12, 8, 6, 6, 0.4, 60, '1 bar (60 g)'],
  ['pringles', 'Pringles Original', 'Snacks', 524, 4, 51, 33, 3, 1.5, undefined, 1.3, 30, '1 handful (30 g)'],
  ['lays-classic', "Lay's Classic salted crisps", 'Snacks', 530, 6, 50, 33, 4, 0.5, 3, 1.4, 30, '1 small bag (30 g)'],
  // Drinks (per 100 ml)
  ['coca-cola', 'Coca-Cola', 'Drinks', 42, 0, 10.6, 0, 0, 10.6, 0, 0, 330, '1 can (330 ml)'],
  ['coca-cola-zero', 'Coca-Cola Zero', 'Drinks', 0.3, 0, 0, 0, 0, 0, 0, 0.02, 330, '1 can (330 ml)'],
  ['red-bull', 'Red Bull energy drink', 'Drinks', 46, 0, 11, 0, 0, 11, 0, 0.1, 250, '1 can (250 ml)'],
  // Ready meals & bakery from Poland / Sweden / Baltics
  ['pierogi', 'Pierogi, potato & cheese (boiled)', 'Ready Meals', 190, 6.4, 29, 5.3, 1.8, 1.5, 2.4, 0.9, 200, '6 pierogi (200 g)'],
  ['kanelbulle', 'Kanelbulle (Swedish cinnamon bun)', 'Bread & Bakery', 345, 6.5, 50, 13, 2.5, 18, 5.5, 0.6, 80, '1 bun (80 g)'],
  ['kottbullar', 'Köttbullar (Swedish meatballs, cooked)', 'Ready Meals', 230, 12, 9, 16, 0.8, 1.5, 6.5, 1.1, 150, '6 meatballs (150 g)'],
];

export const COMMON_FOODS: CommonFood[] = ROWS.map(
  ([id, name, category, kcal, p, c, f, fibre, sugar, sat, salt, servingG, servingLabel]) => ({
    id: `cf-${id}`,
    name,
    category,
    caloriesPer100g: kcal,
    proteinPer100g: p,
    carbsPer100g: c,
    fatPer100g: f,
    fibrePer100g: fibre,
    sugarPer100g: sugar,
    saturatedFatPer100g: sat,
    saltPer100g: salt,
    commonServingG: servingG,
    commonServingLabel: servingLabel,
    isDrink: category === 'Drinks',
  }),
);
