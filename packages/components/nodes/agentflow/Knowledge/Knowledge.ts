import {
    ICommonObject,
    IDatabaseEntity,
    INode,
    INodeData,
    INodeOptionsValue,
    INodeParams,
    IServerSideEventStreamer
} from '../../../src/Interface'
import { updateFlowState } from '../utils'
import { processTemplateVariables } from '../../../src/utils'
import { DataSource } from 'typeorm'
import { OpenAIEmbeddings } from '@langchain/openai'

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vec1: number[], vec2: number[]): number {
    if (vec1.length !== vec2.length) {
        return 0
    }
    let dotProduct = 0
    let norm1 = 0
    let norm2 = 0
    for (let i = 0; i < vec1.length; i++) {
        dotProduct += vec1[i] * vec2[i]
        norm1 += vec1[i] * vec1[i]
        norm2 += vec2[i] * vec2[i]
    }
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2))
}

/**
 * Parse embedding string from database to number array
 */
function parseEmbedding(embeddingStr: string): number[] {
    try {
        return JSON.parse(embeddingStr)
    } catch {
        return []
    }
}

class Knowledge_Agentflow implements INode {
    label: string
    name: string
    version: number
    description: string
    type: string
    icon: string
    category: string
    color: string
    hideOutput: boolean
    hint: string
    baseClasses: string[]
    documentation?: string
    credential: INodeParams
    inputs: INodeParams[]

    constructor() {
        this.label = 'Knowledge Base'
        this.name = 'knowledgeAgentflow'
        this.version = 1.0
        this.type = 'Knowledge'
        this.category = 'Agent Flows'
        this.description = 'Search knowledge base for relevant context using RAG'
        this.baseClasses = [this.type]
        this.color = '#b8bedd'
        this.icon = 'knowledge.svg'
        this.inputs = [
            {
                label: 'Knowledge Base',
                name: 'knowledgeBaseId',
                type: 'asyncOptions',
                loadMethod: 'listKnowledgeBases',
                description: 'Select a knowledge base to search'
            },
            {
                label: 'Search Query',
                name: 'query',
                type: 'string',
                placeholder: 'Enter your search query here',
                rows: 4,
                acceptVariable: true,
                description: 'The query to search the knowledge base'
            },
            {
                label: 'Top K Results',
                name: 'topK',
                type: 'number',
                default: 5,
                description: 'Number of top results to retrieve'
            },
            {
                label: 'OpenAI API Key',
                name: 'apiKey',
                type: 'string',
                password: true,
                description: 'OpenAI API key for embedding generation'
            },
            {
                label: 'Output Format',
                name: 'outputFormat',
                type: 'options',
                options: [
                    { label: 'Text Only', name: 'text' },
                    { label: 'Text with Metadata', name: 'textWithMetadata' },
                    { label: 'JSON', name: 'json' }
                ],
                default: 'text',
                description: 'Format of the output context'
            },
            {
                label: 'Update Flow State',
                name: 'updateState',
                description: 'Update runtime state during the execution of the workflow',
                type: 'array',
                optional: true,
                acceptVariable: true,
                array: [
                    {
                        label: 'Key',
                        name: 'key',
                        type: 'asyncOptions',
                        loadMethod: 'listRuntimeStateKeys'
                    },
                    {
                        label: 'Value',
                        name: 'value',
                        type: 'string',
                        acceptVariable: true,
                        acceptNodeOutputAsVariable: true
                    }
                ]
            }
        ]
    }

    //@ts-ignore
    loadMethods = {
        async listRuntimeStateKeys(_: INodeData, options: ICommonObject): Promise<INodeOptionsValue[]> {
            const previousNodes = options.previousNodes as ICommonObject[]
            const startAgentflowNode = previousNodes.find((node) => node.name === 'startAgentflow')
            const state = startAgentflowNode?.inputs?.startState as ICommonObject[]
            if (!state) return []
            return state.map((item) => ({ label: item.key, name: item.key }))
        },
        async listKnowledgeBases(_: INodeData, options: ICommonObject): Promise<INodeOptionsValue[]> {
            const returnData: INodeOptionsValue[] = []

            const appDataSource = options.appDataSource as DataSource
            const databaseEntities = options.databaseEntities as IDatabaseEntity

            if (appDataSource === undefined || !appDataSource) {
                return returnData
            }

            if (!databaseEntities || !databaseEntities['KnowledgeBase']) {
                return returnData
            }

            const workspaceId = (options.searchOptions as ICommonObject | undefined)?.workspaceId as string | undefined
            const searchOptions: ICommonObject = {}
            if (workspaceId) {
                searchOptions.workspaceId = workspaceId
            }

            try {
                const knowledgeBases = await appDataSource.getRepository(databaseEntities['KnowledgeBase']).findBy(searchOptions)
                for (const kb of knowledgeBases) {
                    const obj = {
                        name: kb.id,
                        label: kb.name,
                        description: kb.description || `Embedding: ${kb.embeddingModel || 'text-embedding-3-small'}`
                    }
                    returnData.push(obj)
                }
            } catch (error) {
                console.error('Error loading knowledge bases:', error)
            }

            return returnData
        }
    }

