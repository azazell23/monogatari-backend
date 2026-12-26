import type { FastifyInstance } from "fastify";
import { MAX_NEW_KANJI, MIN_NEW_KANJI } from "../kanji/admin-kanji.schema.js";
import {
  parseKanji,
  type KanjiAdminService,
} from "../kanji/admin-kanji.service.js";
import type { AdminQuestionSet } from "../question/admin-question.schema.js";
import {
  kanjiSetId,
  storySetId,
  type QuestionAdminService,
} from "../question/admin-question.service.js";
import {
  defaultStoryId,
  type StoryAdminService,
} from "../story/admin-story.service.js";
import type {
  AdminMeetingDetail,
  AdminMeetingInfo,
  CreateMeetingBody,
  CreateMeetingResult,
  PublishBlocker,
  PublishCheck,
  UpdateMeetingBody,
} from "./admin-meeting.schema.js";

type MeetingRow = {
  id: string;
  order_no: number;
  phase_id: number;
  title: string;
  learn_type: "kana" | "kanji" | null;
  kana_group_key: string | null;
  status: "draft" | "published";
};

const toInfo = (r: MeetingRow): AdminMeetingInfo => ({
  id: r.id,
  orderNo: r.order_no,
  phaseId: r.phase_id,
  title: r.title,
  learnType: r.learn_type,
  kanaGroupKey: r.kana_group_key,
  status: r.status,
});

// Judul meeting kanji = kanji-kanjinya, misalnya "食・働".
const TITLE_SEPARATOR = "・";

const MEETING_COLUMNS =
  "id, order_no, phase_id, title, learn_type, kana_group_key, status";

type Deps = {
  story: StoryAdminService;
  kanji: KanjiAdminService;
  question: QuestionAdminService;
};

