import { createFileRoute } from "@tanstack/react-router";
import { CloudSun, FlaskConical, Loader2, Mountain } from "lucide-react";
import { useState } from "react";
import { FormSection } from "@/components/site/FormSection";
import {
  EmptyResultState,
  FriendlyError,
  ModelConnectionState,
} from "@/components/site/ModelStateCards";
import { NumberField } from "@/components/site/NumberField";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ModelConnectionError,
  predictYield,
  type BlendType,
  type YieldPredictionResult,
} from "@/lib/agri-api";

export const Route = createFileRoute("/yield-prediction")({
  head: () => ({
    meta: [
      { title: "Biochar & Sludge Yield Prediction — AgriAI" },
      {
        name: "description",
        content:
          "Estimate crop yield in grams per plant from biochar and sludge amendments, soil properties and environmental conditions.",
      },
      { property: "og:title", content: "Biochar & Sludge Yield Prediction — AgriAI" },
      {
        property: "og:description",
        content: "Amendment, soil and weather inputs in, an estimated yield out.",
      },
    ],
  }),
  component: YieldPredictionPage,
});

type FieldKey =
  | "biochar_pct"
  | "sludge_pct"
  | "pH"
  | "EC_dS_per_m"
  | "N_mg_per_kg"
  | "P_mg_per_kg"
  | "K_mg_per_kg"
  | "soil_temp_C"
  | "humidity_pct";

const fields: {
  key: FieldKey;
  label: string;
  unit: string;
  hint: string;
  min: number;
  max: number;
}[] = [
  {
    key: "biochar_pct",
    label: "Biochar",
    unit: "%",
    hint: "Share of biochar in the soil amendment.",
    min: 0,
    max: 100,
  },
  {
    key: "sludge_pct",
    label: "Sludge",
    unit: "%",
    hint: "Share of sludge in the soil amendment.",
    min: 0,
    max: 100,
  },
  { key: "pH", label: "Soil pH", unit: "pH", hint: "Soil acidity, from 0 to 14.", min: 0, max: 14 },
  {
    key: "EC_dS_per_m",
    label: "Electrical Conductivity",
    unit: "dS/m",
    hint: "Soil salinity measure.",
    min: 0,
    max: 30,
  },
  {
    key: "N_mg_per_kg",
    label: "Nitrogen",
    unit: "mg/kg",
    hint: "Available nitrogen in the soil.",
    min: 0,
    max: 1000,
  },
  {
    key: "P_mg_per_kg",
    label: "Phosphorus",
    unit: "mg/kg",
    hint: "Available phosphorus in the soil.",
    min: 0,
    max: 1000,
  },
  {
    key: "K_mg_per_kg",
    label: "Potassium",
    unit: "mg/kg",
    hint: "Available potassium in the soil.",
    min: 0,
    max: 1000,
  },
  {
    key: "soil_temp_C",
    label: "Soil Temperature",
    unit: "°C",
    hint: "Temperature measured in the root zone.",
    min: -10,
    max: 70,
  },
  {
    key: "humidity_pct",
    label: "Humidity",
    unit: "%",
    hint: "Average relative humidity.",
    min: 0,
    max: 100,
  },
];

const blendTypes: BlendType[] = ["Control", "Biochar-only", "Sludge-only", "Biochar-Sludge"];

const emptyValues = Object.fromEntries(fields.map((f) => [f.key, ""])) as Record<FieldKey, string>;

