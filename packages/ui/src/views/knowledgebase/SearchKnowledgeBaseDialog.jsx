import { createPortal } from 'react-dom'
import PropTypes from 'prop-types'
import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import {
    HIDE_CANVAS_DIALOG,
    SHOW_CANVAS_DIALOG,
    enqueueSnackbar as enqueueSnackbarAction,
    closeSnackbar as closeSnackbarAction
} from '@/store/actions'

// Material
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Box, Typography, OutlinedInput, Divider, Chip, Stack } from '@mui/material'
import { useTheme } from '@mui/material/styles'

// Icons
import { IconX, IconSearch, IconCheck } from '@tabler/icons-react'

// API
import knowledgebaseApi from '@/api/knowledgebase'

// utils
import useNotifier from '@/utils/useNotifier'

const SearchKnowledgeBaseDialog = ({ show, dialogProps, onCancel }) => {
    const portalElement = document.getElementById('portal')
    const theme = useTheme()
    const dispatch = useDispatch()

    useNotifier()

    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [query, setQuery] = useState('')
    const [topK, setTopK] = useState(5)
    const [isSearching, setIsSearching] = useState(false)
    const [searchResults, setSearchResults] = useState([])
    const [embeddingApiKey, setEmbeddingApiKey] = useState('')

    useEffect(() => {
        if (show) {
            dispatch({ type: SHOW_CANVAS_DIALOG })
            setQuery('')
            setTopK(5)
            setIsSearching(false)
            setSearchResults([])
            setEmbeddingApiKey('')
        } else dispatch({ type: HIDE_CANVAS_DIALOG })
        return () => dispatch({ type: HIDE_CANVAS_DIALOG })
    }, [show, dispatch])

    const handleSearch = async () => {
        if (!query.trim() || !embeddingApiKey) return

        setIsSearching(true)
        setSearchResults([])

        try {
            const searchResp = await knowledgebaseApi.searchKnowledgeBase(dialogProps.kbId, {
                query: query.trim(),
                topK,
                embeddingApiKey
            })

            if (searchResp.data) {
                setSearchResults(searchResp.data.results || [])
                enqueueSnackbar({
                    message: `Found ${searchResp.data.results?.length || 0} results`,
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
        } catch (error) {
            const errorMessage = error?.response?.data?.message || error?.message || 'Unknown error'
            enqueueSnackbar({
                message: `Search failed: ${errorMessage}`,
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
            setIsSearching(false)
        }
    }

    const component = show ? (
        <Dialog
            fullWidth
            maxWidth='md'
            open={show}
            onClose={isSearching ? undefined : onCancel}
            aria-labelledby='alert-dialog-title'
            aria-describedby='alert-dialog-description'
        >
            <DialogTitle style={{ fontSize: '1rem' }} id='alert-dialog-title'>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                    <IconSearch style={{ marginRight: '10px' }} />
                    {dialogProps.title}
                </div>
                <Typography variant='body2' sx={{ mt: 1, color: 'text.secondary' }}>
                    Knowledge Base: {dialogProps.kbName}
                </Typography>
            </DialogTitle>
            <DialogContent>
                <Box sx={{ p: 2 }}>
                    <div style={{ display: 'flex', flexDirection: 'row' }}>
                        <Typography>
                            Search Query<span style={{ color: 'red' }}>&nbsp;*</span>
                        </Typography>
                    </div>
                    <OutlinedInput
                        size='small'
                        sx={{ mt: 1 }}
                        type='string'
                        fullWidth
                        key='query'
                        onChange={(e) => setQuery(e.target.value)}
                        value={query ?? ''}
                        placeholder='Enter your search query...'
                        disabled={isSearching}
                    />
                </Box>
                <Box sx={{ p: 2 }}>
                    <Typography>Top K Results</Typography>
                    <OutlinedInput
                        size='small'
                        sx={{ mt: 1 }}
                        type='number'
                        fullWidth
                        key='topK'
                        onChange={(e) => setTopK(parseInt(e.target.value) || 5)}
                        value={topK ?? 5}
                        disabled={isSearching}
                    />
                </Box>
                <Box sx={{ p: 2 }}>
                    <div style={{ display: 'flex', flexDirection: 'row' }}>
                        <Typography>
                            Embedding API Key<span style={{ color: 'red' }}>&nbsp;*</span>
                        </Typography>
                    </div>
                    <OutlinedInput
                        size='small'
                        sx={{ mt: 1 }}
                        type='password'
                        fullWidth
                        key='embeddingApiKey'
                        onChange={(e) => setEmbeddingApiKey(e.target.value)}
                        value={embeddingApiKey ?? ''}
                        placeholder='sk-...'
                        disabled={isSearching}
                    />
                </Box>
                <Divider sx={{ my: 2 }} />
                {searchResults.length > 0 && (
                    <Box sx={{ p: 2 }}>
                        <Typography variant='h6' sx={{ mb: 2 }}>
                            Search Results ({searchResults.length})
                        </Typography>
                        <Stack spacing={2}>
                            {searchResults.map((result, index) => (
                                <Box
                                    key={index}
                                    sx={{
                                        p: 2,
                                        borderRadius: 2,
                                        border: `1px solid ${theme.palette.divider}`,
                                        backgroundColor: theme.palette.mode === 'dark' ? theme.palette.background.default : theme.palette.background.paper
                                    }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                        <Chip
                                            size='small'
                                            label={`Score: ${result.score?.toFixed(4) || 'N/A'}`}
                                            color='primary'
                                            variant='outlined'
                                        />
                                        {result.documentName && (
                                            <Typography variant='body2' sx={{ ml: 2, color: 'text.secondary' }}>
                                                Document: {result.documentName}
                                            </Typography>
                                        )}
                                    </Box>
                                    <Typography
                                        sx={{
                                            fontSize: '0.9rem',
                                            whiteSpace: 'pre-wrap',
                                            wordBreak: 'break-word'
                                        }}
                                    >
                                        {result.content || result.chunk?.pageContent || 'No content'}
                                    </Typography>
                                </Box>
                            ))}
                        </Stack>
                    </Box>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onCancel} disabled={isSearching}>Close</Button>
                <Button
                    variant='contained'
                    onClick={handleSearch}
                    disabled={!query.trim() || !embeddingApiKey || isSearching}
                    startIcon={isSearching ? undefined : <IconSearch />}
                >
                    {isSearching ? 'Searching...' : 'Search'}
                </Button>
            </DialogActions>
        </Dialog>
    ) : null

    return createPortal(component, portalElement)
}

SearchKnowledgeBaseDialog.propTypes = {
    show: PropTypes.bool,
    dialogProps: PropTypes.object,
    onCancel: PropTypes.func
}

export default SearchKnowledgeBaseDialog