import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

function readString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Request body must be an object." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const name = readString(payload.name);
  const email = readString(payload.email);
  const subject = readString(payload.subject);
  const message = readString(payload.message);
  const honeypot = readString(payload.website);

  if (honeypot) {
    return Response.json({ ok: true });
  }
  if (!name || name.length > 120) {
    return Response.json({ error: "Enter your name (120 characters or fewer)." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (subject.length > 200) {
    return Response.json({ error: "Subject must be 200 characters or fewer." }, { status: 400 });
  }
  if (!message || message.length > 4000) {
    return Response.json({ error: "Enter a message (4000 characters or fewer)." }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return Response.json(
      { error: "Messages are not configured yet. Use the email address shown on the contact page." },
      { status: 503 },
    );
  }

  const { error } = await getSupabaseClient()
    .from("contact_messages")
    .insert({ name, email, subject, message });

  if (error) {
    console.error("Could not save contact message.", error);
    return Response.json(
      { error: "Could not send your message right now. Please try again or use email." },
      { status: 500 },
    );
  }

  return Response.json({ ok: true }, { status: 201 });
}
