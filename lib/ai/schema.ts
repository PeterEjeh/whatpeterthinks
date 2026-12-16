import { z } from "zod";

const shortText = (min: number, max: number) => z.string().trim().min(min).max(max);
const paragraph = z.string().trim().min(10).max(2200);

export const writerReceiptSchema = z.object({
  messageId: z.string().trim().max(20),
  speaker: shortText(1, 80),
  quote: z.string().trim().max(600),
  happened: shortText(10, 700),
  read: shortText(10, 900),
});

export const reportContentSchema = z.object({
  title: shortText(5, 180),
  deck: shortText(10, 500),
  inside: z.array(shortText(5, 180)).length(3),
  opening: z.array(paragraph).min(1).max(5),
  receipts: z.array(writerReceiptSchema).min(2).max(5),
  sections: z
    .array(
      z.object({
        kicker: shortText(2, 40),
        heading: shortText(3, 140),
        paragraphs: z.array(paragraph).min(1).max(5),
      }),
    )
    .min(1)
    .max(4),
  mirror: z.object({
    heading: shortText(3, 140),
    body: z.array(paragraph).min(1).max(4),
    hardTruth: shortText(10, 600),
  }),
  counterRead: z.object({
    heading: shortText(3, 140),
    body: z.array(paragraph).min(1).max(4),
    whatWouldConfirmIt: shortText(10, 600),
  }),
  nextMove: z.object({
    headline: shortText(3, 180),
    body: shortText(20, 1000),
    tryThis: shortText(5, 600),
    dontSend: shortText(5, 700),
    watchFor: shortText(5, 600),
  }),
  closing: shortText(10, 600),
});

export const chunkNotesSchema = z.object({
  summary: shortText(20, 1000),
  observations: z.array(shortText(5, 400)).max(8),
  moments: z
    .array(
      z.object({
        messageId: z.string().trim().regex(/^M\d{4,}$/),
        speaker: shortText(1, 80),
        quote: z.string().trim().max(500),
        note: shortText(5, 300),
      }),
    )
    .max(8),
  shifts: z.array(shortText(5, 300)).max(6),
  safetyConcern: z.boolean(),
});

export const dossierSchema = z.object({
  cast: z
    .array(
      z.object({
        name: shortText(1, 80),
        role: shortText(5, 300),
        blindSpot: shortText(5, 300),
        evidenceIds: z.array(z.string().trim()).max(8),
      }),
    )
    .min(1)
    .max(15),
  corePattern: shortText(20, 800),
  userRole: shortText(20, 700),
  usersBlindSpot: shortText(20, 700),
  otherSide: shortText(20, 800),
  turningPoints: z
    .array(
      z.object({
        messageId: z.string().trim(),
        whatChanged: shortText(5, 400),
      }),
    )
    .max(10),
  counterEvidence: z.array(shortText(10, 500)).max(8),
  missingContext: z.array(shortText(5, 400)).max(6),
  receiptCandidates: z
    .array(
      z.object({
        messageId: z.string().trim().regex(/^M\d{4,}$/),
        speaker: shortText(1, 80),
        quote: z.string().trim().min(2).max(500),
        note: shortText(5, 300),
      }),
    )
    .min(2)
    .max(12),
  safetyConcern: z.boolean(),
});

export type WriterReport = z.infer<typeof reportContentSchema>;
export type ChunkNotes = z.infer<typeof chunkNotesSchema>;
export type Dossier = z.infer<typeof dossierSchema>;
