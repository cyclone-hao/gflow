/* eslint-disable */
import { NextFunction, Request, Response } from 'express'
import { StatusCodes } from 'http-status-codes'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import knowledgeService from '../../services/knowledge'
import { getPageAndLimitParams } from '../../utils/pagination'

const createKnowledgeBase = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.createKnowledgeBase - body not provided!`
            )
        }
        const orgId = req.user?.activeOrganizationId
        if (!orgId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: knowledgeController.createKnowledgeBase - organization ${orgId} not found!`
            )
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: knowledgeController.createKnowledgeBase - workspace ${workspaceId} not found!`
            )
        }
        const body = req.body
        // Explicit allowlist - id/workspaceId/timestamps must not be overrideable by client
        const knowledgeBaseBody: Record<string, unknown> = {}
        if (body.name !== undefined) knowledgeBaseBody.name = body.name
        if (body.description !== undefined) knowledgeBaseBody.description = body.description
        if (body.embeddingModel !== undefined) knowledgeBaseBody.embeddingModel = body.embeddingModel
        if (body.chunkSize !== undefined) knowledgeBaseBody.chunkSize = body.chunkSize
        if (body.chunkOverlap !== undefined) knowledgeBaseBody.chunkOverlap = body.chunkOverlap
        knowledgeBaseBody.workspaceId = workspaceId

        const apiResponse = await knowledgeService.createKnowledgeBase(knowledgeBaseBody, orgId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const deleteKnowledgeBase = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.deleteKnowledgeBase - id not provided!`
            )
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: knowledgeController.deleteKnowledgeBase - workspace ${workspaceId} not found!`
            )
        }
        const apiResponse = await knowledgeService.deleteKnowledgeBase(req.params.id, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const getAllKnowledgeBases = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { page, limit } = getPageAndLimitParams(req)
        const apiResponse = await knowledgeService.getAllKnowledgeBases(req.user?.activeWorkspaceId, page, limit)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const getKnowledgeBaseById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.getKnowledgeBaseById - id not provided!`
            )
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: knowledgeController.getKnowledgeBaseById - workspace ${workspaceId} not found!`
            )
        }
        const apiResponse = await knowledgeService.getKnowledgeBaseById(req.params.id, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const updateKnowledgeBase = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.updateKnowledgeBase - id not provided!`
            )
        }
        if (!req.body) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.updateKnowledgeBase - body not provided!`
            )
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: knowledgeController.updateKnowledgeBase - workspace ${workspaceId} not found!`
            )
        }
        const body = req.body
        // Explicit allowlist - id/workspaceId/timestamps must not be overrideable by client
        const knowledgeBaseBody: Record<string, unknown> = {}
        if (body.name !== undefined) knowledgeBaseBody.name = body.name
        if (body.description !== undefined) knowledgeBaseBody.description = body.description
        if (body.embeddingModel !== undefined) knowledgeBaseBody.embeddingModel = body.embeddingModel
        if (body.chunkSize !== undefined) knowledgeBaseBody.chunkSize = body.chunkSize
        if (body.chunkOverlap !== undefined) knowledgeBaseBody.chunkOverlap = body.chunkOverlap
        const apiResponse = await knowledgeService.updateKnowledgeBase(req.params.id, knowledgeBaseBody, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const uploadDocument = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.uploadDocument - knowledgeBaseId not provided!`
            )
        }
        if (!req.file) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.uploadDocument - file not provided!`
            )
        }
        const orgId = req.user?.activeOrganizationId
        if (!orgId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Error: knowledgeController.uploadDocument - organization not found!`)
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Error: knowledgeController.uploadDocument - workspace not found!`)
        }

        // Get API key from request body or headers
        const apiKey = req.body.apiKey || (req.headers['x-openai-api-key'] as string)
        if (!apiKey) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.uploadDocument - OpenAI API key not provided!`
            )
        }

        const filename = req.file.originalname
        const content = req.file.buffer.toString('utf-8')
        const metadata = req.body.metadata ? JSON.parse(req.body.metadata) : undefined

        const apiResponse = await knowledgeService.addDocument(req.params.id, filename, content, apiKey, workspaceId, orgId, metadata)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const deleteDocument = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.deleteDocument - knowledgeBaseId not provided!`
            )
        }
        if (typeof req.params === 'undefined' || !req.params.documentId) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.deleteDocument - documentId not provided!`
            )
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Error: knowledgeController.deleteDocument - workspace not found!`)
        }
        const apiResponse = await knowledgeService.deleteDocument(req.params.documentId, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const getDocuments = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.getDocuments - knowledgeBaseId not provided!`
            )
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Error: knowledgeController.getDocuments - workspace not found!`)
        }
        const apiResponse = await knowledgeService.getDocumentsByKnowledgeBase(req.params.id, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const searchKnowledge = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.searchKnowledge - knowledgeBaseId not provided!`
            )
        }
        if (!req.body || !req.body.query) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.searchKnowledge - query not provided!`
            )
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Error: knowledgeController.searchKnowledge - workspace not found!`)
        }

        // Get API key from request body or headers
        const apiKey = req.body.apiKey || (req.headers['x-openai-api-key'] as string)
        if (!apiKey) {
            throw new InternalFlowiseError(
                StatusCodes.PRECONDITION_FAILED,
                `Error: knowledgeController.searchKnowledge - OpenAI API key not provided!`
            )
        }

        const query = req.body.query
        const topK = req.body.topK || 5

        const apiResponse = await knowledgeService.search(req.params.id, query, apiKey, topK, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

export default {
    createKnowledgeBase,
    deleteKnowledgeBase,
    getAllKnowledgeBases,
    getKnowledgeBaseById,
    updateKnowledgeBase,
    uploadDocument,
    deleteDocument,
    getDocuments,
    searchKnowledge
}
