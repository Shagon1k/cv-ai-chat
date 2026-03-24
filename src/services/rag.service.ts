import { Document } from "@langchain/core/documents";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatOpenAI } from "@langchain/openai";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";

type QueryInput = {
    query: string;
};

/**
 * Service for executing RAG (Retrieval-Augmented Generation) queries
 */
export class RagService {
    private ragChain: RunnableSequence;

    constructor(vectorStore: MemoryVectorStore) {
        const retriever = vectorStore.asRetriever({ k: 5 });

        const retrievalChain = RunnableSequence.from([
            (input: QueryInput) => input.query,
            retriever,
            this.formatDocsAsContext,
        ]);

        const prompt = ChatPromptTemplate.fromTemplate(
            `You are an experienced knowledge keeper of Software Developer experience.

            <context>
            {context}
            </context>

            Answer the following question using only the context above:
            {query}`
        );

        const model = new ChatOpenAI({
            apiKey: process.env.OPENAI_API_KEY,
            modelName: "gpt-3.5-turbo-1106",

        });

        // Build complete RAG chain
        this.ragChain = RunnableSequence.from([
            {
                context: retrievalChain,
                query: (input: QueryInput) => input.query,
            },
            prompt,
            model,
            new StringOutputParser(),
        ]);
    }

    async query(question: string): Promise<string> {
        return this.ragChain.invoke({ query: question });
    }

    private formatDocsAsContext(documents: Document[]): string {
        return documents.map((doc) => `<doc>\n${doc.pageContent}\n</doc>`).join("\n");
    }
}
