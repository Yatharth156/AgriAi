import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Brain,
  FlaskConical,
  Leaf,
  ShieldCheck,
  Sprout,
  Droplets,
} from "lucide-react";
import heroFarm from "@/assets/hero-farm.jpg";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AgriAI — Smart Agriculture Decision Support System" },
      {
        name: "description",
        content:
          "AgriAI helps farmers choose the right crop and estimate yield using soil, weather, biochar and sludge machine learning models.",
      },
      { property: "og:title", content: "AgriAI — Smart Agriculture Decision Support System" },
      {
        property: "og:description",
        content:
          "Crop recommendation and biochar-based yield prediction in one clean agricultural dashboard.",
      },
    ],
  }),
  component: Home,
});

const steps = [
  { title: "Enter Soil & Weather Data", icon: Droplets },
  { title: "AI Analyzes Conditions", icon: Brain },
  { title: "Get Crop Recommendation", icon: Sprout },
  { title: "Enter Biochar & Sludge Conditions", icon: FlaskConical },
  { title: "Get Predicted Yield", icon: BarChart3 },
];

function Home() {
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <span className="inline-flex items-center gap-1.5 rounded-none border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
            <ShieldCheck className="size-3.5" aria-hidden />
            Machine learning for real fields
          </span>
          <h1 className="mt-5 text-4xl leading-[1.1] sm:text-5xl lg:text-6xl">
            Smart Agriculture Powered by AI
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Make better agricultural decisions using soil, weather, crop and biochar-based machine
            learning insights.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl px-6 text-base hover:bg-primary hover:text-primary-foreground hover:border-primary">
              <Link to="/crop-recommendation">
                Recommend a Crop <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl px-6 text-base hover:bg-primary hover:text-primary-foreground hover:border-primary">
              <Link to="/yield-prediction">Predict Yield</Link>
            </Button>
          </div>
        </div>

        <div className="relative">
          <img
            src={heroFarm}
            alt="Aerial view of terraced green farmland at sunrise"
            width={1600}
            height={1104}
            className="w-full rounded-3xl border border-border object-cover shadow-lift"
          />
          <div className="surface-card absolute -bottom-6 left-4 hidden items-center gap-3 p-4 sm:flex">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Leaf className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold">2 trained models</p>
              <p className="text-xs text-muted-foreground">Crop choice + yield estimate</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2">
        <article className="surface-card flex flex-col p-7 transition-shadow hover:shadow-lift">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Sprout className="size-6" aria-hidden />
          </span>
          <h2 className="mt-5 text-2xl">Crop Recommendation</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Find the most suitable crop based on soil nutrients and environmental conditions.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-none bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
              7 Parameters
            </span>
            <span className="rounded-none bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
              AI Crop Recommendation
            </span>
          </div>
          <Button asChild className="mt-7 h-11 self-start rounded-xl px-5">
            <Link to="/crop-recommendation">Try Crop Recommendation</Link>
          </Button>
        </article>

        <article className="surface-card flex flex-col p-7 transition-shadow hover:shadow-lift">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-soil/10 text-soil">
            <BarChart3 className="size-6" aria-hidden />
          </span>
          <h2 className="mt-5 text-2xl">Biochar &amp; Sludge Yield Prediction</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Estimate crop yield using biochar, sludge, soil properties and environmental conditions.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-none bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
              11 Model Features
            </span>
            <span className="rounded-none bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
              Yield Prediction
            </span>
          </div>
          <Button asChild className="mt-7 h-11 self-start rounded-xl px-5">
            <Link to="/yield-prediction">Predict Yield</Link>
          </Button>
        </article>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-3xl">How It Works</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Five simple steps, from a soil sample to an estimated yield.
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((step, index) => (
            <li key={step.title} className="surface-card p-5">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="font-display text-2xl text-muted-foreground/40">{index + 1}</span>
              </div>
              <p className="mt-4 text-sm font-medium">{step.title}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
