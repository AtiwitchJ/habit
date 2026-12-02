export function GraceBanner({ onCheckIn }: { onCheckIn(): void }) {
  return <section role="status" className="banner" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', borderLeft: '4px solid #38bdf8' }}>
    <span>🌤️ ยังอยู่ในช่วงผ่อนผันหลังเที่ยงคืน เช็คอินของเมื่อวานได้ทันที</span>
    <button type="button" className="primary" onClick={onCheckIn}>เช็คอินเมื่อวาน</button>
  </section>;
}
