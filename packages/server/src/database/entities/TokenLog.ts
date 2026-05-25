/* eslint-disable */
import { Entity, Column, CreateDateColumn, PrimaryGeneratedColumn, Index } from 'typeorm'
import { ITokenLog } from '../../Interface'

@Entity()
export class TokenLog implements ITokenLog {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Index()
    @Column({ nullable: true, type: 'uuid' })
    agentId?: string

    @Index()
    @Column({ nullable: true, type: 'uuid' })
    chatflowId?: string

    @Column({ nullable: false })
    provider: string

    @Column({ nullable: false })
    model: string

    @Column({ type: 'int', default: 0 })
    inputTokens: number

    @Column({ type: 'int', default: 0 })
    outputTokens: number

    @Column({ type: 'int', default: 0 })
    totalTokens: number

    @Column({ type: 'decimal', precision: 10, scale: 6, default: 0 })
    estimatedCost: number

    @Column({ nullable: true, type: 'text' })
    metadata?: string

    @Column({ type: 'timestamp' })
    @CreateDateColumn()
    createdDate: Date

    @Column({ nullable: false, type: 'text' })
    workspaceId: string
}
