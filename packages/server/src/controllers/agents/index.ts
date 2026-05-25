import { NextFunction, Request, Response } from 'express'
import { StatusCodes } from 'http-status-codes'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import agentsService from '../../services/agents'
import { getPageAndLimitParams } from '../../utils/pagination'

const createAgent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, `Error: agentsController.createAgent - body not provided!`)
        }
        const orgId = req.user?.activeOrganizationId
        if (!orgId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Error: agentsController.createAgent - organization ${orgId} not found!`)
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: agentsController.createAgent - workspace ${workspaceId} not found!`
            )
        }
        const body = req.body
        // Explicit allowlist — id/workspaceId/timestamps must not be overrideable by client
        const agentBody: Record<string, unknown> = {}
        if (body.name !== undefined) agentBody.name = body.name
        if (body.description !== undefined) agentBody.description = body.description
        if (body.iconSrc !== undefined) agentBody.iconSrc = body.iconSrc
        if (body.chatflowId !== undefined) agentBody.chatflowId = body.chatflowId
        if (body.config !== undefined) agentBody.config = body.config
        agentBody.workspaceId = workspaceId

        const apiResponse = await agentsService.createAgent(agentBody, orgId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const deleteAgent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, `Error: agentsController.deleteAgent - id not provided!`)
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: agentsController.deleteAgent - workspace ${workspaceId} not found!`
            )
        }
        const apiResponse = await agentsService.deleteAgent(req.params.id, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const getAllAgents = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { page, limit } = getPageAndLimitParams(req)
        const apiResponse = await agentsService.getAllAgents(req.user?.activeWorkspaceId, page, limit)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const getAgentById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, `Error: agentsController.getAgentById - id not provided!`)
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: agentsController.getAgentById - workspace ${workspaceId} not found!`
            )
        }
        const apiResponse = await agentsService.getAgentById(req.params.id, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

const updateAgent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (typeof req.params === 'undefined' || !req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, `Error: agentsController.updateAgent - id not provided!`)
        }
        if (!req.body) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, `Error: agentsController.updateAgent - body not provided!`)
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(
                StatusCodes.NOT_FOUND,
                `Error: agentsController.updateAgent - workspace ${workspaceId} not found!`
            )
        }
        const body = req.body
        // Explicit allowlist — id/workspaceId/timestamps must not be overrideable by client
        const agentBody: Record<string, unknown> = {}
        if (body.name !== undefined) agentBody.name = body.name
        if (body.description !== undefined) agentBody.description = body.description
        if (body.iconSrc !== undefined) agentBody.iconSrc = body.iconSrc
        if (body.chatflowId !== undefined) agentBody.chatflowId = body.chatflowId
        if (body.config !== undefined) agentBody.config = body.config
        const apiResponse = await agentsService.updateAgent(req.params.id, agentBody, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

export default {
    createAgent,
    deleteAgent,
    getAllAgents,
    getAgentById,
    updateAgent
}
