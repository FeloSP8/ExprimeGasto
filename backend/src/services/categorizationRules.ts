export interface CategorizationRule {
  match: string; // regex pattern
  category: string;
}

export const categorizationRules: CategorizationRule[] = [
  // Carrefour Express: EXP seguido de nombre de calle (pero no los de transporte)
  // Ejemplos: EXPVALLEHERMOS, EXPARGUELLES, etc.
  { match: '^exp(?!sanbernardino|conde|parkin|ora\\b)[a-z]+', category: 'Supermercado' },
  { match: 'mercadona|carrefour|alcampo|bm\\s', category: 'Supermercado' },
  { match: 'zara|primark|corte\\s?ingles', category: 'Ropa y complementos' },
  { match: 'costco', category: 'Supermercado' },
  { match: 'expsanbernardino|expconde|parkin|ora\\b', category: 'Transporte/Parking' },
  { match: 'licencia\\s+\\d+', category: 'Taxi' },
  { match: 'web\\s?crtm|metro|bus|renfe', category: 'Transporte' },
  { match: 'euronet|cajero', category: 'Efectivo' },
  { match: 'recib\\s?/comercializadora|endesa|iberdrola|naturgy', category: 'Hogar > Energía' },
  { match: 'netflix|spotify|icloud|prime', category: 'Suscripciones' },
  { match: 'bizum', category: 'Transferencias p2p' },
  { match: 'transfer|transf\\s?/', category: 'Transferencias bancarias' }
];
