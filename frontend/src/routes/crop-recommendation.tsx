import { createFileRoute } from "@tanstack/react-router";
import { CloudSun, FlaskConical, Loader2, MapPin, Sprout, TestTube2 } from "lucide-react";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ModelConnectionError, recommendCrop, type CropRecommendationResult } from "@/lib/agri-api";

export const Route = createFileRoute("/crop-recommendation")({
  head: () => ({
    meta: [
      { title: "Crop Recommendation — AgriAI" },
      {
        name: "description",
        content:
          "Enter soil nutrients, pH and weather conditions to get an AI crop recommendation with confidence scores.",
      },
      { property: "og:title", content: "Crop Recommendation — AgriAI" },
      {
        property: "og:description",
        content: "Soil and weather inputs in, a suitable crop out.",
      },
    ],
  }),
  component: CropRecommendationPage,
});

type FieldKey = "N" | "P" | "K" | "temperature" | "humidity" | "ph" | "rainfall";

const fields: {
  key: FieldKey;
  label: string;
  unit: string;
  hint: string;
  min: number;
  max: number;
}[] = [
  {
    key: "N",
    label: "Nitrogen (N)",
    unit: "mg/kg",
    hint: "Available nitrogen in your soil sample.",
    min: 0,
    max: 500,
  },
  {
    key: "P",
    label: "Phosphorus (P)",
    unit: "mg/kg",
    hint: "Available phosphorus in your soil sample.",
    min: 0,
    max: 500,
  },
  {
    key: "K",
    label: "Potassium (K)",
    unit: "mg/kg",
    hint: "Available potassium in your soil sample.",
    min: 0,
    max: 500,
  },
  {
    key: "temperature",
    label: "Temperature",
    unit: "°C",
    hint: "Average air temperature of the season.",
    min: -10,
    max: 60,
  },
  {
    key: "humidity",
    label: "Humidity",
    unit: "%",
    hint: "Average relative humidity.",
    min: 0,
    max: 100,
  },
  {
    key: "rainfall",
    label: "Rainfall",
    unit: "mm",
    hint: "Total rainfall for the growing season.",
    min: 0,
    max: 5000,
  },
  {
    key: "ph",
    label: "Soil pH",
    unit: "pH",
    hint: "Soil acidity, from 0 (acidic) to 14 (alkaline).",
    min: 0,
    max: 14,
  },
];

/**
 * Exactly the 16 state values the model's OneHotEncoder was trained on.
 * Label is the display name; value is the exact string the model expects.
 */
const STATES: { label: string; value: string }[] = [
  { label: "Andhra Pradesh", value: "AndhraPradesh" },
  { label: "Assam", value: "Assam" },
  { label: "Bihar", value: "Bihar" },
  { label: "Gujarat", value: "Gujarat" },
  { label: "Haryana", value: "Haryana" },
  { label: "Karnataka", value: "Karnataka" },
  { label: "Kerala", value: "Kerala" },
  { label: "Madhya Pradesh", value: "MadhyaPradesh" },
  { label: "Maharashtra", value: "Maharashtra" },
  { label: "Odisha", value: "Odisha" },
  { label: "Punjab", value: "Punjab" },
  { label: "Rajasthan", value: "Rajasthan" },
  { label: "Tamil Nadu", value: "TamilNadu" },
  { label: "Telangana", value: "Telangana" },
  { label: "Uttar Pradesh", value: "UttarPradesh" },
  { label: "West Bengal", value: "WestBengal" },
];

const SOIL_TYPES: { label: string; value: string }[] = [
  { label: "Alluvial", value: "Alluvial" },
  { label: "Arid", value: "Arid" },
  { label: "Black", value: "Black" },
  { label: "Laterite", value: "Laterite" },
  { label: "Red", value: "Red" },
  { label: "Mountain", value: "Mountain" },
];

const emptyValues: Record<FieldKey, string> = {
  N: "",
  P: "",
  K: "",
  temperature: "",
  humidity: "",
  ph: "",
  rainfall: "",
};

