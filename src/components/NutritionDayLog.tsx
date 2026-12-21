import React, { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Coffee,
  Cookie,
  Copy,
  Edit3,
  Minus,
  Plus,
  Soup,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { DailyNutritionSummary } from '../utils/calculations';
import { barWidthPct, round1 } from '../utils/calculations';
import type { FoodLogEntry, MealType, UserProfile } from '../types/fitness';

const MEALS: Array<{ type: MealType; Icon: typeof Coffee; tint: string }> = [
  { type: 'Breakfast', Icon: Coffee, tint: 'bg-[#F3E3CF] text-[#9A6A2F] dark:bg-[#3A2D1C] dark:text-[#E0B77E]' },
  { type: 'Lunch', Icon: Utensils, tint: 'bg-[#DCEBE5] text-[#2E6F5E] dark:bg-[#1B332C] dark:text-[#4BA38B]' },
  { type: 'Dinner', Icon: Soup, tint: 'bg-[#E4DDEC] text-[#6B5A82] dark:bg-[#2A2336] dark:text-[#B7A5D1]' },
  { type: 'Snacks', Icon: Cookie, tint: 'bg-[#F0DCD8] text-[#A0524A] dark:bg-[#3A2220] dark:text-[#E0958B]' },
];

const OVER_TEXT = 'text-red-600 dark:text-red-400';

function scaleEntry(item: FoodLogEntry, grams: number): Partial<FoodLogEntry> {
  const f = item.grams > 0 ? grams / item.grams : 1;
  const sc = (v: number | undefined, d = 1) =>
    v == null ? undefined : Math.round(v * f * 10 ** d) / 10 ** d;
  return {
    grams,
    calories: Math.round(item.calories * f),
    proteinG: sc(item.proteinG) ?? 0,
    carbsG: sc(item.carbsG) ?? 0,
    fatG: sc(item.fatG) ?? 0,
    fibreG: sc(item.fibreG),
    sugarG: sc(item.sugarG),
    saturatedFatG: sc(item.saturatedFatG),
    saltG: sc(item.saltG, 2),
  };
}

interface Props {
  summary: DailyNutritionSummary;
  profile: UserProfile;
  dayFoods: FoodLogEntry[];
  satFatLimitG: number;
  onAddToMeal: (meal: MealType) => void;
  onFullEdit: (item: FoodLogEntry) => void;
  onEditTargets: () => void;
}

const Bar: React.FC<{ pct: number; color: string; over?: boolean }> = ({ pct, color, over }) => (
  <div className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden">
    <div
      className={`h-full rounded-full ${over ? 'bg-red-500 dark:bg-red-400' : color}`}
      style={{ width: `${barWidthPct(pct)}%` }}
    />
  </div>
);

export const NutritionDaySummary: React.FC<Pick<Props, 'summary' | 'profile' | 'satFatLimitG' | 'onEditTargets'>> = ({
  summary,
  profile,
  satFatLimitG,
  onEditTargets,
}) => {
  const kcalOver = summary.remaining.calories < 0;
  const R = 46;
  const C = 2 * Math.PI * R;
  const off = C * (1 - Math.min(1, summary.percentCalories / 100));

  const macros = [
    { label: 'Protein', eaten: summary.consumed.proteinG, target: profile.proteinTargetG, pct: summary.percentProtein, color: 'bg-[#2E6F5E] dark:bg-[#4BA38B]' },
    { label: 'Carbs', eaten: summary.consumed.carbsG, target: profile.carbsTargetG, pct: summary.percentCarbs, color: 'bg-[#C98A55]' },
    { label: 'Fat', eaten: summary.consumed.fatG, target: profile.fatTargetG, pct: summary.percentFat, color: 'bg-[#7A6B8E]' },
  ];

  const more = [
    { label: 'Fibre', value: summary.fibreG, limit: summary.fibreTargetG, kind: 'goal' as const, color: 'bg-[#8AA14B]' },
    { label: 'Sugar', value: summary.sugarG, limit: 50, kind: 'max' as const, color: 'bg-[#D9A441]' },
    { label: 'Sat. fat', value: summary.saturatedFatG, limit: satFatLimitG, kind: 'max' as const, color: 'bg-[#B5736B]' },
    { label: 'Salt', value: summary.saltG, limit: 5, kind: 'max' as const, color: 'bg-[#6C8FA8]' },
  ];

  return (
    <section
      aria-label="Daily totals"
      className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-4 space-y-4"
    >
      <div className="flex items-center gap-4">
        <div className="relative w-[108px] h-[108px] shrink-0">
          <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle cx="55" cy="55" r={R} fill="none" strokeWidth="10" className="stroke-[#EFECE6] dark:stroke-[#262A34]" />
            <circle
              cx="55" cy="55" r={R} fill="none" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={off}
              className={kcalOver ? 'stroke-red-500' : 'stroke-[#2E6F5E] dark:stroke-[#4BA38B]'}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-bold font-mono tabular-nums leading-none">{summary.consumed.calories}</span>
            <span className="text-[10px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">of {profile.calorieTarget} kcal</span>
          </div>
        </div>
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className={`text-sm font-semibold ${kcalOver ? OVER_TEXT : ''}`}>
            {kcalOver
              ? `${Math.abs(summary.remaining.calories)} kcal over · ${summary.percentCalories}%`
              : `${summary.remaining.calories} kcal left · ${summary.percentCalories}%`}
          </div>
          {macros.map((m) => {
            const over = m.pct > 100;
            return (
              <div key={m.label}>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium">{m.label}</span>
                  <span className={`font-mono tabular-nums ${over ? `${OVER_TEXT} font-semibold` : 'text-[#6B7280] dark:text-[#9CA3AF]'}`}>
                    {m.eaten} / {m.target} g · {m.pct}%
                  </span>
                </div>
                <Bar pct={m.pct} color={m.color} over={over} />
              </div>
            );
          })}
        </div>
      </div>

      <details className="group rounded-2xl border border-[#E6E3DD] dark:border-[#262A34]">
        <summary className="flex items-center justify-between cursor-pointer list-none px-3.5 py-2.5 text-xs font-semibold">
          More nutrients · fibre, sugar, saturated fat, salt
          <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-3.5 pb-3.5 space-y-2.5">
          {more.map((n) => {
            const pct = n.limit > 0 ? Math.round((n.value / n.limit) * 100) : 0;
            const over = n.kind === 'max' && pct > 100;
            return (
              <div key={n.label}>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium">{n.label}</span>
                  <span className={`font-mono tabular-nums ${over ? `${OVER_TEXT} font-semibold` : 'text-[#6B7280] dark:text-[#9CA3AF]'}`}>
                    {n.value} g {n.kind === 'goal' ? 'of' : 'limit'} {n.limit} g · {pct}%
                  </span>
                </div>
                <Bar pct={pct} color={n.color} over={over} />
              </div>
            );
          })}
          <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            Sugar, saturated fat and salt are general health limits, not targets. Activity calories are already in your target.
          </p>
        </div>
      </details>

      <button
        type="button"
        onClick={onEditTargets}
        className="text-xs font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:underline"
      >
        Edit calorie &amp; macro targets
      </button>
    </section>
  );
};

const Chip: React.FC<{ label: string; value: number; tone: string }> = ({ label, value, tone }) => (
  <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-mono tabular-nums ${tone}`}>
    <span className="font-sans font-semibold">{label}</span>
    {round1(value)}g
  </span>
);

const EntryRow: React.FC<{
  item: FoodLogEntry;
  open: boolean;
  onToggle: () => void;
  onFullEdit: (item: FoodLogEntry) => void;
}> = ({ item, open, onToggle, onFullEdit }) => {
  const { updateFoodEntry, deleteFoodEntry, duplicateFoodEntry, saveMealTemplate } = useApp();
  const [gramsStr, setGramsStr] = useState(String(item.grams));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const newGrams = Math.max(0, Number(gramsStr) || 0);
  const preview = newGrams > 0 ? scaleEntry(item, newGrams) : null;
  const changed = newGrams > 0 && newGrams !== item.grams;
  const step = (d: number) => setGramsStr(String(Math.max(1, Math.round((Number(gramsStr) || 0) + d))));

  return (
    <li className="px-4 py-3">
      <button
        type="button"
        onClick={() => {
          setGramsStr(String(item.grams));
          setConfirmDelete(false);
          onToggle();
        }}
        aria-expanded={open}
        aria-label={`${item.name}, ${item.calories} kcal. ${open ? 'Close' : 'Tap to edit'}`}
        className="w-full flex items-center gap-3 text-left"
      >
        {item.photoDataUrl ? (
          <img src={item.photoDataUrl} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#E6E3DD] dark:border-[#262A34]" />
        ) : (
          <span className="w-11 h-11 rounded-xl shrink-0 bg-[#F5F3EF] dark:bg-[#1F242E] flex items-center justify-center text-sm font-semibold text-[#525866] dark:text-[#A1A7B3]">
            {item.name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold truncate">
            {item.name}
            {item.brand ? ` · ${item.brand}` : ''}
          </span>
          <span className="block text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {item.grams} g{item.isEstimated ? ' · est.' : ''}
          </span>
          <span className="mt-1 flex flex-wrap gap-1">
            <Chip label="P" value={item.proteinG} tone="bg-[#2E6F5E]/10 text-[#2E6F5E] dark:text-[#4BA38B]" />
            <Chip label="C" value={item.carbsG} tone="bg-[#C98A55]/15 text-[#9A6A2F] dark:text-[#E0B77E]" />
            <Chip label="F" value={item.fatG} tone="bg-[#7A6B8E]/15 text-[#6B5A82] dark:text-[#B7A5D1]" />
          </span>
        </span>
        <span className="text-right shrink-0">
          <span className="block text-base font-bold font-mono tabular-nums">{item.calories}</span>
          <span className="block text-[10px] text-[#6B7280] dark:text-[#9CA3AF]">kcal</span>
        </span>
      </button>

      {open && (
        <div className="mt-3 rounded-2xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3 space-y-3">
          <div>
            <label htmlFor={`grams-${item.id}`} className="block text-xs font-medium mb-1.5">Amount (grams)</label>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Less" onClick={() => step(-10)}
                className="w-11 h-11 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-center bg-white dark:bg-[#171A21]">
                <Minus className="w-4 h-4" />
              </button>
              <input
                id={`grams-${item.id}`} type="number" inputMode="decimal" min="1" value={gramsStr}
                onChange={(e) => setGramsStr(e.target.value)}
                className="flex-1 min-w-0 h-11 text-center rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] text-lg font-bold font-mono tabular-nums"
              />
              <button type="button" aria-label="More" onClick={() => step(10)}
                className="w-11 h-11 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-center bg-white dark:bg-[#171A21]">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {preview && changed && (
              <p className="mt-2 text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3]">
                → {preview.calories} kcal · P {preview.proteinG}g · C {preview.carbsG}g · F {preview.fatG}g
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!changed}
            onClick={() => {
              if (preview) {
                updateFoodEntry(item.id, preview);
                onToggle();
              }
            }}
            className="w-full rounded-xl bg-[#2E6F5E] py-2.5 text-sm font-semibold text-white disabled:opacity-40 min-h-[44px]"
          >
            Save amount
          </button>

          <div className="grid grid-cols-4 gap-2 text-[11px] font-medium">
            <button type="button" onClick={() => onFullEdit(item)}
              className="flex flex-col items-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] py-2 min-h-[56px]">
              <Edit3 className="w-4 h-4" /> Edit all
            </button>
            <button type="button" onClick={() => { duplicateFoodEntry(item); onToggle(); }}
              className="flex flex-col items-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] py-2 min-h-[56px]">
              <Copy className="w-4 h-4" /> Copy
            </button>
            <button type="button"
              onClick={() =>
                saveMealTemplate({
                  name: item.name, defaultMealType: item.mealType, grams: item.grams, calories: item.calories,
                  proteinG: item.proteinG, carbsG: item.carbsG, fatG: item.fatG, fibreG: item.fibreG,
                  sugarG: item.sugarG, saturatedFatG: item.saturatedFatG, saltG: item.saltG, isFavourite: true,
                })
              }
              className="flex flex-col items-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] py-2 min-h-[56px]">
              <Bookmark className="w-4 h-4" /> Favourite
            </button>
            {confirmDelete ? (
              <button type="button" onClick={() => deleteFoodEntry(item.id)}
                className="flex flex-col items-center gap-1 rounded-xl bg-red-600 text-white py-2 min-h-[56px]">
                <Trash2 className="w-4 h-4" /> Sure?
              </button>
            ) : (
              <button type="button" aria-label={`Delete ${item.name}`} onClick={() => setConfirmDelete(true)}
                className="flex flex-col items-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] py-2 text-red-600 min-h-[56px]">
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
};

export const NutritionMeals: React.FC<Pick<Props, 'dayFoods' | 'onAddToMeal' | 'onFullEdit'>> = ({
  dayFoods,
  onAddToMeal,
  onFullEdit,
}) => {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      {MEALS.map(({ type, Icon, tint }) => {
        const entries = dayFoods.filter((f) => f.mealType === type);
        const kcal = Math.round(entries.reduce((s, e) => s + e.calories, 0));
        const p = Math.round(entries.reduce((s, e) => s + e.proteinG, 0));
        const c = Math.round(entries.reduce((s, e) => s + e.carbsG, 0));
        const f = Math.round(entries.reduce((s, e) => s + e.fatG, 0));
        return (
          <section
            key={type}
            aria-label={type}
            className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] overflow-hidden"
          >
            <div className="px-4 py-3 flex items-center gap-3">
              <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tint}`}>
                <Icon className="w-5 h-5" />
              </span>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold leading-tight">{type}</h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                  {entries.length === 0 ? 'Nothing logged yet' : `${kcal} kcal · P ${p} · C ${c} · F ${f}`}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Add food to ${type}`}
                onClick={() => onAddToMeal(type)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#2E6F5E] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#24594B] min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
            {entries.length > 0 && (
              <ul className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] border-t border-[#E6E3DD] dark:border-[#262A34]">
                {entries.map((item) => (
                  <EntryRow
                    key={item.id}
                    item={item}
                    open={openId === item.id}
                    onToggle={() => setOpenId(openId === item.id ? null : item.id)}
                    onFullEdit={onFullEdit}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
};
