import events from "../../site/events.json";

type EventInfo = (typeof events)[number];

// 申し込みの通知に使う。値は wrangler secret put で入れる。入っていなければ通知しないだけ
type AppEnv = Env & {
  RESEND_API_KEY?: string;
  NOTIFY_TO?: string;
};

const PHOTO_CHOICES = ["ok", "no_face", "ng"];
const STAY_CHOICES = ["all", "part"];
const MAX_BODY_LENGTH = 10_000;

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    };
    const reply = (body: unknown, status = 200) =>
      Response.json(body, { status, headers: cors });

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    try {
      if (request.method === "GET" && pathname === "/seats") {
        return reply(await getSeats(env));
      }
      if (request.method === "POST" && pathname === "/applications") {
        if (request.headers.get("Origin") !== env.ALLOWED_ORIGIN) {
          return reply({ error: "申込ページから送ってください。" }, 403);
        }
        const result = await apply(request, env);
        if (result.event) ctx.waitUntil(notify(result.event, env));
        return reply(result.body, result.status);
      }
      return reply({ error: "ページが見つかりません。" }, 404);
    } catch (error) {
      // 申込の中身（名前や電話番号）はログに残さない
      console.error(
        JSON.stringify({
          path: pathname,
          message: error instanceof Error ? error.message : "unknown",
        })
      );
      return reply(
        { error: "申し込みを保存できませんでした。時間をおいて、もう一度送ってください。" },
        500
      );
    }
  },
} satisfies ExportedHandler<AppEnv>;

const hasStarted = (event: EventInfo) =>
  Date.now() >= Date.parse(`${event.date}T${event.start}:00+09:00`);

async function getSeats(env: Env) {
  const { results } = await env.DB.prepare(
    "SELECT event_id, COUNT(*) AS count FROM applications GROUP BY event_id"
  ).all<{ event_id: string; count: number }>();
  const counts = new Map(results.map((row) => [row.event_id, row.count]));

  return events.map((event) => ({
    id: event.id,
    left: hasStarted(event)
      ? 0
      : Math.max(0, event.capacity - (counts.get(event.id) ?? 0)),
  }));
}

async function apply(request: Request, env: Env) {
  const fail = (error: string, status = 400) => ({ status, body: { error }, event: null });

  if (Number(request.headers.get("Content-Length") ?? Infinity) > MAX_BODY_LENGTH) {
    return fail("入力が長すぎます。", 413);
  }

  let input: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null) throw new Error();
    input = parsed as Record<string, unknown>;
  } catch {
    return fail("送られた内容を読み取れませんでした。");
  }

  const text = (key: string) => {
    const value = input[key];
    return typeof value === "string" ? value.trim() : "";
  };

  // 人には見えない欄。機械的な投稿だけが埋めてくる
  if (text("website")) return fail("送信できませんでした。");

  const event = events.find((e) => e.id === text("eventId"));
  if (!event) return fail("参加する日を選んでください。");
  if (hasStarted(event)) return fail("この日の受付は終わりました。", 409);

  const childName = text("childName");
  const guardianName = text("guardianName");
  const phone = text("phone");
  const guardianStay = text("guardianStay");
  const wantsToMake = text("wantsToMake");
  const photo = text("photo");
  const age = Number(text("childAge"));

  if (!childName || childName.length > 50) {
    return fail("お子さんの名前を50文字までで入力してください。");
  }
  if (!Number.isInteger(age) || age < event.ageMin || age > event.ageMax) {
    return fail(`対象は${event.ageMin}〜${event.ageMax}歳です。年齢を確かめてください。`);
  }
  if (!guardianName || guardianName.length > 50) {
    return fail("保護者の名前を50文字までで入力してください。");
  }
  if (!/^0\d{9,10}$/.test(phone.replace(/[-\s]/g, ""))) {
    return fail("電話番号を市外局番から入力してください。");
  }
  if (!STAY_CHOICES.includes(guardianStay)) {
    return fail("当日の付き添いについて選んでください。");
  }
  if (wantsToMake.length > 500) {
    return fail("作りたいものは500文字までで入力してください。");
  }
  if (!PHOTO_CHOICES.includes(photo)) {
    return fail("写真をSNSに載せてよいかを選んでください。");
  }

  // 数えてから入れると同時の申し込みで定員を超えるので、1つの文で済ませる
  const { meta } = await env.DB.prepare(
    `INSERT INTO applications
       (event_id, child_name, child_age, guardian_name, phone, guardian_stay, wants_to_make, photo)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8
     WHERE (SELECT COUNT(*) FROM applications WHERE event_id = ?1) < ?9`
  )
    .bind(
      event.id, childName, age, guardianName, phone, guardianStay, wantsToMake, photo,
      event.capacity
    )
    .run();

  if (meta.changes === 0) return fail("この日は満席になりました。", 409);
  return { status: 201, body: { ok: true }, event };
}

// 申し込みがあったことだけを知らせる。名前や電話番号はメールに載せない。
// 送れなくても申し込みは保存済みなので、記録だけ残す
async function notify(event: EventInfo, env: AppEnv) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_TO) return;
  try {
    const left = (await getSeats(env)).find(({ id }) => id === event.id)?.left;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "モノづくり研究所 <onboarding@resend.dev>",
        to: env.NOTIFY_TO,
        subject: `申し込みがありました（${event.date}、あと${left}人）`,
        text: `${event.date} の回に、申し込みが1件ありました。\n残りは${left}人です。\n\n内容は Cloudflare の管理画面（D1 の monozukuri）で見られます。`,
      }),
    });
    if (!response.ok) throw new Error(`Resend: ${response.status}`);
  } catch (error) {
    console.error(
      JSON.stringify({
        path: "notify",
        message: error instanceof Error ? error.message : "unknown",
      })
    );
  }
}
