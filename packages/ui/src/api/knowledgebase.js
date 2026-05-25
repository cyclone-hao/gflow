import client from './client'

const getAllKnowledgeBases = (params) => client.get('/knowledge-bases', { params })
const getSpecificKnowledgeBase = (id) => client.get(`/knowledge-bases/${id}`)
const createKnowledgeBase = (body) => client.post(`/knowledge-bases`, body)
const updateKnowledgeBase = (id, body) => client.put(`/knowledge-bases/${id}`, body)
const deleteKnowledgeBase = (id) => client.delete(`/knowledge-bases/${id}`)
const uploadDocument = (id, formData) => client.post(`/knowledge-bases/${id}/documents`, formData, {
    headers: {
        'Content-Type': 'multipart/form-data'
    }
})
const searchKnowledgeBase = (id, body) => client.post(`/knowledge-bases/${id}/search`, body)

export default {
    getAllKnowledgeBases,
    getSpecificKnowledgeBase,
    createKnowledgeBase,
    updateKnowledgeBase,
    deleteKnowledgeBase,
    uploadDocument,
    searchKnowledgeBase
}