function YieldPredictionPage() {
  const [values, setValues] = useState(emptyValues);
  const [blendType, setBlendType] = useState<BlendType | "">("");
  const [errors, setErrors] = useState<Partial<Record<FieldKey | "blend_type", string>>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<YieldPredictionResult | null>(null);
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setValue = (key: FieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const onBlendTypeChange = (value: string) => {
    setBlendType(value as BlendType);
    setErrors((prev) => ({ ...prev, blend_type: undefined }));
  };

  const validate = () => {
    const next: Partial<Record<FieldKey | "blend_type", string>> = {};
    for (const field of fields) {
      const raw = values[field.key].trim();
      if (raw === "") {
        next[field.key] = "This value is required.";
        continue;
      }
      const parsed = Number(raw);
      if (Number.isNaN(parsed)) next[field.key] = "Please enter a number.";
      else if (parsed < field.min || parsed > field.max)
        next[field.key] = `Enter a value between ${field.min} and ${field.max}.`;
    }
    if (!blendType) next.blend_type = "Please choose a blend type.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setResult(null);
    setConnectionMessage(null);
    setErrorMessage(null);
    if (!validate() || !blendType) return;

    setLoading(true);
    try {
      const data = await predictYield({
        biochar_pct: Number(values.biochar_pct),
        sludge_pct: Number(values.sludge_pct),
        blend_type: blendType,
        pH: Number(values.pH),
        EC_dS_per_m: Number(values.EC_dS_per_m),
        N_mg_per_kg: Number(values.N_mg_per_kg),
        P_mg_per_kg: Number(values.P_mg_per_kg),
        K_mg_per_kg: Number(values.K_mg_per_kg),
        soil_temp_C: Number(values.soil_temp_C),
        humidity_pct: Number(values.humidity_pct),
      });
      setResult(data);
    } catch (error) {
      if (error instanceof ModelConnectionError) setConnectionMessage(error.message);
      else if (error instanceof Error) setErrorMessage(error.message);
      else setErrorMessage("We couldn't complete this prediction. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const group = (keys: FieldKey[]) =>
    fields
      .filter((field) => keys.includes(field.key))
      .map((field) => (
        <NumberField
          key={field.key}
          id={field.key}
          label={field.label}
          unit={field.unit}
          hint={field.hint}
          value={values[field.key]}
          error={errors[field.key]}
          onChange={(value) => setValue(field.key, value)}
          placeholder="0"
          min={field.min}
          max={field.max}
        />
      ));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl">Biochar &amp; Sludge Yield Prediction</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Estimate crop yield based on amendment, soil and environmental conditions.
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        <span className="text-destructive">*</span> All fields are required.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <form onSubmit={onSubmit} className="space-y-6" noValidate>
          <FormSection
            title="Amendment Information"
            description="The biochar and sludge mix applied to the soil."
            icon={FlaskConical}
          >
            {group(["biochar_pct", "sludge_pct"])}
            <div className="space-y-2">
              <Label htmlFor="blend_type" className="text-sm font-medium">
                Blend Type
                <span className="text-destructive" aria-hidden>
                  *
                </span>
              </Label>
              <Select value={blendType} onValueChange={onBlendTypeChange}>
                <SelectTrigger
                  id="blend_type"
                  aria-invalid={Boolean(errors.blend_type)}
                  className="h-11 w-full rounded-xl"
                >
                  <SelectValue placeholder="Select a blend" />
                </SelectTrigger>
                <SelectContent>
                  {blendTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.blend_type ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {errors.blend_type}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  The amendment ratio is calculated for you.
                </p>
              )}
            </div>
          </FormSection>

          <FormSection
            title="Soil Properties"
            description="Values from your latest soil analysis."
            icon={Mountain}
          >
            {group(["pH", "EC_dS_per_m", "N_mg_per_kg", "P_mg_per_kg", "K_mg_per_kg"])}
          </FormSection>

          <FormSection
            title="Environmental Conditions"
            description="Conditions around the growing plants."
            icon={CloudSun}
          >
            {group(["soil_temp_C", "humidity_pct"])}
          </FormSection>

          <Button
            type="submit"
            size="lg"
            disabled={loading}
            className="h-12 w-full rounded-xl text-base sm:w-auto sm:px-8"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden /> Predicting yield…
              </>
            ) : (
              "Predict Crop Yield"
            )}
          </Button>
        </form>

        <div aria-live="polite" className="lg:sticky lg:top-24 lg:self-start">
          {loading ? (
            <div className="surface-card flex flex-col items-center gap-3 p-10 text-center">
              <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
              <p className="text-sm text-muted-foreground">Running the yield model…</p>
            </div>
          ) : connectionMessage ? (
            <ModelConnectionState message={connectionMessage} />
          ) : errorMessage ? (
            <FriendlyError message={errorMessage} />
          ) : result ? (
            <YieldResultCard result={result} />
          ) : (
            <EmptyResultState message="Add your amendment, soil and weather values, then select Predict Crop Yield to see the estimate here." />
          )}
        </div>
      </div>
    </div>
  );
}

function YieldResultCard({ result }: { result: YieldPredictionResult }) {
  const value = result.yield_g_per_plant;
  const scaleMax = Math.max(100, Math.ceil(value / 50) * 50);
  const pct = Math.min(1, Math.max(0, value / scaleMax));
  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="surface-card overflow-hidden">
      <div className="bg-primary/10 p-7 text-center">
        <h2 className="text-xs font-semibold tracking-wide text-primary uppercase">
          Predicted Crop Yield
        </h2>

        <div className="relative mx-auto mt-5 size-44">
          <svg viewBox="0 0 160 160" className="size-full -rotate-90" aria-hidden>
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="var(--color-border)"
              strokeWidth="12"
            />
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - pct)}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl font-semibold">{value.toFixed(2)}</span>
            <span className="text-xs text-muted-foreground">g/plant</span>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-6">
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted p-4">
            <dt className="text-xs text-muted-foreground">Scale maximum</dt>
            <dd className="mt-1 text-sm font-semibold">{scaleMax} g/plant</dd>
          </div>
          <div className="rounded-xl bg-muted p-4">
            <dt className="text-xs text-muted-foreground">Amendment ratio</dt>
            <dd className="mt-1 text-sm font-semibold">
              {result.amendment_ratio_biochar_sludge != null
                ? result.amendment_ratio_biochar_sludge.toFixed(2)
                : "—"}
            </dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          Machine learning prediction. Actual agricultural performance may vary and should be
          validated experimentally.
        </p>
      </div>
    </div>
  );
}
