/* eslint-disable */
import express from 'express'
import tokenLogsController from '../../controllers/tokenLogs'
import { checkPermission } from '../../enterprise/rbac/PermissionCheck'

const router = express.Router()

// READ
router.get('/', checkPermission('token-logs:view'), tokenLogsController.listTokenLogs)
router.get('/stats', checkPermission('token-logs:view'), tokenLogsController.getTokenLogStats)

export default router
