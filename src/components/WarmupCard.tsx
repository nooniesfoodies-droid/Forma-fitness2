import { useState } from 'react';
import { Check, ChevronDown, Flame } from 'lucide-react';
import { getWarmupSteps, type WarmupKind } from '../data/warmups';
import { getGuidePic } from '../data/guidePics';

interface Props {
  kind: WarmupKind;
  checked: string[];
  onToggle: (stepId: string) => void;
  firstExerciseName?: string;
}

export function WarmupCard({ kind, checked, onToggle, firstExerciseName }: Props) {
  const steps = getWarmupSteps(kind);
  const [open, setOpen] = useState<string | null>(null);
  const done = steps.filter((s) => checked.includes(s.id)).length;
  const allDone = done === steps.length;

  return (
    <section
      data-testid="warmup-card"
      aria-label="Warm-up"
      className="rounded-2xl border border-[#C98A55]/40 bg-[#C98A55]/10 p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-[#C98A55]" />
          <div>
            <div className="text-sm font-bold">
              {kind === 'upper' ? 'Upper body warm-up' : 'Lower body & hip warm-up'}
            </div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              About {kind === 'upper' ? '8' : '9'} minutes · tick each step as you go
            </div>
          </div>
        </div>
        <div className="text-xs font-mono tabular-nums font-semibold">
          {allDone ? 'Done ✓' : `${done}/${steps.length}`}
        </div>
      </div>

      <ul className="space-y-2">
        {steps.map((s) => {
          const isDone = checked.includes(s.id);
          const isOpen = open === s.id;
          const isRamp = s.id.endsWith('-ramp');
          return (
            <li
              key={s.id}
              className="rounded-xl bg-white/80 dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34]"
            >
              <div className="flex items-center gap-2 p-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`Mark "${s.title}" done`}
                  onClick={() => onToggle(s.id)}
                  className={`min-w-[36px] min-h-[36px] rounded-lg border inline-flex items-center justify-center ${
                    isDone
                      ? 'bg-[#2E6F5E] border-[#2E6F5E] text-white'
                      : 'border-[#CFCAC0] dark:border-[#3A4050]'
                  }`}
                >
                  {isDone && <Check className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : s.id)}
                  aria-expanded={isOpen}
                  className="flex-1 text-left min-w-0"
                >
                  <div className={`text-sm font-semibold ${isDone ? 'line-through opacity-60' : ''}`}>
                    {s.title}
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    {s.dose}
                    {isRamp && firstExerciseName ? ` · ${firstExerciseName}` : ''}
                  </div>
                </button>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-[#6B7280] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </div>
              {isOpen && (
                <div className="px-3 pb-3 pt-0.5 text-xs space-y-1.5 text-[#525866] dark:text-[#A1A7B3]">
                  {getGuidePic(s.id) && (
                    <img
                      src={getGuidePic(s.id)}
                      alt={`${s.title}: start on the left, finish on the right`}
                      className="w-full rounded-lg bg-white border border-[#E6E3DD] dark:border-[#353B48] object-contain"
                    />
                  )}
                  <p>
                    <span className="font-semibold">How: </span>
                    {s.how}
                  </p>
                  <p>
                    <span className="font-semibold">Why: </span>
                    {s.why}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
