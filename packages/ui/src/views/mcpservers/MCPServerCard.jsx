import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'

// material-ui
import { styled } from '@mui/material/styles'
import { Box, Chip, Grid, Typography, useTheme } from '@mui/material'

// project imports
import MainCard from '@/ui-component/cards/MainCard'
import { MCP_SERVER_STATUS } from '@/store/constant'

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

const getStatusColor = (status) => {
    switch (status) {
        case MCP_SERVER_STATUS.AUTHORIZED:
            return 'success'
        case MCP_SERVER_STATUS.ERROR:
            return 'error'
        case MCP_SERVER_STATUS.PENDING:
        default:
            return 'default'
    }
}

const getStatusLabel = (status) => {
    switch (status) {
        case MCP_SERVER_STATUS.AUTHORIZED:
            return 'Connected'
        case MCP_SERVER_STATUS.ERROR:
            return 'Error'
        case MCP_SERVER_STATUS.PENDING:
        default:
            return 'Disconnected'
    }
}

// ===========================|| MCP SERVER CARD ||=========================== //

const MCPServerCard = ({ data, onClick }) => {
    const theme = useTheme()
    const customization = useSelector((state) => state.customization)

    const toolCount = data.toolCount || 0

    return (
        <CardWrapper content={false} onClick={onClick} sx={{ border: 1, borderColor: theme.palette.grey[900] + 25, borderRadius: 2 }}>
            <Box sx={{ height: '100%', p: 2.25 }}>
                <Grid container justifyContent='space-between' direction='column' sx={{ height: '100%' }} gap={2}>
                    {/* Header: name + status chip */}
                    <Box display='flex' flexDirection='column' sx={{ flex: 1, width: '100%' }}>
                        <div
                            style={{
                                width: '100%',
                                display: 'flex',
                                flexDirection: 'row',
                                alignItems: 'center',
                                overflow: 'hidden',
                                justifyContent: 'space-between'
                            }}
                        >
                            <Typography
                                sx={{
                                    display: '-webkit-box',
                                    fontSize: '1.25rem',
                                    fontWeight: 500,
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    textOverflow: 'ellipsis',
                                    overflow: 'hidden',
                                    flex: 1,
                                    mr: 1
                                }}
                            >
                                {data.name}
                            </Typography>
                            {/* Status chip */}
                            <Chip
                                label={getStatusLabel(data.status)}
                                color={getStatusColor(data.status)}
                                size='small'
                                sx={{ flexShrink: 0 }}
                            />
                        </div>

                        {/* Description */}
                        {data.description && (
                            <Typography
                                variant='body2'
                                sx={{
                                    mt: 1,
                                    color: theme.palette.text.secondary,
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    textOverflow: 'ellipsis',
                                    overflow: 'hidden'
                                }}
                            >
                                {data.description}
                            </Typography>
                        )}

                        {/* Command */}
                        <Typography
                            variant='body2'
                            sx={{
                                mt: 1,
                                color: customization.isDarkMode ? theme.palette.grey[400] : theme.palette.grey[600],
                                fontSize: '0.75rem'
                            }}
                        >
                            <strong>Command:</strong> {data.command || 'N/A'}
                        </Typography>

                        {/* Args */}
                        {data.args && data.args.length > 0 && (
                            <Typography
                                variant='body2'
                                sx={{
                                    mt: 0.5,
                                    color: customization.isDarkMode ? theme.palette.grey[400] : theme.palette.grey[600],
                                    fontSize: '0.75rem'
                                }}
                            >
                                <strong>Args:</strong> {JSON.stringify(data.args)}
                            </Typography>
                        )}
                    </Box>

                    {/* Footer: tool count */}
                    <Grid container columnGap={2} rowGap={1}>
                        <Chip
                            label={`${toolCount} ${toolCount === 1 ? 'tool' : 'tools'}`}
                            size='small'
                            variant='outlined'
                            sx={{
                                fontSize: '0.75rem'
                            }}
                        />
                    </Grid>
                </Grid>
            </Box>
        </CardWrapper>
    )
}

MCPServerCard.propTypes = {
    data: PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        description: PropTypes.string,
        command: PropTypes.string,
        args: PropTypes.array,
        env: PropTypes.object,
        status: PropTypes.string,
        toolCount: PropTypes.number
    }).isRequired,
    onClick: PropTypes.func
}

export default MCPServerCard
