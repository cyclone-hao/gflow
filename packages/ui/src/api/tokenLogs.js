import client from './client'

// 获取 token 日志列表
const getTokenLogs = (params) => client.get('/token-logs', { params })

// 获取 token 使用统计数据
const getTokenLogStats = (params) => client.get('/token-logs/stats', { params })

export default {
    getTokenLogs,
    getTokenLogStats
}