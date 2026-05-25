import { StatusCodes } from 'http-status-codes'
import { QueryRunner } from 'typeorm'
import { Agent } from '../../database/entities/Agent'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import { getErrorMessage } from '../../errors/utils'
import { getAppVersion } from '../../utils'
import { getRunningExpressApp } from '../../utils/getRunningExpressApp'

// Simple UUID validation regex
const isValidUUID = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)

const createAgent = async (requestBody: any, orgId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const newAgent = new Agent()
        Object.assign(newAgent, requestBody)
        const agent = await appServer.AppDataSource.getRepository(Agent).create(newAgent)
        const dbResponse = await appServer.AppDataSource.getRepository(Agent).save(agent)
        await appServer.telemetry.sendTelemetry(
            'agent_created',
            {
                version: await getAppVersion(),
                agentId: dbResponse.id,
                agentName: dbResponse.name
            },
            orgId
        )
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: agentsService.createAgent - ${getErrorMessage(error)}`)
    }
}

const deleteAgent = async (agentId: string, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const dbResponse = await appServer.AppDataSource.getRepository(Agent).delete({
            id: agentId,
            workspaceId: workspaceId
        })
        return dbResponse
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: agentsService.deleteAgent - ${getErrorMessage(error)}`)
    }
}

const getAllAgents = async (workspaceId?: string, page: number = -1, limit: number = -1) => {
    try {
        const appServer = getRunningExpressApp()
        const queryBuilder = appServer.AppDataSource.getRepository(Agent).createQueryBuilder('agent').orderBy('agent.updatedDate', 'DESC')

        if (page > 0 && limit > 0) {
            queryBuilder.skip((page - 1) * limit)
            queryBuilder.take(limit)
        }
        if (workspaceId) queryBuilder.andWhere('agent.workspaceId = :workspaceId', { workspaceId })
        const [data, total] = await queryBuilder.getManyAndCount()

        if (page > 0 && limit > 0) {
            return { data, total }
        } else {
            return data
        }
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: agentsService.getAllAgents - ${getErrorMessage(error)}`)
    }
}

const getAgentById = async (agentId: string, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const dbResponse = await appServer.AppDataSource.getRepository(Agent).findOneBy({
            id: agentId,
            workspaceId: workspaceId
        })
        if (!dbResponse) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Agent ${agentId} not found`)
        }
        return dbResponse
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: agentsService.getAgentById - ${getErrorMessage(error)}`)
    }
}

const updateAgent = async (agentId: string, agentBody: any, workspaceId: string): Promise<any> => {
    try {
        const appServer = getRunningExpressApp()
        const agent = await appServer.AppDataSource.getRepository(Agent).findOneBy({
            id: agentId,
            workspaceId: workspaceId
        })
        if (!agent) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `Agent ${agentId} not found`)
        }
        const updateAgent = new Agent()
        Object.assign(updateAgent, agentBody)
        appServer.AppDataSource.getRepository(Agent).merge(agent, updateAgent)
        agent.workspaceId = workspaceId // defense-in-depth: never trust client-supplied workspaceId
        const dbResponse = await appServer.AppDataSource.getRepository(Agent).save(agent)
        return dbResponse
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: agentsService.updateAgent - ${getErrorMessage(error)}`)
    }
}

const importAgents = async (newAgents: Partial<Agent>[], queryRunner?: QueryRunner) => {
    try {
        for (const data of newAgents) {
            if (data.id && !isValidUUID(data.id)) {
                throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, `Error: importAgents - invalid id!`)
            }
        }

        const appServer = getRunningExpressApp()
        const repository = queryRunner ? queryRunner.manager.getRepository(Agent) : appServer.AppDataSource.getRepository(Agent)

        // step 1 - check whether agents array is zero
        if (newAgents.length == 0) return

        // step 2 - check whether ids are duplicate in database
        let ids = '('
        let count: number = 0
        const lastCount = newAgents.length - 1
        newAgents.forEach((newAgent) => {
            ids += `'${newAgent.id}'`
            if (lastCount != count) ids += ','
            if (lastCount == count) ids += ')'
            count += 1
        })

        const selectResponse = await repository.createQueryBuilder('a').select('a.id').where(`a.id IN ${ids}`).getMany()
        const foundIds = selectResponse.map((response) => {
            return response.id
        })

        // step 3 - remove ids that are only duplicate
        const prepAgents: Partial<Agent>[] = newAgents.map((newAgent) => {
            let id: string = ''
            if (newAgent.id) id = newAgent.id
            if (foundIds.includes(id)) {
                newAgent.id = undefined
                newAgent.name += ' (1)'
            }
            return newAgent
        })

        // step 4 - transactional insert array of entities
        const insertResponse = await repository.insert(prepAgents)

        return insertResponse
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: agentsService.importAgents - ${getErrorMessage(error)}`)
    }
}

export default {
    createAgent,
    deleteAgent,
    getAllAgents,
    getAgentById,
    updateAgent,
    importAgents
}
