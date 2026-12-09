"use client";

/**
 * The calculator page. Its only state is the text the user has typed. On every
 * change it asks the schema whether the input is valid, the engine for the
 * result, and the explain module for the words. It has no maths and no
 * validation rules of its own (CLAUDE.md rule 1).
 *
 * Inputs are type="text", not type="number": a number input throws away text
 * like "abc" and reports an empty value, which would show "is required"
 * instead of "must be a number" (S-10).
 */
import { useRef, useState } from "react";
import { calculateReorder } from "@/lib/reorder/engine";
import {
  balanceWarning,
  explanation,
  lineLabel,
  orderHeadline,
  workingSteps,
} from "@/lib/reorder/explain";
import {
  DEFAULT_FORM_VALUES,
  FIELD_LABELS,
  LINE_FIELD_LABELS,
  validateReorderForm,
  type IncomingLineFormValues,
  type ReorderFormValues,
} from "@/lib/reorder/schema";

type FieldName = keyof typeof FIELD_LABELS;

type FieldSpec = {
  name: FieldName;
  unit?: string;
  /** Shown as "Default: 0" under the six pre-filled fields (A2, S-3). */
  hint?: string;
  inputMode: "decimal" | "numeric";
};

const DEMAND_FIELDS: FieldSpec[] = [
  { name: "dailySales", unit: "units/day", inputMode: "decimal" },
  { name: "leadTime", unit: "days", inputMode: "numeric" },
  { name: "reviewPeriod", unit: "days", hint: "Default: 0", inputMode: "numeric" },
  { name: "safetyStock", unit: "units", hint: "Default: 0", inputMode: "numeric" },
];

const STOCK_FIELDS: FieldSpec[] = [
  { name: "stockOnHand", unit: "units", inputMode: "numeric" },
  { name: "reserved", unit: "units", hint: "Default: 0", inputMode: "numeric" },
  { name: "unsellable", unit: "units", hint: "Default: 0", inputMode: "numeric" },
];

const SUPPLIER_FIELDS: FieldSpec[] = [
  { name: "packSize", unit: "units", hint: "Default: 1", inputMode: "numeric" },
  { name: "moq", unit: "units", hint: "Default: 0", inputMode: "numeric" },
];

const FIX_FIELDS_MESSAGE = "Fix the highlighted fields to see your result.";

