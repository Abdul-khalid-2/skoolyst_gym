import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, BaseEntity, UpdateDateColumn, ManyToOne, JoinColumn, Index } from "typeorm";
import { CallOutcome, CallConnectedStatus, FollowUpPriority, CallUnreachedStatus, FollowUpStatus } from "./root/enums";
import { Lead } from "./Lead";
import {Admin} from "./Admin";

@Entity({ name: "lead_calls" })
export class LeadCall extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @JoinColumn({ name: "lead_id" })
    @Column("uuid", { name: "lead_id" })
    @Index()
    leadId!: string;

    @Column("uuid", { name: "created_by_id", nullable: false })
    @Index()
    createdById?: string;

    @Column("uuid", { name: "last_updated_by_id", nullable: true })
    lastUpdatedById?: string;

    @Column("date", { name: "call_date", nullable: true })
    callDate!: Date;

    @Column("time", { name: "call_time", nullable: true })
    callTime!: Date;

    @Column({ name: "call_created_by", nullable: true })
    @Index()
    callCreatedBy!: string;

    @Column({
        name: "outcome",
        type: "enum",
        enum: CallOutcome,
        nullable: true,
    })
    outcome!: CallOutcome;

    @Column({
        name: "call_connected_status",
        type: "enum",
        enum: CallConnectedStatus,
        nullable: true,
    })
    callConnectedStatus!: CallConnectedStatus;

    @Column({
        name: "call_unreached_status",
        type: "enum",
        enum: CallUnreachedStatus,
        nullable: true,
    })
    callUnreachedStatus!: CallUnreachedStatus;

    @Column({ name: "note", nullable: true })
    note?: string;

    @Column("date", { name: "call_follow_up_date", nullable: true })
    callFollowUpDate!: Date;

    @Column("time", { name: "call_follow_up_time", nullable: true })
    callFollowUpTime!: Date;

    @Column({ name: "call_follow_up_by", nullable: true })
    @Index()
    callFollowUpBy!: string;

    @Column({
        name: "priority",
        type: "enum",
        enum: FollowUpPriority,
        nullable: false,
        default: FollowUpPriority.LOW,
    })
    priority!: FollowUpPriority;

    @Column("date", { name: "call_appointment_date", nullable: true })
    callAppointmentDate!: Date;

    @Column("time", { name: "call_appointment_time", nullable: true })
    callAppointmentTime!: Date;

    @Column({
        name: "db_status",
        type: "enum",
        enum: FollowUpStatus,
        nullable: false,
        default: FollowUpStatus.ACTIVE,
    })
    dbStatus!: FollowUpStatus;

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

    @ManyToOne((type: any) => Lead, (lead: { calls: any }) => lead.calls, {
        nullable: false,
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
    })
    @JoinColumn({ name: "lead_id" })
    lead!: Lead;

    @Column("uuid", { name: "gym_id", nullable: true })
    @Index()
    gymId!: string;

    @Column("uuid", { name: "called_by", nullable: true })
    @Index()
    calledBy!: string;

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'created_by_id'})
    createdBy: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'last_updated_by_id', referencedColumnName: 'id'})
    lastUpdatedBy!: Admin;
}
