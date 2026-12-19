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
  { key: "biology", label: "Biology", filter: "primary_topic.field.id:11" },
  { key: "arts", label: "Arts and Humanities", filter: "primary_topic.field.id:12" },
  { key: "chemistry", label: "Chemistry", filter: "primary_topic.field.id:16" },
  { key: "earth", label: "Earth Sciences", filter: "primary_topic.field.id:19" },
  { key: "energy", label: "Energy", filter: "primary_topic.field.id:21" },
  { key: "engineering", label: "Engineering", filter: "primary_topic.field.id:22" },
  { key: "environment", label: "Environment", filter: "primary_topic.field.id:23" },
  { key: "mathematics", label: "Mathematics", filter: "primary_topic.field.id:26" },
  { key: "medicine", label: "Medicine", filter: "primary_topic.field.id:27" },
  { key: "neuroscience", label: "Neuroscience", filter: "primary_topic.field.id:28" },
  { key: "physics", label: "Physics and Astronomy", filter: "primary_topic.field.id:31" },
  { key: "society", label: "Social Sciences", filter: "primary_topic.field.id:33" },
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
