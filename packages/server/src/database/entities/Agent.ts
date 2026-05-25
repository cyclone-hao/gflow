/* eslint-disable */
import { Entity, Column, CreateDateColumn, UpdateDateColumn, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm'
import { IAgent } from '../../Interface'

@Entity()
export class Agent implements IAgent {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column()
    name: string

    @Column({ nullable: true, type: 'text' })
    description: string

    @Column({ nullable: true })
    iconSrc?: string

    @Column({ nullable: true, type: 'uuid' })
    chatflowId?: string

    @Column({ nullable: true, type: 'jsonb' })
    config?: Record<string, any>

    @Column({ type: 'timestamp' })
    @CreateDateColumn()
    createdDate: Date

    @Column({ type: 'timestamp' })
    @UpdateDateColumn()
    updatedDate: Date

    @Column({ nullable: false, type: 'text' })
    workspaceId: string
}
