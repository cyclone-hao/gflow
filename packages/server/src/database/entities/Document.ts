/* eslint-disable */
import {
    Entity,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    PrimaryGeneratedColumn,
    ManyToOne,
    OneToMany,
    JoinColumn,
    Index
} from 'typeorm'
import { IDocument } from '../../Interface'
import { KnowledgeBase } from './KnowledgeBase'
import { DocumentChunk } from './DocumentChunk'

@Entity()
export class Document implements IDocument {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Index()
    @Column({ type: 'uuid' })
    knowledgeBaseId: string

    @Column()
    filename: string

    @Column({ nullable: true, type: 'text' })
    content?: string

    @Column({ nullable: true, type: 'text' })
    metadata?: string

    @ManyToOne(() => KnowledgeBase, (knowledgeBase) => knowledgeBase.documents)
    @JoinColumn({ name: 'knowledgeBaseId' })
    knowledgeBase: KnowledgeBase

    @OneToMany(() => DocumentChunk, (chunk) => chunk.document)
    chunks: DocumentChunk[]

    @Column({ type: 'timestamp' })
    @CreateDateColumn()
    createdDate: Date

    @Column({ type: 'timestamp' })
    @UpdateDateColumn()
    updatedDate: Date

    @Column({ nullable: false, type: 'text' })
    workspaceId: string
}
