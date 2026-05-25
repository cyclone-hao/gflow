import { MigrationInterface, QueryRunner } from 'typeorm'

export class GflowExtension1780000000001 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Enable pgvector extension
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS vector;`)

        // Create Agent table
        await queryRunner.query(
            `CREATE TABLE IF NOT EXISTS agent (
                id uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" varchar NOT NULL,
                "description" text,
                "iconSrc" varchar,
                "chatflowId" uuid,
                "config" jsonb,
                "createdDate" timestamp NOT NULL DEFAULT now(),
                "updatedDate" timestamp NOT NULL DEFAULT now(),
                "workspaceId" text NOT NULL,
                CONSTRAINT "PK_agent_id" PRIMARY KEY (id)
            );`
        )

        // Create KnowledgeBase table
        await queryRunner.query(
            `CREATE TABLE IF NOT EXISTS knowledge_base (
                id uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" varchar NOT NULL,
                "description" text,
                "embeddingModel" text,
                "chunkSize" integer DEFAULT 1000,
                "chunkOverlap" integer DEFAULT 200,
                "createdDate" timestamp NOT NULL DEFAULT now(),
                "updatedDate" timestamp NOT NULL DEFAULT now(),
                "workspaceId" text NOT NULL,
                CONSTRAINT "PK_knowledge_base_id" PRIMARY KEY (id)
            );`
        )

        // Create Document table
        await queryRunner.query(
            `CREATE TABLE IF NOT EXISTS document (
                id uuid NOT NULL DEFAULT uuid_generate_v4(),
                "knowledgeBaseId" uuid NOT NULL,
                "filename" varchar NOT NULL,
                "content" text,
                "metadata" text,
                "createdDate" timestamp NOT NULL DEFAULT now(),
                "updatedDate" timestamp NOT NULL DEFAULT now(),
                "workspaceId" text NOT NULL,
                CONSTRAINT "PK_document_id" PRIMARY KEY (id),
                CONSTRAINT "FK_document_knowledge_base" FOREIGN KEY ("knowledgeBaseId") REFERENCES knowledge_base(id) ON DELETE CASCADE
            );`
        )

        // Create DocumentChunk table with vector column
        await queryRunner.query(
            `CREATE TABLE IF NOT EXISTS document_chunk (
                id uuid NOT NULL DEFAULT uuid_generate_v4(),
                "documentId" uuid NOT NULL,
                "chunkIndex" integer NOT NULL,
                "content" text NOT NULL,
                "metadata" text,
                "embedding" vector(1536),
                "createdDate" timestamp NOT NULL DEFAULT now(),
                "updatedDate" timestamp NOT NULL DEFAULT now(),
                CONSTRAINT "PK_document_chunk_id" PRIMARY KEY (id),
                CONSTRAINT "FK_document_chunk_document" FOREIGN KEY ("documentId") REFERENCES document(id) ON DELETE CASCADE
            );`
        )

        // Create MCPServer table
        await queryRunner.query(
            `CREATE TABLE IF NOT EXISTS mcp_server (
                id uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" varchar NOT NULL,
                "description" text,
                "iconSrc" varchar,
                "command" text NOT NULL,
                "args" jsonb,
                "env" jsonb,
                "status" varchar NOT NULL DEFAULT 'PENDING',
                "tools" text,
                "toolCount" integer NOT NULL DEFAULT 0,
                "createdDate" timestamp NOT NULL DEFAULT now(),
                "updatedDate" timestamp NOT NULL DEFAULT now(),
                "workspaceId" text NOT NULL,
                CONSTRAINT "PK_mcp_server_id" PRIMARY KEY (id)
            );`
        )

        // Create TokenLog table
        await queryRunner.query(
            `CREATE TABLE IF NOT EXISTS token_log (
                id uuid NOT NULL DEFAULT uuid_generate_v4(),
                "agentId" uuid,
                "chatflowId" uuid,
                "provider" varchar NOT NULL,
                "model" varchar NOT NULL,
                "inputTokens" integer NOT NULL DEFAULT 0,
                "outputTokens" integer NOT NULL DEFAULT 0,
                "totalTokens" integer NOT NULL DEFAULT 0,
                "estimatedCost" decimal(10, 6) NOT NULL DEFAULT 0,
                "metadata" text,
                "createdDate" timestamp NOT NULL DEFAULT now(),
                "workspaceId" text NOT NULL,
                CONSTRAINT "PK_token_log_id" PRIMARY KEY (id)
            );`
        )

        // Create indexes
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_agent_workspace_updated" ON agent ("workspaceId", "updatedDate");`)
        await queryRunner.query(
            `CREATE INDEX IF NOT EXISTS "IDX_knowledge_base_workspace_updated" ON knowledge_base ("workspaceId", "updatedDate");`
        )
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_document_knowledge_base_id" ON document ("knowledgeBaseId");`)
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_document_workspace_updated" ON document ("workspaceId", "updatedDate");`)
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_document_chunk_document_id" ON document_chunk ("documentId");`)
        await queryRunner.query(
            `CREATE INDEX IF NOT EXISTS "IDX_mcp_server_workspace_updated" ON mcp_server ("workspaceId", "updatedDate");`
        )
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_token_log_workspace_created" ON token_log ("workspaceId", "createdDate");`)
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_token_log_agent_id" ON token_log ("agentId");`)
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_token_log_chatflow_id" ON token_log ("chatflowId");`)

        // Create ivfflat index for vector similarity search
        await queryRunner.query(
            `CREATE INDEX IF NOT EXISTS "IDX_document_chunk_embedding" ON document_chunk USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);`
        )
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_document_chunk_embedding";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_token_log_chatflow_id";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_token_log_agent_id";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_token_log_workspace_created";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_mcp_server_workspace_updated";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_document_chunk_document_id";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_document_workspace_updated";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_document_knowledge_base_id";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_knowledge_base_workspace_updated";`)
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_agent_workspace_updated";`)

        // Drop tables
        await queryRunner.query(`DROP TABLE IF EXISTS token_log;`)
        await queryRunner.query(`DROP TABLE IF EXISTS mcp_server;`)
        await queryRunner.query(`DROP TABLE IF EXISTS document_chunk;`)
        await queryRunner.query(`DROP TABLE IF EXISTS document;`)
        await queryRunner.query(`DROP TABLE IF EXISTS knowledge_base;`)
        await queryRunner.query(`DROP TABLE IF EXISTS agent;`)

        // Drop pgvector extension (optional - may want to keep for other uses)
        // await queryRunner.query(`DROP EXTENSION IF EXISTS vector;`)
    }
}
