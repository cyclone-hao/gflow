/**
 * Unit tests for knowledgeService.
 * All infrastructure (TypeORM, telemetry, RAGProcessor, etc.) is mocked.
 */
import { KnowledgeBase } from '../../database/entities/KnowledgeBase'
import { Document } from '../../database/entities/Document'
import { DocumentChunk } from '../../database/entities/DocumentChunk'

// ─── Shared repo mock ─────────────────────────────────────────────────────────

const mockKnowledgeBaseRepo = {
    findOneBy: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    merge: jest.fn(),
    createQueryBuilder: jest.fn()
}

const mockDocumentRepo = {
    findOneBy: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn()
}

const mockDocumentChunkRepo = {
    find: jest.fn(),
    delete: jest.fn(),
    save: jest.fn()
}

const mockQueryBuilder = {
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn()
}

const mockAppServer = {
    AppDataSource: {
        getRepository: jest.fn((entity: any) => {
            if (entity === KnowledgeBase || entity?.name === 'KnowledgeBase') return mockKnowledgeBaseRepo
            if (entity === Document || entity?.name === 'Document') return mockDocumentRepo
            if (entity === DocumentChunk || entity?.name === 'DocumentChunk') return mockDocumentChunkRepo
            return mockKnowledgeBaseRepo
        })
    },
    telemetry: {
        sendTelemetry: jest.fn().mockResolvedValue(undefined)
    }
}

// ─── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('../../utils/getRunningExpressApp', () => ({
    getRunningExpressApp: jest.fn().mockReturnValue(mockAppServer)
}))
jest.mock('../../database/entities/KnowledgeBase', () => ({
    KnowledgeBase: class KnowledgeBase {
        id: string
        name: string
        description: string
        embeddingModel: string
        chunkSize: number
        chunkOverlap: number
        documents: Document[]
        createdDate: Date
        updatedDate: Date
        workspaceId: string
    }
}))
jest.mock('../../database/entities/Document', () => ({
    Document: class Document {
        id: string
        knowledgeBaseId: string
        filename: string
        content: string
        metadata: string
        workspaceId: string
        createdDate: Date
        updatedDate: Date
    }
}))
jest.mock('../../database/entities/DocumentChunk', () => ({
    DocumentChunk: class DocumentChunk {
        id: string
        documentId: string
        chunkIndex: number
        content: string
        embedding: string
        metadata: string
        createdDate: Date
        updatedDate: Date
    }
}))
jest.mock('../../utils/ragProcessor', () => ({
    RAGProcessor: jest.fn().mockImplementation(() => ({
        chunkText: jest.fn().mockReturnValue(['chunk1', 'chunk2']),
        embedChunks: jest.fn().mockResolvedValue([[0.1, 0.2, 0.3], [0.4, 0.5, 0.6]]),
        embedQuery: jest.fn().mockResolvedValue([0.1, 0.2, 0.3]),
        embeddingToString: jest.fn().mockReturnValue('[0.1, 0.2, 0.3]'),
        parseEmbedding: jest.fn().mockReturnValue([0.1, 0.2, 0.3]),
        cosineSimilarity: jest.fn().mockReturnValue(0.95)
    }))
}))
jest.mock('../../errors/internalFlowiseError', () => ({
    InternalFlowiseError: class InternalFlowiseError extends Error {
        constructor(public statusCode: number, message: string) {
            super(message)
            this.name = 'InternalFlowiseError'
        }
    }
}))
jest.mock('../../errors/utils', () => ({ getErrorMessage: (e: unknown) => String(e) }))
jest.mock('../../utils', () => ({
    getAppVersion: jest.fn().mockResolvedValue('1.0.0')
}))
jest.mock('../../utils/logger', () => ({
    __esModule: true,
    default: { debug: jest.fn(), error: jest.fn(), info: jest.fn(), warn: jest.fn() }
}))
jest.mock('http-status-codes', () => ({
    StatusCodes: { OK: 200, BAD_REQUEST: 400, NOT_FOUND: 404, FORBIDDEN: 403, INTERNAL_SERVER_ERROR: 500 }
}))

// ─── Imports (after mocks) ────────────────────────────────────────────────────

import knowledgeService from './index'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeKnowledgeBase = (overrides: Record<string, unknown> = {}): Partial<KnowledgeBase> => ({
    id: 'kb-1',
    name: 'Test Knowledge Base',
    description: 'Test description',
    embeddingModel: 'text-embedding-3-small',
    chunkSize: 500,
    chunkOverlap: 50,
    workspaceId: 'ws-1',
    createdDate: new Date(),
    updatedDate: new Date(),
    ...overrides
})

