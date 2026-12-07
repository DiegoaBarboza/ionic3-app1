/**
 * Marca do Zentro Projects: símbolo (Z com o ponto âmbar no centro) +
 * nome. A logo da Zênite continua só nos relatórios/atas que vão pro
 * cliente, porque quem emite esses documentos é a empresa.
 */
export default function Logo({ withText = true, height = 32, subtitle = true }) {
  return (
    <span className="brand">
      <img src="/brand/zentro-mark.svg" alt={withText ? '' : 'Zentro Projects'} height={height} width={height} />
      {withText && (
        <span className="brand-word">
          Zentro{subtitle && <span>Projects</span>}
        </span>
      )}
    </span>
  );
}
