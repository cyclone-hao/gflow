import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'

// material-ui
import { Box, Button, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack } from '@mui/material'
import { useTheme } from '@mui/material/styles'

// project imports
import ErrorBoundary from '@/ErrorBoundary'
import ViewHeader from '@/layout/MainLayout/ViewHeader'
import { useError } from '@/store/context/ErrorContext'
import { StyledPermissionButton } from '@/ui-component/button/RBACButtons'
import KnowledgeBaseCard from '@/ui-component/cards/KnowledgeBaseCard'
import MainCard from '@/ui-component/cards/MainCard'
import TablePagination, { DEFAULT_ITEMS_PER_PAGE } from '@/ui-component/pagination/TablePagination'
import AddKnowledgeBaseDialog from '@/views/knowledgebase/AddKnowledgeBaseDialog'
import DeleteKnowledgeBaseDialog from '@/views/knowledgebase/DeleteKnowledgeBaseDialog'
import UploadDocumentDialog from '@/views/knowledgebase/UploadDocumentDialog'
import SearchKnowledgeBaseDialog from '@/views/knowledgebase/SearchKnowledgeBaseDialog'

// API
import knowledgebaseApi from '@/api/knowledgebase'
import { useAuth } from '@/hooks/useAuth'
import useApi from '@/hooks/useApi'

// icons
import { IconDotsVertical, IconEdit, IconPlus, IconTrash, IconX, IconUpload, IconSearch } from '@tabler/icons-react'
import knowledge_base_empty from '@/assets/images/doc_store_empty.svg'

// const
import { gridSpacing } from '@/store/constant'
import { closeSnackbar as closeSnackbarAction, enqueueSnackbar as enqueueSnackbarAction } from '@/store/actions'

// utils
import useNotifier from '@/utils/useNotifier'

// ==============================|| Knowledge Base ||============================== //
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