export default function ReorderCalculator() {
  const [values, setValues] = useState<ReorderFormValues>(DEFAULT_FORM_VALUES);
  const nextLineId = useRef(1);

  const validation = validateReorderForm(values);
  const errors = validation.success ? {} : validation.errors;
  const input = validation.success ? validation.input : null;
  const result = input ? calculateReorder(input) : null;

  const setField = (name: FieldName, text: string) =>
    setValues((current) => ({ ...current, [name]: text }));

  const setLine = (id: string, changes: Partial<IncomingLineFormValues>) =>
    setValues((current) => ({
      ...current,
      incoming: current.incoming.map((line) => (line.id === id ? { ...line, ...changes } : line)),
    }));

  const addLine = () => {
    // Taken outside the updater: React may run updaters twice in development.
    const id = `line-${nextLineId.current++}`;
    setValues((current) => ({
      ...current,
      incoming: [...current.incoming, { id, quantity: "", status: "", arrivesInDays: "" }],
    }));
  };

  const removeLine = (id: string) =>
    setValues((current) => ({
      ...current,
      incoming: current.incoming.filter((line) => line.id !== id),
    }));

  const renderFields = (fields: FieldSpec[]) =>
    fields.map((field) => (
      <TextField
        key={field.name}
        id={field.name}
        label={FIELD_LABELS[field.name]}
        unit={field.unit}
        hint={field.hint}
        inputMode={field.inputMode}
        value={values[field.name]}
        error={errors[field.name]}
        onChange={(text) => setField(field.name, text)}
      />
    ));

  const warning = result ? balanceWarning(result) : null;

  return (
    <div className="layout">
      <form className="inputs" onSubmit={(event) => event.preventDefault()} noValidate>
        <fieldset>
          <legend>Demand and timing</legend>
          {renderFields(DEMAND_FIELDS)}
        </fieldset>

        <fieldset>
          <legend>Stock</legend>
          {renderFields(STOCK_FIELDS)}
        </fieldset>

        <fieldset>
          <legend>Supplier rules</legend>
          {renderFields(SUPPLIER_FIELDS)}
        </fieldset>

        <fieldset>
          <legend>Incoming purchase orders</legend>
          {values.incoming.length === 0 && (
            <p className="muted">No incoming orders. Add a line for each open purchase order.</p>
          )}
          <ol className="lines">
            {values.incoming.map((line, index) => {
              const path = (field: string) => `incoming.${index}.${field}`;
              const lineResult = result?.lines[index];
              const typedLine = input?.incoming[index];
              return (
                <li key={line.id} className="line">
                  <div className="line-fields">
                    <TextField
                      id={`${line.id}-quantity`}
                      label={LINE_FIELD_LABELS.quantity}
                      unit="units"
                      inputMode="numeric"
                      value={line.quantity}
                      error={errors[path("quantity")]}
                      onChange={(text) => setLine(line.id, { quantity: text })}
                    />
                    <div className="field">
                      <label htmlFor={`${line.id}-status`}>{LINE_FIELD_LABELS.status}</label>
                      <select
                        id={`${line.id}-status`}
                        value={line.status}
                        aria-invalid={Boolean(errors[path("status")])}
                        aria-describedby={
                          errors[path("status")] ? `${line.id}-status-error` : undefined
                        }
                        onChange={(event) =>
                          setLine(line.id, {
                            status: event.target.value as IncomingLineFormValues["status"],
                          })
                        }
                      >
                        <option value="">Choose…</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="draft">Draft</option>
                      </select>
                      {errors[path("status")] && (
                        <p className="error" id={`${line.id}-status-error`}>
                          {errors[path("status")]}
                        </p>
                      )}
                    </div>
                    <TextField
                      id={`${line.id}-arrives`}
                      label={LINE_FIELD_LABELS.arrivesInDays}
                      unit="days"
                      inputMode="numeric"
                      value={line.arrivesInDays}
                      error={errors[path("arrivesInDays")]}
                      onChange={(text) => setLine(line.id, { arrivesInDays: text })}
                    />
                  </div>
                  <div className="line-footer">
                    {result && lineResult && typedLine ? (
                      <span className={lineResult.counted ? "tag counted" : "tag not-counted"}>
                        {lineLabel(typedLine, lineResult, result)}
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => removeLine(line.id)}
                      aria-label={`Remove line ${index + 1}`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
          <button type="button" className="secondary-button" onClick={addLine}>
            Add incoming order
          </button>
        </fieldset>
      </form>

      <section className="result" aria-live="polite" aria-labelledby="result-heading">
        <h2 id="result-heading">Result</h2>
        {input && result ? (
          <>
            <p className={result.orderNeeded ? "headline" : "headline no-order"}>
              {orderHeadline(input, result)}
            </p>
            {warning && (
              <p className="warning" role="alert">
                {warning}
              </p>
            )}
            <p className="explanation">{explanation(input, result)}</p>
            <h3>Working</h3>
            <ol className="steps">
              {workingSteps(input, result).map((step) => (
                <li key={step.label}>
                  {step.label}: <strong>{step.value}</strong>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="fix-message">{FIX_FIELDS_MESSAGE}</p>
        )}
      </section>
    </div>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  unit?: string;
  hint?: string;
  inputMode: "decimal" | "numeric";
  value: string;
  error?: string;
  onChange: (text: string) => void;
};

function TextField({ id, label, unit, hint, inputMode, value, error, onChange }: TextFieldProps) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-row">
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        {unit && <span className="unit">{unit}</span>}
      </div>
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
