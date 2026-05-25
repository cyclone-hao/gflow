/**
 * Unit tests for agentsService.
 * All infrastructure (TypeORM, telemetry, etc.) is mocked.
 */
import { Agent } from '../../database/entities/Agent'

// ─── Shared repo mock ─────────────────────────────────────────────────────────

const mockRepo = {
    findOneBy: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    merge: jest.fn(),
    countBy: jest.fn(),
    createQueryBuilder: jest.fn()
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
        getRepository: jest.fn().mockReturnValue(mockRepo)
    },
    telemetry: {
        sendTelemetry: jest.fn().mockResolvedValue(undefined)
    }
}

// ─── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('../../utils/getRunningExpressApp', () => ({
    getRunningExpressApp: jest.fn().mockReturnValue(mockAppServer)
}))
jest.mock('../../database/entities/Agent', () => ({
    Agent: class Agent {
        id: string
        name: string
        description: string
        iconSrc: string
        chatflowId: string
        config: Record<string, any>
        createdDate: Date
        updatedDate: Date
        workspaceId: string
    }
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
    StatusCodes: { OK: 200, BAD_REQUEST: 400, NOT_FOUND: 404, INTERNAL_SERVER_ERROR: 500 }
}))

// ─── Imports (after mocks) ────────────────────────────────────────────────────

import agentsService from './index'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeAgent = (overrides: Record<string, unknown> = {}): Partial<Agent> => ({
    id: 'agent-1',
    name: 'Test Agent',
    description: 'Test description',
    workspaceId: 'ws-1',
    createdDate: new Date(),
    updatedDate: new Date(),
    ...overrides
})

const ORG_ID = 'org-1'
const WORKSPACE_ID = 'ws-1'

beforeEach(() => {
    jest.clearAllMocks()
    mockAppServer.AppDataSource.getRepository.mockReturnValue(mockRepo)
    mockRepo.create.mockImplementation((x: unknown) => x)
    mockRepo.save.mockResolvedValue(makeAgent())
    mockRepo.findOneBy.mockResolvedValue(makeAgent())
    mockRepo.delete.mockResolvedValue({ affected: 1 })
    mockRepo.merge.mockImplementation((_existing: any, updates: any) => ({ ...makeAgent(), ...updates }))
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[makeAgent()], 1])
    mockRepo.createQueryBuilder.mockReturnValue(mockQueryBuilder)
})

// ─── createAgent ─────────────────────────────────────────────────────────────

describe('createAgent', () => {
    it('creates and returns the agent', async () => {
        const newAgent = makeAgent()
        const saved = makeAgent()
        mockRepo.save.mockResolvedValue(saved)

        const result = await agentsService.createAgent(newAgent, ORG_ID)

        expect(mockRepo.create).toHaveBeenCalled()
        expect(mockRepo.save).toHaveBeenCalled()
        expect(result).toEqual(saved)
    })

    it('sends telemetry after creating agent', async () => {
        const newAgent = makeAgent()
        mockRepo.save.mockResolvedValue(makeAgent())

        await agentsService.createAgent(newAgent, ORG_ID)

        expect(mockAppServer.telemetry.sendTelemetry).toHaveBeenCalledWith(
            'agent_created',
            expect.objectContaining({
                version: '1.0.0',
                agentId: 'agent-1',
                agentName: 'Test Agent'
            }),
            ORG_ID
        )
    })

    it('throws INTERNAL_SERVER_ERROR on save failure', async () => {
        const newAgent = makeAgent()
        mockRepo.save.mockRejectedValue(new Error('Database error'))

        await expect(agentsService.createAgent(newAgent, ORG_ID)).rejects.toMatchObject({
            statusCode: 500
        })
    })
})

// ─── getAllAgents ─────────────────────────────────────────────────────────────

