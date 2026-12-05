import { pathToFileURL } from "node:url";

const sampleLetter = "I helped decorate the tree this year. I really want a purple scooter and a LEGO flower set.";
const string = { type: "string" };
const responseSchema = {
    type: "object",
    properties: {
        reply: string,
        gifts: {
            type: "array",
            items: {
                type: "object",
                properties: { name: string, color: string, brand: string, details: string },
                required: ["name", "color", "brand", "details"]
            }
        }
    },
    required: ["reply", "gifts"]
};

export function formatWishlist(result) {
    if (typeof result?.reply !== "string" || !result.reply.trim() || !Array.isArray(result.gifts)) {
        throw new Error("Gemini returned an invalid wishlist response.");
    }

    const gifts = result.gifts.map((gift) => {
        const fields = [gift?.name, gift?.color, gift?.brand, gift?.details];
        if (fields.some((field) => typeof field !== "string") || !gift.name.trim()) {
            throw new Error("Gemini returned an invalid gift.");
        }

        const [name, color, brand, details] = fields.map((field) => field.trim());
        const query = [color, brand, name, details].filter(Boolean).join(" ");
        const amazon = new URL("https://www.amazon.com/s");
        amazon.searchParams.set("k", query);
        const target = new URL("https://www.target.com/s");
        target.searchParams.set("searchTerm", query);

        return {
            name, color, brand, details,
            purchased: false,
            lowestPrice: null,
            storeLinks: { amazon: amazon.href, target: target.href }
        };
    });

    return { reply: result.reply.trim(), gifts };
}

async function runGeminiDemo() {
    const { GEMINI_API_KEY: key, GEMINI_MODEL: model } = process.env;
    if (!key || !model || !/^[a-z0-9.-]+$/i.test(model)) {
        throw new Error("Set GEMINI_API_KEY and GEMINI_MODEL before running the live demo.");
    }

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            signal: AbortSignal.timeout(30000),
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{
                        text: "Extract only explicitly requested gifts from the fictional sample letter. " +
                            "Return one object per gift and preserve stated product details. Use empty strings " +
                            "for unknown fields. Do not infer brands or include personal details in the gift fields. " +
                            "Write a short, warm reply from Santa that acknowledges one detail without promising gifts."
                    }]
                },
                contents: [{ parts: [{ text: sampleLetter }] }],
                generationConfig: {
                    responseMimeType: "application/json",
                    responseJsonSchema: responseSchema
                }
            })
        }
    );

    if (!response.ok) {
        throw new Error(`Gemini request failed (HTTP ${response.status}). Check the model, key, and quota.`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    if (candidate?.finishReason !== "STOP") {
        throw new Error("Gemini did not return a complete response.");
    }

    const output = candidate.content?.parts?.filter((part) => !part.thought)
        .map((part) => part.text ?? "").join("");
    return formatWishlist(JSON.parse(output || "{}"));
}

const sampleOutput = {
    reply: "Ho ho ho! I loved hearing that you helped decorate the tree. Thank you for sharing your Christmas wishes!",
    gifts: [
        { name: "scooter", color: "purple", brand: "", details: "" },
        { name: "flower set", color: "", brand: "LEGO", details: "" }
    ]
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        const live = process.argv.includes("--live");
        const result = live ? await runGeminiDemo() : formatWishlist(sampleOutput);
        console.log(JSON.stringify({ source: live ? "gemini" : "sample", ...result }, null, 2));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