const makeDocument = (overrides: Record<string, unknown> = {}): Partial<Document> => ({
    id: 'doc-1',
    knowledgeBaseId: 'kb-1',
    filename: 'test.txt',
    content: 'Test content',
    workspaceId: 'ws-1',
    createdDate: new Date(),
    updatedDate: new Date(),
    ...overrides
})

const makeDocumentChunk = (overrides: Record<string, unknown> = {}): Partial<DocumentChunk> => ({
    id: 'chunk-1',
    documentId: 'doc-1',
    chunkIndex: 0,
    content: 'Test chunk',
    embedding: '[0.1, 0.2, 0.3]',
    ...overrides
})

const ORG_ID = 'org-1'
const WORKSPACE_ID = 'ws-1'

beforeEach(() => {
    jest.clearAllMocks()
    mockAppServer.AppDataSource.getRepository.mockImplementation((entity: any) => {
        if (entity === KnowledgeBase || entity?.name === 'KnowledgeBase') return mockKnowledgeBaseRepo
        if (entity === Document || entity?.name === 'Document') return mockDocumentRepo
        if (entity === DocumentChunk || entity?.name === 'DocumentChunk') return mockDocumentChunkRepo
        return mockKnowledgeBaseRepo
    })
    mockKnowledgeBaseRepo.create.mockImplementation((x: unknown) => x)
    mockKnowledgeBaseRepo.save.mockResolvedValue(makeKnowledgeBase())
    mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(makeKnowledgeBase())
    mockKnowledgeBaseRepo.delete.mockResolvedValue({ affected: 1 })
    mockKnowledgeBaseRepo.merge.mockImplementation((_existing: any, updates: any) => ({ ...makeKnowledgeBase(), ...updates }))
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[makeKnowledgeBase()], 1])
    mockKnowledgeBaseRepo.createQueryBuilder.mockReturnValue(mockQueryBuilder)
    mockDocumentRepo.find.mockResolvedValue([makeDocument()])
    mockDocumentRepo.findOneBy.mockResolvedValue(makeDocument())
    mockDocumentRepo.create.mockImplementation((x: unknown) => x)
    mockDocumentRepo.save.mockResolvedValue(makeDocument())
    mockDocumentRepo.delete.mockResolvedValue({ affected: 1 })
    mockDocumentChunkRepo.find.mockResolvedValue([makeDocumentChunk()])
    mockDocumentChunkRepo.delete.mockResolvedValue({ affected: 1 })
    mockDocumentChunkRepo.save.mockResolvedValue(makeDocumentChunk())
})

// ─── createKnowledgeBase ─────────────────────────────────────────────────────

describe('createKnowledgeBase', () => {
    it('creates and returns the knowledge base', async () => {
        const newKB = makeKnowledgeBase()
        const saved = makeKnowledgeBase()
        mockKnowledgeBaseRepo.save.mockResolvedValue(saved)

        const result = await knowledgeService.createKnowledgeBase(newKB, ORG_ID)

        expect(mockKnowledgeBaseRepo.create).toHaveBeenCalled()
        expect(mockKnowledgeBaseRepo.save).toHaveBeenCalled()
        expect(result).toEqual(saved)
    })

    it('sends telemetry after creating knowledge base', async () => {
        const newKB = makeKnowledgeBase()
        mockKnowledgeBaseRepo.save.mockResolvedValue(makeKnowledgeBase())

        await knowledgeService.createKnowledgeBase(newKB, ORG_ID)

        expect(mockAppServer.telemetry.sendTelemetry).toHaveBeenCalledWith(
            'knowledge_base_created',
            expect.objectContaining({
                version: '1.0.0',
                knowledgeBaseId: 'kb-1',
                knowledgeBaseName: 'Test Knowledge Base'
            }),
            ORG_ID
        )
    })

    it('throws INTERNAL_SERVER_ERROR on save failure', async () => {
        const newKB = makeKnowledgeBase()
        mockKnowledgeBaseRepo.save.mockRejectedValue(new Error('Database error'))

        await expect(knowledgeService.createKnowledgeBase(newKB, ORG_ID)).rejects.toMatchObject({
            statusCode: 500
        })
    })
})

