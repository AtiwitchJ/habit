export function SkipToggle({ enabled, onChange }: { enabled: boolean; onChange(enabled: boolean): void }) {
  return <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
    <input type="checkbox" checked={enabled} onChange={(event) => onChange(event.target.checked)} />
    อนุญาตข้ามวันโดยเจตนา
  </label>;
}
