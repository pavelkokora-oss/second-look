/**
 * Removes direct identifiers from free text before it is sent to the model.
 * This is a first line of defence for typed messages only: uploaded files are
 * sent as-is, so the upload screen asks people to hide names and ID numbers.
 */
const RULES: Array<[RegExp, string]> = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]"],
  [/\+?\d[\d\s().-]{7,}\d/g, "[phone/ID number]"],
  [/\b(?:DOB|date of birth|fecha de nacimiento|дата рождения)\s*[:\-]?\s*[\d./-]{6,10}/gi, "[date of birth]"],
  [/\b(?:patient|name|nombre|paciente|пациент|ФИО)\s*[:\-]\s*[^\n,;]{2,60}/gi, "[name]"],
  [/\b(?:MRN|NHC|SSN|NIE|DNI|NIF|СНИЛС|полис)\s*[:#\-]?\s*[A-Z0-9-]{4,}/gi, "[record number]"],
];

export function redact(text: string): string {
  return RULES.reduce((acc, [re, label]) => acc.replace(re, label), text);
}