// ─── getAllKnowledgeBases ────────────────────────────────────────────────────

describe('getAllKnowledgeBases', () => {
    it('returns all knowledge bases for a workspace', async () => {
        const kbs = [makeKnowledgeBase({ id: 'kb-1' }), makeKnowledgeBase({ id: 'kb-2', name: 'KB 2' })]
        mockQueryBuilder.getManyAndCount.mockResolvedValue([kbs, 2])

        const result = await knowledgeService.getAllKnowledgeBases(WORKSPACE_ID)

        expect(mockKnowledgeBaseRepo.createQueryBuilder).toHaveBeenCalledWith('kb')
        expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('kb.updatedDate', 'DESC')
        expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('kb.workspaceId = :workspaceId', { workspaceId: WORKSPACE_ID })
        expect(result).toEqual(kbs)
    })

    it('returns paginated knowledge bases when page and limit are provided', async () => {
        const kbs = [makeKnowledgeBase()]
        mockQueryBuilder.getManyAndCount.mockResolvedValue([kbs, 10])

        const result = await knowledgeService.getAllKnowledgeBases(WORKSPACE_ID, 1, 5)

        expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0)
        expect(mockQueryBuilder.take).toHaveBeenCalledWith(5)
        expect(result).toEqual({ data: kbs, total: 10 })
    })

    it('returns empty array when no knowledge bases exist', async () => {
        mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0])

        const result = await knowledgeService.getAllKnowledgeBases(WORKSPACE_ID)

        expect(result).toEqual([])
    })

    it('returns all knowledge bases without workspace filter when workspaceId is undefined', async () => {
        const kbs = [makeKnowledgeBase()]
        mockQueryBuilder.getManyAndCount.mockResolvedValue([kbs, 1])

        const result = await knowledgeService.getAllKnowledgeBases()

        expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled()
        expect(result).toEqual(kbs)
    })
})

// ─── getKnowledgeBaseById ────────────────────────────────────────────────────

describe('getKnowledgeBaseById', () => {
    it('returns the knowledge base when found', async () => {
        const kb = makeKnowledgeBase()
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(kb)

        const result = await knowledgeService.getKnowledgeBaseById('kb-1', WORKSPACE_ID)

        expect(mockKnowledgeBaseRepo.findOneBy).toHaveBeenCalledWith({
            id: 'kb-1',
            workspaceId: WORKSPACE_ID
        })
        expect(result).toEqual(kb)
    })

    it('throws NOT_FOUND when knowledge base does not exist', async () => {
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(null)

        await expect(knowledgeService.getKnowledgeBaseById('non-existent', WORKSPACE_ID)).rejects.toMatchObject({
            statusCode: 404
        })
    })
})

// ─── updateKnowledgeBase ────────────────────────────────────────────────────

describe('updateKnowledgeBase', () => {
    it('updates and returns the knowledge base', async () => {
        const existingKB = makeKnowledgeBase()
        const updates = { name: 'Updated KB', description: 'New description' }
        const mergedKB = { ...existingKB, ...updates }
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(existingKB)
        mockKnowledgeBaseRepo.merge.mockReturnValue(mergedKB)
        mockKnowledgeBaseRepo.save.mockResolvedValue(mergedKB)

        const result = await knowledgeService.updateKnowledgeBase('kb-1', updates, WORKSPACE_ID)

        expect(mockKnowledgeBaseRepo.findOneBy).toHaveBeenCalledWith({
            id: 'kb-1',
            workspaceId: WORKSPACE_ID
        })
        expect(mockKnowledgeBaseRepo.merge).toHaveBeenCalled()
        expect(mockKnowledgeBaseRepo.save).toHaveBeenCalled()
        expect(result).toEqual(mergedKB)
    })

    it('throws NOT_FOUND when knowledge base does not exist', async () => {
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(null)

        await expect(knowledgeService.updateKnowledgeBase('non-existent', { name: 'Updated' }, WORKSPACE_ID)).rejects.toMatchObject({
            statusCode: 404
        })
    })

    it('preserves workspaceId even if client attempts to override', async () => {
        const existingKB = makeKnowledgeBase()
        const maliciousUpdate = { workspaceId: 'malicious-workspace' }
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(existingKB)
        mockKnowledgeBaseRepo.save.mockImplementation((kb: any) => {
            expect(kb.workspaceId).toBe(WORKSPACE_ID)
            return Promise.resolve(kb)
        })

        await knowledgeService.updateKnowledgeBase('kb-1', maliciousUpdate, WORKSPACE_ID)

        expect(mockKnowledgeBaseRepo.save).toHaveBeenCalled()
    })
})

