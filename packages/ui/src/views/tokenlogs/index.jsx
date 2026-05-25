import { useEffect, useState, forwardRef } from 'react'
import PropTypes from 'prop-types'
import moment from 'moment'

// material-ui
import {
    Box,
    Skeleton,
    Stack,
    Select,
    MenuItem,
    ListItemButton,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Card,
    CardContent,
    Chip,
    Grid,
    IconButton,
    FormControl,
    InputLabel,
    useTheme
} from '@mui/material'
import { useSelector } from 'react-redux'

// recharts
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

// project imports
import MainCard from '@/ui-component/cards/MainCard'
import DatePicker from 'react-datepicker'
import { gridSpacing } from '@/store/constant'
import { StyledTableCell, StyledTableRow } from '@/ui-component/table/TableStyles'
import ViewHeader from '@/layout/MainLayout/ViewHeader'
import ErrorBoundary from '@/ErrorBoundary'
import TablePagination, { DEFAULT_ITEMS_PER_PAGE } from '@/ui-component/pagination/TablePagination'

// API
import tokenLogsApi from '@/api/tokenLogs'
import agentsApi from '@/api/agents'
import useApi from '@/hooks/useApi'

// icons
import { IconRefresh } from '@tabler/icons-react'

// hooks
import { useError } from '@/store/context/ErrorContext'

import 'react-datepicker/dist/react-datepicker.css'

const DatePickerCustomInput = forwardRef(function DatePickerCustomInput({ value, onClick }, ref) {
    return (
        <ListItemButton style={{ borderRadius: 15, border: '1px solid #e0e0e0' }} onClick={onClick} ref={ref}>
            {value}
        </ListItemButton>
    )
})

DatePickerCustomInput.propTypes = {
    value: PropTypes.string,
    onClick: PropTypes.func
}

// 统计卡片组件
const StatCard = ({ title, value, subtitle, color }) => {
    const theme = useTheme()
    return (
        <Card sx={{ height: '100%', borderRadius: 2 }}>
            <CardContent>
                <Typography variant='body2' color='text.secondary' gutterBottom>
                    {title}
                </Typography>
                <Typography variant='h4' sx={{ color: color || theme.palette.primary.main, fontWeight: 'bold' }}>
                    {value}
                </Typography>
                {subtitle && (
                    <Typography variant='body2' color='text.secondary'>
                        {subtitle}
                    </Typography>
                )}
            </CardContent>
        </Card>
    )
}

StatCard.propTypes = {
    title: PropTypes.string,
    value: PropTypes.string,
    subtitle: PropTypes.string,
    color: PropTypes.string
}

