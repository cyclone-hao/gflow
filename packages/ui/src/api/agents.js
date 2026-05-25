import client from './client'

// 获取所有 Agent
const getAllAgents = (params) => client.get('/agents', { params })

// 获取单个 Agent
const getSpecificAgent = (id) => client.get(`/agents/${id}`)

// 创建 Agent
const createAgent = (body) => client.post('/agents', body)

// 更新 Agent
const updateAgent = (id, body) => client.put(`/agents/${id}`, body)

// 删除 Agent
const deleteAgent = (id) => client.delete(`/agents/${id}`)

// 测试 Agent
const testAgent = (id, body) => client.post(`/agents/${id}/test`, body)

export default {
    getAllAgents,
    getSpecificAgent,
    createAgent,
    updateAgent,
    deleteAgent,
    testAgent
}
