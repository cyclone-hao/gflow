/* eslint-disable */
import { StatusCodes } from 'http-status-codes'
import { KnowledgeBase } from '../../database/entities/KnowledgeBase'
import { Document } from '../../database/entities/Document'
import { DocumentChunk } from '../../database/entities/DocumentChunk'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import { getErrorMessage } from '../../errors/utils'
import { getRunningExpressApp } from '../../utils/getRunningExpressApp'
import { RAGProcessor } from '../../utils/ragProcessor'
import { getAppVersion } from '../../utils'

const createKnowledgeBase = async (requestBody: any, orgId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const newKnowledgeBase = new KnowledgeBase()
        Object.assign(newKnowledgeBase, requestBody)
        const knowledgeBase = await appServer.AppDataSource.getRepository(KnowledgeBase).create(newKnowledgeBase)
        const dbResponse = await appServer.AppDataSource.getRepository(KnowledgeBase).save(knowledgeBase)
        await appServer.telemetry.sendTelemetry(
            'knowledge_base_created',
            {
                version: await getAppVersion(),
                knowledgeBaseId: dbResponse.id,
                knowledgeBaseName: dbResponse.name
            },
            orgId
        )
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: knowledgeService.createKnowledgeBase - ${getErrorMessage(error)}`
        )
    }
}

const deleteKnowledgeBase = async (knowledgeBaseId: string, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        // First delete all document chunks associated with documents in this knowledge base
        const documents = await appServer.AppDataSource.getRepository(Document).find({
            where: { knowledgeBaseId }
        })
        for (const doc of documents) {
            await appServer.AppDataSource.getRepository(DocumentChunk).delete({
                documentId: doc.id
            })
        }
        // Then delete all documents
        await appServer.AppDataSource.getRepository(Document).delete({
            knowledgeBaseId
        })
        // Finally delete the knowledge base
        const dbResponse = await appServer.AppDataSource.getRepository(KnowledgeBase).delete({
            id: knowledgeBaseId,
            workspaceId: workspaceId
        })
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: knowledgeService.deleteKnowledgeBase - ${getErrorMessage(error)}`
        )
    }
}

const getAllKnowledgeBases = async (workspaceId?: string, page: number = -1, limit: number = -1) => {
    try {
        const appServer = getRunningExpressApp()
        const queryBuilder = appServer.AppDataSource.getRepository(KnowledgeBase).createQueryBuilder('kb').orderBy('kb.updatedDate', 'DESC')

        if (page > 0 && limit > 0) {
            queryBuilder.skip((page - 1) * limit)
            queryBuilder.take(limit)
        }
        if (workspaceId) queryBuilder.andWhere('kb.workspaceId = :workspaceId', { workspaceId })
        const [data, total] = await queryBuilder.getManyAndCount()

        if (page > 0 && limit > 0) {
            return { data, total }
        } else {
            return data
        }
    } catch (error) {
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: knowledgeService.getAllKnowledgeBases - ${getErrorMessage(error)}`
        )
    }
}

const getKnowledgeBaseById = async (knowledgeBaseId: string, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const dbResponse = await appServer.AppDataSource.getRepository(KnowledgeBase).findOneBy({
            id: knowledgeBaseId,
            workspaceId: workspaceId
        })
        if (!dbResponse) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `KnowledgeBase ${knowledgeBaseId} not found`)
        }
        return dbResponse
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: knowledgeService.getKnowledgeBaseById - ${getErrorMessage(error)}`
        )
    }
}

const updateKnowledgeBase = async (knowledgeBaseId: string, knowledgeBaseBody: any, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const knowledgeBase = await appServer.AppDataSource.getRepository(KnowledgeBase).findOneBy({
            id: knowledgeBaseId,
            workspaceId: workspaceId
        })
        if (!knowledgeBase) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `KnowledgeBase ${knowledgeBaseId} not found`)
        }
        const updateKnowledgeBase = new KnowledgeBase()
        Object.assign(updateKnowledgeBase, knowledgeBaseBody)
        appServer.AppDataSource.getRepository(KnowledgeBase).merge(knowledgeBase, updateKnowledgeBase)
        knowledgeBase.workspaceId = workspaceId // defense-in-depth: never trust client-supplied workspaceId
        const dbResponse = await appServer.AppDataSource.getRepository(KnowledgeBase).save(knowledgeBase)
        return dbResponse
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: knowledgeService.updateKnowledgeBase - ${getErrorMessage(error)}`
        )
    }
}

const addDocument = async (
    knowledgeBaseId: string,
    filename: string,
    content: string,
    apiKey: string,
    workspaceId: string,
    orgId: string,
    metadata?: any
): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()

        // Get knowledge base to retrieve embedding settings
        const knowledgeBase = await appServer.AppDataSource.getRepository(KnowledgeBase).findOneBy({
            id: knowledgeBaseId,
            workspaceId: workspaceId
        })
        if (!knowledgeBase) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `KnowledgeBase ${knowledgeBaseId} not found`)
        }

        // Create RAG processor with knowledge base settings
        const embeddingModel = knowledgeBase.embeddingModel || 'text-embedding-3-small'
        const chunkSize = knowledgeBase.chunkSize || 500
        const chunkOverlap = knowledgeBase.chunkOverlap || 50
        const ragProcessor = new RAGProcessor(apiKey, embeddingModel)

        // Chunk the content
        const chunks = ragProcessor.chunkText(content, chunkSize, chunkOverlap)

        // Generate embeddings for chunks
        const embeddings = await ragProcessor.embedChunks(chunks)

        // Create document record
        const newDocument = new Document()
        newDocument.knowledgeBaseId = knowledgeBaseId
        newDocument.filename = filename
        newDocument.content = content
        newDocument.metadata = metadata ? JSON.stringify(metadata) : undefined
        newDocument.workspaceId = workspaceId
        const document = await appServer.AppDataSource.getRepository(Document).create(newDocument)
        const savedDocument = await appServer.AppDataSource.getRepository(Document).save(document)

        // Create chunk records with embeddings
        for (let i = 0; i < chunks.length; i++) {
            const newChunk = new DocumentChunk()
            newChunk.documentId = savedDocument.id
            newChunk.chunkIndex = i
            newChunk.content = chunks[i]
            newChunk.embedding = ragProcessor.embeddingToString(embeddings[i])
            await appServer.AppDataSource.getRepository(DocumentChunk).save(newChunk)
        }

        await appServer.telemetry.sendTelemetry(
            'document_added_to_knowledge_base',
            {
                version: await getAppVersion(),
                knowledgeBaseId,
                documentId: savedDocument.id,
                chunkCount: chunks.length
            },
            orgId
        )

        return savedDocument
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: knowledgeService.addDocument - ${getErrorMessage(error)}`)
    }
}

