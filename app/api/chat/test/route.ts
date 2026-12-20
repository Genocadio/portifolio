import { isChatProvider } from "@/app/data";
import {
  generateChatAnswer,
  getProviderInfo,
  getProviderKey,
  isChatProviderError,
} from "@/lib/ai-chat";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Request body must be valid JSON." }, { status: 400 });
  }

  const provider =
    typeof body === "object" && body !== null && "provider" in body ? body.provider : null;
  if (!isChatProvider(provider)) {
    return Response.json({ ok: false, error: "Choose a chat provider to test." }, { status: 400 });
  }

  const info = getProviderInfo(provider);
  const apiKey = getProviderKey(provider);
  if (!apiKey) {
    return Response.json(
      { ok: false, error: `No ${info.keyName} found on the server.` },
      { status: 400 },
    );
  }

  try {
    const answer = await generateChatAnswer(
      provider,
      apiKey,
      "Reply with the single word OK.",
      "Connection test. Reply with OK.",
      8,
    );
    if (!answer) {
      return Response.json(
        { ok: false, error: `${info.label} returned an empty answer.` },
        { status: 502 },
      );
    }
    return Response.json({ ok: true, message: `${info.label} key works.` });
  } catch (error) {
    console.error(`${info.label} key test failed.`, error);
    return Response.json(
      {
        ok: false,
        error: isChatProviderError(error)
          ? error.message
          : `Could not reach ${info.label}. Check the key and try again.`,
      },
      { status: 502 },
    );
  }
}
