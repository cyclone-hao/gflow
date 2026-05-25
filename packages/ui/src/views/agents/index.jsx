import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

// material-ui
import { Box, Skeleton, Stack, Typography, useTheme } from '@mui/material'

// project imports
import ErrorBoundary from '@/ErrorBoundary'
import ViewHeader from '@/layout/MainLayout/ViewHeader'
import { gridSpacing } from '@/store/constant'
import { StyledPermissionButton } from '@/ui-component/button/RBACButtons'
import MainCard from '@/ui-component/cards/MainCard'
import ConfirmDialog from '@/ui-component/dialog/ConfirmDialog'
import TablePagination, { DEFAULT_ITEMS_PER_PAGE } from '@/ui-component/pagination/TablePagination'

// components
import AgentCard from './AgentCard'
import AgentForm from './AgentForm'

// API
import agentsApi from '@/api/agents'

// Hooks
import useApi from '@/hooks/useApi'
import useConfirm from '@/hooks/useConfirm'

// icons
import { IconPlus } from '@tabler/icons-react'

// const
import { useError } from '@/store/context/ErrorContext'

// ============================== || AGENTS LIST || ============================== //

const Agents = () => {
    const navigate = useNavigate()
    const theme = useTheme()
    const { confirm } = useConfirm()
    const { error, setError } = useError()

    const [isLoading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [agents, setAgents] = useState([])

    // 表单对话框状态
    const [formOpen, setFormOpen] = useState(false)
    const [formMode, setFormMode] = useState('create')
    const [selectedAgent, setSelectedAgent] = useState(null)

    // 分页
    const [currentPage, setCurrentPage] = useState(1)
    const [pageLimit, setPageLimit] = useState(() => Number(localStorage.getItem('agentsPageSize') || DEFAULT_ITEMS_PER_PAGE))
    const [total, setTotal] = useState(0)

    const getAllAgentsApi = useApi(agentsApi.getAllAgents)
    const _createAgentApi = useApi(agentsApi.createAgent)
    const _updateAgentApi = useApi(agentsApi.updateAgent)
    const _deleteAgentApi = useApi(agentsApi.deleteAgent)

    // 加载 Agents
    const loadAgents = (page, limit) => {
        const params = {
            page: page || currentPage,
            limit: limit || pageLimit
        }
        getAllAgentsApi.request(params)
    }

    // 分页变化
    const onChange = (page, pageLimit) => {
        setCurrentPage(page)
        setPageLimit(pageLimit)
        localStorage.setItem('agentsPageSize', pageLimit)
        loadAgents(page, pageLimit)
    }

    // 搜索变化
    const onSearchChange = (event) => {
        setSearch(event.target.value)
    }

    // 过滤 Agents
    const filterAgents = (data) => {
        return (
            data?.name.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
            (data?.description && data.description.toLowerCase().indexOf(search.toLowerCase()) > -1) ||
            (data?.chatflowName && data.chatflowName.toLowerCase().indexOf(search.toLowerCase()) > -1)
        )
    }

    // 打开创建表单
    const handleCreate = () => {
        setSelectedAgent(null)
        setFormMode('create')
        setFormOpen(true)
    }

    // 打开编辑表单
    const handleEdit = (agent) => {
        setSelectedAgent(agent)
        setFormMode('edit')
        setFormOpen(true)
    }

    // 关闭表单
    const handleFormClose = () => {
        setFormOpen(false)
        setSelectedAgent(null)
    }

    // 表单提交
    const handleFormSubmit = async (agentData) => {
        try {
            if (formMode === 'create') {
                await agentsApi.createAgent(agentData)
            } else {
                await agentsApi.updateAgent(selectedAgent.id, agentData)
            }
            handleFormClose()
            loadAgents()
        } catch (err) {
            setError(err)
        }
    }

    // 删除 Agent
    const handleDelete = async (agent) => {
        const result = await confirm({
            title: '删除 Agent',
            description: `确定要删除 Agent "${agent.name}" 吗？此操作不可撤销。`,
            confirmButtonName: '删除',
            cancelButtonName: '取消'
        })

        if (result) {
            try {
                await agentsApi.deleteAgent(agent.id)
                loadAgents()
            } catch (err) {
                setError(err)
            }
        }
    }

    // 测试 Agent
    const handleTest = (agent) => {
        // 导航到 chatbot 页面进行测试
        navigate(`/chatbot/${agent.chatflowId}`)
    }

    // 点击卡片
    const handleCardClick = (agent) => {
        // 可以导航到详情页面或直接打开编辑
        handleEdit(agent)
    }

    // 初始加载
    useEffect(() => {
        loadAgents(currentPage, pageLimit)
    }, [])

    // 加载状态
    useEffect(() => {
        setLoading(getAllAgentsApi.loading)
    }, [getAllAgentsApi.loading])

    // 数据更新
    useEffect(() => {
        if (getAllAgentsApi.data) {
            const agentsData = getAllAgentsApi.data?.data || []
            const totalCount = getAllAgentsApi.data?.total || 0
            setAgents(agentsData)
            setTotal(totalCount)
        }
    }, [getAllAgentsApi.data])

    return (
        <MainCard>
            {error ? (
                <ErrorBoundary error={error} />
            ) : (
                <Stack flexDirection='column' sx={{ gap: 3 }}>
                    <ViewHeader
                        onSearchChange={onSearchChange}
                        search={true}
                        searchPlaceholder='搜索 Agent 名称或描述'
                        title='Agents'
                        description='管理您的 AI Agent，配置关联的 Chatflow'
                    >
                        <StyledPermissionButton
                            permissionId={'agents:create'}
                            variant='contained'
                            onClick={handleCreate}
                            startIcon={<IconPlus />}
                            sx={{ borderRadius: 2, height: 40 }}
                        >
                            创建 Agent
                        </StyledPermissionButton>
                    </ViewHeader>

                    {/* 加载骨架屏 */}
                    {isLoading && (
                        <Box display='grid' gridTemplateColumns='repeat(3, 1fr)' gap={gridSpacing}>
                            <Skeleton variant='rounded' height={160} />
                            <Skeleton variant='rounded' height={160} />
                            <Skeleton variant='rounded' height={160} />
                        </Box>
                    )}

                    {/* Agent 卡片列表 */}
                    {!isLoading && total > 0 && (
                        <>
                            <Box display='grid' gridTemplateColumns='repeat(3, 1fr)' gap={gridSpacing}>
                                {agents.filter(filterAgents).map((agent) => (
                                    <AgentCard
                                        key={agent.id}
                                        data={agent}
                                        onEdit={handleEdit}
                                        onDelete={handleDelete}
                                        onTest={handleTest}
                                        onClick={handleCardClick}
                                    />
                                ))}
                            </Box>
                            {/* 分页 */}
                            <TablePagination currentPage={currentPage} limit={pageLimit} total={total} onChange={onChange} />
                        </>
                    )}

                    {/* 空状态 */}
                    {!isLoading && (!agents || agents.length === 0) && (
                        <Stack sx={{ alignItems: 'center', justifyContent: 'center' }} flexDirection='column'>
                            <Box sx={{ p: 2, height: 'auto' }}>
                                <Typography sx={{ fontSize: '1.5rem', color: theme.palette.grey[500], mt: 2 }}>
                                    还没有创建任何 Agent
                                </Typography>
                                <Typography sx={{ fontSize: '1rem', color: theme.palette.grey[400], mt: 1 }}>
                                    点击上方&ldquo;创建 Agent&rdquo;按钮开始创建
                                </Typography>
                            </Box>
                        </Stack>
                    )}
                </Stack>
            )}

            {/* Agent 表单对话框 */}
            <AgentForm open={formOpen} onClose={handleFormClose} onSubmit={handleFormSubmit} initialData={selectedAgent} mode={formMode} />

            {/* 确认对话框 */}
            <ConfirmDialog />
        </MainCard>
    )
}

export default Agents
