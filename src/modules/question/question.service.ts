import type { FastifyInstance } from "fastify";
import type {
  Question,
  QuestionSet,
  QuestionSetKind,
  QuestionSetParams,
  QuestionType,
} from "./question.schema.js";

// Kolom milik questions
type QuestionRow = {
  question_id: number;
  type: QuestionType;
  label: string | null;
  prompt: unknown;
  options: unknown;
  answer: unknown;
  explanation: string | null;
  hint: string | null;
  kana_char: string | null;
  kanji_char: string | null;
};

// Kolom milik question_sets
type SetRow = {
  id: string;
  kind: QuestionSetKind;
  title: string | null;
  time_limit_sec: number | null;
};

// Satu baris hasil query JOIN = kolom set + kolom soal
type QuestionSetRow = SetRow & QuestionRow;

function toQuestion(row: QuestionRow): Question {
  return {
    id: row.question_id,
    type: row.type,
    label: row.label,
    prompt: row.prompt,
    options: row.options,
    answer: row.answer,
    explanation: row.explanation,
    hint: row.hint,
    kanaChar: row.kana_char,
    kanjiChar: row.kanji_char,
  };
}

function toQuestionSet(rows: QuestionSetRow[]): QuestionSet {
  const first = rows[0]!;
  return {
    id: first.id,
    kind: first.kind,
    title: first.title,
    timeLimitSec: first.time_limit_sec,
    questions: rows.map(toQuestion),
  };
}

export function createQuestionService(app: FastifyInstance) {
  return {
    async getQuestionBySetId(input: QuestionSetParams): Promise<QuestionSet> {
      const { set_id } = input;
      const { rows } = await app.pg.query<QuestionSetRow>(
        `SELECT
           qs.id,
           qs.kind,
           qs.title,
           qs.time_limit_sec,
           q.id AS question_id,
           q.label,
           q.type,
           q.prompt,
           q.options,
           q.answer,
           q.explanation,
           q.hint,
           q.kana_char,
           q.kanji_char
         FROM question_sets qs
         JOIN meetings m ON m.id = qs.meeting_id
         JOIN questions q ON q.set_id = qs.id
         WHERE qs.id = $1
           AND m.status = 'published'
         ORDER BY q.order_no`,
        [set_id],
      );
      if (rows.length === 0)
        throw app.httpErrors.notFound(
          `Question with set_id: ${set_id} not found`,
        );
      return toQuestionSet(rows);
    },
  };
}

export type QuestionService = ReturnType<typeof createQuestionService>;
