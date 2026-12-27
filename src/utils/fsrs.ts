import {
  createEmptyCard,
  fsrs,
  Rating,
  type Card as TsFsrsCard,
  type Grade,
  type State,
} from "ts-fsrs";

export type FlashcardRating = "again" | "hard" | "good" | "easy";

export interface FlashcardSchedule {
  due: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: State;
  lastReview: string | null;
}

export interface FlashcardReviewLog {
  rating: Grade;
  stateBefore: State;
  elapsedDays: number;
  scheduledDays: number;
  reviewedAt: string;
}

export interface FlashcardReviewResult {
  card: FlashcardSchedule;
  log: FlashcardReviewLog;
}

export interface FlashcardReviewOption {
  rating: FlashcardRating;
  due: string;
  scheduledDays: number;
}

const scheduler = fsrs({ enable_short_term: false });

const ratingValues: Record<FlashcardRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

const ratings: readonly {
  rating: FlashcardRating;
  value: Grade;
}[] = [
  { rating: "again", value: Rating.Again },
  { rating: "hard", value: Rating.Hard },
  { rating: "good", value: Rating.Good },
  { rating: "easy", value: Rating.Easy },
];

export function createFlashcard(now = new Date()): FlashcardSchedule {
  return toFlashcardSchedule(createEmptyCard(now));
}

export function getFlashcardReviewOptions(
  card: FlashcardSchedule,
  now = new Date(),
): FlashcardReviewOption[] {
  const options = scheduler.repeat(toTsFsrsCard(card), now);

  return ratings.map(({ rating, value }) => {
    const nextCard = options[value].card;

    return {
      rating,
      due: nextCard.due.toISOString(),
      scheduledDays: nextCard.scheduled_days,
    };
  });
}

export function reviewFlashcard(
  card: FlashcardSchedule,
  rating: FlashcardRating,
  reviewedAt = new Date(),
): FlashcardReviewResult {
  const result = scheduler.next(
    toTsFsrsCard(card),
    reviewedAt,
    ratingValues[rating],
  );

  return {
    card: toFlashcardSchedule(result.card),
    log: {
      rating: ratingValues[rating],
      stateBefore: result.log.state,
      elapsedDays: result.log.elapsed_days,
      scheduledDays: result.log.scheduled_days,
      reviewedAt: result.log.review.toISOString(),
    },
  };
}

function toTsFsrsCard(card: FlashcardSchedule): TsFsrsCard {
  return {
    due: new Date(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsedDays,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    ...(card.lastReview ? { last_review: new Date(card.lastReview) } : {}),
  };
}

function toFlashcardSchedule(card: TsFsrsCard): FlashcardSchedule {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.last_review?.toISOString() ?? null,
  };
}
