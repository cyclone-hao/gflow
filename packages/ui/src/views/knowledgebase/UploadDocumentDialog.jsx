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
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Box, Typography, OutlinedInput, LinearProgress } from '@mui/material'

// Icons
import { IconX, IconUpload, IconFileText } from '@tabler/icons-react'

// API
import knowledgebaseApi from '@/api/knowledgebase'

// utils
import useNotifier from '@/utils/useNotifier'

const UploadDocumentDialog = ({ show, dialogProps, onCancel, onComplete }) => {
    const portalElement = document.getElementById('portal')
    const dispatch = useDispatch()

    useNotifier()

    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [selectedFile, setSelectedFile] = useState(null)
    const [uploadProgress, setUploadProgress] = useState(0)
    const [isUploading, setIsUploading] = useState(false)
    const [embeddingApiKey, setEmbeddingApiKey] = useState('')

    useEffect(() => {
        if (show) {
            dispatch({ type: SHOW_CANVAS_DIALOG })
            setSelectedFile(null)
            setUploadProgress(0)
            setIsUploading(false)
            setEmbeddingApiKey('')
        } else dispatch({ type: HIDE_CANVAS_DIALOG })
        return () => dispatch({ type: HIDE_CANVAS_DIALOG })
    }, [show, dispatch])

    const handleFileChange = (event) => {
        const file = event.target.files[0]
        if (file) {
            // Only accept TXT files
            if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
                setSelectedFile(file)
            } else {
                enqueueSnackbar({
                    message: 'Only TXT files are supported',
                    options: {
                        key: new Date().getTime() + Math.random(),
                        variant: 'warning',
                        action: (key) => (
                            <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                                <IconX />
                            </Button>
                        )
                    }
                })
                event.target.value = ''
            }
        }
    }

    const handleUpload = async () => {
        if (!selectedFile || !embeddingApiKey) return

        setIsUploading(true)
        setUploadProgress(0)

        try {
            const formData = new FormData()
            formData.append('file', selectedFile)
            formData.append('embeddingApiKey', embeddingApiKey)

            // Simulate progress since axios doesn't easily provide upload progress with our API client
            setUploadProgress(30)

            const uploadResp = await knowledgebaseApi.uploadDocument(dialogProps.kbId, formData)

            setUploadProgress(100)

            if (uploadResp.data) {
                enqueueSnackbar({
                    message: `Document "${selectedFile.name}" uploaded successfully`,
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
                onComplete()
            }
        } catch (error) {
            const errorMessage = error?.response?.data?.message || error?.message || 'Unknown error'
            enqueueSnackbar({
                message: `Failed to upload document: ${errorMessage}`,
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
            setIsUploading(false)
            setUploadProgress(0)
        }
    }

    const component = show ? (
        <Dialog
            fullWidth
            maxWidth='sm'
            open={show}
            onClose={isUploading ? undefined : onCancel}
            aria-labelledby='alert-dialog-title'
            aria-describedby='alert-dialog-description'
        >
            <DialogTitle style={{ fontSize: '1rem' }} id='alert-dialog-title'>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                    <IconUpload style={{ marginRight: '10px' }} />
                    {dialogProps.title}
                </div>
                <Typography variant='body2' sx={{ mt: 1, color: 'text.secondary' }}>
                    Knowledge Base: {dialogProps.kbName}
                </Typography>
            </DialogTitle>
            <DialogContent>
                <Box sx={{ p: 2 }}>
                    <Typography sx={{ mb: 1 }}>
                        Select TXT File<span style={{ color: 'red' }}>&nbsp;*</span>
                    </Typography>
                    <Button
                        variant='outlined'
                        component='label'
                        fullWidth
                        sx={{ mt: 1 }}
                        disabled={isUploading}
                    >
                        <IconFileText style={{ marginRight: 8 }} />
                        {selectedFile ? selectedFile.name : 'Choose File'}
                        <input
                            type='file'
                            hidden
                            accept='.txt'
                            onChange={handleFileChange}
                        />
                    </Button>
                    {selectedFile && (
                        <Typography variant='body2' sx={{ mt: 1, color: 'text.secondary' }}>
                            File size: {(selectedFile.size / 1024).toFixed(2)} KB
                        </Typography>
                    )}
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
                        disabled={isUploading}
                    />
                </Box>
                {isUploading && (
                    <Box sx={{ p: 2 }}>
                        <Typography sx={{ mb: 1 }}>Uploading...</Typography>
                        <LinearProgress variant='determinate' value={uploadProgress} />
                    </Box>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onCancel} disabled={isUploading}>Cancel</Button>
                <Button
                    variant='contained'
                    onClick={handleUpload}
                    disabled={!selectedFile || !embeddingApiKey || isUploading}
                >
                    Upload
                </Button>
            </DialogActions>
        </Dialog>
    ) : null

    return createPortal(component, portalElement)
}

UploadDocumentDialog.propTypes = {
    show: PropTypes.bool,
    dialogProps: PropTypes.object,
    onCancel: PropTypes.func,
    onComplete: PropTypes.func
}

export default UploadDocumentDialog