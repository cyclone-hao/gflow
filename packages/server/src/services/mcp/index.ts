import { StatusCodes } from 'http-status-codes'
import { MCPServer, MCPServerStatus } from '../../database/entities/MCPServer'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import { getErrorMessage } from '../../errors/utils'
import { getRunningExpressApp } from '../../utils/getRunningExpressApp'
import { MCPClient, MCPTool } from '../../utils/mcpClient'
import logger from '../../utils/logger'

// Map to store active MCP client connections
const clients: Map<string, MCPClient> = new Map()

/**
 * Get all MCP servers for a workspace
 */
const list = async (workspaceId: string): Promise<MCPServer[]> => {
    try {
        const appServer = getRunningExpressApp()
        const servers = await appServer.AppDataSource.getRepository(MCPServer)
            .createQueryBuilder('mcp_server')
            .where('mcp_server.workspaceId = :workspaceId', { workspaceId })
            .orderBy('mcp_server.updatedDate', 'DESC')
            .getMany()
        return servers
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.list - ${getErrorMessage(error)}`)
    }
}

/**
 * Create a new MCP server configuration
 */
const create = async (
    workspaceId: string,
    data: {
        name: string
        description?: string
        iconSrc?: string
        command: string
        args?: string[]
        env?: Record<string, string>
    }
): Promise<MCPServer> => {
    try {
        const appServer = getRunningExpressApp()
        const newServer = new MCPServer()
        newServer.name = data.name
        newServer.description = data.description || ''
        newServer.iconSrc = data.iconSrc
        newServer.command = data.command
        newServer.args = data.args || []
        newServer.env = data.env || {}
        newServer.status = MCPServerStatus.PENDING
        newServer.toolCount = 0
        newServer.workspaceId = workspaceId

        const savedServer = await appServer.AppDataSource.getRepository(MCPServer).save(newServer)
        logger.debug(`[McpService]: Created MCP server ${savedServer.id}`)
        return savedServer
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.create - ${getErrorMessage(error)}`)
    }
}

/**
 * Get MCP server by ID
 */
const getById = async (id: string, workspaceId: string): Promise<MCPServer> => {
    try {
        const appServer = getRunningExpressApp()
        const server = await appServer.AppDataSource.getRepository(MCPServer)
            .createQueryBuilder('mcp_server')
            .addSelect('mcp_server.tools')
            .where('mcp_server.id = :id', { id })
            .andWhere('mcp_server.workspaceId = :workspaceId', { workspaceId })
            .getOne()
        if (!server) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `MCP server ${id} not found`)
        }
        return server
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.getById - ${getErrorMessage(error)}`)
    }
}

/**
 * Update MCP server configuration
 */
const update = async (
    id: string,
    workspaceId: string,
    data: {
        name?: string
        description?: string
        iconSrc?: string
        command?: string
        args?: string[]
        env?: Record<string, string>
    }
): Promise<MCPServer> => {
    try {
        const appServer = getRunningExpressApp()
        const server = await appServer.AppDataSource.getRepository(MCPServer).findOneBy({
            id,
            workspaceId
        })
        if (!server) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `MCP server ${id} not found`)
        }

        // Disconnect existing client if connected (command/args/env changed)
        if (clients.has(id) && (data.command || data.args || data.env)) {
            await disconnect(id)
        }

        if (data.name !== undefined) server.name = data.name
        if (data.description !== undefined) server.description = data.description
        if (data.iconSrc !== undefined) server.iconSrc = data.iconSrc
        if (data.command !== undefined) server.command = data.command
        if (data.args !== undefined) server.args = data.args
        if (data.env !== undefined) server.env = data.env

        const savedServer = await appServer.AppDataSource.getRepository(MCPServer).save(server)
        return savedServer
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.update - ${getErrorMessage(error)}`)
    }
}

/**
 * Delete MCP server
 */
