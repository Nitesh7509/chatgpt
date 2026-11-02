const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function generateResponse(content) {
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Message content is required");
  }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: content,
    });
    return response.text;
  } catch (err) {
    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: content,
    });
    return response.text;
  }
}
async function generatevector(content){
     const responsevector = await ai.models.embedContent({
         model: 'gemini-embedding-2',
        contents:content,
        config:{
          outputDimensionality:768
        }
    });

    return responsevector.embeddings[0].values
}

module.exports = { generateResponse , generatevector };
