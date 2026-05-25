import PropTypes from 'prop-types'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDispatch } from 'react-redux'

import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Skeleton,
    Stack,
    Typography,
    Chip,
    Collapse,
    IconButton,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { styled } from '@mui/material/styles'
import { tableCellClasses } from '@mui/material/TableCell'

// Icons
import { IconTool, IconChevronsDown, IconChevronsUp, IconX, IconServer2 } from '@tabler/icons-react'

// API
import mcpApi from '@/api/mcp'

// utils
import useNotifier from '@/utils/useNotifier'

// const
import { HIDE_CANVAS_DIALOG, SHOW_CANVAS_DIALOG } from '@/store/actions'
import { closeSnackbar as closeSnackbarAction, enqueueSnackbar as enqueueSnackbarAction } from '@/store/actions'

const StyledTableCell = styled(TableCell)(({ theme }) => ({
    borderColor: theme.palette.grey[900] + 25,
    padding: '8px 16px',

    [`&.${tableCellClasses.head}`]: {
        color: theme.palette.grey[900],
        fontWeight: 600
    },
    [`&.${tableCellClasses.body}`]: {
        fontSize: 14
    }
}))

const StyledTableRow = styled(TableRow)(() => ({
    '&:last-child td, &:last-child th': {
        border: 0
    }
}))

