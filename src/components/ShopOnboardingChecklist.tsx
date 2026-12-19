"use client";

import Link from "next/link";
import { ProgressBar } from "@/components/StepGuide";
import type { ShopOnboardingProgress } from "@/lib/shop-onboarding";

export function ShopOnboardingChecklist({
  progress,
  showPrimary = true,
}: {
  progress: ShopOnboardingProgress;
  showPrimary?: boolean;
}) {
  return (
    <section className="stack" aria-label="Shop setup checklist">
      <ProgressBar
        step={Math.min(progress.completedCount + (progress.complete ? 0 : 1), progress.total)}
        total={progress.total}
        label={progress.complete ? "Shop setup complete" : progress.currentStep.title}
      />
      {showPrimary ? (
        <Link className="btn btn-hero btn-shop" href={progress.complete ? "/pro/dashboard" : progress.currentStep.href}>
          {progress.complete ? "Open Shop Dashboard" : progress.currentStep.cta}
        </Link>
      ) : null}
      <ol className="onboard-steps">
        {progress.steps.map((step) => (
          <li key={step.id} className={`onboard-step${step.done ? " done" : ""}${step.current ? " current" : ""}`}>
            <span className="step-num" aria-hidden="true">
              {step.done ? "✓" : step.number}
            </span>
            <div>
              <strong>
                {step.number}) {step.title}
              </strong>
              <span>{step.detail}</span>
              {step.done ? <span className="success">Done</span> : step.current ? <span className="muted">Start here</span> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
