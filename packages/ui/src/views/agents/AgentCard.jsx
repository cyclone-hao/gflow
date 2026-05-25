import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'
import { useState } from 'react'

// material-ui
import { styled } from '@mui/material/styles'
import { Box, Grid, IconButton, Tooltip, Typography, useTheme, Menu, MenuItem } from '@mui/material'
import { IconDotsVertical, IconEdit, IconTrash, IconPlayerPlay } from '@tabler/icons-react'

// project imports
import MainCard from '@/ui-component/cards/MainCard'

const CardWrapper = styled(MainCard)(({ theme }) => ({
    background: theme.palette.card.main,
    color: theme.darkTextPrimary,
    overflow: 'auto',
    position: 'relative',
    boxShadow: '0 2px 14px 0 rgb(32 40 45 / 8%)',
    cursor: 'pointer',
    '&:hover': {
        background: theme.palette.card.hover,
        boxShadow: '0 2px 14px 0 rgb(32 40 45 / 20%)'
    },
    height: '100%',
    minHeight: '160px',
    maxHeight: '300px',
    width: '100%',
    overflowWrap: 'break-word',
    whiteSpace: 'pre-line'
}))

// =========================== || AGENT CARD || ============================ //

const AgentCard = ({ data, onEdit, onDelete, onTest, onClick }) => {
    const theme = useTheme()
    const _customization = useSelector((state) => state.customization)
    const [anchorEl, setAnchorEl] = useState(null)

    const handleClick = (event) => {
        event.stopPropagation()
        setAnchorEl(event.currentTarget)
    }

    const handleClose = () => {
        setAnchorEl(null)
    }

    const handleEdit = (event) => {
        event.stopPropagation()
        handleClose()
        onEdit && onEdit(data)
    }

    const handleDelete = (event) => {
        event.stopPropagation()
        handleClose()
        onDelete && onDelete(data)
    }

    const handleTest = (event) => {
        event.stopPropagation()
        handleClose()
        onTest && onTest(data)
    }

    // 根据图标类型获取显示
    const getIconDisplay = () => {
        if (data.iconSrc) {
            return (
                <Box
                    sx={{
                        width: 35,
                        height: 35,
                        display: 'flex',
                        flexShrink: 0,
                        marginRight: 10,
                        borderRadius: '50%',
                        backgroundImage: `url(${data.iconSrc})`,
                        backgroundSize: 'contain',
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'center center'
                    }}
                />
            )
        }
        if (data.color) {
            return (
                <Box
                    sx={{
                        width: 35,
                        height: 35,
                        display: 'flex',
                        flexShrink: 0,
                        marginRight: 10,
                        borderRadius: '50%',
                        background: data.color
                    }}
                />
            )
        }
        return null
    }

    return (
        <CardWrapper
            content={false}
            onClick={() => onClick && onClick(data)}
            sx={{ border: 1, borderColor: theme.palette.grey[900] + 25, borderRadius: 2 }}
        >
            <Box sx={{ height: '100%', p: 2.25 }}>
                <Grid container justifyContent='space-between' direction='column' sx={{ height: '100%', gap: 3 }}>
                    <Box display='flex' flexDirection='column' sx={{ width: '100%' }}>
                        <Box
                            sx={{
                                width: '100%',
                                display: 'flex',
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                overflow: 'hidden'
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}>
                                {getIconDisplay()}
                                <Typography
                                    sx={{
                                        display: '-webkit-box',
                                        fontSize: '1.25rem',
                                        fontWeight: 500,
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        textOverflow: 'ellipsis',
                                        overflow: 'hidden'
                                    }}
                                >
                                    {data.name}
                                </Typography>
                            </Box>
                            <IconButton size='small' onClick={handleClick}>
                                <IconDotsVertical />
                            </IconButton>
                            <Menu
                                anchorEl={anchorEl}
                                open={Boolean(anchorEl)}
                                onClose={handleClose}
                                anchorOrigin={{
                                    vertical: 'bottom',
                                    horizontal: 'right'
                                }}
                                transformOrigin={{
                                    vertical: 'top',
                                    horizontal: 'right'
                                }}
                            >
                                <MenuItem onClick={handleTest}>
                                    <IconPlayerPlay size={18} style={{ marginRight: 8 }} />
                                    测试
                                </MenuItem>
                                <MenuItem onClick={handleEdit}>
                                    <IconEdit size={18} style={{ marginRight: 8 }} />
                                    编辑
                                </MenuItem>
                                <MenuItem onClick={handleDelete}>
                                    <IconTrash size={18} style={{ marginRight: 8 }} />
                                    删除
                                </MenuItem>
                            </Menu>
                        </Box>
                        {data.description && (
                            <Typography
                                sx={{
                                    display: '-webkit-box',
                                    marginTop: 10,
                                    overflowWrap: 'break-word',
                                    WebkitLineClamp: 3,
                                    WebkitBoxOrient: 'vertical',
                                    textOverflow: 'ellipsis',
                                    overflow: 'hidden',
                                    color: theme.palette.grey[500]
                                }}
                            >
                                {data.description}
                            </Typography>
                        )}
                    </Box>
                    {/* 显示关联的 Chatflow */}
                    {data.chatflowName && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Tooltip title={`关联 Chatflow: ${data.chatflowName}`} placement='top'>
                                <Typography
                                    sx={{
                                        fontSize: '0.85rem',
                                        color: theme.palette.primary.main,
                                        fontWeight: 500
                                    }}
                                >
                                    Chatflow: {data.chatflowName}
                                </Typography>
                            </Tooltip>
                        </Box>
                    )}
                </Grid>
            </Box>
        </CardWrapper>
    )
}

AgentCard.propTypes = {
    data: PropTypes.object.isRequired,
    onEdit: PropTypes.func,
    onDelete: PropTypes.func,
    onTest: PropTypes.func,
    onClick: PropTypes.func
}

export default AgentCard
