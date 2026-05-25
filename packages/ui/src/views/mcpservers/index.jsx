import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'

// material-ui
import { Box, Button, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Skeleton, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'

// project imports
import ErrorBoundary from '@/ErrorBoundary'
import ViewHeader from '@/layout/MainLayout/ViewHeader'
import { useError } from '@/store/context/ErrorContext'
import { StyledPermissionButton } from '@/ui-component/button/RBACButtons'
import MainCard from '@/ui-component/cards/MainCard'
import TablePagination, { DEFAULT_ITEMS_PER_PAGE } from '@/ui-component/pagination/TablePagination'
import MCPServerCard from '@/views/mcpservers/MCPServerCard'
import MCPServerDialog from '@/views/mcpservers/MCPServerDialog'
import ToolsListDialog from '@/views/mcpservers/ToolsListDialog'
import ConfirmDialog from '@/ui-component/dialog/ConfirmDialog'

// API
import mcpApi from '@/api/mcp'
import { useAuth } from '@/hooks/useAuth'
import useApi from '@/hooks/useApi'

// icons
import { IconDotsVertical, IconEdit, IconPlus, IconTrash, IconX, IconLink, IconLinkOff, IconTool } from '@tabler/icons-react'
import mcp_empty from '@/assets/images/doc_store_empty.svg'

// const
import { gridSpacing, MCP_SERVER_STATUS } from '@/store/constant'
import { closeSnackbar as closeSnackbarAction, enqueueSnackbar as enqueueSnackbarAction } from '@/store/actions'

// utils
import useNotifier from '@/utils/useNotifier'

// ==============================|| MCP Servers ||============================== //

const getActionButtonSx = (theme) => ({
    p: 0.5,
    color: theme.palette.text.primary,
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.background.default : theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
    '&:hover': {
        backgroundColor: theme.palette.action.hover,
        borderColor: theme.palette.text.secondary
    }
})

const MCPServers = () => {
    const theme = useTheme()
    const dispatch = useDispatch()
    const { hasPermission } = useAuth()
    const getAllMCPServersApi = useApi(mcpApi.getAllMCPServers)
    const { error, setError } = useError()
    useNotifier()

    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [isLoading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [showDialog, setShowDialog] = useState(false)
    const [dialogProps, setDialogProps] = useState({})
    const [mcpServers, setMCPServers] = useState([])
    const [actionMenuAnchorEl, setActionMenuAnchorEl] = useState(null)
    const [selectedServer, setSelectedServer] = useState(null)
    const [showDeleteDialog, setShowDeleteDialog] = useState(false)
    const [deleteDialogProps, setDeleteDialogProps] = useState({})
    const [showToolsDialog, setShowToolsDialog] = useState(false)
    const [toolsDialogProps, setToolsDialogProps] = useState({})
    const [connectingServerId, setConnectingServerId] = useState(null)

    const canCreateMCPServer = hasPermission('mcpServers:create')
    const canUpdateMCPServer = hasPermission('mcpServers:update')
    const canDeleteMCPServer = hasPermission('mcpServers:delete')
    const canManageMCPServer = canCreateMCPServer || canUpdateMCPServer || canDeleteMCPServer
    const isActionMenuOpen = Boolean(actionMenuAnchorEl)

    function filterMCPServers(data) {
        return (
            data.name.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
            (data.description && data.description.toLowerCase().indexOf(search.toLowerCase()) > -1)
        )
    }

    const onSearchChange = (event) => {
        setSearch(event.target.value)
    }

    const addNew = () => {
        const dialogProp = {
            title: 'Add New MCP Server',
            type: 'ADD',
            cancelButtonName: 'Cancel',
            confirmButtonName: 'Add',
            customBtnId: 'btn_createMCPServer'
        }
        setDialogProps(dialogProp)
        setShowDialog(true)
    }

    const onConfirm = () => {
        setShowDialog(false)
        applyFilters(currentPage, pageLimit)
    }

    const handleActionMenuOpen = (event, server) => {
        event.preventDefault()
        event.stopPropagation()
        setSelectedServer(server)
        setActionMenuAnchorEl(event.currentTarget)
    }

    const handleActionMenuClose = () => {
        setActionMenuAnchorEl(null)
        setSelectedServer(null)
    }

    const editServer = () => {
        if (!selectedServer) return
        handleActionMenuClose()

        const dialogProp = {
            title: 'Edit MCP Server',
            type: 'EDIT',
            cancelButtonName: 'Cancel',
            confirmButtonName: 'Save',
            customBtnId: 'btn_editMCPServer',
            data: selectedServer
        }
        setDialogProps(dialogProp)
        setShowDialog(true)
    }

    const deleteServer = () => {
        if (!selectedServer) return
        handleActionMenuClose()

        setDeleteDialogProps({
            title: 'Delete',
            description: `Delete MCP server [${selectedServer.name}]?`,
            serverId: selectedServer.id,
            serverName: selectedServer.name
        })
        setShowDeleteDialog(true)
    }

    const viewTools = () => {
        if (!selectedServer) return
        handleActionMenuClose()

        setToolsDialogProps({
            title: 'MCP Server Tools',
            serverId: selectedServer.id,
            serverName: selectedServer.name
        })
        setShowToolsDialog(true)
    }

    const toggleConnection = async () => {
        if (!selectedServer) return
        handleActionMenuClose()

        const serverId = selectedServer.id
        const isConnected = selectedServer.status === MCP_SERVER_STATUS.AUTHORIZED

        setConnectingServerId(serverId)

        try {
            if (isConnected) {
                await mcpApi.disconnectMCPServer(serverId)
                enqueueSnackbar({
                    message: 'MCP Server disconnected',
                    options: {
                        key: new Date().getTime() + Math.random(),
                        variant: 'success',
                        action: (key) => (
                            <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                                <IconX />
                            </Button>
                        )
                    }
                })
            } else {
                await mcpApi.connectMCPServer(serverId)
                enqueueSnackbar({
                    message: 'MCP Server connected',
                    options: {
                        key: new Date().getTime() + Math.random(),
                        variant: 'success',
                        action: (key) => (
                            <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                                <IconX />
                            </Button>
                        )
                    }
                })
            }
            applyFilters(currentPage, pageLimit)
        } catch (error) {
            const errorMessage = error?.response?.data?.message || error?.message || 'Unknown error'
            enqueueSnackbar({
                message: `Failed to ${isConnected ? 'disconnect' : 'connect'}: ${errorMessage}`,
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
        } finally {
            setConnectingServerId(null)
        }
    }

    const onDeleteConfirm = async () => {
        setShowDeleteDialog(false)
        const serverId = deleteDialogProps?.serverId
        if (!serverId) return

        try {
            const deleteResp = await mcpApi.deleteMCPServer(serverId)
            if (deleteResp.data) {
                enqueueSnackbar({
                    message: 'MCP Server deleted.',
                    options: {
                        key: new Date().getTime() + Math.random(),
                        variant: 'success',
                        action: (key) => (
                            <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                                <IconX />
                            </Button>
                        )
                    }
                })
                setMCPServers((prev) => prev.filter((s) => s.id !== serverId))
                setTotal((prev) => Math.max(0, prev - 1))
            }
        } catch (error) {
            const errorMessage = error?.response?.data?.message || error?.message || 'Unknown error'
            enqueueSnackbar({
                message: `Failed to delete MCP Server: ${errorMessage}`,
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
        }
    }

    /* Table Pagination */
    const [currentPage, setCurrentPage] = useState(1)
    const [pageLimit, setPageLimit] = useState(() => Number(localStorage.getItem('mcpPageSize') || DEFAULT_ITEMS_PER_PAGE))
    const [total, setTotal] = useState(0)

    const onChange = (page, pageLimit) => {
        setCurrentPage(page)
        setPageLimit(pageLimit)
        localStorage.setItem('mcpPageSize', pageLimit)
        applyFilters(page, pageLimit)
    }

    const applyFilters = (page, limit) => {
        setLoading(true)
        const params = {
            page: page || currentPage,
            limit: limit || pageLimit
        }
        getAllMCPServersApi.request(params)
    }

    useEffect(() => {
        applyFilters(currentPage, pageLimit)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        if (getAllMCPServersApi.data) {
            try {
                const { data, total } = getAllMCPServersApi.data
                if (!Array.isArray(data)) return
                setMCPServers(data)
                setTotal(total)
            } catch (e) {
                console.error(e)
            }
        }
    }, [getAllMCPServersApi.data])

    useEffect(() => {
        setLoading(getAllMCPServersApi.loading)
    }, [getAllMCPServersApi.loading])

    const hasMCPServers = mcpServers && mcpServers.length > 0

    return (
        <MainCard>
            {error ? (
                <ErrorBoundary error={error} />
            ) : (
                <Stack flexDirection='column' sx={{ gap: 3 }}>
                    <ViewHeader
                        onSearchChange={onSearchChange}
                        search={hasMCPServers}
                        searchPlaceholder='Search MCP Servers'
                        title='MCP Servers'
                        description='Manage Model Context Protocol servers for tool integration'
                    >
                        <StyledPermissionButton
                            permissionId={'mcpServers:create'}
                            variant='contained'
                            sx={{ borderRadius: 2, height: '100%' }}
                            onClick={addNew}
                            startIcon={<IconPlus />}
                            id='btn_createMCPServer'
                        >
                            Add New
                        </StyledPermissionButton>
                    </ViewHeader>

                    {isLoading && !hasMCPServers ? (
                        <Box display='grid' gridTemplateColumns='repeat(3, 1fr)' gap={gridSpacing}>
                            <Skeleton variant='rectangular' height={160} />
                            <Skeleton variant='rectangular' height={160} />
                            <Skeleton variant='rectangular' height={160} />
                        </Box>
                    ) : !hasMCPServers ? (
                        <Stack sx={{ alignItems: 'center', justifyContent: 'center' }} flexDirection='column'>
                            <Box sx={{ p: 2, height: 'auto' }}>
                                <img style={{ objectFit: 'cover', height: '20vh', width: 'auto' }} src={mcp_empty} alt='mcp_empty' />
                            </Box>
                            <Typography>No MCP Servers Created Yet</Typography>
                            <Typography variant='body2' color='text.secondary'>
                                Add MCP servers to enable tool integration
                            </Typography>
                        </Stack>
                    ) : (
                        <React.Fragment>
                            <Box display='grid' gridTemplateColumns='repeat(3, 1fr)' gap={gridSpacing}>
                                {mcpServers?.filter(filterMCPServers).map((data) => (
                                    <Box key={data.id} sx={{ position: 'relative' }}>
                                        <MCPServerCard
                                            data={data}
                                            onClick={() => {
                                                setSelectedServer(data)
                                                viewTools()
                                            }}
                                        />
                                        {canManageMCPServer && (
                                            <IconButton
                                                size='small'
                                                aria-label='MCP server actions'
                                                sx={{
                                                    position: 'absolute',
                                                    top: 16,
                                                    right: 10,
                                                    zIndex: 2,
                                                    width: 30,
                                                    height: 30,
                                                    ...getActionButtonSx(theme)
                                                }}
                                                onClick={(event) => handleActionMenuOpen(event, data)}
                                            >
                                                <IconDotsVertical size={18} />
                                            </IconButton>
                                        )}
                                    </Box>
                                ))}
                            </Box>
                            <TablePagination currentPage={currentPage} limit={pageLimit} total={total} onChange={onChange} />
                        </React.Fragment>
                    )}
                </Stack>
            )}

            {showDialog && (
                <MCPServerDialog
                    dialogProps={dialogProps}
                    show={showDialog}
                    onCancel={() => setShowDialog(false)}
                    onConfirm={onConfirm}
                    setError={setError}
                />
            )}

            {showToolsDialog && (
                <ToolsListDialog show={showToolsDialog} dialogProps={toolsDialogProps} onCancel={() => setShowToolsDialog(false)} />
            )}

            {showDeleteDialog && (
                <ConfirmDialog
                    show={showDeleteDialog}
                    dialogProps={deleteDialogProps}
                    onCancel={() => setShowDeleteDialog(false)}
                    onConfirm={onDeleteConfirm}
                />
            )}

            <Menu
                anchorEl={actionMenuAnchorEl}
                open={isActionMenuOpen}
                onClose={handleActionMenuClose}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
                <MenuItem onClick={toggleConnection} disabled={connectingServerId === selectedServer?.id}>
                    <ListItemIcon>
                        {selectedServer?.status === MCP_SERVER_STATUS.AUTHORIZED ? <IconLinkOff size={16} /> : <IconLink size={16} />}
                    </ListItemIcon>
                    <ListItemText>{selectedServer?.status === MCP_SERVER_STATUS.AUTHORIZED ? 'Disconnect' : 'Connect'}</ListItemText>
                </MenuItem>
                <MenuItem onClick={viewTools}>
                    <ListItemIcon>
                        <IconTool size={16} />
                    </ListItemIcon>
                    <ListItemText>View Tools</ListItemText>
                </MenuItem>
                {canUpdateMCPServer && (
                    <MenuItem onClick={editServer}>
                        <ListItemIcon>
                            <IconEdit size={16} />
                        </ListItemIcon>
                        <ListItemText>Edit</ListItemText>
                    </MenuItem>
                )}
                {canDeleteMCPServer && (
                    <MenuItem onClick={deleteServer}>
                        <ListItemIcon>
                            <IconTrash size={16} />
                        </ListItemIcon>
                        <ListItemText>Delete</ListItemText>
                    </MenuItem>
                )}
            </Menu>
            <ConfirmDialog />
        </MainCard>
    )
}

export default MCPServers
