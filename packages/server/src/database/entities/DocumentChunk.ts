/* eslint-disable */
import { Entity, Column, CreateDateColumn, UpdateDateColumn, PrimaryGeneratedColumn, ManyToOne, JoinColumn, Index } from 'typeorm'
import { IDocumentChunk } from '../../Interface'
import { Document } from './Document'

@Entity()
export class DocumentChunk implements IDocumentChunk {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Index()
    @Column({ type: 'uuid' })
    documentId: string

    @Column({ type: 'int' })
    chunkIndex: number

    @Column({ nullable: false, type: 'text' })
    content: string

    @Column({ nullable: true, type: 'text' })
    metadata?: string

    // Vector column for pgvector - stored as text for compatibility
    // The actual vector type will be handled by migration
    @Column({ nullable: true, type: 'text' })
    embedding?: string

    @ManyToOne(() => Document, (document) => document.chunks)
    @JoinColumn({ name: 'documentId' })
    document: Document

    @Column({ type: 'timestamp' })
    @CreateDateColumn()
    createdDate: Date

    @Column({ type: 'timestamp' })
    @UpdateDateColumn()
    updatedDate: Date
}
