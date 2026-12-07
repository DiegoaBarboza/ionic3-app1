import { Moon, Sun, SunMoon } from 'lucide-react';
import { NOME_TEMA, useTema } from '../lib/tema.js';

const ICONE = { auto: SunMoon, light: Sun, dark: Moon };

/** Alterna Automático → Claro → Escuro. `className` define o visual (item de menu, de folha ou da barra lateral). */
export default function BotaoTema({ className = 'menu-item', size = 17, onDone }) {
  const { pref, proximo } = useTema();
  const Icone = ICONE[pref];
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        proximo();
        onDone?.();
      }}
      title="Trocar tema"
    >
      <Icone size={size} /> Tema: {NOME_TEMA[pref]}
    </button>
  );
}
