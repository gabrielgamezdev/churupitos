import { foldText } from "@/lib/text";

import type { Service, ServiceCharge } from "./queries";

// El servicio que paga un gasto, por su concepto (M19): Registrar lo propone enlazar aunque
// no se haya entrado por «Pagar». Solo entre los cobros pendientes del mes del gasto.

// Lo que no distingue un servicio de otro.
const FILLER = new Set(["de", "del", "la", "el", "los", "las", "y", "a", "en", "para", "con"]);

// Las palabras de un texto que dicen algo: sin tildes ni mayúsculas, de dos letras o más.
const words = (text: string) =>
  foldText(text)
    .split(/[^a-z0-9ñ]+/)
    .filter((word) => word.length >= 2 && !FILLER.has(word));

// El cobro pendiente que paga un gasto con ese concepto: primero el que se registró igual
// la última vez («Pago de internet»); si no, el que tiene todas las palabras de su nombre
// en el concepto («Nube de Ana» en «Nube Pro de Ana»), el de más palabras.
export function matchingCharge(
  description: string,
  services: Service[],
  charges: ServiceCharge[],
): { service: Service; charge: ServiceCharge } | null {
  const typed = foldText(description.trim());
  if (typed.length < 3) return null;
  const typedWords = new Set(words(description));
  const byId = new Map(services.map((service) => [service.id, service]));
  const pending = charges.flatMap((charge) => {
    const service = byId.get(charge.serviceId);
    return service && charge.operationId === null && !charge.marked ? [{ service, charge }] : [];
  });

  const sameAsLast = pending.find(
    ({ service }) =>
      service.lastPayment && foldText(service.lastPayment.description.trim()) === typed,
  );
  if (sameAsLast) return sameAsLast;

  const byName = pending
    .map((candidate) => ({ candidate, nameWords: words(candidate.service.name) }))
    .filter(
      ({ nameWords }) => nameWords.length > 0 && nameWords.every((word) => typedWords.has(word)),
    )
    .sort((a, b) => b.nameWords.length - a.nameWords.length);
  return byName[0]?.candidate ?? null;
}
