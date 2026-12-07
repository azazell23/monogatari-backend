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
  word_id: string | null;
};

// Kolom milik question_sets
type SetRow = {
  id: string;
  kind: QuestionSetKind;
  title: string | null;
  is_premium: boolean;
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
    wordId: row.word_id,
  };
}

function toQuestionSet(rows: QuestionSetRow[]): QuestionSet {
  const first = rows[0]!;
  return {
    id: first.id,
    kind: first.kind,
    title: first.title,
    isPremium: first.is_premium,
    timeLimitSec: first.time_limit_sec,
    questions: rows.map(toQuestion),
  };
}

export function createQuestionService(app: FastifyInstance) {
  return {
    async getQuestionBySetId(input: QuestionSetParams): Promise<QuestionSet> {
      const { set_id } = input;
      const { rows } = await app.pg.query<QuestionSetRow>(
        `
                select
                    qs.id,
                    qs.kind,
                    qs.title,
                    qs.is_premium,
                    qs.time_limit_sec,
                    q.id as question_id,
                    q."label",
                    q."type",
                    q.prompt,
                    q."options",
                    q.answer,
                    q.explanation,
                    q.word_id 
                from
                    question_sets qs
                join
                    questions q on q.set_id = qs.id
                where 
                    qs.id = $1
                order by 
                    q.order_no;
                `,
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
