import type { CSSProperties, ReactNode } from "react";
import { laneColor } from "@/lib/kanban";

const LANES = [0, 1, 2, 3, 4];

export const LaneBackdrop = ({ children }: { children: ReactNode }) => (
  <div className="relative min-h-dvh overflow-hidden">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex justify-evenly"
    >
      {LANES.map((lane) => (
        <div
          key={lane}
          className="lane-line"
          style={
            {
              "--lane": laneColor(lane, LANES.length),
              "--delay": `${lane * -2.6}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
    <main className="relative mx-auto flex min-h-dvh max-w-md items-center px-4 py-12 sm:px-6">
      <section className="cut-corner w-full border border-[var(--stroke-strong)] bg-[var(--panel)] p-6 sm:p-8">
        {children}
      </section>
    </main>
  </div>
);
