import PropTypes from 'prop-types'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

// material-ui
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    FormHelperText,
    Grid,
    InputLabel,
    MenuItem,
    Select,
    TextField,
    Typography,
    useTheme
} from '@mui/material'
import { IconX } from '@tabler/icons-react'

// project imports
import useApi from '@/hooks/useApi'
import chatflowsApi from '@/api/chatflows'
import { StyledButton } from '@/ui-component/button/StyledButton'

// =========================== || AGENT FORM || ============================ //

const AgentForm = ({ open, onClose, onSubmit, initialData, mode = 'create' }) => {
    const _theme = useTheme()
    const _navigate = useNavigate()

    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [iconSrc, setIconSrc] = useState('')
    const [color, setColor] = useState('#2196F3')
    const [chatflowId, setChatflowId] = useState('')
    const [config, setConfig] = useState('')
    const [errors, setErrors] = useState({})

    const getAllChatflowsApi = useApi(chatflowsApi.getAllChatflows)
    const [chatflows, setChatflows] = useState([])

    // 预设颜色选项
    const colorOptions = [
        { value: '#2196F3', label: '蓝色' },
        { value: '#4CAF50', label: '绿色' },
        { value: '#FF9800', label: '橙色' },
        { value: '#E91E63', label: '粉色' },
        { value: '#9C27B0', label: '紫色' },
        { value: '#00BCD4', label: '青色' },
        { value: '#795548', label: '棕色' },
        { value: '#607D8B', label: '灰蓝色' }
    ]

    // 加载 Chatflows 列表
    useEffect(() => {
        if (open) {
            getAllChatflowsApi.request({ limit: 100 })
        }
    }, [open])

    useEffect(() => {
        if (getAllChatflowsApi.data) {
            setChatflows(getAllChatflowsApi.data?.data || [])
        }
    }, [getAllChatflowsApi.data])

    // 初始化表单数据
    useEffect(() => {
        if (initialData && mode === 'edit') {
            setName(initialData.name || '')
            setDescription(initialData.description || '')
            setIconSrc(initialData.iconSrc || '')
            setColor(initialData.color || '#2196F3')
            setChatflowId(initialData.chatflowId || '')
            setConfig(initialData.config ? JSON.stringify(initialData.config, null, 2) : '')
        } else {
            // 创建模式时清空表单
            setName('')
            setDescription('')
            setIconSrc('')
            setColor('#2196F3')
            setChatflowId('')
            setConfig('')
        }
        setErrors({})
    }, [initialData, mode, open])

    // 验证表单
    const validateForm = () => {
        const newErrors = {}
        if (!name.trim()) {
            newErrors.name = '名称是必填项'
        }
        if (!chatflowId) {
            newErrors.chatflowId = '必须选择关联的 Chatflow'
        }
        if (config) {
            try {
                JSON.parse(config)
            } catch (e) {
                newErrors.config = '配置必须是有效的 JSON 格式'
            }
        }
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    // 提交表单
    const handleSubmit = () => {
        if (!validateForm()) return

        const agentData = {
            name: name.trim(),
            description: description.trim(),
            iconSrc: iconSrc.trim(),
            color,
            chatflowId,
            config: config ? JSON.parse(config) : {}
        }

        onSubmit(agentData)
    }

    // 关闭对话框
    const handleClose = () => {
        onClose()
    }

    return (
        <Dialog fullWidth maxWidth='md' open={open} onClose={handleClose} aria-labelledby='agent-form-dialog-title'>
            <DialogTitle id='agent-form-dialog-title'>
                <Typography variant='h3'>{mode === 'create' ? '创建 Agent' : '编辑 Agent'}</Typography>
            </DialogTitle>
            <DialogContent>
                <Box sx={{ pt: 2 }}>
                    <Grid container spacing={3}>
                        {/* 名称 */}
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label='名称'
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                error={Boolean(errors.name)}
                                helperText={errors.name}
                                required
                            />
                        </Grid>

                        {/* 描述 */}
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label='描述'
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                multiline
                                rows={3}
                                placeholder='描述 Agent 的功能和用途'
                            />
                        </Grid>

                        {/* 图标 URL */}
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label='图标 URL'
                                value={iconSrc}
                                onChange={(e) => setIconSrc(e.target.value)}
                                placeholder='可选，提供图标图片 URL'
                            />
                        </Grid>

                        {/* 颜色 */}
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>颜色</InputLabel>
                                <Select value={color} onChange={(e) => setColor(e.target.value)} label='颜色'>
                                    {colorOptions.map((option) => (
                                        <MenuItem key={option.value} value={option.value}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Box
                                                    sx={{
                                                        width: 20,
                                                        height: 20,
                                                        borderRadius: '50%',
                                                        background: option.value
                                                    }}
                                                />
                                                {option.label}
                                            </Box>
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>

                        {/* 关联 Chatflow */}
                        <Grid item xs={12}>
                            <FormControl fullWidth error={Boolean(errors.chatflowId)}>
                                <InputLabel required>关联 Chatflow</InputLabel>
                                <Select value={chatflowId} onChange={(e) => setChatflowId(e.target.value)} label='关联 Chatflow'>
                                    {chatflows.map((flow) => (
                                        <MenuItem key={flow.id} value={flow.id}>
                                            {flow.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                                {errors.chatflowId && <FormHelperText>{errors.chatflowId}</FormHelperText>}
                            </FormControl>
                        </Grid>

                        {/* 配置 JSON */}
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label='配置 (JSON)'
                                value={config}
                                onChange={(e) => setConfig(e.target.value)}
                                multiline
                                rows={5}
                                placeholder='可选，Agent 的额外配置参数 (JSON 格式)'
                                error={Boolean(errors.config)}
                                helperText={errors.config || '例如: {"temperature": 0.7, "maxTokens": 1000}'}
                            />
                        </Grid>
                    </Grid>
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose} startIcon={<IconX />}>
                    取消
                </Button>
                <StyledButton variant='contained' onClick={handleSubmit}>
                    {mode === 'create' ? '创建' : '保存'}
                </StyledButton>
            </DialogActions>
        </Dialog>
    )
}

AgentForm.propTypes = {
    open: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSubmit: PropTypes.func.isRequired,
    initialData: PropTypes.object,
    mode: PropTypes.oneOf(['create', 'edit'])
}

export default AgentForm