const ToolsListDialog = ({ show, dialogProps, onCancel }) => {
    const portalElement = document.getElementById('portal')

    const theme = useTheme()
    const dispatch = useDispatch()

    useNotifier()

    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [isLoading, setLoading] = useState(false)
    const [tools, setTools] = useState([])
    const [expandedTool, setExpandedTool] = useState(null)

    useEffect(() => {
        if (show && dialogProps.serverId) {
            setLoading(true)
            mcpApi
                .getMCPServerTools(dialogProps.serverId)
                .then((response) => {
                    if (response.data) {
                        setTools(response.data.tools || [])
                    }
                })
                .catch((error) => {
                    enqueueSnackbar({
                        message: `Failed to get tools: ${
                            typeof error.response?.data === 'object' ? error.response?.data?.message : error.response?.data || error.message
                        }`,
                        options: {
                            key: new Date().getTime() + Math.random(),
                            variant: 'error',
                            persist: true,
                            action: (key) => (
                                <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                                    <IconX />
                                </Button>
                            )
                        }
                    })
                })
                .finally(() => {
                    setLoading(false)
                })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [show, dialogProps.serverId])

    useEffect(() => {
        if (show) dispatch({ type: SHOW_CANVAS_DIALOG })
        else dispatch({ type: HIDE_CANVAS_DIALOG })
        return () => dispatch({ type: HIDE_CANVAS_DIALOG })
    }, [show, dispatch])

    const toggleExpand = (toolName) => {
        setExpandedTool(expandedTool === toolName ? null : toolName)
    }

    const component = show ? (
        <Dialog fullWidth maxWidth='md' open={show} onClose={onCancel} aria-labelledby='tools-dialog-title'>
            <DialogTitle sx={{ fontSize: '1rem' }} id='tools-dialog-title'>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                    <IconTool style={{ marginRight: '10px' }} />
                    {dialogProps.title} - {dialogProps.serverName}
                </div>
            </DialogTitle>
            <DialogContent sx={{ backgroundColor: 'transparent' }}>
                <Box sx={{ p: 2 }}>
                    {isLoading ? (
                        <Stack spacing={2}>
                            <Skeleton variant='rectangular' height={50} />
                            <Skeleton variant='rectangular' height={50} />
                            <Skeleton variant='rectangular' height={50} />
                        </Stack>
                    ) : tools.length === 0 ? (
                        <Stack sx={{ alignItems: 'center', justifyContent: 'center' }} flexDirection='column'>
                            <IconServer2 size={48} style={{ opacity: 0.5, marginBottom: 10 }} />
                            <Typography>No tools available</Typography>
                            <Typography variant='body2' color='text.secondary'>
                                Connect to the server to load tools
                            </Typography>
                        </Stack>
                    ) : (
                        <TableContainer sx={{ border: 1, borderColor: theme.palette.grey[900] + 25, borderRadius: 2 }} component={Paper}>
                            <Table sx={{ minWidth: 650 }} aria-label='tools table'>
                                <TableHead sx={{ backgroundColor: theme.palette.grey[100] }}>
                                    <TableRow>
                                        <StyledTableCell sx={{ width: '25%' }}>Name</StyledTableCell>
                                        <StyledTableCell sx={{ width: '45%' }}>Description</StyledTableCell>
                                        <StyledTableCell sx={{ width: '30%' }}>Parameters</StyledTableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {tools.map((tool, index) => (
                                        <StyledTableRow key={tool.name || index}>
                                            <StyledTableCell>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <IconTool size={18} />
                                                    <Typography fontWeight={500}>{tool.name}</Typography>
                                                </Box>
                                            </StyledTableCell>
                                            <StyledTableCell>
                                                <Typography
                                                    sx={{
                                                        display: '-webkit-box',
                                                        WebkitLineClamp: 3,
                                                        WebkitBoxOrient: 'vertical',
                                                        textOverflow: 'ellipsis',
                                                        overflow: 'hidden'
                                                    }}
                                                >
                                                    {tool.description || 'No description'}
                                                </Typography>
                                            </StyledTableCell>
                                            <StyledTableCell>
                                                {tool.inputSchema &&
                                                tool.inputSchema.properties &&
                                                Object.keys(tool.inputSchema.properties).length > 0 ? (
                                                    <Box>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                            <Chip
                                                                label={`${Object.keys(tool.inputSchema.properties).length} params`}
                                                                size='small'
                                                                variant='outlined'
                                                            />
                                                            <IconButton size='small' onClick={() => toggleExpand(tool.name)}>
                                                                {expandedTool === tool.name ? (
                                                                    <IconChevronsUp size={16} />
                                                                ) : (
                                                                    <IconChevronsDown size={16} />
                                                                )}
                                                            </IconButton>
                                                        </Box>
                                                        <Collapse in={expandedTool === tool.name}>
                                                            <Box
                                                                sx={{
                                                                    mt: 1,
                                                                    p: 1,
                                                                    backgroundColor: theme.palette.grey[50],
                                                                    borderRadius: 1
                                                                }}
                                                            >
                                                                {Object.entries(tool.inputSchema.properties).map(([key, value]) => (
                                                                    <Box key={key} sx={{ mb: 0.5 }}>
                                                                        <Typography variant='body2'>
                                                                            <strong>{key}</strong>
                                                                            {value.type && (
                                                                                <span style={{ color: theme.palette.text.secondary }}>
                                                                                    {' '}
                                                                                    ({value.type})
                                                                                </span>
                                                                            )}
                                                                            {value.description && (
                                                                                <span style={{ color: theme.palette.text.secondary }}>
                                                                                    {' '}
                                                                                    - {value.description}
                                                                                </span>
                                                                            )}
                                                                        </Typography>
                                                                    </Box>
                                                                ))}
                                                            </Box>
                                                        </Collapse>
                                                    </Box>
                                                ) : (
                                                    <Chip label='No params' size='small' variant='outlined' />
                                                )}
                                            </StyledTableCell>
                                        </StyledTableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Box>
            </DialogContent>
            <DialogActions>
                <Button variant='outlined' onClick={onCancel}>
                    Close
                </Button>
            </DialogActions>
        </Dialog>
    ) : null

    return createPortal(component, portalElement)
}

ToolsListDialog.propTypes = {
    show: PropTypes.bool,
    dialogProps: PropTypes.object,
    onCancel: PropTypes.func
}

export default ToolsListDialog