    async run(nodeData: INodeData, input: string, options: ICommonObject): Promise<any> {
        const knowledgeBaseId = nodeData.inputs?.knowledgeBaseId as string
        const query = nodeData.inputs?.query as string
        const topK = (nodeData.inputs?.topK as number) || 5
        const apiKey = nodeData.inputs?.apiKey as string
        const outputFormat = (nodeData.inputs?.outputFormat as string) || 'text'
        const _updateState = nodeData.inputs?.updateState

        const state = options.agentflowRuntime?.state as ICommonObject
        const chatId = options.chatId as string
        const isLastNode = options.isLastNode as boolean
        const isStreamable = isLastNode && options.sseStreamer !== undefined

        const appDataSource = options.appDataSource as DataSource
        const databaseEntities = options.databaseEntities as IDatabaseEntity
        const workspaceId = (options.searchOptions as ICommonObject | undefined)?.workspaceId as string | undefined

        // Process template variables in query
        let processedQuery = query || input
        if (processedQuery && state) {
            processedQuery = processTemplateVariables(state, processedQuery)
        }

        if (!knowledgeBaseId) {
            throw new Error('Knowledge Base ID is required')
        }
        if (!processedQuery) {
            throw new Error('Search query is required')
        }
        if (!apiKey) {
            throw new Error('OpenAI API Key is required')
        }

        // Get knowledge base info
        const knowledgeBase = await appDataSource.getRepository(databaseEntities['KnowledgeBase']).findOneBy({
            id: knowledgeBaseId,
            workspaceId: workspaceId || ''
        })

        if (!knowledgeBase) {
            throw new Error(`Knowledge base ${knowledgeBaseId} not found`)
        }

        // Create embeddings for query
        const embeddingModel = knowledgeBase.embeddingModel || 'text-embedding-3-small'
        const embeddings = new OpenAIEmbeddings({ apiKey, modelName: embeddingModel })
        const queryEmbedding = await embeddings.embedQuery(processedQuery)

        // Get all documents for this knowledge base
        const documents = await appDataSource.getRepository(databaseEntities['Document']).find({
            where: { knowledgeBaseId }
        })
        const documentIds = documents.map((doc: any) => doc.id)

        // Get all chunks for these documents
        const chunks = await appDataSource.getRepository(databaseEntities['DocumentChunk']).find({
            where: documentIds.map((id: string) => ({ documentId: id }))
        })

        // Calculate similarity scores and sort
        const results = chunks
            .map((chunk: any) => {
                if (!chunk.embedding) return null
                const chunkEmbedding = parseEmbedding(chunk.embedding)
                const similarity = cosineSimilarity(queryEmbedding, chunkEmbedding)
                return {
                    chunk,
                    similarity
                }
            })
            .filter((result: any) => result !== null)
            .sort((a: any, b: any) => b.similarity - a.similarity)
            .slice(0, topK)

        // Format results
        const searchResults = results.map((result: any) => ({
            documentId: result.chunk.documentId,
            chunkId: result.chunk.id,
            chunkIndex: result.chunk.chunkIndex,
            content: result.chunk.content,
            similarity: result.similarity,
            metadata: result.chunk.metadata ? JSON.parse(result.chunk.metadata) : undefined
        }))

        // Format output based on selected format
        let finalOutput = ''
        if (outputFormat === 'text') {
            finalOutput = searchResults.map((r: any) => r.content).join('\n\n')
        } else if (outputFormat === 'textWithMetadata') {
            finalOutput = searchResults
                .map((r: any) => {
                    const metadata = r.metadata ? `\n[Metadata: ${JSON.stringify(r.metadata)}]` : ''
                    return `Content: ${r.content}${metadata}\nSimilarity: ${r.similarity}`
                })
                .join('\n---\n')
        } else if (outputFormat === 'json') {
            finalOutput = JSON.stringify(searchResults, null, 2)
        }

        // Update flow state if needed
        let newState = { ...state }
        if (_updateState && Array.isArray(_updateState) && _updateState.length > 0) {
            newState = updateFlowState(state, _updateState)
        }

        // Stream output if applicable
        if (isStreamable) {
            const sseStreamer: IServerSideEventStreamer = options.sseStreamer
            sseStreamer.streamTokenEvent(chatId, finalOutput)
        }

        const returnOutput = {
            id: nodeData.id,
            name: this.name,
            input: {
                knowledgeBaseId,
                query: processedQuery,
                topK
            },
            output: {
                content: finalOutput,
                results: searchResults
            },
            state: newState
        }

        return returnOutput
    }
}

module.exports = { nodeClass: Knowledge_Agentflow }