export function createMeetingAdminService(app: FastifyInstance, deps: Deps) {
  async function findInfo(id: string): Promise<MeetingRow> {
    const { rows } = await app.pg.query<MeetingRow>(
      `SELECT ${MEETING_COLUMNS} FROM meetings WHERE id = $1`,
      [id],
    );
    if (!rows[0])
      throw app.httpErrors.notFound(`Meeting ${id} tidak ditemukan`);
    return rows[0];
  }

  async function findSet(setId: string): Promise<AdminQuestionSet | null> {
    const { rows } = await app.pg.query(
      "SELECT 1 FROM question_sets WHERE id = $1",
      [setId],
    );
    return rows.length > 0 ? deps.question.getSet(setId) : null;
  }

  // Soal pilihan ganda yang opsinya kurang dari 2 = pengecoh belum diisi.
  async function setBlockers(
    setId: string,
    missingReason: string,
  ): Promise<PublishBlocker[]> {
    const set = await findSet(setId);
    if (!set)
      return [
        { type: "question_set", ref: setId, text: null, reason: missingReason },
      ];
    if (set.questions.length === 0) {
      return [
        {
          type: "question_set",
          ref: setId,
          text: null,
          reason: "Belum ada soal",
        },
      ];
    }
    return set.questions
      .filter(
        (q) =>
          q.type === "choice" &&
          (!Array.isArray(q.options) || q.options.length < 2),
      )
      .map((q) => ({
        type: "question" as const,
        ref: String(q.id),
        text: (q.prompt as { text?: string } | null)?.text ?? null,
        reason: `Pengecoh soal ${q.orderNo} belum diisi (${setId})`,
      }));
  }

  async function publishCheck(meeting: MeetingRow): Promise<PublishCheck> {
    const blockers: PublishBlocker[] = [];

    // Story + semua kata yang ditautkan tokennya.
    const { rows: stories } = await app.pg.query<{ id: string }>(
      "SELECT id FROM stories WHERE meeting_id = $1",
      [meeting.id],
    );
    if (!stories[0]) {
      blockers.push({
        type: "story",
        ref: null,
        text: null,
        reason: "Meeting belum punya story",
      });
    } else {
      const { rows: words } = await app.pg.query<{
        id: number;
        text: string;
        meaning: string | null;
        meaning_source: string | null;
      }>(
        `SELECT DISTINCT w.id, w.text, w.meaning, w.meaning_source
         FROM scenes sc
         JOIN story_lines sl ON sl.scene_id = sc.id
         JOIN line_tokens lt ON lt.line_id = sl.id
         JOIN words w ON w.id = lt.word_id
         WHERE sc.story_id = $1
         ORDER BY w.id`,
        [stories[0].id],
      );
      for (const w of words) {
        if (w.meaning === null) {
          blockers.push({
            type: "word",
            ref: String(w.id),
            text: w.text,
            reason: "Arti kosong",
          });
        } else if (w.meaning_source !== "human") {
          blockers.push({
            type: "word",
            ref: String(w.id),
            text: w.text,
            reason: "Arti belum diverifikasi",
          });
        }
      }
    }

    // Meeting kanji: kanji-nya terverifikasi dan latihan kanji lengkap.
    if (meeting.learn_type === "kanji") {
      const { rows: kanji } = await app.pg.query<{
        char: string;
        meaning: string | null;
        meaning_source: string | null;
      }>(
        `SELECT k.char, k.meaning, k.meaning_source
         FROM meeting_kanji mk JOIN kanji k ON k.char = mk.kanji_char
         WHERE mk.meeting_id = $1 ORDER BY mk.order_no`,
        [meeting.id],
      );
      if (kanji.length === 0) {
        blockers.push({
          type: "kanji",
          ref: null,
          text: null,
          reason: "Meeting belum punya kanji",
        });
      }
      for (const k of kanji) {
        if (k.meaning === null) {
          blockers.push({
            type: "kanji",
            ref: k.char,
            text: k.char,
            reason: "Arti kosong",
          });
        } else if (k.meaning_source !== "human") {
          blockers.push({
            type: "kanji",
            ref: k.char,
            text: k.char,
            reason: "Arti belum diverifikasi",
          });
        }
      }
      blockers.push(
        ...(await setBlockers(
          kanjiSetId(meeting.id),
          "Latihan kanji belum dibuat",
        )),
      );
    }

    // Meeting kana: latihan huruf tidak wajib (belum ada generator), tapi kalau ada harus lengkap.
    if (
      meeting.learn_type === "kana" &&
      (await findSet(kanjiSetId(meeting.id)))
    ) {
      blockers.push(...(await setBlockers(kanjiSetId(meeting.id), "")));
    }

    // Semua meeting: latihan setelah story minimal satu soal.
    blockers.push(
      ...(await setBlockers(
        storySetId(meeting.id),
        "Latihan setelah story belum dibuat",
      )),
    );

    return { canPublish: blockers.length === 0, blockers };
  }

  return {
    /**
     * Pre-generate meeting kanji: meeting (draft) + story + kanji + latihan kanji
     * (ex_<id>_c), semuanya dalam satu transaksi. Latihan story dibuat admin terpisah.
     */
    async create(body: CreateMeetingBody): Promise<CreateMeetingResult> {
      const storyId = body.story.id ?? defaultStoryId(body.id);

      // ---- 1. validasi murah dulu ----
      const chars = parseKanji(body.kanji);
      if (chars.length < MIN_NEW_KANJI || chars.length > MAX_NEW_KANJI) {
        throw app.httpErrors.badRequest(
          `Kanji harus ${MIN_NEW_KANJI}–${MAX_NEW_KANJI}, diterima ${chars.length}`,
        );
      }
      const [
        { rows: taken },
        { rows: storyTaken },
        { rows: phase },
        { rows: taught },
      ] = await Promise.all([
        app.pg.query("SELECT 1 FROM meetings WHERE id = $1", [body.id]),
        app.pg.query("SELECT 1 FROM stories WHERE id = $1", [storyId]),
        app.pg.query("SELECT 1 FROM phases WHERE id = $1", [body.phaseId]),
        app.pg.query<{ kanji_char: string; meeting_id: string }>(
          "SELECT kanji_char, meeting_id FROM meeting_kanji WHERE kanji_char = ANY($1)",
          [chars],
        ),
      ]);
      if (taken.length > 0)
        throw app.httpErrors.conflict(`Meeting ${body.id} sudah ada`);
      if (storyTaken.length > 0)
        throw app.httpErrors.conflict(`Story ${storyId} sudah ada`);
      if (phase.length === 0)
        throw app.httpErrors.badRequest(`Phase ${body.phaseId} tidak ada`);
      if (taught.length > 0) {
        const list = taught
          .map((t) => `${t.kanji_char} (${t.meeting_id})`)
          .join(", ");
        throw app.httpErrors.conflict(
          `Kanji sudah diajarkan di meeting lain: ${list}`,
        );
      }

      const storyText = body.story.scenes
        .flatMap((s) => s.lines.map((l) => l.text))
        .join("\n");
      const notInStory = chars.filter((c) => !storyText.includes(c));
      if (notInStory.length > 0) {
        throw app.httpErrors.badRequest(
          `Kanji tidak dipakai di story: ${notInStory.join(", ")}`,
        );
      }

      let orderNo = body.orderNo;
      if (orderNo === undefined) {
        const { rows } = await app.pg.query<{ next: number }>(
          "SELECT COALESCE(max(order_no), 0) + 1 AS next FROM meetings",
        );
        orderNo = rows[0]!.next;
      } else {
        const { rows } = await app.pg.query(
          "SELECT 1 FROM meetings WHERE order_no = $1",
          [orderNo],
        );
        if (rows.length > 0)
          throw app.httpErrors.conflict(`order_no ${orderNo} sudah dipakai`);
      }

      // ---- 2. kerjaan berat di luar transaksi (kamus, DeepL) ----
      const preparedKanji = await deps.kanji.prepare(body.kanji);
      if (preparedKanji.notInDict.length > 0) {
        throw app.httpErrors.badRequest(
          `Kanji tidak ada di KANJIDIC2: ${preparedKanji.notInDict.join(", ")}`,
        );
      }
      const preparedStory = await deps.story.prepare(body.story);

      // ---- 3. satu transaksi: urutannya penting ----
      let storyResult: CreateMeetingResult["story"];
      let setId: string;
      try {
        ({ storyResult, setId } = await app.pg.transact(async (client) => {
          await client.query(
            `INSERT INTO meetings (id, order_no, phase_id, title, learn_type, status)
             VALUES ($1, $2, $3, $4, 'kanji', 'draft')`,
            [body.id, orderNo, body.phaseId, chars.join(TITLE_SEPARATOR)],
          );
          // Story butuh meeting (FK), kata baru masuk di sini.
          const storyResult = await deps.story.insert(
            client,
            body.id,
            storyId,
            preparedStory,
          );
          // Kanji setelah kata, supaya kata dari story ikut tertaut di kanji_words.
          await deps.kanji.insert(client, preparedKanji);
          await client.query(
            `INSERT INTO meeting_kanji (meeting_id, kanji_char, order_no)
             SELECT $1, * FROM unnest($2::text[], $3::smallint[])`,
            [body.id, chars, chars.map((_, i) => i + 1)],
          );
          const setId = await deps.question.insertKanjiSet(client, body.id);
          return { storyResult, setId };
        }));
      } catch (err) {
        // Admin lain menyimpan id/kanji yang sama di waktu yang hampir bersamaan.
        const e = err as { code?: string; table?: string };
        if (e.code === "23505") {
          throw app.httpErrors.conflict(
            `Data bentrok dengan meeting lain (${e.table ?? "unknown"}), coba lagi`,
          );
        }
        throw err;
      }

      const [meeting, kanji, exercise] = await Promise.all([
        findInfo(body.id),
        deps.kanji.result(preparedKanji),
        deps.question.getSet(setId),
      ]);
      return { meeting: toInfo(meeting), story: storyResult, kanji, exercise };
    },

    /** Semua isi meeting untuk form admin; bagian kanji/kana mengikuti learn_type. */
    async detail(id: string): Promise<AdminMeetingDetail> {
      const meeting = await findInfo(id);

      let kanji: AdminMeetingDetail["kanji"] = null;
      let kana: AdminMeetingDetail["kana"] = null;
      if (meeting.learn_type === "kanji") {
        const { rows } = await app.pg.query<{ kanji_char: string }>(
          "SELECT kanji_char FROM meeting_kanji WHERE meeting_id = $1 ORDER BY order_no",
          [id],
        );
        kanji = await deps.kanji.findMany(rows.map((r) => r.kanji_char));
      } else if (meeting.learn_type === "kana" && meeting.kana_group_key) {
        const [{ rows: chars }, { rows: words }] = await Promise.all([
          app.pg.query<{ char: string; romaji: string; order_no: number }>(
            "SELECT char, romaji, order_no FROM kana WHERE group_key = $1 ORDER BY order_no",
            [meeting.kana_group_key],
          ),
          app.pg.query<{
            char: string;
            id: number;
            text: string;
            furigana: string | null;
            meaning: string | null;
          }>(
            `SELECT kw.char, w.id, w.text, w.furigana, w.meaning
             FROM kana k
             JOIN kana_words kw ON kw.char = k.char
             JOIN words w ON w.id = kw.word_id
             WHERE k.group_key = $1
             ORDER BY kw.id`,
            [meeting.kana_group_key],
          ),
        ]);
        kana = chars.map((c) => ({
          char: c.char,
          romaji: c.romaji,
          orderNo: c.order_no,
          words: words
            .filter((w) => w.char === c.char)
            .map(({ id, text, furigana, meaning }) => ({
              id,
              text,
              furigana,
              meaning,
            })),
        }));
      }

      const [story, kanjiSet, storySet, check] = await Promise.all([
        deps.story.findByMeeting(id),
        findSet(kanjiSetId(id)), // latihan huruf: kanji (generate) atau kana (seed)
        findSet(storySetId(id)),
        publishCheck(meeting),
      ]);

      return {
        meeting: toInfo(meeting),
        story,
        kanji,
        kana,
        exercises: { kanji: kanjiSet, story: storySet },
        publishCheck: check,
      };
    },

    async update(
      id: string,
      body: UpdateMeetingBody,
    ): Promise<AdminMeetingInfo> {
      await findInfo(id);
      if (body.phaseId !== undefined) {
        const { rows } = await app.pg.query(
          "SELECT 1 FROM phases WHERE id = $1",
          [body.phaseId],
        );
        if (rows.length === 0)
          throw app.httpErrors.badRequest(`Phase ${body.phaseId} tidak ada`);
      }
      try {
        await app.pg.query(
          `UPDATE meetings SET
             order_no = COALESCE($2, order_no),
             phase_id = COALESCE($3, phase_id)
           WHERE id = $1`,
          [id, body.orderNo ?? null, body.phaseId ?? null],
        );
      } catch (err) {
        if ((err as { code?: string }).code === "23505") {
          throw app.httpErrors.conflict(
            `order_no ${body.orderNo} sudah dipakai`,
          );
        }
        throw err;
      }
      return toInfo(await findInfo(id));
    },

    async checkPublish(id: string): Promise<PublishCheck> {
      return publishCheck(await findInfo(id));
    },

    /** Mengembalikan hasil cek; status hanya berubah kalau tidak ada blocker. */
    async publish(
      id: string,
    ): Promise<{ meeting: AdminMeetingInfo; check: PublishCheck }> {
      const meeting = await findInfo(id);
      if (meeting.status === "published")
        throw app.httpErrors.conflict(`Meeting ${id} sudah dipublish`);
      const check = await publishCheck(meeting);
      if (!check.canPublish) return { meeting: toInfo(meeting), check };
      await app.pg.query(
        "UPDATE meetings SET status = 'published' WHERE id = $1",
        [id],
      );
      return { meeting: toInfo({ ...meeting, status: "published" }), check };
    },

    /** Hapus draft. Story (beserta scene/baris/token), question set, dan meeting_kanji ikut terhapus. */
    async remove(id: string): Promise<void> {
      const meeting = await findInfo(id);
      if (meeting.status !== "draft") {
        throw app.httpErrors.conflict(
          `Meeting ${id} sudah dipublish, tidak bisa dihapus`,
        );
      }
      await app.pg.query("DELETE FROM meetings WHERE id = $1", [id]);
    },
  };
}

export type MeetingAdminService = ReturnType<typeof createMeetingAdminService>;
