import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, BarChart3, Sprout } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About AgriAI — Models & Workflow" },
      {
        name: "description",
        content:
          "How AgriAI works: a crop recommendation model and a biochar & sludge yield prediction model, their inputs and outputs.",
      },
      { property: "og:title", content: "About AgriAI — Models & Workflow" },
      {
        property: "og:description",
        content: "The two machine learning models behind AgriAI and the decision workflow.",
      },
    ],
  }),
  component: About,
});

const workflow = [
  "Soil + Weather Data",
  "Crop Recommendation",
  "Recommended Crop",
  "Biochar + Sludge + Soil Data",
  "Yield Prediction",
  "Predicted Yield",
];

function ModelCard({
  title,
  description,
  inputs,
  output,
  icon: Icon,
}: {
  title: string;
  description: string;
  inputs: string[];
  output: string;
  icon: typeof Sprout;
}) {
  return (
    <article className="surface-card p-7">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="mt-5 text-xl">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>

      <h3 className="mt-6 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Inputs
      </h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {inputs.map((input) => (
          <li
            key={input}
            className="rounded-none bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground"
          >
            {input}
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Output
      </h3>
      <p className="mt-2 rounded-xl bg-primary/10 px-4 py-3 text-sm font-semibold text-primary">
        {output}
      </p>
    </article>
  );
}

function About() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl">About AgriAI</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        AgriAI is an agricultural decision-support application that combines machine learning with
        soil, weather and agricultural amendment data.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <ModelCard
          icon={Sprout}
          title="Crop Recommendation Model"
          description="Recommends suitable crops based on soil nutrient and environmental conditions."
          inputs={["N", "P", "K", "Temperature", "Humidity", "pH", "Rainfall"]}
          output="Recommended Crop"
        />
        <ModelCard
          icon={BarChart3}
          title="Biochar & Sludge Yield Prediction Model"
          description="Predicts crop yield using biochar, sludge, soil properties and environmental conditions."
          inputs={[
            "Biochar %",
            "Sludge %",
            "Blend Type",
            "pH",
            "EC",
            "N",
            "P",
            "K",
            "Soil Temperature",
            "Humidity",
          ]}
          output="Predicted Yield (g/plant)"
        />
      </div>

      <section className="mt-16">
        <h2 className="text-3xl">Workflow</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          How data flows from the field through both models.
        </p>

        <ol className="mx-auto mt-8 max-w-md">
          {workflow.map((step, index) => (
            <li key={step}>
              <div
                className={`surface-card px-6 py-4 text-center text-sm font-semibold ${
                  index % 2 === 0 ? "" : "border-primary/30 bg-primary/5 text-primary"
                }`}
              >
                {step}
              </div>
              {index < workflow.length - 1 ? (
                <div className="flex justify-center py-2 text-muted-foreground" aria-hidden>
                  <ArrowDown className="size-5" />
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
