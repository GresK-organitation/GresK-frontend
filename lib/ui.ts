/**
 * Lenguaje visual "neo-brutalista" de GresK: borde negro grueso + sombra dura
 * desplazada (sin difuminar), siempre en blanco/negro — sin colores nuevos.
 * Reservar BRUTAL_HERO para el único elemento protagonista de una vista;
 * BRUTAL_CARD para tarjetas de contenido repetidas (listas); BRUTAL_CARD_SM
 * para elementos pequeños (filas, chips, inputs destacados).
 */
export const BRUTAL_HERO = "rounded-2xl border-2 border-black bg-white shadow-[6px_6px_0_0_#000]"
export const BRUTAL_CARD = "rounded-2xl border-2 border-black bg-white shadow-[4px_4px_0_0_#000] transition-shadow hover:shadow-[6px_6px_0_0_#000]"
export const BRUTAL_CARD_SM = "rounded-xl border-2 border-black bg-white shadow-[3px_3px_0_0_#000]"
/** Variante de BRUTAL_CARD para usar sobre fondo negro (borde/sombra en blanco). */
export const BRUTAL_CARD_DARK = "rounded-2xl border-2 border-white bg-black shadow-[4px_4px_0_0_#fff] transition-shadow hover:shadow-[6px_6px_0_0_#fff]"
export const BRUTAL_BTN_PRIMARY = "rounded-full border-2 border-black bg-black text-white shadow-[3px_3px_0_0_#000] transition-all hover:shadow-[4px_4px_0_0_#000] hover:-translate-y-0.5 active:translate-y-0 active:shadow-[1px_1px_0_0_#000]"
export const BRUTAL_BTN_SECONDARY = "rounded-full border-2 border-black bg-white text-black shadow-[3px_3px_0_0_#000] transition-all hover:shadow-[4px_4px_0_0_#000] hover:-translate-y-0.5 active:translate-y-0 active:shadow-[1px_1px_0_0_#000]"
