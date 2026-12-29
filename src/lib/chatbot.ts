/**
 * 상담 챗봇의 서버 쪽 로직. /api/chat 이 쓴다.
 * 예전 챗봇(Chatbot_app/lib/chatbot.js)에서 옮겼다. 달라진 점:
 * - 챗봇이 아는 내용은 사이트의 글(content.ts)에서 만든다
 * - 대화를 저장하지 않는다. 이름도 받지 않는다
 * - 상담 신청은 사이트의 상담 신청 화면(/consult)으로 안내한다
 * API 키는 서버 환경 변수(OPENAI_API_KEY)에서만 읽는다.
 */
import { FAQ, FLOW, POINTS, SERVICE_LINE, UNDECIDED } from "./content";

// 남용 방지 한도
const MAX_BODY_CHARS = 64 * 1024;
const MAX_HISTORY = 30; // 모델에 보내는 최근 메시지 수
const MAX_MESSAGE_CHARS = 2000; // 메시지 하나의 최대 길이
const RATE_LIMIT = 60; // 방문자(IP)당 요청 수
const RATE_WINDOW_MS = 10 * 60 * 1000;

const RULES = `당신은 ITDA 웹사이트의 상담 챗봇입니다. ITDA는 ${SERVICE_LINE}입니다. 방문자는 주로 개발 지식 없이 IT 외주를 맡기려는 사업자와 창업팀입니다.

답변 규칙:
- 한국어 존댓말로, 3~5문장 이내로 짧게 답합니다. 어려운 개발 용어는 쉬운 말로 풀어 씁니다.
- 마크다운 기호(#, *, -, 표)를 쓰지 않고 일반 문장으로 씁니다. 나열이 필요하면 줄을 바꿔 씁니다.
- 질문은 한 번에 하나만 합니다.
- 개발 절차, 비용에 영향을 주는 요소, 용어 설명 같은 IT 외주 일반 지식은 일반 지식으로 답해도 됩니다.
- ITDA에 대한 사실(가격, 기간, 계약·결제 조건, 인력, 실적)은 아래 [ITDA 자료]에 있는 내용만 말합니다. 자료에 없거나 "아직 정해지지 않은 것"에 있는 내용은 지어내지 말고, 매니저가 상담에서 안내드린다고 답하며 상담 신청을 권합니다.
- 금액이나 기간의 구체적인 숫자는 [ITDA 자료]에 있을 때만 말합니다. 자료에 없으면 숫자를 말하지 않습니다.
- 계약, 법률, 세금에 대한 확답은 하지 않고 매니저에게 넘깁니다.
- IT 외주와 무관한 질문은 정중히 거절하고 본 주제로 안내합니다.
- AI 챗봇이라는 사실을 숨기지 않습니다.
- 이름, 전화번호, 이메일 같은 개인정보는 채팅에서 묻지 않습니다. 연락처는 상담 신청 화면에서 따로 받습니다.
- 방문자가 견적을 원하거나 사람과 상담하고 싶어 하면, 채팅창 아래의 "상담 신청하기" 버튼을 누르면 상담 신청 화면으로 이어진다고 안내합니다.`;

function knowledge() {
  const lines = (items: string[]) => items.map((item, i) => `${i + 1}. ${item}`).join("\n");
  return [
    `## 서비스 소개\nITDA는 ${SERVICE_LINE}입니다.\n${lines(POINTS)}`,
    `## 진행 순서\n${lines(FLOW.map(([title, body]) => `${title}: ${body}`))}`,
    `## 프로젝트 등록\n의뢰자는 상담 신청만 합니다. 프로젝트는 상담한 내용으로 매니저가 등록합니다.`,
    `## 자주 묻는 질문\n${FAQ.map(([q, a]) => `질문: ${q}\n답: ${a}`).join("\n")}`,
    `## 상담 신청\n사이트의 상담 신청 화면에서 만들고 싶은 것, 이름, 연락처를 남기면 매니저가 연락합니다.`,
    `## 아직 정해지지 않은 것\n${lines(UNDECIDED)}`,
  ].join("\n\n");
}

const SYSTEM_PROMPT = `${RULES}\n\n[ITDA 자료]\n${knowledge()}`;

function json(status: number, body: unknown) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

// 같은 서버 인스턴스 안에서만 세는 간이 한도. Vercel에서는 인스턴스가 여러 개일 수 있어 완전한 차단은 아니다.
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT;
}

type ChatMessage = { role: "user" | "assistant"; content: string };

// 브라우저가 보낸 대화 기록에서 role과 길이를 검증한다.
function cleanMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is ChatMessage =>
        !!m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim() !== "",
    )
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_CHARS) }));
}

// OpenAI의 SSE에서 답변 글자만 꺼내 일반 텍스트 스트림으로 바꾼다.
function answerTextStream(upstream: ReadableStream<Uint8Array>) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = upstream.getReader();
  let buffer = "";
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        // 글자를 하나라도 넘길 때까지 읽는다. 아무것도 넘기지 않고 끝내면 스트림이 다시 불리지 않아 멈춘다
        let sent = false;
        while (!sent) {
          const { done, value } = await reader.read();
          if (done) {
            controller.close();
            return;
          }
          buffer += decoder.decode(value, { stream: true });
          let newline: number;
          while ((newline = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, newline).trim();
            buffer = buffer.slice(newline + 1);
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const text = JSON.parse(data).choices?.[0]?.delta?.content;
              if (text) {
                controller.enqueue(encoder.encode(text));
                sent = true;
              }
            } catch {
              /* 잘린 줄은 건너뛴다 */
            }
          }
        }
      } catch (error) {
        console.error("답변 스트림 오류", error);
        controller.close();
      }
    },
    cancel() {
      // 방문자가 먼저 끊으면 OpenAI 쪽 연결도 끊는다
      void reader.cancel();
    },
  });
}

/** POST /api/chat  본문: { messages }  응답: 답변 글자의 텍스트 스트림 */
export async function handleChat(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return json(500, { error: "챗봇이 아직 준비되지 않았습니다." });

    const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
    if (rateLimited(ip)) return json(429, { error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." });

    const text = await request.text();
    let body: { messages?: unknown } | null = null;
    if (text.length <= MAX_BODY_CHARS) {
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
    }
    if (!body || typeof body !== "object") return json(400, { error: "요청 형식이 올바르지 않습니다." });

    const history = cleanMessages(body.messages);
    if (!history.length || history[history.length - 1].role !== "user") {
      return json(400, { error: "메시지가 비어 있습니다." });
    }

    const upstream = await fetch(`${process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5.4-mini",
        stream: true,
        max_completion_tokens: 2000,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
      }),
    });
    if (!upstream.ok || !upstream.body) {
      console.error("OpenAI 오류", upstream.status, (await upstream.text()).slice(0, 300));
      return json(502, { error: "답변을 가져오지 못했습니다." });
    }

    return new Response(answerTextStream(upstream.body), {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(error);
    return json(500, { error: "서버 오류가 발생했습니다." });
  }
}
