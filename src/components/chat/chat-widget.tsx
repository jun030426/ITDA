"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * 화면 오른쪽 아래의 상담 챗봇.
 * 답변은 /api/chat 에서 글자 단위로 이어서 받는다.
 * 대화는 이 탭에만 남는다(sessionStorage). 서버에는 저장하지 않는다.
 * 상담 신청은 여기서 받지 않고 상담 신청 화면으로 보낸다.
 */

type Message = { role: "user" | "assistant"; content: string; failed?: boolean };

const STORE_KEY = "itda-chat";
const GREETING = "안녕하세요. ITDA 상담 챗봇입니다. 궁금한 것을 물어보세요.";
const QUICK = ["수수료는 누가 내나요?", "결과물은 어떻게 확인하나요?", "어떤 순서로 진행되나요?"];
/** 로그인하지 않고 챗봇을 쓰는 사람을 부르는 이름. 로그인을 연결하면 회원 이름으로 바꾼다 */
const GUEST_NAME = "비회원";
const FAILED = "답변을 가져오지 못했습니다. 잠시 뒤 다시 시도하거나 상담 신청을 이용해 주세요.";

function loadMessages(): Message[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveMessages(messages: Message[]) {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-40)));
  } catch {
    /* 저장할 수 없는 환경에서는 화면에만 둔다 */
  }
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const loaded = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 새 글이 오면 맨 아래로 내린다
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    // 휴대폰에서는 열자마자 자판이 올라와 대화를 가리므로, 마우스를 쓰는 화면에서만 입력 칸에 초점을 둔다
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const openPanel = () => {
    // 같은 탭에서 하던 대화를 이어 보여 준다
    if (!loaded.current) {
      loaded.current = true;
      setMessages(loadMessages());
    }
    setOpen(true);
  };

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;

    const history: Message[] = [...messages, { role: "user", content }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    let reply = "";
    let failed = false;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 실패 안내 글은 대화 기록으로 보내지 않는다
        body: JSON.stringify({
          messages: history.filter((m) => !m.failed).map(({ role, content }) => ({ role, content })),
        }),
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new Error(typeof data?.error === "string" ? data.error : "");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: reply }]);
      }
      if (!reply.trim()) throw new Error("");
    } catch (error) {
      failed = true;
      reply = (error instanceof Error && error.message) || FAILED;
    }

    const done: Message[] = [...history, { role: "assistant", content: reply, failed }];
    setMessages(done);
    saveMessages(done);
    setBusy(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={openPanel}
        aria-label="상담 챗봇 열기"
        className="fixed right-5 bottom-5 z-40 flex size-14 items-center justify-center rounded-full bg-teal-inv text-ink shadow-[0_8px_24px_rgb(14_23_48/0.35)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-inv"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.6 4v-4h.1A2.5 2.5 0 0 1 4 13.5v-8Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M8.5 9.5h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label="상담 챗봇"
      className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-ink text-white sm:inset-auto sm:right-5 sm:bottom-5 sm:h-[min(600px,calc(100dvh-40px))] sm:w-[380px] sm:rounded-2xl sm:border sm:border-white/10 sm:shadow-[0_16px_48px_rgb(14_23_48/0.45)]"
    >
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
        <div>
          <p className="text-[17px] leading-tight font-bold">ITDA 챗봇</p>
          <p className="mt-0.5 text-xs text-slate">AI가 답합니다</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="챗봇 닫기"
          className="flex size-9 items-center justify-center rounded-full text-2xl leading-none text-mist hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-inv"
        >
          ×
        </button>
      </header>

      <div
        ref={listRef}
        aria-live="polite"
        className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4 text-[14.5px] leading-relaxed"
      >
        <p className="max-w-[85%] self-start rounded-2xl rounded-tl-sm bg-white/10 px-3.5 py-2.5 text-white/90">
          {GREETING}
        </p>

        {messages.length === 0 ? (
          <div className="mt-1 flex flex-col items-start gap-2">
            {QUICK.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => send(question)}
                className="rounded-full border border-white/20 px-3.5 py-1.5 text-[13px] text-mist transition-colors hover:border-teal-inv hover:text-white focus-visible:outline-2 focus-visible:outline-teal-inv"
              >
                {question}
              </button>
            ))}
          </div>
        ) : null}

        {messages.map((message, i) =>
          message.role === "user" ? (
            <div key={i} className="flex max-w-[85%] flex-col items-end gap-1 self-end">
              <span className="text-xs text-slate">{GUEST_NAME}</span>
              <p className="rounded-2xl rounded-tr-sm bg-teal-inv px-3.5 py-2.5 font-medium whitespace-pre-wrap text-ink">
                {message.content}
              </p>
            </div>
          ) : (
            <p
              key={i}
              className={`max-w-[85%] self-start rounded-2xl rounded-tl-sm bg-white/10 px-3.5 py-2.5 whitespace-pre-wrap ${
                message.failed ? "text-mist" : "text-white/90"
              }`}
            >
              {message.content || <span className="text-slate">답변을 쓰는 중…</span>}
            </p>
          ),
        )}
      </div>

      <div className="border-t border-white/10 px-5 pt-3 pb-4">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send(input);
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              // 한글을 조합하는 중의 Enter는 보내지 않는다
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send(input);
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder="궁금한 것을 적어 주세요"
            aria-label="챗봇에게 보낼 글"
            className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl bg-white/10 px-3.5 py-2.5 text-base text-white placeholder:text-slate sm:text-sm focus:ring-2 focus:ring-teal-inv/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="h-[42px] shrink-0 rounded-xl bg-teal-inv px-4 text-sm font-bold text-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-inv"
          >
            보내기
          </button>
        </form>
        <div className="mt-3 flex items-center justify-between gap-3 text-xs">
          <span className="text-slate">연락처는 적지 마세요</span>
          <Link
            href="/consult"
            onClick={() => setOpen(false)}
            className="text-[13px] font-bold text-teal-inv hover:text-white"
          >
            상담 신청하기 →
          </Link>
        </div>
      </div>
    </section>
  );
}
