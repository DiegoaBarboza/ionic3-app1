/**
 * Cartão de número. `icon` (componente do lucide) + `color` desenham o
 * quadradinho com brilho do topo, no mesmo estilo do CRM.
 */
export default function StatCard({ label, value, tone, icon: Icon, color, hint, destaque = false }) {
  return (
    <div className={destaque ? 'stat-card stat-card--destaque' : 'stat-card'}>
      {Icon && (
        <span className="icon-tile" style={color ? { '--tile': color } : undefined}>
          <Icon size={19} strokeWidth={2} />
        </span>
      )}
      <div className="label">{label}</div>
      <div className={tone ? `money ${tone}` : 'value mono'}>{value}</div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}
