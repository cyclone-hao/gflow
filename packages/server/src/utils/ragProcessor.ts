/* eslint-disable */
import { OpenAIEmbeddings } from '@langchain/openai'

/**
 * RAG Processor for document chunking and embedding generation
 */
export class RAGProcessor {
    private embeddings: OpenAIEmbeddings

    constructor(apiKey: string, modelName: string = 'text-embedding-3-small') {
        this.embeddings = new OpenAIEmbeddings({ apiKey, modelName })
    }

    /**
     * Split text into chunks with overlap
     */
    chunkText(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
        const chunks: string[] = []
        let start = 0
        while (start < text.length) {
            const end = Math.min(start + chunkSize, text.length)
            chunks.push(text.slice(start, end))
            start = end - overlap
            // Ensure we don't get stuck in an infinite loop for very small texts
            if (end === text.length) break
        }
        return chunks
    }

    /**
     * Generate embeddings for multiple text chunks
     */
    async embedChunks(chunks: string[]): Promise<number[][]> {
        return this.embeddings.embedDocuments(chunks)
    }

    /**
     * Generate embedding for a single query
     */
    async embedQuery(query: string): Promise<number[]> {
        return this.embeddings.embedQuery(query)
    }

    /**
     * Calculate cosine similarity between two vectors
     */
    cosineSimilarity(vec1: number[], vec2: number[]): number {
        if (vec1.length !== vec2.length) {
            throw new Error('Vectors must have the same length')
        }
        let dotProduct = 0
        let norm1 = 0
        let norm2 = 0
        for (let i = 0; i < vec1.length; i++) {
            dotProduct += vec1[i] * vec2[i]
            norm1 += vec1[i] * vec1[i]
            norm2 += vec2[i] * vec2[i]
        }
        return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2))
    }

    /**
     * Parse embedding string from database to number array
     */
    parseEmbedding(embeddingStr: string): number[] {
        try {
            return JSON.parse(embeddingStr)
        } catch {
            return []
        }
    }

    /**
     * Convert embedding number array to string for database storage
     */
    embeddingToString(embedding: number[]): string {
        return JSON.stringify(embedding)
    }
}
