import {
    ICommonObject,
    INode,
    INodeData,
    INodeOptionsValue,
    INodeParams,
    IDatabaseEntity
} from '../../../src/Interface'
import { DataSource } from 'typeorm'
import { updateFlowState } from '../utils'
import { MCPToolkit } from '../../tools/MCP/core'

/**
 * MCP Tool workflow node - executes MCP tools directly in Agent Flow
 */
class MCPTool_Agentflow implements INode {
    label: string
    name: string
    version: number
    description: string
    type: string
    icon: string
    category: string
    color: string
    baseClasses: string[]
    inputs: INodeParams[]

    constructor() {
        this.label = 'MCP Tool'
        this.name = 'mcpToolAgentflow'
        this.version = 1.0
        this.type = 'MCP Tool'
        this.category = 'Agent Flows'
        this.description = 'Execute MCP tools from connected MCP servers'
        this.icon = 'mcpTool.png'
        this.color = '#9b59b6'
        this.baseClasses = [this.type]
        this.inputs = [
            {
                label: 'MCP Server',
                name: 'mcpServerId',
                type: 'asyncOptions',
                loadMethod: 'listServers'
            },
            {
                label: 'Tool',
                name: 'mcpToolName',
                type: 'asyncOptions',
                loadMethod: 'listTools',
                refresh: true
            },
            {
                label: 'Tool Arguments',
                name: 'toolArguments',
                type: 'array',
                acceptVariable: true,
                refresh: true,
                array: [
                    {
                        label: 'Argument Name',
                        name: 'argName',
                        type: 'asyncOptions',
                        loadMethod: 'listToolArguments',
                        refresh: true
                    },
                    {
                        label: 'Argument Value',
                        name: 'argValue',
                        type: 'string',
                        acceptVariable: true
                    }
                ]
            },
            {
                label: 'Update Flow State',
                name: 'toolUpdateState',
                description: 'Update runtime state during the execution of the workflow',
                type: 'array',
                optional: true,
                acceptVariable: true,
                array: [
                    {
                        label: 'Key',
                        name: 'key',
                        type: 'asyncOptions',
                        loadMethod: 'listRuntimeStateKeys'
                    },
                    {
                        label: 'Value',
                        name: 'value',
                        type: 'string',
                        acceptVariable: true,
                        acceptNodeOutputAsVariable: true
                    }
                ]
            }
        ]
    }

