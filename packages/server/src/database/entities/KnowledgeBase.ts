/* eslint-disable */
import { Entity, Column, CreateDateColumn, UpdateDateColumn, PrimaryGeneratedColumn, OneToMany } from 'typeorm'
import { IKnowledgeBase } from '../../Interface'
import { Document } from './Document'

@Entity()
export class KnowledgeBase implements IKnowledgeBase {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column()
    name: string

    @Column({ nullable: true, type: 'text' })
    description: string

    @Column({ nullable: true, type: 'text' })
    embeddingModel?: string

    @Column({ nullable: true, type: 'int', default: 1000 })
    chunkSize?: number

    @Column({ nullable: true, type: 'int', default: 200 })
    chunkOverlap?: number

    @OneToMany(() => Document, (document) => document.knowledgeBase)
    documents: Document[]

    @Column({ type: 'timestamp' })
    @CreateDateColumn()
    createdDate: Date

    @Column({ type: 'timestamp' })
    @UpdateDateColumn()
    updatedDate: Date

    @Column({ nullable: false, type: 'text' })
    workspaceId: string
}
