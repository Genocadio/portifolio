import { getPortfolioData } from "@/app/data";
import {
  generateChatAnswer,
  getProviderInfo,
  getProviderKey,
  getPublicChatConfig,
  isChatProviderError,
} from "@/lib/ai-chat";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("query" in body) ||
    typeof body.query !== "string" ||
    !body.query.trim()
  ) {
    return Response.json({ error: "Enter a message before sending." }, { status: 400 });
  }

  const query = body.query.trim();
  if (query.length > 2000) {
    return Response.json(
      { error: "Messages must be 2,000 characters or fewer." },
      { status: 400 },
    );
  }

  let portfolio;
  try {
    portfolio = await getPortfolioData();
  } catch (error) {
    console.error("Could not load portfolio context for chat.", error);
    return Response.json(
      { error: "Portfolio information is currently unavailable to chat." },
      { status: 503 },
    );
  }

  const chat = getPublicChatConfig(portfolio);
  if (!chat.enabled) {
    return Response.json({ error: "AI chat is turned off." }, { status: 403 });
  }
  const provider = getProviderInfo(chat.provider);
  const apiKey = getProviderKey(chat.provider);
  if (!apiKey) {
    return Response.json(
      {
        error: `AI chat is not configured. Add ${provider.keyName} on the server.`,
      },
      { status: 503 },
    );
  }

  const context = [
    `Name: ${portfolio.profile.name}`,
    `Title: ${portfolio.profile.title}`,
    `Location: ${portfolio.profile.location}`,
    `About: ${portfolio.profile.description}\n${portfolio.profile.about}`,
    `Skills: ${portfolio.skills.categories
      .map((category) => `${category.title}: ${category.skills.map((skill) => skill.name).join(", ")}`)
      .join("; ")}`,
    `Services: ${portfolio.services.map((service) => service.title).join(", ")}`,
    `Experience: ${portfolio.experience.work
      .map((work) => `${work.role} at ${work.company} (${work.period})`)
      .join("; ")}`,
    `Education: ${portfolio.experience.education
      .map((item) => `${item.degree} at ${item.institution} (${item.period})`)
      .join("; ")}`,
    `Projects: ${[...portfolio.projects.featured, ...portfolio.projects.additional]
      .map((project) => `${project.title}: ${project.description}`)
      .join("; ")}`,
    `Contact: ${portfolio.profile.contact.email}`,
  ].join("\n");

  const systemPrompt = `You are the AI assistant on ${portfolio.profile.name}'s portfolio website. Answer questions about this portfolio using only the supplied information. If the answer is not present, say so and suggest contacting ${portfolio.profile.name} directly. Keep replies short and friendly.\n\nPortfolio:\n${context}`;

  try {
    const answer = await generateChatAnswer(chat.provider, apiKey, systemPrompt, query, 250);
    if (!answer) {
      return Response.json(
        { error: "The chat service returned an empty answer." },
        { status: 502 },
      );
    }
    return Response.json({ response: answer });
  } catch (error) {
    console.error(`${provider.label} chat request failed.`, error);
    return Response.json(
      {
        error: isChatProviderError(error)
          ? error.message
          : "The chat service could not generate a response. Try again later.",
      },
      { status: 502 },
    );
  }
}
