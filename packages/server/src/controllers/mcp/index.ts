import { NextFunction, Request, Response } from 'express'
import { StatusCodes } from 'http-status-codes'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import mcpService from '../../services/mcp'

/**
 * GET /api/mcp-servers - List all MCP servers
 */
const listMCPServers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.listMCPServers - workspace not found!')
        }
        const apiResponse = await mcpService.list(workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

/**
 * POST /api/mcp-servers - Create a new MCP server
 */
const createMCPServer = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.createMCPServer - body not provided!')
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.createMCPServer - workspace not found!')
        }
        const { name, description, iconSrc, command, args, env } = req.body
        if (!name || !command) {
            throw new InternalFlowiseError(StatusCodes.BAD_REQUEST, 'Error: mcpController.createMCPServer - name and command are required!')
        }
        const apiResponse = await mcpService.create(workspaceId, {
            name,
            description,
            iconSrc,
            command,
            args,
            env
        })
        return res.status(StatusCodes.CREATED).json(apiResponse)
    } catch (error) {
        next(error)
    }
}

/**
 * GET /api/mcp-servers/:id - Get MCP server by ID
 */
const getMCPServerById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.getMCPServerById - id not provided!')
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.getMCPServerById - workspace not found!')
        }
        const apiResponse = await mcpService.getById(req.params.id, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

/**
 * PUT /api/mcp-servers/:id - Update MCP server
 */
const updateMCPServer = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.updateMCPServer - id not provided!')
        }
        if (!req.body) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.updateMCPServer - body not provided!')
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.updateMCPServer - workspace not found!')
        }
        const { name, description, iconSrc, command, args, env } = req.body
        const apiResponse = await mcpService.update(req.params.id, workspaceId, {
            name,
            description,
            iconSrc,
            command,
            args,
            env
        })
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

/**
 * DELETE /api/mcp-servers/:id - Delete MCP server
 */
const deleteMCPServer = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.deleteMCPServer - id not provided!')
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.deleteMCPServer - workspace not found!')
        }
        await mcpService.deleteServer(req.params.id, workspaceId)
        return res.json({ message: 'MCP server deleted successfully' })
    } catch (error) {
        next(error)
    }
}

/**
 * POST /api/mcp-servers/:id/connect - Connect to MCP server
 */
const connectServer = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.connectServer - id not provided!')
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.connectServer - workspace not found!')
        }
        const apiResponse = await mcpService.connect(req.params.id, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

/**
 * POST /api/mcp-servers/:id/disconnect - Disconnect from MCP server
 */
const disconnectServer = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.disconnectServer - id not provided!')
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.disconnectServer - workspace not found!')
        }
        // First verify server belongs to workspace
        await mcpService.getById(req.params.id, workspaceId)
        await mcpService.disconnect(req.params.id)
        return res.json({ message: 'MCP server disconnected successfully' })
    } catch (error) {
        next(error)
    }
}

/**
 * GET /api/mcp-servers/:id/tools - Get available tools from MCP server
 */
const getServerTools = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.getServerTools - id not provided!')
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.getServerTools - workspace not found!')
        }
        const apiResponse = await mcpService.getTools(req.params.id, workspaceId)
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

/**
 * POST /api/mcp-servers/:id/execute - Execute a tool on MCP server
 */
const executeTool = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.params.id) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.executeTool - id not provided!')
        }
        if (!req.body) {
            throw new InternalFlowiseError(StatusCodes.PRECONDITION_FAILED, 'Error: mcpController.executeTool - body not provided!')
        }
        const workspaceId = req.user?.activeWorkspaceId
        if (!workspaceId) {
            throw new InternalFlowiseError(StatusCodes.NOT_FOUND, 'Error: mcpController.executeTool - workspace not found!')
        }
        const { toolName, args } = req.body
        if (!toolName) {
            throw new InternalFlowiseError(StatusCodes.BAD_REQUEST, 'Error: mcpController.executeTool - toolName is required!')
        }
        const apiResponse = await mcpService.executeTool(req.params.id, workspaceId, toolName, args || {})
        return res.json(apiResponse)
    } catch (error) {
        next(error)
    }
}

export default {
    listMCPServers,
    createMCPServer,
    getMCPServerById,
    updateMCPServer,
    deleteMCPServer,
    connectServer,
    disconnectServer,
    getServerTools,
    executeTool
}