describe('getAllAgents', () => {
    it('returns all agents for a workspace', async () => {
        const agents = [makeAgent({ id: 'agent-1' }), makeAgent({ id: 'agent-2', name: 'Agent 2' })]
        mockQueryBuilder.getManyAndCount.mockResolvedValue([agents, 2])

        const result = await agentsService.getAllAgents(WORKSPACE_ID)

        expect(mockRepo.createQueryBuilder).toHaveBeenCalledWith('agent')
        expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('agent.updatedDate', 'DESC')
        expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('agent.workspaceId = :workspaceId', { workspaceId: WORKSPACE_ID })
        expect(result).toEqual(agents)
    })

    it('returns paginated agents when page and limit are provided', async () => {
        const agents = [makeAgent()]
        mockQueryBuilder.getManyAndCount.mockResolvedValue([agents, 10])

        const result = await agentsService.getAllAgents(WORKSPACE_ID, 1, 5)

        expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0)
        expect(mockQueryBuilder.take).toHaveBeenCalledWith(5)
        expect(result).toEqual({ data: agents, total: 10 })
    })

    it('returns empty array when no agents exist', async () => {
        mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0])

        const result = await agentsService.getAllAgents(WORKSPACE_ID)

        expect(result).toEqual([])
    })

    it('returns all agents without workspace filter when workspaceId is undefined', async () => {
        const agents = [makeAgent()]
        mockQueryBuilder.getManyAndCount.mockResolvedValue([agents, 1])

        const result = await agentsService.getAllAgents()

        expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled()
        expect(result).toEqual(agents)
    })
})

// ─── getAgentById ─────────────────────────────────────────────────────────────

describe('getAgentById', () => {
    it('returns the agent when found', async () => {
        const agent = makeAgent()
        mockRepo.findOneBy.mockResolvedValue(agent)

        const result = await agentsService.getAgentById('agent-1', WORKSPACE_ID)

        expect(mockRepo.findOneBy).toHaveBeenCalledWith({
            id: 'agent-1',
            workspaceId: WORKSPACE_ID
        })
        expect(result).toEqual(agent)
    })

    it('throws NOT_FOUND when agent does not exist', async () => {
        mockRepo.findOneBy.mockResolvedValue(null)

        await expect(agentsService.getAgentById('non-existent', WORKSPACE_ID)).rejects.toMatchObject({
            statusCode: 404
        })
    })
})

// ─── updateAgent ─────────────────────────────────────────────────────────────

describe('updateAgent', () => {
    it('updates and returns the agent', async () => {
        const existingAgent = makeAgent()
        const updates = { name: 'Updated Agent', description: 'New description' }
        const mergedAgent = { ...existingAgent, ...updates }
        mockRepo.findOneBy.mockResolvedValue(existingAgent)
        mockRepo.merge.mockReturnValue(mergedAgent)
        mockRepo.save.mockResolvedValue(mergedAgent)

        const result = await agentsService.updateAgent('agent-1', updates, WORKSPACE_ID)

        expect(mockRepo.findOneBy).toHaveBeenCalledWith({
            id: 'agent-1',
            workspaceId: WORKSPACE_ID
        })
        expect(mockRepo.merge).toHaveBeenCalled()
        expect(mockRepo.save).toHaveBeenCalled()
        expect(result).toEqual(mergedAgent)
    })

    it('throws NOT_FOUND when agent does not exist', async () => {
        mockRepo.findOneBy.mockResolvedValue(null)

        await expect(agentsService.updateAgent('non-existent', { name: 'Updated' }, WORKSPACE_ID)).rejects.toMatchObject({
            statusCode: 404
        })
    })

    it('preserves workspaceId even if client attempts to override', async () => {
        const existingAgent = makeAgent()
        const maliciousUpdate = { workspaceId: 'malicious-workspace' }
        mockRepo.findOneBy.mockResolvedValue(existingAgent)
        mockRepo.save.mockImplementation((agent: any) => {
            // Verify workspaceId is preserved
            expect(agent.workspaceId).toBe(WORKSPACE_ID)
            return Promise.resolve(agent)
        })

        await agentsService.updateAgent('agent-1', maliciousUpdate, WORKSPACE_ID)

        // The service should enforce the correct workspaceId
        expect(mockRepo.save).toHaveBeenCalled()
    })
})

// ─── deleteAgent ─────────────────────────────────────────────────────────────

describe('deleteAgent', () => {
    it('deletes the agent and returns the result', async () => {
        mockRepo.delete.mockResolvedValue({ affected: 1 })

        const result = await agentsService.deleteAgent('agent-1', WORKSPACE_ID)

        expect(mockRepo.delete).toHaveBeenCalledWith({
            id: 'agent-1',
            workspaceId: WORKSPACE_ID
        })
        expect(result).toEqual({ affected: 1 })
    })

    it('returns affected: 0 when agent does not exist', async () => {
        mockRepo.delete.mockResolvedValue({ affected: 0 })

        const result = await agentsService.deleteAgent('non-existent', WORKSPACE_ID)

        expect(result).toEqual({ affected: 0 })
    })
})