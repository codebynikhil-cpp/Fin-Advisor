










export async function openRouterChatCompletion(opts) {
  const {
    apiKey,
    model,
    messages,
    responseFormat,
    temperature = 0.4,
    httpReferer,
    appTitle,
  } = opts;

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  if (httpReferer) headers["HTTP-Referer"] = httpReferer;
  if (appTitle) headers["X-Title"] = appTitle;

  const body = { model, messages, temperature };
  if (responseFormat) body.response_format = responseFormat;

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`OpenRouter error ${res.status}: ${text.slice(0, 500)}`);
    err.status = res.status;
    throw err;
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("OpenRouter returned invalid JSON");
  }

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenRouter returned empty content");
  }

  return content;
}