    //@ts-ignore
    loadMethods = {
        /**
         * List available MCP servers from the database
         */
        listServers: async (nodeData: INodeData, options: ICommonObject): Promise<INodeOptionsValue[]> => {
            try {
                const appDataSource = options.appDataSource as DataSource
                const databaseEntities = options.databaseEntities as IDatabaseEntity

                if (!appDataSource || !databaseEntities) {
                    return []
                }

                const workspaceId = (options.searchOptions as ICommonObject | undefined)?.workspaceId as string | undefined
                if (!workspaceId) return []

                // Query CustomMcpServer (remote MCP servers via HTTP/SSE)
                let customMcpServers: any[] = []
                if (databaseEntities['CustomMcpServer']) {
                    customMcpServers = await appDataSource.getRepository(databaseEntities['CustomMcpServer']).find({
                        where: { workspaceId, status: 'AUTHORIZED' },
                        order: { updatedDate: 'DESC' }
                    })
                }

                // Query MCPServer (local MCP servers via stdio)
                let mcpServers: any[] = []
                if (databaseEntities['MCPServer']) {
                    mcpServers = await appDataSource.getRepository(databaseEntities['MCPServer']).find({
                        where: { workspaceId, status: 'RUNNING' },
                        order: { updatedDate: 'DESC' }
                    })
                }

                const optionsList: INodeOptionsValue[] = []

                // Add CustomMcpServers
                for (const server of customMcpServers) {
                    let maskedUrl: string
                    try {
                        const parsed = new URL(server.serverUrl)
                        maskedUrl = parsed.pathname && parsed.pathname !== '/'
                            ? `${parsed.origin}/************`
                            : parsed.origin
                    } catch {
                        maskedUrl = '************'
                    }
                    optionsList.push({
                        label: `${server.name} (Remote)`,
                        name: `custom:${server.id}`,
                        description: maskedUrl
                    })
                }

                // Add MCPServers
                for (const server of mcpServers) {
                    optionsList.push({
                        label: `${server.name} (Local)`,
                        name: `local:${server.id}`,
                        description: `Command: ${server.command}`
                    })
                }

                if (optionsList.length === 0) {
                    return [
                        {
                            label: 'No MCP Servers Available',
                            name: 'error',
                            description: 'Configure and authorize MCP servers in the Tools page first'
                        }
                    ]
                }

                return optionsList
            } catch (error) {
                console.error('Error listing MCP servers:', error)
                return []
            }
        },

        /**
         * List available tools from selected MCP server
         */
        listTools: async (nodeData: INodeData, options: ICommonObject): Promise<INodeOptionsValue[]> => {
            try {
                const mcpServerId = nodeData.inputs?.mcpServerId as string
                if (!mcpServerId) {
                    return [
                        {
                            label: 'Select MCP Server First',
                            name: 'error',
                            description: 'Choose an MCP server to see available tools'
                        }
                    ]
                }

                const [serverType, serverId] = mcpServerId.split(':')
                const tools = await this._getServerTools(serverType, serverId, options)

                return tools.map((tool: any) => ({
                    label: tool.name,
                    name: tool.name,
                    description: tool.description || tool.name
                }))
            } catch (error) {
                console.error('Error listing tools:', error)
                return [
                    {
                        label: 'Error Loading Tools',
                        name: 'error',
                        description: 'Failed to load tools from MCP server'
                    }
                ]
            }
        },

        /**
         * List tool arguments based on tool schema
         */
        listToolArguments: async (nodeData: INodeData, options: ICommonObject): Promise<INodeOptionsValue[]> => {
            try {
                const mcpServerId = nodeData.inputs?.mcpServerId as string
                const toolName = nodeData.inputs?.mcpToolName as string

                if (!mcpServerId || !toolName) {
                    return []
                }

                const [serverType, serverId] = mcpServerId.split(':')
                const tools = await this._getServerTools(serverType, serverId, options)
                const tool = tools.find((t: any) => t.name === toolName)

                if (!tool || !tool.inputSchema?.properties) {
                    return []
                }

                return Object.keys(tool.inputSchema.properties).map((key) => ({
                    label: key,
                    name: key,
                    description: tool.inputSchema.properties[key]?.description || key
                }))
            } catch (error) {
                console.error('Error listing tool arguments:', error)
                return []
            }
        },

        /**
         * List runtime state keys from Start node
         */
        listRuntimeStateKeys: async (nodeData: INodeData, options: ICommonObject): Promise<INodeOptionsValue[]> => {
            const previousNodes = options.previousNodes as ICommonObject[]
            const startAgentflowNode = previousNodes?.find((node) => node.name === 'startAgentflow')
            const state = startAgentflowNode?.inputs?.startState as ICommonObject[]
            if (!state) return []
            return state.map((item) => ({ label: item.key, name: item.key }))
        }
    }

    /**
     * Get tools from a MCP server
     */
    private async _getServerTools(serverType: string, serverId: string, options: ICommonObject): Promise<any[]> {
        const appDataSource = options.appDataSource as DataSource
        const databaseEntities = options.databaseEntities as IDatabaseEntity

        if (!appDataSource || !databaseEntities) {
            return []
        }

        if (serverType === 'custom') {
            // Remote MCP server (CustomMcpServer)
            const serverRecord = await appDataSource.getRepository(databaseEntities['CustomMcpServer']).findOneBy({ id: serverId })
            if (!serverRecord) {
                throw new Error('MCP server not found')
            }

            // Check cache first
            if (options.cachePool) {
                const cacheKey = `mcpServer_${serverId}`
                const cachedResult = await options.cachePool.getMCPCache(cacheKey)
                if (cachedResult) {
                    return cachedResult.tools
                }
            }

            // Initialize MCP toolkit
            const serverParams: any = {
                url: serverRecord.serverUrl
            }

            const toolkit = new MCPToolkit(serverParams, 'sse')
            await toolkit.initialize()
            const tools = toolkit.tools ?? []

            // Cache the result
            if (options.cachePool) {
                const cacheKey = `mcpServer_${serverId}`
                await options.cachePool.addMCPCache(cacheKey, { toolkit, tools })
            }

            return tools.map((tool: any) => ({
                name: tool.name,
                description: tool.description,
                inputSchema: tool.schema
            }))
        } else if (serverType === 'local') {
            // Local MCP server (MCPServer)
            const serverRecord = await appDataSource.getRepository(databaseEntities['MCPServer']).findOneBy({ id: serverId })
            if (!serverRecord) {
                throw new Error('MCP server not found')
            }

            // Parse cached tools if available
            if (serverRecord.tools) {
                try {
                    const parsed = JSON.parse(serverRecord.tools)
                    if (Array.isArray(parsed)) {
                        return parsed
                    }
                } catch {
                    // Parse error, continue
                }
            }

            // If no cached tools, initialize the toolkit
            const serverParams: any = {
                command: serverRecord.command,
                args: serverRecord.args || [],
                env: serverRecord.env || {}
            }

            const toolkit = new MCPToolkit(serverParams, 'stdio')
            await toolkit.initialize()
            const tools = toolkit.tools ?? []

            return tools.map((tool: any) => ({
                name: tool.name,
                description: tool.description,
                inputSchema: tool.schema
            }))
        }

        return []
    }

