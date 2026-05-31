import { env, pipeline } from "https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2";

env.allowLocalModels = false;

let summarizerPromise;

const getSummarizer = () => {
    if (!summarizerPromise) {
        summarizerPromise = pipeline("summarization", "Xenova/distilbart-cnn-6-6", {
            progress_callback: (progress) => {
                if (progress.status === "progress") {
                    self.postMessage({
                        type: "status",
                        message: `Loading model ${Math.round(progress.progress)}%`,
                        state: "busy",
                    });
                }
            },
        });
    }

    return summarizerPromise;
};

self.addEventListener("message", async (event) => {
    const { id, text } = event.data;

    if (!text?.trim()) {
        self.postMessage({ id, type: "error", message: "Please enter text to summarize." });
        return;
    }

    try {
        self.postMessage({ id, type: "status", message: "Preparing model...", state: "busy" });
        const summarizer = await getSummarizer();

        self.postMessage({ id, type: "status", message: "Summarizing...", state: "busy" });
        const result = await summarizer(text, {
            max_new_tokens: 120,
            min_length: 24,
        });

        self.postMessage({
            id,
            type: "result",
            summary: result[0]?.summary_text || "No summary returned.",
        });
    } catch (error) {
        self.postMessage({
            id,
            type: "error",
            message: error instanceof Error ? error.message : "Could not summarize this text.",
        });
    }
});
