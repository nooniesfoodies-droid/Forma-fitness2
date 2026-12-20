import React, { useMemo, useState } from 'react';
import { Droplets, Edit3, Plus, Trash2 } from 'lucide-react';
import { ProgressRing, SimpleBarChart } from '../components/Charts';
import { useApp } from '../context/AppContext';
import { WaterCalendarBoard } from '../components/WaterCalendarBoard';
import { addDaysISO, sumWaterMl } from '../utils/calculations';

const QUICK_AMOUNTS = [150, 250, 330, 500, 750];

export const WaterView: React.FC = () => {
  const { data, selectedDate, addWaterEntry, updateWaterEntry, deleteWaterEntry } = useApp();
  const { profile, waterLogs } = data;

  const [panel, setPanel] = useState<'today' | 'calendar'>('today');
  const [customMl, setCustomMl] = useState('300');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');

  const dayEntries = useMemo(
    () => waterLogs.filter((w) => w.date === selectedDate),
    [waterLogs, selectedDate],
  );
  const consumedMl = sumWaterMl(dayEntries);
  const remainingMl = Math.max(0, profile.waterTargetMl - consumedMl);
  const pct =
    profile.waterTargetMl > 0
      ? Math.round((consumedMl / profile.waterTargetMl) * 100)
      : 0;

  const weeklyData = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const date = addDaysISO(selectedDate, -i);
      const total = sumWaterMl(waterLogs.filter((w) => w.date === date));
      out.push({ label: date.slice(5), value: total });
    }
    return out;
  }, [waterLogs, selectedDate]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customMl);
    if (Number.isFinite(val) && val > 0) {
      addWaterEntry(val, selectedDate);
    }
  };

  const switcher = (
    <div
      role="tablist"
      aria-label="Hydration view"
      className="grid grid-cols-2 gap-1 rounded-2xl bg-[#EFECE6] dark:bg-[#171A21] p-1 border border-[#E6E3DD] dark:border-[#262A34]"
    >
      {(
        [
          ['today', 'Today'],
          ['calendar', 'Calendar'],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={panel === id}
          onClick={() => setPanel(id)}
          className={`rounded-xl px-3 py-2.5 text-xs font-semibold min-h-[44px] transition-colors ${
            panel === id
              ? 'bg-white dark:bg-[#262A34] text-[#18191B] dark:text-white shadow-xs'
              : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (panel === 'calendar') {
    return (
      <div className="space-y-5">
        {switcher}
        <WaterCalendarBoard />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {switcher}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Hydration Summary & 1-Tap Controls */}
        <section className="lg:col-span-6 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-5">
            <ProgressRing
              percent={pct}
              size={112}
              colorClass="text-[#3A7CA5]"
              label={`${pct}%`}
              sublabel="Hydration"
            />
            <div className="space-y-1">
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Consumed on {selectedDate}
              </div>
              <div className="text-3xl font-bold font-mono tabular-nums">
                {consumedMl.toLocaleString()} <span className="text-base font-normal text-[#6B7280]">ml</span>
              </div>
              <div className="text-xs text-[#525866] dark:text-[#A1A7B3] font-mono tabular-nums">
                Target {profile.waterTargetMl.toLocaleString()} ml · {remainingMl.toLocaleString()} ml remaining
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-2">
              One-Tap Add
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {QUICK_AMOUNTS.map((ml) => (
                <button
                  key={ml}
                  type="button"
                  onClick={() => addWaterEntry(ml, selectedDate)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] py-2.5 px-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] transition-colors min-h-[44px]"
                >
                  <Droplets className="w-3.5 h-3.5 text-[#3A7CA5]" />
                  {ml} ml
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCustomSubmit} className="flex gap-2">
            <label htmlFor="custom-water-ml" className="sr-only">
              Custom serving size in ml
            </label>
            <input
              id="custom-water-ml"
              type="number"
              min="10"
              step="10"
              value={customMl}
              onChange={(e) => setCustomMl(e.target.value)}
              className="flex-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-sm font-mono tabular-nums"
              placeholder="Custom ml"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E6F5E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#24594B] min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Add Custom
            </button>
          </form>
        </section>

        {/* Weekly Hydration History Chart */}
        <section className="lg:col-span-6 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">7-Day Hydration History</h3>
            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Target {profile.waterTargetMl.toLocaleString()} ml
            </span>
          </div>
          <SimpleBarChart
            data={weeklyData}
            unit="ml"
            targetValue={profile.waterTargetMl}
            barColor="#3A7CA5"
          />
        </section>
      </div>

      {/* Today's Water Entries */}
      <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-between">
          <h3 className="text-sm font-semibold">Entries for {selectedDate}</h3>
          <span className="text-xs font-mono tabular-nums text-[#6B7280]">
            {dayEntries.length} logged
          </span>
        </div>
        {dayEntries.length === 0 ? (
          <p className="p-5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            No water logged yet for this date. Use the quick-add buttons above.
          </p>
        ) : (
          <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
            {dayEntries.map((entry) => (
              <div key={entry.id} className="px-5 py-3 flex items-center justify-between gap-3">
                {editingId === entry.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="number"
                      min="10"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      aria-label="Edit water milliliters"
                      className="w-28 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-1.5 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        updateWaterEntry(entry.id, Number(editAmount) || entry.amountMl);
                        setEditingId(null);
                      }}
                      className="rounded-lg bg-[#2E6F5E] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-3 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Droplets className="w-4 h-4 text-[#3A7CA5]" />
                    <span className="text-sm font-semibold font-mono tabular-nums">
                      {entry.amountMl} ml
                    </span>
                    <span className="text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                      at {entry.time}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Edit ${entry.amountMl} ml entry`}
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditAmount(String(entry.amountMl));
                    }}
                    className="p-2 rounded-lg text-[#6B7280] hover:text-[#18191B] dark:hover:text-white min-h-[38px] min-w-[38px] flex items-center justify-center"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${entry.amountMl} ml entry`}
                    onClick={() => deleteWaterEntry(entry.id)}
                    className="p-2 rounded-lg text-[#6B7280] hover:text-red-600 min-h-[38px] min-w-[38px] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