    /**
     * Execute the MCP tool
     */
    async run(nodeData: INodeData, _: string, options: ICommonObject): Promise<any> {
        const mcpServerId = nodeData.inputs?.mcpServerId as string
        const toolName = nodeData.inputs?.mcpToolName as string
        const toolArguments = nodeData.inputs?.toolArguments as ICommonObject[]
        const _toolUpdateState = nodeData.inputs?.toolUpdateState

        const state = options.agentflowRuntime?.state as ICommonObject

        // Validate inputs
        if (!mcpServerId) {
            throw new Error('MCP Server is required')
        }
        if (!toolName) {
            throw new Error('Tool name is required')
        }

        // Update flow state if needed
        let newState = { ...state }
        if (_toolUpdateState && Array.isArray(_toolUpdateState) && _toolUpdateState.length > 0) {
            newState = updateFlowState(state, _toolUpdateState)
        }

        // Parse server ID
        const [serverType, serverId] = mcpServerId.split(':')

        // Build tool arguments
        const toolArgs: Record<string, any> = {}
        if (toolArguments && Array.isArray(toolArguments)) {
            for (const arg of toolArguments) {
                if (arg.argName && arg.argValue) {
                    // Try to parse JSON values
                    let value = arg.argValue
                    if (typeof value === 'string') {
                        try {
                            value = JSON.parse(value)
                        } catch {
                            // Keep as string if not valid JSON
                        }
                    }
                    toolArgs[arg.argName] = value
                }
            }
        }

        try {
            const appDataSource = options.appDataSource as DataSource
            const databaseEntities = options.databaseEntities as IDatabaseEntity

            // Get server configuration
            let serverRecord: any
            let toolkit: MCPToolkit

            if (serverType === 'custom') {
                serverRecord = await appDataSource.getRepository(databaseEntities['CustomMcpServer']).findOneBy({ id: serverId })
                if (!serverRecord) {
                    throw new Error('MCP server not found')
                }

                const serverParams: any = {
                    url: serverRecord.serverUrl
                }
                toolkit = new MCPToolkit(serverParams, 'sse')
            } else if (serverType === 'local') {
                serverRecord = await appDataSource.getRepository(databaseEntities['MCPServer']).findOneBy({ id: serverId })
                if (!serverRecord) {
                    throw new Error('MCP server not found')
                }

                const serverParams: any = {
                    command: serverRecord.command,
                    args: serverRecord.args || [],
                    env: { ...process.env, ...(serverRecord.env || {}) }
                }
                toolkit = new MCPToolkit(serverParams, 'stdio')
            } else {
                throw new Error('Invalid server type')
            }

            // Initialize toolkit and get tools
            await toolkit.initialize()
            const tools = toolkit.tools ?? []

            // Find the specific tool
            const tool = tools.find((t: any) => t.name === toolName)
            if (!tool) {
                throw new Error(`Tool "${toolName}" not found on MCP server`)
            }

            // Execute the tool
            const result = await tool.invoke(toolArgs)

            // Process result
            let resultContent = result
            if (typeof result === 'object') {
                resultContent = JSON.stringify(result, null, 2)
            }

            newState = updateFlowState(newState, resultContent)

            const returnOutput = {
                id: nodeData.id,
                name: this.name,
                input: {
                    mcpServerId,
                    toolName,
                    toolArguments: toolArgs
                },
                output: {
                    content: resultContent
                },
                state: newState
            }

            return returnOutput
        } catch (error) {
            console.error('MCP Tool execution error:', error)
            throw new Error(`MCP Tool execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
        }
    }
}

module.exports = { nodeClass: MCPTool_Agentflow }