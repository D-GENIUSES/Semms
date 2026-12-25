import type { LessonBlock } from "@semms/core";

export type SpokenPart = { page: number; text: string };

const greek = "alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|sigma|phi|omega";
/** Turns simple maths and marks into words, so the voice does not read out symbols. */
export function spokenText(raw: string): string {
  return raw
    .replace(/\\[()[\]]|\$\$|\$/g, " ")
    .replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, " $1 over $2 ")
    .replace(/\\sqrt\{([^{}]*)\}/g, " the square root of $1 ")
    .replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, " $1 ")
    .replace(/\\times|×/g, " times ").replace(/\\div|÷/g, " divided by ").replace(/\\cdot|·/g, " times ")
    .replace(/\\leq?\b|≤/g, " is at most ").replace(/\\geq?\b|≥/g, " is at least ").replace(/\\neq\b|≠/g, " is not equal to ")
    .replace(/\\(?:to|rightarrow|Rightarrow)\b|[→⇒]/g, " gives ").replace(/\\pm\b|±/g, " plus or minus ").replace(/\\infty\b|∞/g, " infinity ")
    .replace(new RegExp(`\\\\(${greek})\\b`, "gi"), " $1 ")
    .replace(/\^\{?\s*2\s*\}?(?!\d)|²/g, " squared ").replace(/\^\{?\s*3\s*\}?(?!\d)|³/g, " cubed ").replace(/\^\{([^{}]*)\}|\^(-?\w+)/g, " to the power $1$2 ")
    .replace(/_\{([^{}]*)\}|_(\w)\b/g, " $1$2 ")
    .replace(/(?<=[\w)}\s])=(?=[\s\w({\\-])/g, " equals ").replace(/(?<=[\w)}] )\+(?= ?[\w({\\])/g, " plus ")
    .replace(/\\[a-zA-Z]+|[{}\\*`#|]/g, " ")
    .replace(/\s+/g, " ").replace(/ ([.,;:?!])/g, "$1").trim();
}

/** Short pieces, because some phones stop a long reading after about 15 seconds. */
function pieces(text: string, limit = 220): string[] {
  const out: string[] = [];
  for (const sentence of text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+|$)/g) ?? []) {
    let rest = sentence.trim();
    while (rest.length > limit) {
      const cut = Math.max(rest.lastIndexOf(", ", limit), rest.lastIndexOf("; ", limit));
      const at = cut > 60 ? cut + 1 : rest.lastIndexOf(" ", limit) > 0 ? rest.lastIndexOf(" ", limit) : limit;
      out.push(rest.slice(0, at).trim());
      rest = rest.slice(at).trim();
    }
    const last = out.at(-1);
    // Joins "2." with "5 metres" and keeps very short sentences together.
    if (last && rest && last.length + rest.length < 90) out[out.length - 1] = `${last}${/\d\.$/.test(last) && /^\d/.test(rest) ? "" : " "}${rest}`;
    else if (rest) out.push(rest);
  }
  return out;
}

function blockTexts(block: LessonBlock): string[] {
  switch (block.type) {
    case "heading":
    case "paragraph": return [block.text];
    case "list": return block.items;
    case "callout": return [block.title ?? "", block.text];
    case "equation": return [block.reading ?? block.expression];
    case "worked_example": return [block.title, block.problem,
      ...block.steps.flatMap((step) => [step.explanation, step.reading ?? step.calculation]), `The answer is ${block.answer_reading ?? block.answer}.`];
    case "checkpoint": return ["A quick check.", block.question, "Think about it, then look at the answer on the page."];
    default: return [];
  }
}

/** The whole lesson as things to say, each with the page it belongs to. */
export function spokenLesson(title: string, steps: { blocks: LessonBlock[] }[]): SpokenPart[] {
  const parts: SpokenPart[] = [{ page: 0, text: spokenText(title) }];
  steps.forEach((step, page) => {
    for (const block of step.blocks) for (const text of blockTexts(block)) {
      const spoken = spokenText(text);
      if (/[\p{L}\p{N}]/u.test(spoken)) for (const piece of pieces(spoken)) parts.push({ page, text: piece });
    }
  });
  return parts;
}
