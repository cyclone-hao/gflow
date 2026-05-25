/* eslint-disable */
import { NextFunction, Request, Response } from 'express'
import { StatusCodes } from 'http-status-codes'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import tokenLogsService from '../../services/tokenLogs'
import { getPageAndLimitParams } from '../../utils/pagination'

/**
 * 获取 token 日志列表
 * GET /api/token-logs
 */
const listTokenLogs = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Error: tokenLogsController.listTokenLogs - workspace not found!`)
        }

        const { page, limit } = getPageAndLimitParams(req)

        // 构建过滤条件
        const filters: {
            agentId?: string
            chatflowId?: string
            provider?: string
            startDate?: Date
            endDate?: Date
        } = {}

        if (req.query.agentId) {
            filters.agentId = req.query.agentId as string
        }
        if (req.query.chatflowId) {
            filters.chatflowId = req.query.chatflowId as string
        }
        if (req.query.provider) {
            filters.provider = req.query.provider as string
        }
        if (req.query.startDate) {
            filters.startDate = new Date(req.query.startDate as string)
        }
        if (req.query.endDate) {
            filters.endDate = new Date(req.query.endDate as string)
        }

        const apiResponse = await tokenLogsService.list(workspaceId, filters, page, limit)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

/**
 * 获取 token 使用统计数据
 * GET /api/token-logs/stats
 */
const getTokenLogStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Error: tokenLogsController.getTokenLogStats - workspace not found!`)
        }

        // 构建过滤条件
        const filters: {
            agentId?: string
            chatflowId?: string
            provider?: string
            startDate?: Date
            endDate?: Date
        } = {}

        if (req.query.agentId) {
            filters.agentId = req.query.agentId as string
        }
        if (req.query.chatflowId) {
            filters.chatflowId = req.query.chatflowId as string
        }
        if (req.query.provider) {
            filters.provider = req.query.provider as string
        }
        if (req.query.startDate) {
            filters.startDate = new Date(req.query.startDate as string)
        }
        if (req.query.endDate) {
            filters.endDate = new Date(req.query.endDate as string)
        }

        const apiResponse = await tokenLogsService.getStats(workspaceId, filters)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

export default {
    listTokenLogs,
    getTokenLogStats
}
