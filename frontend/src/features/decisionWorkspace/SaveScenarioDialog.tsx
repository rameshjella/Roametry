import { FormEvent, useEffect, useState } from "react";

type SaveMode = "NEW" | "UPDATE";

export function SaveScenarioDialog({
  open,
  defaultName,
  mode,
  onCancel,
  onConfirm,
  errorMessage,
}: {
  open: boolean;
  defaultName: string;
  mode: SaveMode;
  onCancel: () => void;
  onConfirm: (name: string) => void;
  errorMessage: string;
}) {
  const [name, setName] = useState(defaultName);

  useEffect(() => {
    setName(defaultName);
  }, [defaultName, open]);

  if (!open) {
    return null;
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onConfirm(name);
  };

  return (
    <div className="dialog-backdrop" role="dialog" aria-modal="true" aria-labelledby="save-scenario-title">
      <form className="dialog-card" onSubmit={onSubmit}>
        <h3 id="save-scenario-title">{mode === "UPDATE" ? "Update scenario" : "Save scenario"}</h3>
        <p className="status-note">Keep this decision context and reopen it later.</p>
        <div className="field-group">
          <label htmlFor="scenario-name">Scenario name</label>
          <input
            id="scenario-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
            autoFocus
          />
        </div>
        {errorMessage ? <p className="field-error" role="alert">{errorMessage}</p> : null}
        <div className="dialog-actions">
          <button type="button" className="secondary-button" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="primary-button">
            {mode === "UPDATE" ? "Update saved scenario" : "Save scenario"}
          </button>
        </div>
      </form>
    </div>
  );
}

