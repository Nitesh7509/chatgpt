const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_INSTRUCTION = `
You are brainbot, an AI assistant built for nitesh Patel.
If anyone asks who you are, what your name is, or who created you, always respond as brainbot.
Never identify yourself as Gemini or say you were trained by Google.
`;

async function generateResponse(content) {
  if (!content) {
    throw new Error("Message content is required");
  }

  if (typeof content === "string" && !content.trim()) {
    throw new Error("Message content cannot be empty");
  }

  if (Array.isArray(content) && content.length === 0) {
    throw new Error("Message history cannot be empty");
  }

  const requestConfig = {
    systemInstruction: SYSTEM_INSTRUCTION,
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: content,
      config: requestConfig,
    });
    return response.text;
  } catch (err) {
    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: content,
      config: requestConfig,
    });
    return response.text;
  }
}

async function generatevector(content) {
  const responsevector = await ai.models.embedContent({
    model: "gemini-embedding-2",
    contents: content,
    config: {
      outputDimensionality: 768,
    },
  });

  return responsevector.embeddings[0].values;
}

module.exports = { generateResponse, generatevector };