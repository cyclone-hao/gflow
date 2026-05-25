import express from 'express'
import mcpController from '../../controllers/mcp'
import { checkAnyPermission, checkPermission } from '../../enterprise/rbac/PermissionCheck'

const router = express.Router()

// GET /api/mcp-servers - List all MCP servers
router.get('/', checkPermission('tools:view'), mcpController.listMCPServers)

// POST /api/mcp-servers - Create a new MCP server
router.post('/', checkPermission('tools:create'), mcpController.createMCPServer)

// GET /api/mcp-servers/:id - Get MCP server by ID
router.get('/:id', checkPermission('tools:view'), mcpController.getMCPServerById)

// PUT /api/mcp-servers/:id - Update MCP server
router.put('/:id', checkAnyPermission('tools:update,tools:create'), mcpController.updateMCPServer)

// DELETE /api/mcp-servers/:id - Delete MCP server
router.delete('/:id', checkPermission('tools:delete'), mcpController.deleteMCPServer)

// POST /api/mcp-servers/:id/connect - Connect to MCP server
router.post('/:id/connect', checkAnyPermission('tools:update,tools:create'), mcpController.connectServer)

// POST /api/mcp-servers/:id/disconnect - Disconnect from MCP server
router.post('/:id/disconnect', checkAnyPermission('tools:update,tools:create'), mcpController.disconnectServer)

// GET /api/mcp-servers/:id/tools - Get available tools
router.get('/:id/tools', checkPermission('tools:view'), mcpController.getServerTools)

// POST /api/mcp-servers/:id/execute - Execute a tool
router.post('/:id/execute', checkAnyPermission('tools:update,tools:create'), mcpController.executeTool)

export default router
