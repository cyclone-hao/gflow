import client from './client'

// MCP Server Management API

const getAllMCPServers = (params) => client.get('/mcp-servers', { params })

const getMCPServer = (id) => client.get(`/mcp-servers/${id}`)

const createMCPServer = (body) => client.post('/mcp-servers', body)

const updateMCPServer = (id, body) => client.put(`/mcp-servers/${id}`, body)

const deleteMCPServer = (id) => client.delete(`/mcp-servers/${id}`)

const connectMCPServer = (id) => client.post(`/mcp-servers/${id}/connect`)

const disconnectMCPServer = (id) => client.post(`/mcp-servers/${id}/disconnect`)

const getMCPServerTools = (id) => client.get(`/mcp-servers/${id}/tools`)

export default {
    getAllMCPServers,
    getMCPServer,
    createMCPServer,
    updateMCPServer,
    deleteMCPServer,
    connectMCPServer,
    disconnectMCPServer,
    getMCPServerTools
}
