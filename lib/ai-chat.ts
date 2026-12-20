import type { ChatProvider, PortfolioData } from "@/app/data";
import { isChatProvider } from "@/app/data";

export type ProviderInfo = {
  id: ChatProvider;
  label: string;
  keyName: string;
  model: string;
};

export const CHAT_PROVIDERS: ProviderInfo[] = [
  { id: "openai", label: "OpenAI", keyName: "OPENAI_API_KEY", model: "gpt-4.1-mini" },
  {
    id: "anthropic",
    label: "Claude (Anthropic)",
    keyName: "ANTHROPIC_API_KEY",
    model: "claude-3-5-haiku-latest",
  },
  {
    id: "gemini",
    label: "Gemini (Google)",
    keyName: "GEMINI_API_KEY",
    model: "gemini-2.0-flash",
  },
];

export function getProviderInfo(provider: ChatProvider) {
  return CHAT_PROVIDERS.find((item) => item.id === provider) ?? CHAT_PROVIDERS[0];
}

export function getProviderKey(provider: ChatProvider) {
  const info = getProviderInfo(provider);
  return process.env[info.keyName]?.trim() ?? "";
}

export function getProviderKeyStatus(): Record<ChatProvider, boolean> {
  return {
    openai: Boolean(getProviderKey("openai")),
    anthropic: Boolean(getProviderKey("anthropic")),
    gemini: Boolean(getProviderKey("gemini")),
  };
}

export function getChatSettings(portfolio: PortfolioData) {
  const provider: ChatProvider = isChatProvider(portfolio.chat?.provider)
    ? portfolio.chat.provider
    : "openai";
  return { enabled: Boolean(portfolio.chat?.enabled), provider };
}

export function getPublicChatConfig(portfolio: PortfolioData) {
  const { enabled, provider } = getChatSettings(portfolio);
  const providerConfigured = Boolean(getProviderKey(provider));
  return {
    enabled,
    provider,
    providerConfigured,
    available: enabled && providerConfigured,
  };
}

class ChatProviderError extends Error {}

async function readError(response: Response, label: string) {
  if (response.status === 401 || response.status === 403) {
    return new ChatProviderError(
      `The ${label} API key was rejected. Check the key on the server.`,
    );
  }
  if (response.status === 429) {
    return new ChatProviderError(`The ${label} service is rate limited. Try again later.`);
  }
  return new ChatProviderError(
    `The ${label} chat service returned an error (${response.status}).`,
  );
}

export async function generateChatAnswer(
  provider: ChatProvider,
  apiKey: string,
  systemPrompt: string,
  query: string,
  maxTokens = 300,
): Promise<string> {
  const info = getProviderInfo(provider);
  const signal = AbortSignal.timeout(30_000);

  if (provider === "openai") {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: info.model,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: query },
        ],
      }),
      signal,
    });
    if (!response.ok) throw await readError(response, info.label);
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content?.trim() ?? "";
  }

  if (provider === "anthropic") {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: info.model,
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [{ role: "user", content: query }],
      }),
      signal,
    });
    if (!response.ok) throw await readError(response, info.label);
    const data = (await response.json()) as {
      content?: { type?: string; text?: string }[];
    };
    return (data.content ?? [])
      .filter((part) => part.type === "text" && typeof part.text === "string")
      .map((part) => part.text)
      .join("\n")
      .trim();
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${info.model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: query }] }],
        generationConfig: { maxOutputTokens: maxTokens },
      }),
      signal,
    },
  );
  if (!response.ok) throw await readError(response, info.label);
  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return (data.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();
}

export function isChatProviderError(error: unknown): error is Error {
  return error instanceof ChatProviderError;
}
