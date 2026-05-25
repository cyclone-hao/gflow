/* eslint-disable */
import { Entity, Column, CreateDateColumn, UpdateDateColumn, PrimaryGeneratedColumn } from 'typeorm'
import { IMCPServer } from '../../Interface'

export enum MCPServerStatus {
    PENDING = 'PENDING',
    RUNNING = 'RUNNING',
    STOPPED = 'STOPPED',
    ERROR = 'ERROR'
}

@Entity()
export class MCPServer implements IMCPServer {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column()
    name: string

    @Column({ nullable: true, type: 'text' })
    description: string

    @Column({ nullable: true })
    iconSrc?: string

    @Column({ nullable: false, type: 'text' })
    command: string

    @Column({ nullable: true, type: 'jsonb' })
    args?: string[]

    @Column({ nullable: true, type: 'jsonb' })
    env?: Record<string, string>

    @Column({ default: MCPServerStatus.PENDING })
    status: MCPServerStatus

    @Column({ nullable: true, type: 'text', select: false })
    tools?: string

    @Column({ type: 'int', default: 0 })
    toolCount: number

    @Column({ type: 'timestamp' })
    @CreateDateColumn()
    createdDate: Date

    @Column({ type: 'timestamp' })
    @UpdateDateColumn()
    updatedDate: Date

    @Column({ nullable: false, type: 'text' })
    workspaceId: string
}