function CropRecommendationPage() {
  const [values, setValues] = useState(emptyValues);
  const [state, setState] = useState<string>("");
  const [soilType, setSoilType] = useState<string>("");
  const [errors, setErrors] = useState<Partial<Record<FieldKey | "state" | "soil_type", string>>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CropRecommendationResult | null>(null);
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setValue = (key: FieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const onStateChange = (value: string) => {
    setState(value);
    setErrors((prev) => ({ ...prev, state: undefined }));
  };

  const onSoilTypeChange = (value: string) => {
    setSoilType(value);
    setErrors((prev) => ({ ...prev, soil_type: undefined }));
  };

  const validate = () => {
    const next: Partial<Record<FieldKey | "state" | "soil_type", string>> = {};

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

    if (!soilType) {
      next.soil_type = "Please select a soil type.";
    }

    if (!state) {
      next.state = "Please select a state.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setResult(null);
    setConnectionMessage(null);
    setErrorMessage(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await recommendCrop({
        N: Number(values.N),
        P: Number(values.P),
        K: Number(values.K),
        temperature: Number(values.temperature),
        humidity: Number(values.humidity),
        ph: Number(values.ph),
        rainfall: Number(values.rainfall),
        soil_type: soilType,
        state,
      });
      setResult(data);
    } catch (error) {
      if (error instanceof ModelConnectionError) setConnectionMessage(error.message);
      else if (error instanceof Error) setErrorMessage(error.message);
      else setErrorMessage("We couldn't complete this recommendation. Please try again.");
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
      <h1 className="text-4xl">Crop Recommendation</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Enter your soil and weather conditions to find the most suitable crop.
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        <span className="text-destructive">*</span> All fields are required.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <form onSubmit={onSubmit} className="space-y-6" noValidate>
          <FormSection
            title="Soil Nutrients"
            description="Values from your latest soil test."
            icon={FlaskConical}
          >
            {group(["N", "P", "K"])}
          </FormSection>

          <FormSection
            title="Environmental Conditions"
            description="Typical weather during the growing season."
            icon={CloudSun}
          >
            {group(["temperature", "humidity", "rainfall"])}
          </FormSection>

          <FormSection
            title="Soil Condition"
            description="Acidity and classification of the soil."
            icon={TestTube2}
          >
            {group(["ph"])}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="soil-type-select" className="text-sm font-medium">
                  Soil Type
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                </Label>
              </div>
              <Select value={soilType} onValueChange={onSoilTypeChange}>
                <SelectTrigger
                  id="soil-type-select"
                  className="h-11 w-full rounded-xl"
                  aria-invalid={Boolean(errors.soil_type)}
                  aria-describedby={errors.soil_type ? "soil-type-error" : undefined}
                >
                  <SelectValue placeholder="Select Soil Type" />
                </SelectTrigger>
                <SelectContent>
                  {SOIL_TYPES.map((st) => (
                    <SelectItem key={st.value} value={st.value}>
                      {st.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.soil_type ? (
                <p id="soil-type-error" role="alert" className="text-xs font-medium text-destructive">
                  {errors.soil_type}
                </p>
              ) : null}
            </div>
          </FormSection>

          {/* State selection — model-required feature */}
          <FormSection
            title="Location"
            description="Select the state where the crop will be grown."
            icon={MapPin}
          >
            <div className="space-y-2 sm:col-span-2 lg:col-span-3">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="state-select" className="text-sm font-medium">
                  State
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                </Label>
              </div>
              <Select value={state} onValueChange={onStateChange}>
                <SelectTrigger
                  id="state-select"
                  className="h-11 w-full rounded-xl"
                  aria-invalid={Boolean(errors.state)}
                  aria-describedby={errors.state ? "state-error" : undefined}
                >
                  <SelectValue placeholder="Select State" />
                </SelectTrigger>
                <SelectContent>
                  {STATES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.state ? (
                <p id="state-error" role="alert" className="text-xs font-medium text-destructive">
                  {errors.state}
                </p>
              ) : null}
            </div>
          </FormSection>

          <Button
            type="submit"
            size="lg"
            disabled={loading}
            className="h-12 w-full rounded-xl text-base sm:w-auto sm:px-8"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden /> Analyzing conditions…
              </>
            ) : (
              "Recommend Crop"
            )}
          </Button>
        </form>

        <div aria-live="polite" className="lg:sticky lg:top-24 lg:self-start">
          {loading ? (
            <div className="surface-card flex flex-col items-center gap-3 p-10 text-center">
              <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
              <p className="text-sm text-muted-foreground">Running the recommendation model…</p>
            </div>
          ) : connectionMessage ? (
            <ModelConnectionState message={connectionMessage} />
          ) : errorMessage ? (
            <FriendlyError message={errorMessage} />
          ) : result ? (
            <ResultCard result={result} />
          ) : (
            <EmptyResultState message="Fill in your soil and weather values, select your state, then click Recommend Crop." />
          )}
        </div>
      </div>
    </div>
  );
}

function ResultCard({ result }: { result: CropRecommendationResult }) {
  const confidence = result.confidence ?? result.top_predictions?.[0]?.probability ?? undefined;

  return (
    <div className="surface-card overflow-hidden">
      <div className="bg-primary/10 p-7 text-center">
        <h2 className="text-xs font-semibold tracking-wide text-primary uppercase">
          Recommended Crop
        </h2>
        <p className="mt-4 flex items-center justify-center gap-2 font-display text-3xl font-semibold capitalize">
          <Sprout className="size-7 text-primary" aria-hidden />
          {result.crop}
        </p>
      </div>

      <div className="space-y-6 p-6">
        {result.top_predictions?.length ? (
          <div>
            <h3 className="text-sm font-semibold">Top Recommendations</h3>
            <ul className="mt-4 space-y-3">
              {result.top_predictions.slice(0, 5).map((item, index) => (
                <li key={item.crop}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="capitalize">
                      {index + 1}. {item.crop}
                    </span>
                    <span className="font-medium text-muted-foreground">
                      {(item.probability * 100).toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={item.probability * 100} className="mt-2 h-2" />
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {confidence !== undefined ? (
          <div>
            <h3 className="text-sm font-semibold">Recommendation Confidence</h3>
            <div className="mt-3 flex items-center gap-3">
              <Progress value={confidence * 100} className="h-3" />
              <span className="text-sm font-semibold text-primary">
                {(confidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        ) : null}

        <p className="text-xs text-muted-foreground">
          Machine learning recommendation. Validate against local agronomic advice before planting.
        </p>
      </div>
    </div>
  );
}