const TokenLogs = () => {
    const theme = useTheme()
    const customization = useSelector((state) => state.customization)
    const { error } = useError()

    const [isLoading, setLoading] = useState(true)
    const [logsData, setLogsData] = useState([])
    const [statsData, setStatsData] = useState(null)
    const [agents, setAgents] = useState([])

    // 时间范围
    const [startDate, setStartDate] = useState(() => {
        const date = new Date()
        date.setDate(date.getDate() - 7)
        return date
    })
    const [endDate, setEndDate] = useState(new Date())

    // 过滤条件
    const [selectedAgent, setSelectedAgent] = useState('')
    const [selectedProvider, setSelectedProvider] = useState('')

    // 分页
    const [currentPage, setCurrentPage] = useState(1)
    const [pageLimit, setPageLimit] = useState(DEFAULT_ITEMS_PER_PAGE)
    const [total, setTotal] = useState(0)

    // API hooks
    const getTokenLogsApi = useApi(tokenLogsApi.getTokenLogs)
    const getStatsApi = useApi(tokenLogsApi.getTokenLogStats)
    const getAgentsApi = useApi(agentsApi.getAllAgents)

    // 加载 agents 列表
    useEffect(() => {
        getAgentsApi.request({ page: 1, limit: 100 })
    }, [])

    // 加载日志和统计数据
    const loadData = (page, limit) => {
        const params = {
            page: page || currentPage,
            limit: limit || pageLimit,
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString()
        }
        if (selectedAgent) {
            params.agentId = selectedAgent
        }
        if (selectedProvider) {
            params.provider = selectedProvider
        }
        getTokenLogsApi.request(params)
        getStatsApi.request(params)
    }

    // 初始加载
    useEffect(() => {
        loadData(currentPage, pageLimit)
    }, [])

    // 加载状态
    useEffect(() => {
        setLoading(getTokenLogsApi.loading || getStatsApi.loading)
    }, [getTokenLogsApi.loading, getStatsApi.loading])

    // 日志数据更新
    useEffect(() => {
        if (getTokenLogsApi.data) {
            setLogsData(getTokenLogsApi.data?.data || [])
            setTotal(getTokenLogsApi.data?.total || 0)
        }
    }, [getTokenLogsApi.data])

    // 统计数据更新
    useEffect(() => {
        if (getStatsApi.data) {
            setStatsData(getStatsApi.data)
        }
    }, [getStatsApi.data])

    // Agents 数据更新
    useEffect(() => {
        if (getAgentsApi.data) {
            setAgents(getAgentsApi.data?.data || [])
        }
    }, [getAgentsApi.data])

    // 时间变化处理
    const onStartDateSelected = (date) => {
        setStartDate(date)
        setCurrentPage(1)
    }

    const onEndDateSelected = (date) => {
        setEndDate(date)
        setCurrentPage(1)
    }

    // Agent 选择变化
    const handleAgentChange = (event) => {
        setSelectedAgent(event.target.value)
        setCurrentPage(1)
    }

    // Provider 选择变化
    const handleProviderChange = (event) => {
        setSelectedProvider(event.target.value)
        setCurrentPage(1)
    }

    // 分页变化
    const onChange = (page, limit) => {
        setCurrentPage(page)
        setPageLimit(limit)
        loadData(page, limit)
    }

    // 刷新数据
    const handleRefresh = () => {
        loadData(currentPage, pageLimit)
    }

    // 格式化日期时间
    const formatDateTime = (date) => {
        return moment(date).format('YYYY-MM-DD HH:mm:ss')
    }

    // 格式化成本
    const formatCost = (cost) => {
        if (!cost || cost === 0) return '$0.00'
        return `$${parseFloat(cost).toFixed(4)}`
    }

    // 格式化数字
    const formatNumber = (num) => {
        if (!num) return '0'
        return num.toLocaleString()
    }

    // 获取所有 providers（从统计数据）
    const providers = statsData?.byProvider?.map(p => p.provider) || []

    // 图表数据准备
    const chartData = statsData?.byProvider?.map(stat => ({
        provider: stat.provider,
        inputTokens: stat.inputTokens,
        outputTokens: stat.outputTokens,
        totalTokens: stat.totalTokens
    })) || []

    // 获取 provider 显示颜色
    const getProviderColor = (provider) => {
        const colors = {
            'openai': '#10a37f',
            'anthropic': '#d97706',
            'azure': '#0078d4',
            'google': '#4285f4',
            'groq': '#f55036',
            'cohere': '#39594d'
        }
        return colors[provider?.toLowerCase()] || theme.palette.primary.main
    }

    return (
        <MainCard>
            {error ? (
                <ErrorBoundary error={error} />
            ) : (
                <Stack flexDirection='column' sx={{ gap: gridSpacing }}>
                    <ViewHeader title='Token Logs' description='查看 Token 使用记录和统计数据'>
                        <IconButton
                            sx={{
                                borderRadius: 2,
                                height: '100%',
                                color: theme.palette.secondary.main,
                                '&:hover': {
                                    backgroundColor: 'rgba(0, 0, 0, 0.04)',
                                    color: theme.palette.secondary.dark
                                }
                            }}
                            onClick={handleRefresh}
                            title='刷新'
                        >
                            <IconRefresh />
                        </IconButton>
                    </ViewHeader>

                    {isLoading ? (
                        <Box display='flex' flexDirection='column' gap={gridSpacing}>
                            <Skeleton width='25%' height={32} />
                            <Skeleton variant='rounded' height={100} />
                            <Skeleton variant='rounded' height={300} />
                        </Box>
                    ) : (
                        <>
                            {/* 时间范围和过滤器 */}
                            <Stack sx={{ alignItems: 'center', justifyContent: 'flex-start', gap: 2 }} flexDirection='row'>
                                <Stack sx={{ alignItems: 'center', gap: 1 }} flexDirection='row'>
                                    <Typography variant='body2'>开始:</Typography>
                                    <DatePicker
                                        selected={startDate}
                                        onChange={(date) => onStartDateSelected(date)}
                                        selectsStart
                                        startDate={startDate}
                                        endDate={endDate}
                                        maxDate={endDate}
                                        dateFormat='yyyy-MM-dd'
                                        customInput={<DatePickerCustomInput />}
                                    />
                                </Stack>
                                <Stack sx={{ alignItems: 'center', gap: 1 }} flexDirection='row'>
                                    <Typography variant='body2'>结束:</Typography>
                                    <DatePicker
                                        selected={endDate}
                                        onChange={(date) => onEndDateSelected(date)}
                                        selectsEnd
                                        startDate={startDate}
                                        endDate={endDate}
                                        minDate={startDate}
                                        maxDate={new Date()}
                                        dateFormat='yyyy-MM-dd'
                                        customInput={<DatePickerCustomInput />}
                                    />
                                </Stack>
                                <FormControl size='small' sx={{ minWidth: 150 }}>
                                    <InputLabel>Agent</InputLabel>
                                    <Select
                                        value={selectedAgent}
                                        label='Agent'
                                        onChange={handleAgentChange}
                                    >
                                        <MenuItem value=''>全部</MenuItem>
                                        {agents.map((agent) => (
                                            <MenuItem key={agent.id} value={agent.id}>
                                                {agent.name}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                <FormControl size='small' sx={{ minWidth: 150 }}>
                                    <InputLabel>Provider</InputLabel>
                                    <Select
                                        value={selectedProvider}
                                        label='Provider'
                                        onChange={handleProviderChange}
                                    >
                                        <MenuItem value=''>全部</MenuItem>
                                        {providers.map((provider) => (
                                            <MenuItem key={provider} value={provider}>
                                                {provider}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Stack>

                            {/* 统计卡片 */}
                            {statsData && (
                                <Grid container spacing={gridSpacing}>
                                    <Grid item xs={12} sm={6} md={3}>
                                        <StatCard
                                            title='输入 Tokens'
                                            value={formatNumber(statsData.total?.inputTokens)}
                                            subtitle='累计'
                                        />
                                    </Grid>
                                    <Grid item xs={12} sm={6} md={3}>
                                        <StatCard
                                            title='输出 Tokens'
                                            value={formatNumber(statsData.total?.outputTokens)}
                                            subtitle='累计'
                                        />
                                    </Grid>
                                    <Grid item xs={12} sm={6} md={3}>
                                        <StatCard
                                            title='总 Tokens'
                                            value={formatNumber(statsData.total?.totalTokens)}
                                            subtitle='累计'
                                            color={theme.palette.success.main}
                                        />
                                    </Grid>
                                    <Grid item xs={12} sm={6} md={3}>
                                        <StatCard
                                            title='估算成本'
                                            value={formatCost(statsData.total?.estimatedCost)}
                                            subtitle='美元'
                                            color={theme.palette.warning.main}
                                        />
                                    </Grid>
                                </Grid>
                            )}

                            {/* 图表 */}
                            {chartData.length > 0 && (
                                <Paper sx={{ p: 2, borderRadius: 2, height: 300 }}>
                                    <Typography variant='h6' gutterBottom>
                                        按 Provider Token 使用量
                                    </Typography>
                                    <ResponsiveContainer width='100%' height={250}>
                                        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray='3 3' />
                                            <XAxis dataKey='provider' />
                                            <YAxis />
                                            <Tooltip formatter={(value) => formatNumber(value)} />
                                            <Legend />
                                            <Bar dataKey='inputTokens' name='输入 Tokens' fill={theme.palette.primary.main} />
                                            <Bar dataKey='outputTokens' name='输出 Tokens' fill={theme.palette.secondary.main} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </Paper>
                            )}

                            {/* 日志列表表格 */}
                            {logsData.length > 0 ? (
                                <>
                                    <TableContainer
                                        sx={{ border: 1, borderColor: theme.palette.grey[900] + 25, borderRadius: 2 }}
                                        component={Paper}
                                    >
                                        <Table sx={{ minWidth: 650 }}>
                                            <TableHead
                                                sx={{
                                                    backgroundColor: customization.isDarkMode
                                                        ? theme.palette.common.black
                                                        : theme.palette.grey[100],
                                                    height: 56
                                                }}
                                            >
                                                <TableRow>
                                                    <TableCell>时间</TableCell>
                                                    <TableCell>Provider</TableCell>
                                                    <TableCell>Model</TableCell>
                                                    <TableCell align='right'>输入 Tokens</TableCell>
                                                    <TableCell align='right'>输出 Tokens</TableCell>
                                                    <TableCell align='right'>总 Tokens</TableCell>
                                                    <TableCell align='right'>成本</TableCell>
                                                    <TableCell>Agent</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {logsData.map((log) => (
                                                    <StyledTableRow key={log.id}>
                                                        <StyledTableCell>
                                                            {formatDateTime(log.createdDate)}
                                                        </StyledTableCell>
                                                        <StyledTableCell>
                                                            <Chip
                                                                size='small'
                                                                label={log.provider}
                                                                sx={{
                                                                    backgroundColor: getProviderColor(log.provider),
                                                                    color: 'white'
                                                                }}
                                                            />
                                                        </StyledTableCell>
                                                        <StyledTableCell>{log.model}</StyledTableCell>
                                                        <StyledTableCell align='right'>
                                                            {formatNumber(log.inputTokens)}
                                                        </StyledTableCell>
                                                        <StyledTableCell align='right'>
                                                            {formatNumber(log.outputTokens)}
                                                        </StyledTableCell>
                                                        <StyledTableCell align='right'>
                                                            {formatNumber(log.totalTokens)}
                                                        </StyledTableCell>
                                                        <StyledTableCell align='right'>
                                                            {formatCost(log.estimatedCost)}
                                                        </StyledTableCell>
                                                        <StyledTableCell>
                                                            {log.agentId ? (
                                                                agents.find(a => a.id === log.agentId)?.name || log.agentId
                                                            ) : (
                                                                '-'
                                                            )}
                                                        </StyledTableCell>
                                                    </StyledTableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                    <TablePagination currentPage={currentPage} limit={pageLimit} total={total} onChange={onChange} />
                                </>
                            ) : (
                                <Stack sx={{ alignItems: 'center', justifyContent: 'center' }} flexDirection='column'>
                                    <Box sx={{ p: 2, height: 'auto' }}>
                                        <Typography sx={{ fontSize: '1.5rem', color: theme.palette.grey[500], mt: 2 }}>
                                            暂无 Token 使用记录
                                        </Typography>
                                        <Typography sx={{ fontSize: '1rem', color: theme.palette.grey[400], mt: 1 }}>
                                            请调整时间范围或过滤条件查看更多数据
                                        </Typography>
                                    </Box>
                                </Stack>
                            )}
                        </>
                    )}
                </Stack>
            )}
        </MainCard>
    )
}

export default TokenLogs