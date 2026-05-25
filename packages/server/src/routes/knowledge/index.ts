/* eslint-disable */
import express from 'express'
import multer from 'multer'
import knowledgeController from '../../controllers/knowledge'
import { checkAnyPermission, checkPermission } from '../../enterprise/rbac/PermissionCheck'

const router = express.Router()

// Configure multer for file uploads
const storage = multer.memoryStorage()
const upload = multer({ storage })

// CREATE
router.post('/', checkPermission('knowledge:create'), knowledgeController.createKnowledgeBase)

// READ
router.get('/', checkPermission('knowledge:view'), knowledgeController.getAllKnowledgeBases)
router.get(['/', '/:id'], checkAnyPermission('knowledge:view'), knowledgeController.getKnowledgeBaseById)

// UPDATE
router.put(['/', '/:id'], checkAnyPermission('knowledge:update,knowledge:create'), knowledgeController.updateKnowledgeBase)

// DELETE
router.delete(['/', '/:id'], checkPermission('knowledge:delete'), knowledgeController.deleteKnowledgeBase)

// DOCUMENT ROUTES
router.get('/:id/documents', checkPermission('knowledge:view'), knowledgeController.getDocuments)
router.post('/:id/documents', checkPermission('knowledge:update'), upload.single('file'), knowledgeController.uploadDocument)
router.delete('/:id/documents/:documentId', checkPermission('knowledge:delete'), knowledgeController.deleteDocument)

// SEARCH
router.post('/:id/search', checkPermission('knowledge:view'), knowledgeController.searchKnowledge)

export default router