const deleteDocument = async (documentId: string, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()

        // Verify document belongs to workspace
        const document = await appServer.AppDataSource.getRepository(Document).findOneBy({
            id: documentId
        })
        if (!document) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Document ${documentId} not found`)
        }

        // Get the knowledge base to verify workspace
        const knowledgeBase = await appServer.AppDataSource.getRepository(KnowledgeBase).findOneBy({
            id: document.knowledgeBaseId
        })
        if (!knowledgeBase || knowledgeBase.workspaceId !== workspaceId) {
            throw new InternalFlowiseError(StatusCodes.FORBIDDEN, `Document ${documentId} does not belong to workspace`)
        }

        // Delete all chunks first
        await appServer.AppDataSource.getRepository(DocumentChunk).delete({
            documentId
        })

        // Delete the document
        const dbResponse = await appServer.AppDataSource.getRepository(Document).delete({
            id: documentId
        })
        return dbResponse
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: knowledgeService.deleteDocument - ${getErrorMessage(error)}`
        )
    }
}

const getDocumentsByKnowledgeBase = async (knowledgeBaseId: string, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()

        // Verify knowledge base belongs to workspace
        const knowledgeBase = await appServer.AppDataSource.getRepository(KnowledgeBase).findOneBy({
            id: knowledgeBaseId,
            workspaceId: workspaceId
        })
        if (!knowledgeBase) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `KnowledgeBase ${knowledgeBaseId} not found`)
        }

        const documents = await appServer.AppDataSource.getRepository(Document).find({
            where: { knowledgeBaseId },
            order: { createdDate: 'DESC' }
        })
        return documents
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(
            StatusCodes.INTERNAL_SERVER_ERROR,
            `Error: knowledgeService.getDocumentsByKnowledgeBase - ${getErrorMessage(error)}`
        )
    }
}

const search = async (knowledgeBaseId: string, query: string, apiKey: string, topK: number = 5, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()

        // Verify knowledge base belongs to workspace
        const knowledgeBase = await appServer.AppDataSource.getRepository(KnowledgeBase).findOneBy({
            id: knowledgeBaseId,
            workspaceId: workspaceId
        })
        if (!knowledgeBase) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `KnowledgeBase ${knowledgeBaseId} not found`)
        }

        // Create RAG processor
        const embeddingModel = knowledgeBase.embeddingModel || 'text-embedding-3-small'
        const ragProcessor = new RAGProcessor(apiKey, embeddingModel)

        // Generate query embedding
        const queryEmbedding = await ragProcessor.embedQuery(query)

        // Get all chunks for this knowledge base through documents
        const documents = await appServer.AppDataSource.getRepository(Document).find({
            where: { knowledgeBaseId }
        })
        const documentIds = documents.map((doc) => doc.id)

        const chunks = await appServer.AppDataSource.getRepository(DocumentChunk).find({
            where: documentIds.map((id) => ({ documentId: id }))
        })

        // Calculate similarity scores
        const results = chunks
            .map((chunk) => {
                if (!chunk.embedding) return null
                const chunkEmbedding = ragProcessor.parseEmbedding(chunk.embedding)
                const similarity = ragProcessor.cosineSimilarity(queryEmbedding, chunkEmbedding)
                return {
                    chunk,
                    similarity
                }
            })
            .filter((result) => result !== null)
            .sort((a, b) => b!.similarity - a!.similarity)
            .slice(0, topK)

        // Format results
        const searchResults = results.map((result) => ({
            documentId: result!.chunk.documentId,
            chunkId: result!.chunk.id,
            chunkIndex: result!.chunk.chunkIndex,
            content: result!.chunk.content,
            similarity: result!.similarity,
            metadata: result!.chunk.metadata ? JSON.parse(result!.chunk.metadata) : undefined
        }))

        return searchResults
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: knowledgeService.search - ${getErrorMessage(error)}`)
    }
}

export default {
    createKnowledgeBase,
    deleteKnowledgeBase,
    getAllKnowledgeBases,
    getKnowledgeBaseById,
    updateKnowledgeBase,
    addDocument,
    deleteDocument,
    getDocumentsByKnowledgeBase,
    search
}