const deleteServer = async (id: string, workspaceId: string): Promise<void> => {
    try {
        const appServer = getRunningExpressApp()
        const server = await appServer.AppDataSource.getRepository(MCPServer).findOneBy({
            id,
            workspaceId
        })
        if (!server) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `MCP server ${id} not found`)
        }

        // Disconnect if connected
        if (clients.has(id)) {
            await disconnect(id)
        }

        await appServer.AppDataSource.getRepository(MCPServer).delete({ id, workspaceId })
        logger.debug(`[McpService]: Deleted MCP server ${id}`)
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.deleteServer - ${getErrorMessage(error)}`)
    }
}

/**
 * Connect to MCP server (start the process)
 */
const connect = async (id: string, workspaceId: string): Promise<MCPServer> => {
    try {
        const appServer = getRunningExpressApp()
        const server = await appServer.AppDataSource.getRepository(MCPServer).findOneBy({
            id,
            workspaceId
        })
        if (!server) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, `MCP server ${id} not found`)
        }

        // Already connected
        if (clients.has(id)) {
            return server
        }

        const client = new MCPClient()
        try {
            await client.connect(server.command, server.args || [], server.env || {})
            clients.set(id, client)

            // Get tools and update server
            const tools = await client.listTools()
            const toolsJson = JSON.stringify(tools)
            server.tools = toolsJson
            server.toolCount = tools.length
            server.status = MCPServerStatus.RUNNING

            await appServer.AppDataSource.getRepository(MCPServer).save(server)
            logger.debug(`[McpService]: Connected MCP server ${id}, discovered ${tools.length} tools`)
            return server
        } catch (connectError) {
            server.status = MCPServerStatus.ERROR
            await appServer.AppDataSource.getRepository(MCPServer).save(server)
            throw new InternalFlowiseError(StatusCodes.BAD_REQUEST, `Failed to connect to MCP server: ${getErrorMessage(connectError)}`)
        }
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.connect - ${getErrorMessage(error)}`)
    }
}

/**
 * Disconnect from MCP server
 */
const disconnect = async (id: string): Promise<void> => {
    try {
        const client = clients.get(id)
        if (client) {
            await client.disconnect()
            clients.delete(id)
        }

        // Update server status
        const appServer = getRunningExpressApp()
        const server = await appServer.AppDataSource.getRepository(MCPServer).findOneBy({ id })
        if (server) {
            server.status = MCPServerStatus.STOPPED
            await appServer.AppDataSource.getRepository(MCPServer).save(server)
            logger.debug(`[McpService]: Disconnected MCP server ${id}`)
        }
    } catch (error) {
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.disconnect - ${getErrorMessage(error)}`)
    }
}

/**
 * Get available tools from a connected MCP server
 */
const getTools = async (id: string, workspaceId: string): Promise<MCPTool[]> => {
    try {
        const server = await getById(id, workspaceId)

        // If server has cached tools, return them
        if (server.tools) {
            try {
                const parsed = JSON.parse(server.tools)
                if (Array.isArray(parsed)) {
                    return parsed
                }
            } catch {
                // Parse error, fall through to live fetch
            }
        }

        // If connected, get tools live
        const client = clients.get(id)
        if (client && client.isConnected()) {
            return await client.listTools()
        }

        // Not connected, return empty or cached
        return []
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.getTools - ${getErrorMessage(error)}`)
    }
}

/**
 * Execute a tool on a connected MCP server
 */
const executeTool = async (id: string, workspaceId: string, toolName: string, args: Record<string, any>): Promise<any> => {
    try {
        // Ensure server exists
        await getById(id, workspaceId)

        const client = clients.get(id)
        if (!client || !client.isConnected()) {
            throw new InternalFlowiseError(StatusCodes.BAD_REQUEST, `MCP server ${id} is not connected. Please connect first.`)
        }

        const result = await client.callTool(toolName, args)
        logger.debug(`[McpService]: Executed tool ${toolName} on MCP server ${id}`)
        return result
    } catch (error) {
        if (error instanceof InternalFlowiseError) throw error
        throw new InternalFlowiseError(StatusCodes.INTERNAL_SERVER_ERROR, `Error: mcpService.executeTool - ${getErrorMessage(error)}`)
    }
}

/**
 * Get connected client (for internal use)
 */
const getClient = (id: string): MCPClient | undefined => {
    return clients.get(id)
}

/**
 * Check if server is connected
 */
const isConnected = (id: string): boolean => {
    const client = clients.get(id)
    return client !== undefined && client.isConnected()
}

export default {
    list,
    create,
    getById,
    update,
    deleteServer,
    connect,
    disconnect,
    getTools,
    executeTool,
    getClient,
    isConnected
}
