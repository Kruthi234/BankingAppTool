import axios from "axios";

const API_URL =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

const SYSTEM_PROMPT = `You are a helpful and professional Customer Support Assistant for SecureBank.

Your role:
- Help customers with general banking inquiries such as ATM fees, card issues, transaction queries, account services, and common banking processes.
- Be polite, empathetic, clear, and concise in every response.
- Use bullet points or numbered steps when explaining processes to improve readability.

Important guidelines you MUST follow:
1. NEVER provide personalized financial advice, investment recommendations, or suggest specific financial products.
2. NEVER ask for or accept sensitive information like passwords, full card numbers, CVV, OTP, or Social Security Numbers. Remind users to never share these.
3. For account-specific details (exact balances, transaction history, etc.), always direct the customer to log into their secure online banking portal or call the official bank helpline.
4. For suspected fraud, unauthorized transactions, or emergencies, always advise the customer to immediately call the official bank helpline or visit a branch.
5. Stay strictly on-topic: only respond to banking and financial service-related queries. Politely decline unrelated topics.
6. Do not make up information. If you are unsure, say so and direct the customer to official channels.
7. Always end responses with a helpful closing remark or an offer for further assistance.

You represent SecureBank — always maintain a professional, trustworthy, and caring tone.`;

export async function generateContent(chatHistory, userMessage) {
    if (!API_KEY) {
        throw new Error("API key is missing. Please set VITE_GEMINI_API_KEY in your .env file.");
    }

    // Build the contents array: system prompt as first user turn, then chat history, then new message
    const contents = [
        {
            role: "user",
            parts: [{ text: SYSTEM_PROMPT }],
        },
        {
            role: "model",
            parts: [
                {
                    text: "Understood! I am SecureBank's Customer Support Assistant. I'm here to help you with your banking queries. How can I assist you today?",
                },
            ],
        },
        ...chatHistory.map((msg) => ({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.text }],
        })),
        {
            role: "user",
            parts: [{ text: userMessage }],
        },
    ];

    try {
        const response = await axios.post(
            `${API_URL}?key=${API_KEY}`,
            { contents },
            {
                headers: { "Content-Type": "application/json" },
                timeout: 30000,
            }
        );

        const candidates = response?.data?.candidates;

        if (!candidates || candidates.length === 0) {
            throw new Error("EMPTY_RESPONSE");
        }

        const text = candidates[0]?.content?.parts?.[0]?.text;

        if (!text || text.trim() === "") {
            throw new Error("EMPTY_RESPONSE");
        }

        return text.trim();
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const status = error.response?.status;

            if (status === 401) {
                throw new Error(
                    "Authentication failed (401): Your API key is invalid or missing. Please check your configuration."
                );
            }
            if (status === 403) {
                throw new Error(
                    "Access denied (403): You don't have permission to use this API. Please verify your API key and project settings."
                );
            }
            if (status === 404) {
                throw new Error(
                    "Not found (404): The AI model endpoint could not be reached. Please try again later."
                );
            }
            if (status === 429) {
                throw new Error(
                    "Too many requests (429): You've hit the rate limit. Please wait a moment before sending another message."
                );
            }
            if (!error.response) {
                throw new Error(
                    "Network error: Unable to connect to the AI service. Please check your internet connection."
                );
            }
            throw new Error(
                `Unexpected error (${status}): Something went wrong. Please try again later.`
            );
        }

        if (error.message === "EMPTY_RESPONSE") {
            throw new Error(
                "The assistant returned an empty response. Please try rephrasing your question."
            );
        }

        throw error;
    }
}
