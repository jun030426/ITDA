import { handleChat } from "@/lib/chatbot";

// 답변이 글자 단위로 이어지는 동안 연결을 유지할 수 있는 최대 시간(초)
export const maxDuration = 30;

export async function POST(request: Request) {
  return handleChat(request);
}
