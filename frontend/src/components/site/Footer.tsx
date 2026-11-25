import { Link } from "@tanstack/react-router";
import { Leaf } from "lucide-react";
import { navItems } from "./Header";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Leaf className="size-4" aria-hidden />
            </span>
            <span className="font-display text-lg font-semibold">AgriAI</span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            Smart Agriculture Decision Support System
          </p>
        </div>

        <nav aria-label="Footer">
          <h2 className="font-display text-sm font-semibold">Explore</h2>
          <ul className="mt-3 space-y-2">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
          Built using Machine Learning for agricultural decision support.
        </p>
      </div>
    </footer>
  );
}