const KnowledgeBase = () => {
    const theme = useTheme()
    const dispatch = useDispatch()
    const { hasPermission } = useAuth()
    const getAllKnowledgeBases = useApi(knowledgebaseApi.getAllKnowledgeBases)
    const { error } = useError()
    useNotifier()

    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [isLoading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [showDialog, setShowDialog] = useState(false)
    const [dialogProps, setDialogProps] = useState({})
    const [knowledgeBases, setKnowledgeBases] = useState([])
    const [actionMenuAnchorEl, setActionMenuAnchorEl] = useState(null)
    const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState(null)
    const [showDeleteDialog, setShowDeleteDialog] = useState(false)
    const [deleteDialogProps, setDeleteDialogProps] = useState({})
    const [showUploadDialog, setShowUploadDialog] = useState(false)
    const [uploadDialogProps, setUploadDialogProps] = useState({})
    const [showSearchDialog, setShowSearchDialog] = useState(false)
    const [searchDialogProps, setSearchDialogProps] = useState({})

    const canCreateKnowledgeBase = hasPermission('knowledgeBases:create')
    const canUpdateKnowledgeBase = hasPermission('knowledgeBases:update')
    const canDeleteKnowledgeBase = hasPermission('knowledgeBases:delete')
    const canManageKnowledgeBase = canCreateKnowledgeBase || canUpdateKnowledgeBase || canDeleteKnowledgeBase
    const isActionMenuOpen = Boolean(actionMenuAnchorEl)

    function filterKnowledgeBases(data) {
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
            title: 'Add New Knowledge Base',
            type: 'ADD',
            cancelButtonName: 'Cancel',
            confirmButtonName: 'Add'
        }
        setDialogProps(dialogProp)
        setShowDialog(true)
    }

    const onConfirm = (knowledgeBaseId) => {
        setShowDialog(false)
        applyFilters(currentPage, pageLimit)
    }

    const handleActionMenuOpen = (event, kb) => {
        event.preventDefault()
        event.stopPropagation()
        setSelectedKnowledgeBase(kb)
        setActionMenuAnchorEl(event.currentTarget)
    }

    const handleActionMenuClose = () => {
        setActionMenuAnchorEl(null)
        setSelectedKnowledgeBase(null)
    }

    const renameKnowledgeBase = () => {
        if (!selectedKnowledgeBase) return
        const dialogProp = {
            title: 'Rename Knowledge Base',
            type: 'EDIT',
            cancelButtonName: 'Cancel',
            confirmButtonName: 'Save',
            data: {
                id: selectedKnowledgeBase.id,
                name: selectedKnowledgeBase.name,
                description: selectedKnowledgeBase.description
            }
        }
        handleActionMenuClose()
        setDialogProps(dialogProp)
        setShowDialog(true)
    }

    const deleteKnowledgeBase = () => {
        if (!selectedKnowledgeBase) return
        handleActionMenuClose()

        setDeleteDialogProps({
            title: 'Delete',
            description: `Delete knowledge base [${selectedKnowledgeBase.name}]? This will remove all documents and embeddings.`,
            kbId: selectedKnowledgeBase.id,
            kbName: selectedKnowledgeBase.name
        })
        setShowDeleteDialog(true)
    }

    const uploadDocument = () => {
        if (!selectedKnowledgeBase) return
        handleActionMenuClose()

        setUploadDialogProps({
            title: 'Upload Document',
            kbId: selectedKnowledgeBase.id,
            kbName: selectedKnowledgeBase.name
        })
        setShowUploadDialog(true)
    }

    const searchKB = () => {
        if (!selectedKnowledgeBase) return
        handleActionMenuClose()

        setSearchDialogProps({
            title: 'Search Knowledge Base',
            kbId: selectedKnowledgeBase.id,
            kbName: selectedKnowledgeBase.name
        })
        setShowSearchDialog(true)
    }

    const onKBDelete = async () => {
        setShowDeleteDialog(false)
        const kbId = deleteDialogProps?.kbId
        if (!kbId) return

        try {
            const deleteResp = await knowledgebaseApi.deleteKnowledgeBase(kbId)
            if (deleteResp.data) {
                enqueueSnackbar({
                    message: 'Knowledge Base deleted.',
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
                setKnowledgeBases((prev) => prev.filter((kb) => kb.id !== kbId))
                setTotal((prev) => Math.max(0, prev - 1))
            }
        } catch (error) {
            const errorMessage = error?.response?.data?.message || error?.message || 'Unknown error'
            enqueueSnackbar({
                message: `Failed to delete Knowledge Base: ${errorMessage}`,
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

    const onUploadComplete = () => {
        setShowUploadDialog(false)
        applyFilters(currentPage, pageLimit)
    }

    /* Table Pagination */
    const [currentPage, setCurrentPage] = useState(1)
    const [pageLimit, setPageLimit] = useState(() => Number(localStorage.getItem('kbPageSize') || DEFAULT_ITEMS_PER_PAGE))
    const [total, setTotal] = useState(0)
    const onChange = (page, pageLimit) => {
        setCurrentPage(page)
        setPageLimit(pageLimit)
        localStorage.setItem('kbPageSize', pageLimit)
        applyFilters(page, pageLimit)
    }

    const applyFilters = (page, limit) => {
        setLoading(true)
        const params = {
            page: page || currentPage,
            limit: limit || pageLimit
        }
        getAllKnowledgeBases.request(params)
    }

    useEffect(() => {
        applyFilters(currentPage, pageLimit)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        if (getAllKnowledgeBases.data) {
            try {
                const { data, total } = getAllKnowledgeBases.data
                if (!Array.isArray(data)) return
                setKnowledgeBases(data)
                setTotal(total)
            } catch (e) {
                console.error(e)
            }
        }
    }, [getAllKnowledgeBases.data])

    useEffect(() => {
        setLoading(getAllKnowledgeBases.loading)
    }, [getAllKnowledgeBases.loading])

    const hasKnowledgeBases = knowledgeBases && knowledgeBases.length > 0

    return (
        <MainCard>
            {error ? (
                <ErrorBoundary error={error} />
            ) : (
                <Stack flexDirection='column' sx={{ gap: 3 }}>
                    <ViewHeader
                        onSearchChange={onSearchChange}
                        search={hasKnowledgeBases}
                        searchPlaceholder='Search Name'
                        title='Knowledge Base'
                        description='Manage knowledge bases for AI retrieval (RAG)'
                    >
                        <StyledPermissionButton
                            permissionId={'knowledgeBases:create'}
                            variant='contained'
                            sx={{ borderRadius: 2, height: '100%' }}
                            onClick={addNew}
                            startIcon={<IconPlus />}
                            id='btn_createKnowledgeBase'
                        >
                            Add New
                        </StyledPermissionButton>
                    </ViewHeader>
                    {!hasKnowledgeBases ? (
                        <Stack sx={{ alignItems: 'center', justifyContent: 'center' }} flexDirection='column'>
                            <Box sx={{ p: 2, height: 'auto' }}>
                                <img
                                    style={{ objectFit: 'cover', height: '20vh', width: 'auto' }}
                                    src={knowledge_base_empty}
                                    alt='knowledge_base_empty'
                                />
                            </Box>
                            <div>No Knowledge Bases Created Yet</div>
                        </Stack>
                    ) : (
                        <React.Fragment>
                            <Box display='grid' gridTemplateColumns='repeat(3, 1fr)' gap={gridSpacing}>
                                {knowledgeBases?.filter(filterKnowledgeBases).map((data) => (
                                    <Box key={data.id} sx={{ position: 'relative' }}>
                                        <KnowledgeBaseCard data={data} onClick={() => {}} />
                                        {canManageKnowledgeBase && (
                                            <IconButton
                                                size='small'
                                                aria-label='Knowledge base actions'
                                                sx={{
                                                    position: 'absolute',
                                                    top: 16,
                                                    right: 10,
                                                    zIndex: 2,
                                                    width: 30,
                                                    height: 30,
                                                    ...getActionButtonSx(theme),
                                                    [theme.breakpoints.down('sm')]: {
                                                        top: 8,
                                                        right: 8,
                                                        width: 28,
                                                        height: 28
                                                    }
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
                <AddKnowledgeBaseDialog
                    dialogProps={dialogProps}
                    show={showDialog}
                    onCancel={() => setShowDialog(false)}
                    onConfirm={onConfirm}
                />
            )}
            {showDeleteDialog && (
                <DeleteKnowledgeBaseDialog
                    show={showDeleteDialog}
                    dialogProps={deleteDialogProps}
                    onCancel={() => setShowDeleteDialog(false)}
                    onDelete={onKBDelete}
                />
            )}
            {showUploadDialog && (
                <UploadDocumentDialog
                    show={showUploadDialog}
                    dialogProps={uploadDialogProps}
                    onCancel={() => setShowUploadDialog(false)}
                    onComplete={onUploadComplete}
                />
            )}
            {showSearchDialog && (
                <SearchKnowledgeBaseDialog
                    show={showSearchDialog}
                    dialogProps={searchDialogProps}
                    onCancel={() => setShowSearchDialog(false)}
                />
            )}
            <Menu
                anchorEl={actionMenuAnchorEl}
                open={isActionMenuOpen}
                onClose={handleActionMenuClose}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
                <MenuItem onClick={uploadDocument}>
                    <ListItemIcon>
                        <IconUpload size={16} />
                    </ListItemIcon>
                    <ListItemText>Upload Document</ListItemText>
                </MenuItem>
                <MenuItem onClick={searchKB}>
                    <ListItemIcon>
                        <IconSearch size={16} />
                    </ListItemIcon>
                    <ListItemText>Search Test</ListItemText>
                </MenuItem>
                {canUpdateKnowledgeBase && (
                    <MenuItem onClick={renameKnowledgeBase}>
                        <ListItemIcon>
                            <IconEdit size={16} />
                        </ListItemIcon>
                        <ListItemText>Rename</ListItemText>
                    </MenuItem>
                )}
                {canDeleteKnowledgeBase && (
                    <MenuItem onClick={deleteKnowledgeBase}>
                        <ListItemIcon>
                            <IconTrash size={16} />
                        </ListItemIcon>
                        <ListItemText>Delete</ListItemText>
                    </MenuItem>
                )}
            </Menu>
        </MainCard>
    )
}

export default KnowledgeBase