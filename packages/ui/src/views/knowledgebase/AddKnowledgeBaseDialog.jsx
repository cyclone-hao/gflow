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
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Box, Typography, OutlinedInput, MenuItem, Select, FormControl, InputLabel } from '@mui/material'

// Project imports
import { StyledButton } from '@/ui-component/button/StyledButton'
import ConfirmDialog from '@/ui-component/dialog/ConfirmDialog'

// Icons
import { IconX, IconDatabase } from '@tabler/icons-react'

// API
import knowledgebaseApi from '@/api/knowledgebase'

// utils
import useNotifier from '@/utils/useNotifier'

const AddKnowledgeBaseDialog = ({ show, dialogProps, onCancel, onConfirm }) => {
    const portalElement = document.getElementById('portal')

    const dispatch = useDispatch()

    useNotifier()

    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [kbName, setKBName] = useState('')
    const [kbDesc, setKBDesc] = useState('')
    const [dialogType, setDialogType] = useState('ADD')
    const [kbId, setKBId] = useState()
    const [embeddingModel, setEmbeddingModel] = useState('text-embedding-3-small')
    const [chunkSize, setChunkSize] = useState(500)
    const [chunkOverlap, setChunkOverlap] = useState(50)
    const [embeddingApiKey, setEmbeddingApiKey] = useState('')

    const embeddingModels = [
        { value: 'text-embedding-3-small', label: 'OpenAI text-embedding-3-small' },
        { value: 'text-embedding-3-large', label: 'OpenAI text-embedding-3-large' },
        { value: 'text-embedding-ada-002', label: 'OpenAI text-embedding-ada-002' }
    ]

    useEffect(() => {
        setDialogType(dialogProps.type)
        if (dialogProps.type === 'EDIT' && dialogProps.data) {
            setKBName(dialogProps.data.name)
            setKBDesc(dialogProps.data.description)
            setKBId(dialogProps.data.id)
            setEmbeddingModel(dialogProps.data.embeddingModel || 'text-embedding-3-small')
            setChunkSize(dialogProps.data.chunkSize || 500)
            setChunkOverlap(dialogProps.data.chunkOverlap || 50)
        } else if (dialogProps.type === 'ADD') {
            setKBName('')
            setKBDesc('')
            setEmbeddingModel('text-embedding-3-small')
            setChunkSize(500)
            setChunkOverlap(50)
            setEmbeddingApiKey('')
        }

        return () => {
            setKBName('')
            setKBDesc('')
            setEmbeddingApiKey('')
        }
    }, [dialogProps])

    useEffect(() => {
        if (show) dispatch({ type: SHOW_CANVAS_DIALOG })
        else dispatch({ type: HIDE_CANVAS_DIALOG })
        return () => dispatch({ type: HIDE_CANVAS_DIALOG })
    }, [show, dispatch])

    const createKnowledgeBase = async () => {
        try {
            const obj = {
                name: kbName,
                description: kbDesc,
                embeddingModel,
                chunkSize,
                chunkOverlap,
                embeddingApiKey
            }
            const createResp = await knowledgebaseApi.createKnowledgeBase(obj)
            if (createResp.data) {
                enqueueSnackbar({
                    message: 'New Knowledge Base created.',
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
                onConfirm(createResp.data.id)
            }
        } catch (error) {
            enqueueSnackbar({
                message: `Failed to add new Knowledge Base: ${
                    typeof error.response.data === 'object' ? error.response.data.message : error.response.data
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
            onCancel()
        }
    }

    const updateKnowledgeBase = async () => {
        try {
            const saveObj = {
                name: kbName,
                description: kbDesc,
                embeddingModel,
                chunkSize,
                chunkOverlap
            }

            const saveResp = await knowledgebaseApi.updateKnowledgeBase(kbId, saveObj)
            if (saveResp.data) {
                enqueueSnackbar({
                    message: 'Knowledge Base Updated!',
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
                onConfirm(saveResp.data.id)
            }
        } catch (error) {
            enqueueSnackbar({
                message: `Failed to update Knowledge Base: ${
                    typeof error.response.data === 'object' ? error.response.data.message : error.response.data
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
            onCancel()
        }
    }

    const component = show ? (
        <Dialog
            fullWidth
            maxWidth='sm'
            open={show}
            onClose={onCancel}
            aria-labelledby='alert-dialog-title'
            aria-describedby='alert-dialog-description'
        >
            <DialogTitle style={{ fontSize: '1rem' }} id='alert-dialog-title'>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                    <IconDatabase style={{ marginRight: '10px' }} />
                    {dialogProps.title}
                </div>
            </DialogTitle>
            <DialogContent>
                <Box sx={{ p: 2 }}>
                    <div style={{ display: 'flex', flexDirection: 'row' }}>
                        <Typography>
                            Name<span style={{ color: 'red' }}>&nbsp;*</span>
                        </Typography>
                    </div>
                    <OutlinedInput
                        size='small'
                        sx={{ mt: 1 }}
                        type='string'
                        fullWidth
                        key='kbName'
                        onChange={(e) => setKBName(e.target.value)}
                        value={kbName ?? ''}
                    />
                </Box>
                <Box sx={{ p: 2 }}>
                    <Typography>Description</Typography>
                    <OutlinedInput
                        size='small'
                        multiline={true}
                        rows={3}
                        sx={{ mt: 1 }}
                        type='string'
                        fullWidth
                        key='kbDesc'
                        onChange={(e) => setKBDesc(e.target.value)}
                        value={kbDesc ?? ''}
                    />
                </Box>
                <Box sx={{ p: 2 }}>
                    <FormControl fullWidth size='small'>
                        <InputLabel>Embedding Model</InputLabel>
                        <Select
                            value={embeddingModel}
                            label='Embedding Model'
                            onChange={(e) => setEmbeddingModel(e.target.value)}
                        >
                            {embeddingModels.map((model) => (
                                <MenuItem key={model.value} value={model.value}>
                                    {model.label}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </Box>
                <Box sx={{ p: 2 }}>
                    <Typography>Chunk Size</Typography>
                    <OutlinedInput
                        size='small'
                        sx={{ mt: 1 }}
                        type='number'
                        fullWidth
                        key='chunkSize'
                        onChange={(e) => setChunkSize(parseInt(e.target.value) || 500)}
                        value={chunkSize ?? 500}
                    />
                </Box>
                <Box sx={{ p: 2 }}>
                    <Typography>Chunk Overlap</Typography>
                    <OutlinedInput
                        size='small'
                        sx={{ mt: 1 }}
                        type='number'
                        fullWidth
                        key='chunkOverlap'
                        onChange={(e) => setChunkOverlap(parseInt(e.target.value) || 50)}
                        value={chunkOverlap ?? 50}
                    />
                </Box>
                {dialogType === 'ADD' && (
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
                        />
                    </Box>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={() => onCancel()}>Cancel</Button>
                <StyledButton
                    disabled={!kbName || (dialogType === 'ADD' && !embeddingApiKey)}
                    variant='contained'
                    onClick={() => (dialogType === 'ADD' ? createKnowledgeBase() : updateKnowledgeBase())}
                >
                    {dialogProps.confirmButtonName}
                </StyledButton>
            </DialogActions>
            <ConfirmDialog />
        </Dialog>
    ) : null

    return createPortal(component, portalElement)
}

AddKnowledgeBaseDialog.propTypes = {
    show: PropTypes.bool,
    dialogProps: PropTypes.object,
    onCancel: PropTypes.func,
    onConfirm: PropTypes.func
}

export default AddKnowledgeBaseDialog