// ─── deleteKnowledgeBase ────────────────────────────────────────────────────

describe('deleteKnowledgeBase', () => {
    it('deletes the knowledge base and its associated documents and chunks', async () => {
        const doc1 = makeDocument({ id: 'doc-1' })
        const doc2 = makeDocument({ id: 'doc-2' })
        mockDocumentRepo.find.mockResolvedValue([doc1, doc2])
        mockKnowledgeBaseRepo.delete.mockResolvedValue({ affected: 1 })

        const result = await knowledgeService.deleteKnowledgeBase('kb-1', WORKSPACE_ID)

        // Should delete document chunks first
        expect(mockDocumentChunkRepo.delete).toHaveBeenCalledTimes(2)
        // Then delete documents
        expect(mockDocumentRepo.delete).toHaveBeenCalledWith({ knowledgeBaseId: 'kb-1' })
        // Finally delete the knowledge base
        expect(mockKnowledgeBaseRepo.delete).toHaveBeenCalledWith({
            id: 'kb-1',
            workspaceId: WORKSPACE_ID
        })
        expect(result).toEqual({ affected: 1 })
    })

    it('handles empty documents gracefully', async () => {
        mockDocumentRepo.find.mockResolvedValue([])
        mockKnowledgeBaseRepo.delete.mockResolvedValue({ affected: 1 })

        const result = await knowledgeService.deleteKnowledgeBase('kb-1', WORKSPACE_ID)

        expect(mockDocumentChunkRepo.delete).not.toHaveBeenCalled()
        expect(result).toEqual({ affected: 1 })
    })
})

// ─── getDocumentsByKnowledgeBase ────────────────────────────────────────────

describe('getDocumentsByKnowledgeBase', () => {
    it('returns documents for a valid knowledge base', async () => {
        const kb = makeKnowledgeBase()
        const docs = [makeDocument(), makeDocument({ id: 'doc-2' })]
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(kb)
        mockDocumentRepo.find.mockResolvedValue(docs)

        const result = await knowledgeService.getDocumentsByKnowledgeBase('kb-1', WORKSPACE_ID)

        expect(mockKnowledgeBaseRepo.findOneBy).toHaveBeenCalledWith({
            id: 'kb-1',
            workspaceId: WORKSPACE_ID
        })
        expect(result).toEqual(docs)
    })

    it('throws NOT_FOUND when knowledge base does not exist', async () => {
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(null)

        await expect(knowledgeService.getDocumentsByKnowledgeBase('non-existent', WORKSPACE_ID)).rejects.toMatchObject({
            statusCode: 404
        })
    })
})

// ─── deleteDocument ──────────────────────────────────────────────────────────

describe('deleteDocument', () => {
    it('deletes the document and its chunks', async () => {
        const doc = makeDocument()
        const kb = makeKnowledgeBase()
        mockDocumentRepo.findOneBy.mockResolvedValue(doc)
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(kb)
        mockDocumentRepo.delete.mockResolvedValue({ affected: 1 })

        const result = await knowledgeService.deleteDocument('doc-1', WORKSPACE_ID)

        expect(mockDocumentChunkRepo.delete).toHaveBeenCalledWith({ documentId: 'doc-1' })
        expect(mockDocumentRepo.delete).toHaveBeenCalledWith({ id: 'doc-1' })
        expect(result).toEqual({ affected: 1 })
    })

    it('throws NOT_FOUND when document does not exist', async () => {
        mockDocumentRepo.findOneBy.mockResolvedValue(null)

        await expect(knowledgeService.deleteDocument('non-existent', WORKSPACE_ID)).rejects.toMatchObject({
            statusCode: 404
        })
    })

    it('throws FORBIDDEN when document does not belong to workspace', async () => {
        const doc = makeDocument()
        const kb = makeKnowledgeBase({ workspaceId: 'different-workspace' })
        mockDocumentRepo.findOneBy.mockResolvedValue(doc)
        mockKnowledgeBaseRepo.findOneBy.mockResolvedValue(kb)

        await expect(knowledgeService.deleteDocument('doc-1', WORKSPACE_ID)).rejects.toMatchObject({
            statusCode: 403
        })
    })
})