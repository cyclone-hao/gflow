import PropTypes from 'prop-types'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDispatch } from 'react-redux'

import { StyledButton } from '@/ui-component/button/StyledButton'
import ConfirmDialog from '@/ui-component/dialog/ConfirmDialog'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, OutlinedInput, Stack, Typography, Alert } from '@mui/material'
import { useTheme } from '@mui/material/styles'

// Icons
import { IconServer2, IconX } from '@tabler/icons-react'

// API
import mcpApi from '@/api/mcp'

// utils
import useNotifier from '@/utils/useNotifier'

// const
import { HIDE_CANVAS_DIALOG, SHOW_CANVAS_DIALOG } from '@/store/actions'
import { closeSnackbar as closeSnackbarAction, enqueueSnackbar as enqueueSnackbarAction } from '@/store/actions'

const MCPServerDialog = ({ show, dialogProps, onCancel, onConfirm, setError }) => {
    const portalElement = document.getElementById('portal')

    const _theme = useTheme()
    const dispatch = useDispatch()

    // ==============================|| Snackbar ||============================== //

    useNotifier()

    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [command, setCommand] = useState('')
    const [args, setArgs] = useState('')
    const [env, setEnv] = useState('')
    const [argsError, setArgsError] = useState('')
    const [envError, setEnvError] = useState('')

    useEffect(() => {
        if (dialogProps.type === 'EDIT' && dialogProps.data) {
            setName(dialogProps.data.name || '')
            setDescription(dialogProps.data.description || '')
            setCommand(dialogProps.data.command || '')
            setArgs(JSON.stringify(dialogProps.data.args || []))
            setEnv(JSON.stringify(dialogProps.data.env || {}))
        } else if (dialogProps.type === 'ADD') {
            setName('')
            setDescription('')
            setCommand('')
            setArgs('[]')
            setEnv('{}')
        }
        setArgsError('')
        setEnvError('')
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dialogProps])

    useEffect(() => {
        if (show) dispatch({ type: SHOW_CANVAS_DIALOG })
        else dispatch({ type: HIDE_CANVAS_DIALOG })
        return () => dispatch({ type: HIDE_CANVAS_DIALOG })
    }, [show, dispatch])

    const validateJson = (value, type) => {
        try {
            if (!value || value.trim() === '') {
                return type === 'args' ? [] : {}
            }
            const parsed = JSON.parse(value)
            if (type === 'args' && !Array.isArray(parsed)) {
                return { error: 'Args must be a JSON array' }
            }
            if (type === 'env' && typeof parsed !== 'object') {
                return { error: 'Env must be a JSON object' }
            }
            return parsed
        } catch (e) {
            return { error: `Invalid JSON: ${e.message}` }
        }
    }

    const createServer = async () => {
        const validatedArgs = validateJson(args, 'args')
        const validatedEnv = validateJson(env, 'env')

        if (validatedArgs.error) {
            setArgsError(validatedArgs.error)
            return
        }
        if (validatedEnv.error) {
            setEnvError(validatedEnv.error)
            return
        }

        try {
            const body = {
                name,
                description,
                command,
                args: validatedArgs,
                env: validatedEnv
            }

            const createResp = await mcpApi.createMCPServer(body)
            if (createResp.data) {
                enqueueSnackbar({
                    message: 'MCP Server created successfully',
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
                onConfirm()
            }
        } catch (error) {
            if (setError) setError(error)
            enqueueSnackbar({
                message: `Failed to create MCP Server: ${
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

    const saveServer = async () => {
        const validatedArgs = validateJson(args, 'args')
        const validatedEnv = validateJson(env, 'env')

        if (validatedArgs.error) {
            setArgsError(validatedArgs.error)
            return
        }
        if (validatedEnv.error) {
            setEnvError(validatedEnv.error)
            return
        }

        try {
            const body = {
                name,
                description,
                command,
                args: validatedArgs,
                env: validatedEnv
            }

            const saveResp = await mcpApi.updateMCPServer(dialogProps.data.id, body)
            if (saveResp.data) {
                enqueueSnackbar({
                    message: 'MCP Server saved successfully',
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
                onConfirm()
            }
        } catch (error) {
            if (setError) setError(error)
            enqueueSnackbar({
                message: `Failed to save MCP Server: ${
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

    const checkDisabled = () => {
        if (!name || name.trim() === '') return true
        if (!command || command.trim() === '') return true
        return false
    }

    const component = show ? (
        <Dialog
            fullWidth
            maxWidth='md'
            open={show}
            onClose={onCancel}
            aria-labelledby='alert-dialog-title'
            aria-describedby='alert-dialog-description'
        >
            <DialogTitle sx={{ fontSize: '1rem' }} id='alert-dialog-title'>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                    <IconServer2 style={{ marginRight: '10px' }} />
                    {dialogProps.title}
                </div>
            </DialogTitle>
            <DialogContent sx={{ backgroundColor: 'transparent' }}>
                <Box sx={{ p: 2 }}>
                    <Stack spacing={2}>
                        <Box>
                            <Typography sx={{ mb: 1 }} variant='h5'>
                                <span style={{ color: 'red' }}>*&nbsp;&nbsp;</span>Name
                            </Typography>
                            <OutlinedInput
                                id='name'
                                type='string'
                                size='small'
                                fullWidth
                                placeholder='My MCP Server'
                                value={name}
                                name='name'
                                onChange={(e) => setName(e.target.value)}
                            />
                        </Box>

                        <Box>
                            <Typography sx={{ mb: 1 }} variant='h5'>
                                Description
                            </Typography>
                            <OutlinedInput
                                id='description'
                                type='string'
                                size='small'
                                fullWidth
                                placeholder='Server description'
                                value={description}
                                name='description'
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </Box>

                        <Box>
                            <Typography sx={{ mb: 1 }} variant='h5'>
                                <span style={{ color: 'red' }}>*&nbsp;&nbsp;</span>Command
                            </Typography>
                            <OutlinedInput
                                id='command'
                                type='string'
                                size='small'
                                fullWidth
                                placeholder='npx'
                                value={command}
                                name='command'
                                onChange={(e) => setCommand(e.target.value)}
                            />
                        </Box>

                        <Box>
                            <Typography sx={{ mb: 1 }} variant='h5'>
                                Args (JSON Array)
                            </Typography>
                            <OutlinedInput
                                id='args'
                                type='string'
                                size='small'
                                fullWidth
                                placeholder='["-y", "@modelcontextprotocol/server-filesystem", "/path/to/files"]'
                                value={args}
                                name='args'
                                onChange={(e) => {
                                    setArgs(e.target.value)
                                    setArgsError('')
                                }}
                                multiline
                                rows={3}
                            />
                            {argsError && (
                                <Alert severity='error' sx={{ mt: 1 }}>
                                    {argsError}
                                </Alert>
                            )}
                        </Box>

                        <Box>
                            <Typography sx={{ mb: 1 }} variant='h5'>
                                Environment Variables (JSON Object)
                            </Typography>
                            <OutlinedInput
                                id='env'
                                type='string'
                                size='small'
                                fullWidth
                                placeholder='{"API_KEY": "your-key"}'
                                value={env}
                                name='env'
                                onChange={(e) => {
                                    setEnv(e.target.value)
                                    setEnvError('')
                                }}
                                multiline
                                rows={3}
                            />
                            {envError && (
                                <Alert severity='error' sx={{ mt: 1 }}>
                                    {envError}
                                </Alert>
                            )}
                        </Box>
                    </Stack>
                </Box>
            </DialogContent>
            <DialogActions>
                <Button variant='outlined' onClick={onCancel}>
                    Cancel
                </Button>
                <StyledButton
                    disabled={checkDisabled()}
                    variant='contained'
                    onClick={() => (dialogProps.type === 'ADD' ? createServer() : saveServer())}
                    id={dialogProps.customBtnId}
                >
                    {dialogProps.confirmButtonName}
                </StyledButton>
            </DialogActions>
            <ConfirmDialog />
        </Dialog>
    ) : null

    return createPortal(component, portalElement)
}

MCPServerDialog.propTypes = {
    show: PropTypes.bool,
    dialogProps: PropTypes.object,
    onCancel: PropTypes.func,
    onConfirm: PropTypes.func,
    setError: PropTypes.func
}

export default MCPServerDialog
