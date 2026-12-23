import { parseProcess, processSchema, sample } from "../../../lib/schema";

const SYSTEM = `Turn the user's description into a business process. Reply with JSON only:
{"title":string,"nodes":[{"id":string,"type":"start"|"task"|"gateway"|"end","label":string,"assignee"?:string}],
"edges":[{"from":string,"to":string,"label"?:string}],
"forms":[{"taskId":string,"fields":[{"name":string,"label":string,"type":"text"|"number"|"date"|"select"|"checkbox","required":boolean,"options"?:string[]}]}]}
Use one start node, short labels, a form for every task, and options for every select.`;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const description =
    typeof body?.description === "string" ? body.description.trim() : "";
  if (!description || description.length > 2000) {
    return Response.json(
      { error: "Enter a description of up to 2000 characters." },
      { status: 400 },
    );
  }

  // Present when the user is changing a diagram that is already open.
  const current = processSchema.safeParse(body?.current).data;

  const { OPENROUTER_API_KEY: key, OPENROUTER_MODEL: model } = process.env;

  // Two attempts: the first call plus one retry.
  for (let attempt = 0; key && model && attempt < 2; attempt++) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: SYSTEM },
            {
              role: "user",
              content: current
                ? `Current process:\n${JSON.stringify(current)}\n\nApply this change and return the whole process:\n${description}`
                : description,
            },
          ],
        }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok)
        throw new Error(`OpenRouter ${res.status}: ${await res.text()}`);
      const data = await res.json();
      return Response.json({
        process: parseProcess(data.choices[0].message.content),
        sample: false,
      });
    } catch (err) {
      console.error(err);
    }
  }
  // Never replace the user's diagram with the sample.
  if (current)
    return Response.json(
      {
        error: "Could not apply that change. Check the API key and try again.",
      },
      { status: 502 },
    );
  return Response.json({ process: sample, sample: true });
}
