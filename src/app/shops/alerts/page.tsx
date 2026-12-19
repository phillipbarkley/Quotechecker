import { AppShell } from "@/components/AppShell";
import { ShopAlertForm } from "@/components/ShopAlertForm";
import Link from "next/link";

export default function ShopAlertsPage() {
  return (
    <AppShell>
      <div className="stack">
        <section className="hero">
          <p className="eyebrow">Repair shops</p>
          <h1>
            Local quote
            <br />
            <span>alerts.</span>
          </h1>
          <p>Save your shop details for nearby driver quote alerts. You can still claim a profile and bid without this form.</p>
        </section>
        <ShopAlertForm />
        <Link className="btn btn-hero btn-ghost" href="/claim">
          Back to Shop Setup
        </Link>
      </div>
    </AppShell>
  );
}
