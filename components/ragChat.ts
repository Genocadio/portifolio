export async function generateResponse(query: string) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });

  const result: unknown = await response.json();
  if (typeof result !== "object" || result === null) {
    throw new Error("The chat service returned an invalid response.");
  }

  const payload = result as { response?: unknown; error?: unknown };
  if (!response.ok) {
    throw new Error(
      typeof payload.error === "string" ? payload.error : "The chat service could not respond.",
    );
  }
  if (typeof payload.response !== "string") {
    throw new Error("The chat service returned an invalid response.");
  }

  return payload.response;
}
