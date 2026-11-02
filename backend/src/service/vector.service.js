const { Pinecone } = require("@pinecone-database/pinecone");

const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const chatgptindex = pc.index("chat-gpt");

async function createmomery({ vector, metadata, messageid }) {
  await chatgptindex.upsert({
    records: [
      {
        id: String(messageid),
        values: vector,
        metadata: metadata || {},
      },
    ],
  });
}

async function querymomery({ vector, limit = 5, metadata }) {
  const data = await chatgptindex.query({
    vector,
    topK: limit,
    ...(metadata ? { filter: metadata } : {}),
    includeMetadata: true,
  });

  return data.matches;
}

module.exports = {
  createmomery,
  querymomery,
};