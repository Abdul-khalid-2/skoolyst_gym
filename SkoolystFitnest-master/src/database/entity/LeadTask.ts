import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, BaseEntity, UpdateDateColumn, ManyToOne, JoinColumn, Index } from "typeorm";
import { FollowUpStatus, FollowUpPriority, TaskStatus } from "./root/enums";
import { Lead } from "./Lead";

@Entity({ name: "lead_tasks" })
export class LeadTask extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @JoinColumn({ name: "lead_id" })
    @Column("uuid", { name: "lead_id" })
    @Index()
    leadId!: string;

    @Column({ name: "assignee_id" })
    @Index()
    assigneeId!: string;

    @Column("uuid", { name: "created_by_id", nullable: false })
    @Index()
    createdById?: string;

    @Column({ name: "task_created_by_id", nullable: true })
    @Index()
    taskCreatedById?: string;

    @Column("uuid", { name: "last_updated_by_id", nullable: true })
    @Index()
    lastUpdatedById?: string;

    @Column("date", { name: "start_date", nullable: true })
    startDate!: Date;

    @Column("date", { name: "end_date", nullable: true })
    endDate!: Date;

    @Column({ name: "description", nullable: true })
    description?: string;

    @Column({ name: "title", nullable: true })
    title?: string;

    @Column({ name: "notes", nullable: true })
    notes?: string;

    @Column({
        name: "priority",
        type: "enum",
        enum: FollowUpPriority,
        nullable: false,
        default: FollowUpPriority.LOW,
    })
    priority!: FollowUpPriority;

    @Column({
        name: "db_status",
        type: "enum",
        enum: FollowUpStatus,
        nullable: false,
        default: FollowUpStatus.ACTIVE,
    })
    dbStatus!: FollowUpStatus;

    @Column({
        name: "status",
        type: "enum",
        enum: TaskStatus,
        nullable: false,
        default: TaskStatus.TODO,
    })
    status!: TaskStatus;

    @Column({ name: 'external_id', nullable: true })
    externalId?: string;

    @Column({ name: 'batch_no', nullable: true })
    batchNo?: string;

    @CreateDateColumn({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP(6)",
        name: "created_at",
    })
    createdAt!: Date;

    /**
     * DB last update time.
     */
    @UpdateDateColumn({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP(6)",
        onUpdate: "CURRENT_TIMESTAMP(6)",
        name: "updated_at",
    })
    updatedAt!: Date;

    /**
     * Relations
     */

    @ManyToOne((type: any) => Lead, (lead: { tasks: any }) => lead.tasks, {
        nullable: false,
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
    })
    @JoinColumn({ name: "lead_id" })
    lead!: Lead;

    @Column("uuid", { name: "gym_id", nullable: true })
    @Index()
    gymId!: string;
}
