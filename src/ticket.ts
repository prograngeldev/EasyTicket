import type { Clarification } from './clarification';
export const categories = {
  Impresoras: { title: 'Incidencia de impresora', hypothesis: 'problemas de impresoras', icon: 'printer', style: 'printer' },
  Red: { title: 'Incidencia de red', hypothesis: 'problemas de conexión a internet', icon: 'network', style: 'red' },
  Software: { title: 'Incidencia de software', hypothesis: 'fallos de aplicaciones informáticas', icon: 'software', style: 'software' },
  Computadoras: { title: 'Incidencia de computadora', hypothesis: 'problemas de encendido de computadoras', icon: 'computer', style: 'computer' },
  Accesorios: { title: 'Incidencia de accesorio', hypothesis: 'problemas de hardware y periféricos', icon: 'keyboard', style: 'accessory' },
  'Cuentas y accesos': { title: 'Incidencia de acceso', hypothesis: 'problemas de acceso a cuentas de usuario', icon: 'key', style: 'access' },
  'Correo electrónico': { title: 'Incidencia de correo electrónico', hypothesis: 'problemas de envío y recepción de correo', icon: 'mail', style: 'email' },
  Seguridad: { title: 'Incidencia de seguridad', hypothesis: 'problemas de seguridad informática', alternatives: ['correos electrónicos fraudulentos'], icon: 'lock', style: 'security' },
  Otros: { title: 'Incidencia de soporte', hypothesis: 'solicitudes de ayuda', icon: 'other', style: 'otros' },
} as const;
export type Category = keyof typeof categories;
export const titles = Object.fromEntries(Object.entries(categories).map(([category, details]) => [category, details.title])) as Record<Category, string>;
export const classificationCandidates = Object.fromEntries(Object.entries(categories).flatMap(([category, details]) =>
  [details.hypothesis, ...('alternatives' in details ? details.alternatives : [])].map(hypothesis => [hypothesis, category as Category]),
)) as Record<string, Category>;
export type Ticket = Readonly<{ title: string; category: Category; report: string; originalReport: string; clarifications: Clarification[] }>;
export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && Object.hasOwn(categories, value);
}
export function ticketText(ticket: Ticket): string {
  return `Título: ${ticket.title}\nCategoría: ${ticket.category}\n\nReporte:\n${ticket.report}`;
}
