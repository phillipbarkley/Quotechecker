import { AppShell } from "@/components/AppShell";
import { ShopProfileForm } from "@/components/ShopProfileForm";

export default function ShopProfilePage() {
  return (
    <AppShell>
      <div className="stack">
        <section className="hero">
          <p className="eyebrow">Step 2 of 4</p>
          <h1>
            Finish your
            <br />
            <span>shop profile.</span>
          </h1>
          <p>Add the shop name, city, service area, specialties, and phone drivers need to trust your bid.</p>
        </section>
        <ShopProfileForm nextHref="/shops" />
      </div>
    </AppShell>
  );
}
