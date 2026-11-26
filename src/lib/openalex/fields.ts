export type Field = {
  key: string;
  label: string;
  filter: string;
};

export const FIELDS: Field[] = [
  { key: "finance", label: "Finance", filter: "primary_topic.subfield.id:2003" },
  { key: "economics", label: "Economics", filter: "primary_topic.subfield.id:2002" },
  { key: "politics", label: "Politics", filter: "primary_topic.subfield.id:3320" },
  { key: "psychology", label: "Psychology", filter: "primary_topic.field.id:32" },
  { key: "history", label: "History", filter: "primary_topic.subfield.id:1202" },
];

export const DEFAULT_FIELDS = FIELDS.map((field) => field.key).join(",");

export function parseFields(value: string): Field[] {
  if (value.trim() === "none") return [];
  const fields: Field[] = [];
  for (const raw of value.split(",")) {
    const key = raw.trim();
    if (key === "") continue;
    const field = FIELDS.find((entry) => entry.key === key);
    if (!field) {
      throw new Error(`OPENALEX_FIELDS: unknown field "${key}" (use none or any of ${DEFAULT_FIELDS})`);
    }
    if (!fields.includes(field)) fields.push(field);
  }
  return fields;
}
