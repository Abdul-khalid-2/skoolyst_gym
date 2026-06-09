import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, BaseEntity, UpdateDateColumn, ManyToOne, JoinColumn, Index } from "typeorm";

import { Length } from "class-validator";
import { Lead } from "./Lead";
import { FollowUpStatus } from "./root/enums";

@Entity({ name: "lead_emails" })
export class LeadEmail extends BaseEntity {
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

    @Column({ name: "email_created_by", nullable: false })
    emailCreatedById?: string;

    @Column({
        name: "db_status",
        type: "enum",
        enum: FollowUpStatus,
        nullable: false,
        default: FollowUpStatus.ACTIVE,
    })
    dbStatus!: FollowUpStatus;

    @Column({ name: "subject", nullable: false })
    @Length(1, 500)
    subject?: string;

    @Column({ name: "description", nullable: false })
    @Length(1, 500)
    description?: string;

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
    @ManyToOne((type: any) => Lead, (lead: { emails: any }) => lead.emails, {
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
