/* eslint-disable */
import { StatusCodes } from 'http-status-codes'
import { TokenLog } from '../../database/entities/TokenLog'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import { getErrorMessage } from '../../errors/utils'
import { getRunningExpressApp } from '../../utils/getRunningExpressApp'

/**
 * 记录 token 使用日志
 */
const log = async (data: {
    agentId?: string
    chatflowId?: string
    provider: string
    model: string
    inputTokens: number
    outputTokens: number
    totalTokens: number
    estimatedCost?: number
    metadata?: string
    workspaceId: string
}): Promise<TokenLog> => {
    try {
        const appServer = getRunningExpressApp()
        const newTokenLog = new TokenLog()
        Object.assign(newTokenLog, data)
        newTokenLog.estimatedCost = data.estimatedCost || 0
        const tokenLog = await appServer.AppDataSource.getRepository(TokenLog).create(newTokenLog)
        const dbResponse = await appServer.AppDataSource.getRepository(TokenLog).save(tokenLog)
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: tokenLogsService.log - ${getErrorMessage(error)}`)
    }
}

/**
 * 查询 token 日志列表（支持过滤）
 */
const list = async (
    workspaceId: string,
    filters?: {
        agentId?: string
        chatflowId?: string
        provider?: string
        startDate?: Date
        endDate?: Date
    },
    page: number = -1,
    limit: number = -1
): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const queryBuilder = appServer.AppDataSource.getRepository(TokenLog)
            .createQueryBuilder('tokenLog')
            .where('tokenLog.workspaceId = :workspaceId', { workspaceId })
            .orderBy('tokenLog.createdDate', 'DESC')

        // 应用过滤条件
        if (filters?.agentId) {
            queryBuilder.andWhere('tokenLog.agentId = :agentId', { agentId: filters.agentId })
        }
        if (filters?.chatflowId) {
            queryBuilder.andWhere('tokenLog.chatflowId = :chatflowId', { chatflowId: filters.chatflowId })
        }
        if (filters?.provider) {
            queryBuilder.andWhere('tokenLog.provider = :provider', { provider: filters.provider })
        }
        if (filters?.startDate) {
            queryBuilder.andWhere('tokenLog.createdDate >= :startDate', { startDate: filters.startDate })
        }
        if (filters?.endDate) {
            queryBuilder.andWhere('tokenLog.createdDate <= :endDate', { endDate: filters.endDate })
        }

        // 分页
        if (page > 0 && limit > 0) {
            queryBuilder.skip((page - 1) * limit)
            queryBuilder.take(limit)
        }

        const [data, total] = await queryBuilder.getManyAndCount()

        if (page > 0 && limit > 0) {
            return { data, total }
        } else {
            return data
        }
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: tokenLogsService.list - ${getErrorMessage(error)}`)
    }
}

/**
 * 获取 token 使用统计数据
 */
