import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

export interface MCPTool {
    name: string
    description: string
    inputSchema: Record<string, any>
}

export class MCPClient {
    private client: Client | null = null
    private transport: StdioClientTransport | null = null

    async connect(command: string, args: string[], env: Record<string, string>): Promise<void> {
        this.transport = new StdioClientTransport({
            command,
            args,
            env: { ...process.env, ...env }
        })
        this.client = new Client(
            { name: 'gflow-mcp-client', version: '1.0.0' },
            {
                capabilities: {}
            }
        )
        await this.client.connect(this.transport)
    }

    async listTools(): Promise<MCPTool[]> {
        if (!this.client) throw new Error('Not connected')
        const response = await this.client.request({ method: 'tools/list' }, { timeout: 10000 })
        return response.tools as MCPTool[]
    }

    async callTool(name: string, args: Record<string, any>): Promise<any> {
        if (!this.client) throw new Error('Not connected')
        const response = await this.client.request(
            {
                method: 'tools/call',
                params: { name, arguments: args }
            },
            { timeout: 30000 }
        )
        return response.content
    }

    async disconnect(): Promise<void> {
        if (this.client) {
            await this.client.close()
            this.client = null
        }
        this.transport = null
    }

    isConnected(): boolean {
        return this.client !== null
    }
}

export default MCPClient
