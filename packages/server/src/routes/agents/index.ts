import express from 'express'
import agentsController from '../../controllers/agents'
import { checkAnyPermission, checkPermission } from '../../enterprise/rbac/PermissionCheck'

const router = express.Router()

// CREATE
router.post('/', checkPermission('agents:create'), agentsController.createAgent)

// READ
router.get('/', checkPermission('agents:view'), agentsController.getAllAgents)
router.get(['/', '/:id'], checkAnyPermission('agents:view'), agentsController.getAgentById)

// UPDATE
router.put(['/', '/:id'], checkAnyPermission('agents:update,agents:create'), agentsController.updateAgent)

// DELETE
router.delete(['/', '/:id'], checkPermission('agents:delete'), agentsController.deleteAgent)

export default router