const getStats = async (
    workspaceId: string,
    filters?: {
        agentId?: string
        chatflowId?: string
        provider?: string
        startDate?: Date
        endDate?: Date
    }
): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()

        // 基础查询条件
        let baseConditions = 'tokenLog.workspaceId = :workspaceId'
        const params: Record<string, any> = { workspaceId }

        if (filters?.agentId) {
            baseConditions += ' AND tokenLog.agentId = :agentId'
            params.agentId = filters.agentId
        }
        if (filters?.chatflowId) {
            baseConditions += ' AND tokenLog.chatflowId = :chatflowId'
            params.chatflowId = filters.chatflowId
        }
        if (filters?.provider) {
            baseConditions += ' AND tokenLog.provider = :provider'
            params.provider = filters.provider
        }
        if (filters?.startDate) {
            baseConditions += ' AND tokenLog.createdDate >= :startDate'
            params.startDate = filters.startDate
        }
        if (filters?.endDate) {
            baseConditions += ' AND tokenLog.createdDate <= :endDate'
            params.endDate = filters.endDate
        }

        // 总量统计
        const totalStats = await appServer.AppDataSource.getRepository(TokenLog)
            .createQueryBuilder('tokenLog')
            .select([
                'SUM(tokenLog.inputTokens) as totalInputTokens',
                'SUM(tokenLog.outputTokens) as totalOutputTokens',
                'SUM(tokenLog.totalTokens) as totalTokens',
                'SUM(tokenLog.estimatedCost) as totalCost',
                'COUNT(tokenLog.id) as totalRecords'
            ])
            .where(baseConditions, params)
            .getRawOne()

        // 按 provider 分组统计
        const providerStats = await appServer.AppDataSource.getRepository(TokenLog)
            .createQueryBuilder('tokenLog')
            .select([
                'tokenLog.provider as provider',
                'SUM(tokenLog.inputTokens) as inputTokens',
                'SUM(tokenLog.outputTokens) as outputTokens',
                'SUM(tokenLog.totalTokens) as totalTokens',
                'SUM(tokenLog.estimatedCost) as estimatedCost',
                'COUNT(tokenLog.id) as recordCount'
            ])
            .where(baseConditions, params)
            .groupBy('tokenLog.provider')
            .getRawMany()

        // 按 agent 分组统计（仅当有 agentId 时）
        let agentStats = []
        if (filters?.agentId || !filters?.chatflowId) {
            agentStats = await appServer.AppDataSource.getRepository(TokenLog)
                .createQueryBuilder('tokenLog')
                .select([
                    'tokenLog.agentId as agentId',
                    'SUM(tokenLog.inputTokens) as inputTokens',
                    'SUM(tokenLog.outputTokens) as outputTokens',
                    'SUM(tokenLog.totalTokens) as totalTokens',
                    'SUM(tokenLog.estimatedCost) as estimatedCost',
                    'COUNT(tokenLog.id) as recordCount'
                ])
                .where(baseConditions + ' AND tokenLog.agentId IS NOT NULL', params)
                .groupBy('tokenLog.agentId')
                .getRawMany()
        }

        // 按 chatflow 分组统计
        let chatflowStats = []
        if (filters?.chatflowId || !filters?.agentId) {
            chatflowStats = await appServer.AppDataSource.getRepository(TokenLog)
                .createQueryBuilder('tokenLog')
                .select([
                    'tokenLog.chatflowId as chatflowId',
                    'SUM(tokenLog.inputTokens) as inputTokens',
                    'SUM(tokenLog.outputTokens) as outputTokens',
                    'SUM(tokenLog.totalTokens) as totalTokens',
                    'SUM(tokenLog.estimatedCost) as estimatedCost',
                    'COUNT(tokenLog.id) as recordCount'
                ])
                .where(baseConditions + ' AND tokenLog.chatflowId IS NOT NULL', params)
                .groupBy('tokenLog.chatflowId')
                .getRawMany()
        }

        return {
            total: {
                inputTokens: parseInt(totalStats?.totalInputTokens || '0'),
                outputTokens: parseInt(totalStats?.totalOutputTokens || '0'),
                totalTokens: parseInt(totalStats?.totalTokens || '0'),
                estimatedCost: parseFloat(totalStats?.totalCost || '0'),
                recordCount: parseInt(totalStats?.totalRecords || '0')
            },
            byProvider: providerStats.map((stat) => ({
                provider: stat.provider,
                inputTokens: parseInt(stat.inputTokens || '0'),
                outputTokens: parseInt(stat.outputTokens || '0'),
                totalTokens: parseInt(stat.totalTokens || '0'),
                estimatedCost: parseFloat(stat.estimatedCost || '0'),
                recordCount: parseInt(stat.recordCount || '0')
            })),
            byAgent: agentStats.map((stat) => ({
                agentId: stat.agentId,
                inputTokens: parseInt(stat.inputTokens || '0'),
                outputTokens: parseInt(stat.outputTokens || '0'),
                totalTokens: parseInt(stat.totalTokens || '0'),
                estimatedCost: parseFloat(stat.estimatedCost || '0'),
                recordCount: parseInt(stat.recordCount || '0')
            })),
            byChatflow: chatflowStats.map((stat) => ({
                chatflowId: stat.chatflowId,
                inputTokens: parseInt(stat.inputTokens || '0'),
                outputTokens: parseInt(stat.outputTokens || '0'),
                totalTokens: parseInt(stat.totalTokens || '0'),
                estimatedCost: parseFloat(stat.estimatedCost || '0'),
                recordCount: parseInt(stat.recordCount || '0')
            }))
        }
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: tokenLogsService.getStats - ${getErrorMessage(error)}`)
    }
}

export default {
    log,
    list,
    getStats
}
