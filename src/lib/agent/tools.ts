import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { mergeProfile, parseProfile } from "@/lib/cases";
import { eq } from "drizzle-orm";

const strings = { type: "array", items: { type: "string" } } as const;

export const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "get_case_profile",
    description:
      "Return everything saved so far about this person's case: diagnosis, stage, biomarkers, treatments, key findings and open questions.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "update_case_profile",
    description:
      "Save durable facts about the case so they are remembered in future conversations. Only include fields you have new information for. Lists are merged with what is already saved.",
    input_schema: {
      type: "object",
      properties: {
        diagnosis: { type: "string", description: "e.g. 'Invasive ductal carcinoma, left breast'" },
        stage: { type: "string", description: "e.g. 'pT2 N1 M0, stage IIB'" },
        biomarkers: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              result: { type: "string" },
              source: { type: "string", description: "Document and date the result came from" },
            },
            required: ["name", "result"],
            additionalProperties: false,
          },
        },
        treatments: strings,
        key_findings: strings,
        open_questions: strings,
      },
      additionalProperties: false,
    },
  },
  {
    name: "search_clinical_trials",
    description:
      "Search ClinicalTrials.gov for recruiting interventional trials. Returns up to 5 trials with NCT number, phase, interventions and sites in the requested country.",
    input_schema: {
      type: "object",
      properties: {
        condition: { type: "string", description: "Cancer type, e.g. 'HER2-positive breast cancer'" },
        terms: { type: "string", description: "Optional extra terms, e.g. a biomarker or drug" },
        country: { type: "string", description: "Optional country in English, e.g. 'Spain'" },
      },
      required: ["condition"],
      additionalProperties: false,
    },
  },
  {
    name: "request_doctor_review",
    description:
      "Ask a human oncologist on the platform to review this case. Use when the person asks for a specialist, documents conflict, or a question needs clinical judgement.",
    input_schema: {
      type: "object",
      properties: {
        question: { type: "string", description: "The specific question for the doctor, with the context they need" },
        urgency: { type: "string", enum: ["routine", "soon", "urgent"] },
      },
      required: ["question", "urgency"],
      additionalProperties: false,
    },
  },
];

const ProfileInput = z.object({
  diagnosis: z.string().optional(),
  stage: z.string().optional(),
  biomarkers: z
    .array(z.object({ name: z.string(), result: z.string(), source: z.string().optional() }))
    .optional(),
  treatments: z.array(z.string()).optional(),
  key_findings: z.array(z.string()).optional(),
  open_questions: z.array(z.string()).optional(),
});
const TrialsInput = z.object({
  condition: z.string().min(2),
  terms: z.string().optional(),
  country: z.string().optional(),
});
const ReviewInput = z.object({
  question: z.string().min(5),
  urgency: z.enum(["routine", "soon", "urgent"]),
});

/** Human-readable label shown in the chat while a tool runs. */
export const TOOL_LABELS: Record<string, string> = {
  get_case_profile: "Recalling your case",
  update_case_profile: "Saving to your case",
  search_clinical_trials: "Searching ClinicalTrials.gov",
  request_doctor_review: "Requesting a doctor review",
};

export async function runTool(
  name: string,
  input: unknown,
  ctx: { caseId: string; conversationId: string },
): Promise<{ content: string; isError?: boolean }> {
  try {
    switch (name) {
      case "get_case_profile": {
        const row = await db.query.cases.findFirst({ where: eq(schema.cases.id, ctx.caseId) });
        return { content: JSON.stringify(parseProfile(row?.profile ?? "{}")) };
      }
      case "update_case_profile": {
        const parsed = ProfileInput.safeParse(input);
        if (!parsed.success) return { content: `Invalid input: ${parsed.error.message}`, isError: true };
        const next = await mergeProfile(ctx.caseId, parsed.data);
        return { content: `Saved. Current profile: ${JSON.stringify(next)}` };
      }
      case "search_clinical_trials": {
        const parsed = TrialsInput.safeParse(input);
        if (!parsed.success) return { content: `Invalid input: ${parsed.error.message}`, isError: true };
        return { content: await searchTrials(parsed.data) };
      }
      case "request_doctor_review": {
        const parsed = ReviewInput.safeParse(input);
        if (!parsed.success) return { content: `Invalid input: ${parsed.error.message}`, isError: true };
        await db.insert(schema.doctorReviews).values({
          id: crypto.randomUUID(),
          caseId: ctx.caseId,
          conversationId: ctx.conversationId,
          question: parsed.data.question,
          urgency: parsed.data.urgency,
        });
        return { content: "Review requested. A doctor will reply in this chat." };
      }
      default:
        return { content: `Unknown tool ${name}`, isError: true };
    }
  } catch (err) {
    return { content: `Tool failed: ${(err as Error).message}`, isError: true };
  }
}

type Study = {
  protocolSection?: {
    identificationModule?: { nctId?: string; briefTitle?: string };
    designModule?: { phases?: string[] };
    armsInterventionsModule?: { interventions?: { name?: string }[] };
    contactsLocationsModule?: { locations?: { facility?: string; city?: string; country?: string }[] };
  };
};

async function searchTrials(q: z.infer<typeof TrialsInput>): Promise<string> {
  const params = new URLSearchParams({
    "query.cond": q.condition,
    "filter.overallStatus": "RECRUITING",
    pageSize: "5",
  });
  if (q.terms) params.set("query.term", q.terms);
  if (q.country) params.set("query.locn", q.country);
  const res = await fetch(`https://clinicaltrials.gov/api/v2/studies?${params}`, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`ClinicalTrials.gov returned ${res.status}`);
  const data = (await res.json()) as { studies?: Study[] };
  const trials = (data.studies ?? []).map((s) => {
    const p = s.protocolSection ?? {};
    const sites = (p.contactsLocationsModule?.locations ?? [])
      .filter((l) => !q.country || l.country?.toLowerCase() === q.country.toLowerCase())
      .slice(0, 5)
      .map((l) => [l.facility, l.city, l.country].filter(Boolean).join(", "));
    return {
      nct: p.identificationModule?.nctId,
      title: p.identificationModule?.briefTitle,
      phase: p.designModule?.phases?.join("/") ?? "n/a",
      interventions: (p.armsInterventionsModule?.interventions ?? []).map((i) => i.name).slice(0, 4),
      sites,
      url: p.identificationModule?.nctId
        ? `https://clinicaltrials.gov/study/${p.identificationModule.nctId}`
        : undefined,
    };
  });
  return trials.length ? JSON.stringify(trials) : "No recruiting trials matched this search.";
}
